import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, readdirSync, renameSync, rmSync, rmdirSync, lstatSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { unzipSync } from 'fflate';
import { parseArgs } from 'node:util';
import { backgroundFields, findUniversity } from '../lib/catalog.ts';
import { emptyOrNone, majorId, norm, processSheet, sheets } from './wps-rows.mjs';

const root = resolve(import.meta.dirname, '..');
const files = ['authors', 'posts', 'shortlists'];
const paths = files.map(key => 'content/' + key + '.json');
const hash = values => createHash('sha256').update(JSON.stringify(values)).digest('hex').slice(0, 24);
const grade = value => norm(value).replace(/级$/, '');
function degree(value) {
  const key = norm(value);
  if (/^(机自|机械设计制造及其自动化)$/.test(key)) return '机自';
  if (/^(农机|农业机械化及其自动化)$/.test(key)) return '农机';
  if (/^(成型|材料成型及控制工程)$/.test(key)) return '成型';
  if (/^(工设|工业设计)$/.test(key)) return '工设';
  return key;
}
const fieldKeys = ['grade', ...backgroundFields.map(([key]) => key)];
const normName = s => s.normalize('NFKC').trim().toLowerCase();
const looseName = s => normName(s).replace(/[\s_]+/g, ' ');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
function stripDupCopy(filename) {
  const ext = extname(filename);
  const stem = filename.slice(0, filename.length - ext.length);
  return looseName(stem.replace(/(?:\s*[(（]\d+[)）])+$/, '') + ext);
}
const basename = s => s.split(/[\\/]/).at(-1).trim();
const maxSize = 20 * 1024 * 1024;
const images = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const documents = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.vsdx', '.txt', '.md', '.zip', '.rar', '.7z']);
const ignored = name => /^(?:~\$|\.DS_Store$|Thumbs\.db$)/i.test(name);
const prefixed = (name, target) => name.endsWith(target) && /[_· )】\-]/.test(name.at(-target.length - 1) ?? '');

function filenameDecoder(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('gb18030').decode(bytes); }
}

function* inboxFiles(dir, folder = '') {
  const current = join(dir, folder);
  if (!lstatSync(current, { throwIfNoEntry: false })?.isDirectory()) return;
  for (const item of readdirSync(current, { withFileTypes: true })) {
    if (ignored(item.name)) continue;
    const relative = join(folder, item.name);
    if (item.isDirectory()) yield* inboxFiles(dir, relative);
    if (item.isFile()) {
      const diskPath = join(dir, relative);
      const { size, mtimeMs, ctimeMs } = statSync(diskPath);
      yield { name: item.name, relative, diskPath, size, mtime: mtimeMs, ctimeMs, read: () => readFileSync(diskPath) };
    }
  }
}

const primaryMatch = (file, { key, loose }) =>
  file.key === key || file.loose === loose || file.baseWithoutDup === loose;
const prefixMatch = (file, { key, loose }) => !file.literal &&
  (prefixed(file.key, key) || prefixed(file.loose, loose) || prefixed(file.baseWithoutDup, loose));

function scanFiles(dir, rows) {
  const targets = [...new Set(rows.flatMap(row => row.uploadFiles.map(name => normName(basename(name)))))]
    .map(key => ({ key, loose: looseName(key) }));
  const literals = new Set(targets.map(target => target.loose));
  const candidates = [];
  const looseFiles = [];
  const supersededArchives = new Map();
  const archives = [];
  function requested(base) {
    const loose = looseName(base);
    const literal = literals.has(loose);
    const file = { key: normName(base), loose, literal, baseWithoutDup: literal ? loose : stripDupCopy(base) };
    if (targets.some(target => primaryMatch(file, target) || prefixMatch(file, target))) return file;
  }

  // Index ZIP metadata first. Only inflate a selected entry, after checking its size.
  function archive({ diskPath, relative, mtime }) {
    const entries = [];
    try {
      const data = readFileSync(diskPath);
      let index = 0;
      unzipSync(data, { filenameDecoder, filter({ name, originalSize, size, compression }) {
        const position = index++;
        const base = basename(name);
        if (!base || /(^|[\\/])__MACOSX[\\/]/.test(name) || ignored(base)) return false;
        const match = requested(base);
        if (!match) return false;
        entries.push({
          ...match, mtime, relative: relative + '/' + name, size: compression ? originalSize : size,
          read() {
            let current = 0;
            const files = unzipSync(data, { filenameDecoder, filter: () => current++ === position });
            return Buffer.from(files[name]);
          },
        });
        return false;
      } });
      candidates.push(...entries);
    } catch {
      console.log('提示：无法读取压缩包「' + relative + '」，请解压到 inbox/files/ 后重试。');
    }
  }

  for (const file of inboxFiles(dir)) {
    const match = requested(file.name);
    if (!match && file.relative === file.name && /\.zip$/i.test(file.name)) {
      archives.push(file);
    } else {
      looseFiles.push(file);
      if (match) candidates.push({ ...file, ...match });
    }
  }
  const latestArchives = [];
  for (const group of Map.groupBy(archives, file => formGroup(file.name)).values()) {
    const [latest, ...older] = group.sort(newestFirst);
    latestArchives.push(latest);
    if (targets.length) archive(latest);
    for (const file of older) supersededArchives.set(file.diskPath, { file, keeper: latest });
  }
  return { candidates, supersededArchives, latestArchives, looseFiles, literals };
}

function resolveUpload(target, row, { candidates }, uploads, existing) {
  const name = basename(target);
  const names = { key: normName(name), loose: looseName(name) };
  const ext = extname(name).toLowerCase();
  let matches = candidates.filter(file => primaryMatch(file, names));
  if (!matches.length) matches = candidates.filter(file => prefixMatch(file, names));
  function warn(message) {
    console.log('提示：' + row.location + '附件「' + name + '」' + message);
  }
  if (!images.has(ext) && !documents.has(ext)) return warn('不支持的附件类型：' + ext);
  if (!matches.length && existing?.attachments?.some(a => a.type !== 'cloud' && normName(a.name) === names.key)) return;
  if (!matches.length) return warn('尚未放入 inbox/files/，已暂跳过该附件（下载放入后重新双击即可自动补全）。');
  for (const hint of [row.sourceId, row.author.name]) {
    if (!hint || matches.length === 1) continue;
    const preferred = matches.filter(file => normName(file.relative).includes(normName(hint)));
    if (preferred.length) matches = preferred;
  }
  matches.sort((a, b) => b.mtime - a.mtime);
  let bytes, digest;
  for (const file of matches) {
    if (!file.size) return warn('为空，已跳过。');
    if (file.size > maxSize) return warn('超过 20 MB，建议上传网盘并在表单填写网盘链接');
    let data;
    try { data = file.read(); }
    catch { return warn('读取失败，请检查文件或解压到 inbox/files/ 后重试。'); }
    if (data.length !== file.size) return warn('大小不符，请检查文件后重试。');
    const fileDigest = sha256(data);
    if (file.mtime === matches[0].mtime && digest && digest !== fileDigest) return warn('匹配到多个同名文件，请仅保留一份或按姓名/填写ID分文件夹存放');
    digest ??= fileDigest;
    bytes ??= data;
  }
  const path = '/files/wps-' + digest.slice(0, 16) + ext;
  uploads.set('public' + path, bytes);
  return { type: images.has(ext) ? 'image' : 'file', name, path };
}

function planInboxCleanup({ supersededArchives, latestArchives, looseFiles, literals }) {
  const cleanList = new Map(supersededArchives);
  const duplicateSuffix = file => !literals.has(looseName(file.name)) && stripDupCopy(file.name) !== looseName(file.name);
  const depth = file => file.relative.split(sep).length;
  const canonicalFirst = (a, b) => duplicateSuffix(a) - duplicateSuffix(b) ||
    depth(a) - depth(b) || a.mtime - b.mtime ||
    a.relative.length - b.relative.length || a.relative.localeCompare(b.relative);

  // Compare container ZIPs separately, after selecting the newest export per group.
  for (const files of [looseFiles, latestArchives]) {
    for (const [size, peers] of Map.groupBy(files, file => file.size)) {
      if (!size || peers.length < 2) continue;
      for (const group of Map.groupBy(peers, file => sha256(file.read())).values()) {
        if (group.length < 2) continue;
        const [keeper, ...duplicates] = group.sort(canonicalFirst);
        for (const file of duplicates) cleanList.set(file.diskPath, { file, keeper });
      }
    }
  }
  return cleanList;
}

function cleanInboxFiles(filesDir, cleanList) {
  let count = 0;
  const folders = new Set();
  // Skip deletion if either copy changed or disappeared during the build.
  const current = new Map(Array.from(inboxFiles(filesDir), file => [file.diskPath, file]));
  function unchanged(planned) {
    const file = current.get(planned.diskPath);
    return file && planned.ctimeMs === file.ctimeMs && planned.mtime === file.mtime && planned.size === file.size;
  }
  for (const { file, keeper } of cleanList.values()) {
    if (!unchanged(file) || !unchanged(keeper)) continue;
    rmSync(file.diskPath);
    count++;
    for (let dir = dirname(file.diskPath); dir !== filesDir; dir = dirname(dir)) folders.add(dir);
  }
  for (const folder of [...folders].sort((a, b) => b.length - a.length)) {
    if (!readdirSync(folder).length) rmdirSync(folder);
  }
  return count;
}

function mergeAttachments(previous, incoming) {
  const local = previous.filter(a => a.type !== 'cloud');
  for (const item of incoming) {
    if (item.type === 'cloud') continue;
    let index = local.findIndex(a => a.path === item.path);
    if (index < 0) index = local.findIndex(a => normName(a.name) === normName(item.name));
    if (index < 0) local.push(item);
    else local[index] = item;
  }
  return [...local, ...incoming.filter(a => a.type === 'cloud')];
}

function fingerprint(item) {
  const details = 'process' in item ? [item.process, item.interview] : [item.college, item.note];
  return hash([item.authorId, item.major, item.university, item.batch, item.year, ...details.map(norm)]);
}

function slotKey(item) {
  return hash([item.authorId, item.major, item.university, item.batch, item.year]);
}

function contentKey(item) {
  const details = 'process' in item ? [item.process, item.interview] : [item.college, item.note];
  if (!details.some(v => norm(v))) return '';
  return hash([item.authorId, item.university, ...details.map(norm)]);
}

function mergeEntry(existing, incoming, type, sourceId) {
  let changed = false;
  const fields = type === 'posts'
    ? ['authorId', 'major', 'university', 'batch', 'year', 'interview_level', 'college', 'process', 'interview', 'transport', 'hotel', 'entrance', 'other_tip']
    : ['authorId', 'major', 'university', 'batch', 'year', 'interview_level', 'college', 'note'];
  for (const key of fields) {
    const prev = existing[key] ?? '';
    const next = incoming[key] ?? '';
    if (prev !== next) {
      existing[key] = next;
      changed = true;
    }
  }
  if (sourceId && existing.sourceId !== sourceId) {
    existing.sourceId = sourceId;
    changed = true;
  }
  if (type === 'posts') {
    const combined = mergeAttachments(existing.attachments || [], incoming.attachments || []);
    if (JSON.stringify(existing.attachments || []) !== JSON.stringify(combined)) {
      existing.attachments = combined;
      changed = true;
    }
  }
  return changed;
}

function sameMajor(a, b) {
  return !a.undergrad_major || !b.undergrad_major || degree(a.undergrad_major) === degree(b.undergrad_major);
}

function compatible(a, b) {
  return (!a.grade || !b.grade || grade(a.grade) === grade(b.grade)) && sameMajor(a, b);
}

const shared = (a, b, key) => !emptyOrNone(a[key]) && norm(a[key]) === norm(b[key]);
const identifiers = ['destination', 'graduate_major', 'ranking', 'research', 'competitions', 'honors'];

function acrossForms(a, b, singleKnown) {
  if (compatible(a, b)) return true;
  const tracks = ['destination', 'ranking'];
  if (singleKnown && (sameMajor(a, b) || tracks.some(key => shared(a, b, key)))) return true;
  return sameMajor(a, b) && (identifiers.some(key => shared(a, b, key))
    || tracks.every(key => emptyOrNone(a[key]) || emptyOrNone(b[key])));
}

const completeness = a => fieldKeys.filter(key => !emptyOrNone(a[key])).length;
const hasIdentity = ({ author }) => Boolean(author.grade && author.undergrad_major);
const byCompleteness = (a, b) => completeness(b.author) - completeness(a.author)
  || JSON.stringify(a.author).localeCompare(JSON.stringify(b.author));

function mergeFields({ original, rows }) {
  // A continuation may spell the name differently. Keep the most complete card's spelling.
  const person = original ? { ...original } : { name: rows.toSorted(byCompleteness)[0].author.name };
  if (!original) for (const key of fieldKeys) person[key] = '';
  rows.sort((a, b) => a.fileMtime - b.fileMtime || byCompleteness(a, b));
  const fieldMtime = {};
  for (const { author, fileMtime } of rows) {
    for (const key of fieldKeys) {
      const incoming = author[key];
      if (!incoming) continue;
      if (key === 'ranking' && norm(incoming) === '1' && norm(person[key])) continue;
      const allowOverwrite = fieldMtime[key] === undefined || fileMtime > fieldMtime[key];
      if (!norm(person[key]) || ((emptyOrNone(person[key]) || allowOverwrite) && !emptyOrNone(incoming))) {
        person[key] = incoming;
        fieldMtime[key] = fileMtime;
      }
    }
  }
  return person;
}

// Resolve identities before applying edits so a changed grade cannot break a source link.
function mergeProfiles(content, rows, bySource) {
  const profiles = new Map();
  const byName = Map.groupBy(rows, row => norm(row.author.name));
  for (const [name, incoming] of byName) {
    const known = content.authors.filter(a => norm(a.name) === name);
    const groups = known.map(original => ({ original, rows: [] }));
    const byId = new Map(groups.map(group => [group.original.id, group]));
    const byFile = Map.groupBy(incoming, row => row.sourceFile);
    const multiple = new Set();
    for (const [file, items] of byFile) {
      if (items.some(a => items.some(b => !compatible(a.author, b.author)))) multiple.add(file);
    }
    const pending = [];
    for (const row of incoming) {
      const group = byId.get(bySource[row.type].get(row.sourceId)?.authorId);
      if (group) group.rows.push(row);
      else pending.push(row);
    }

    // Resolve complete cards before continuations, without changing entry import order.
    pending.sort((a, b) => hasIdentity(b) - hasIdentity(a) || byCompleteness(a, b));
    for (const row of pending) {
      const { author, sourceFile } = row;
      const strict = group => group.rows.length
        ? group.rows.every(other => compatible(author, other.author))
        : compatible(author, group.original);
      let matches = groups.filter(strict);
      if (!matches.length && !multiple.has(sourceFile)) {
        matches = groups.filter(group => group.rows.length && group.rows.every(other =>
          compatible(author, other.author) || (other.sourceFile !== sourceFile && !multiple.has(other.sourceFile)
            && acrossForms(author, other.author, known.length === 1))));
        if (!matches.length && known.length === 1 && !multiple.size && !groups[0].rows.length
          && incoming.every(other => acrossForms(author, other.author, true))) matches = [groups[0]];
      }
      if (matches.length > 1) continue;
      if (!hasIdentity(row) && (multiple.size || known.length > 1)) {
        const possible = [...known, ...incoming.map(item => item.author)].filter(other => compatible(other, author));
        if (new Set(possible.map(a => grade(a.grade)).filter(Boolean)).size > 1 ||
            new Set(possible.map(a => degree(a.undergrad_major)).filter(Boolean)).size > 1) continue;
      }
      const group = matches[0] ?? { rows: [] };
      if (!matches.length) groups.push(group);
      group.rows.push(row);
    }
    for (const group of groups) {
      if (!group.rows.length) continue;
      group.person = mergeFields(group);
      for (const row of group.rows) profiles.set(row.author, group);
    }
  }
  return profiles;
}

const formTypes = ['posts', 'shortlists'];
const wpsAttachment = /^\/files\/wps-[a-f0-9]+\.[a-z0-9]+$/i;

function syncDeletions(content, { syncedTypes, keepSourceIds }) {
  const deleted = { authors: new Set(), posts: new Set(), shortlists: new Set() };
  const removedFiles = new Set();
  const authorsById = new Map(content.authors.map(author => [author.id, author]));
  for (const type of formTypes) {
    if (!syncedTypes.has(type)) continue;
    content[type] = content[type].filter(item => {
      if (!item.sourceId?.trim() || keepSourceIds[type].has(item.sourceId)) return true;
      const label = type === 'posts' ? '删除经验贴' : '删除入面信息';
      const school = findUniversity(item.university)?.name || item.university;
      const author = authorsById.get(item.authorId)?.name || item.authorId;
      console.log(`${label}：${school} · ${author} · ${item.year} ${item.batch}（填写ID：${item.sourceId}）`);
      deleted[type].add(item.id);
      if (type === 'posts') {
        for (const { path } of item.attachments || []) {
          if (wpsAttachment.test(path)) removedFiles.add('public' + path);
        }
      }
      return false;
    });
  }
  if (deleted.posts.size || deleted.shortlists.size) {
    const referenced = new Set([...content.posts, ...content.shortlists].map(item => item.authorId));
    content.authors = content.authors.filter(author => {
      if (referenced.has(author.id)) return true;
      console.log(`清理无引用作者：${author.name}（${author.grade || '未填年级'}）`);
      deleted.authors.add(author.id);
      return false;
    });
  }
  return { deleted, removedFiles };
}

function inferMajor(row, { person, rows }) {
  const legacyTrack = /农机|农业机械/.test(norm(person.undergrad_major)) ? 'nongji' : 'jizi';
  const declaredTrack = item => item.legacyMajor === 'jizi-nongji' ? legacyTrack : item.entry.major;
  if (row.legacyMajor === 'jizi-nongji') return legacyTrack;
  try { return majorId(person.undergrad_major); }
  catch {
    const tracks = new Set(rows.map(declaredTrack).filter(Boolean));
    return tracks.size === 1 ? [...tracks][0] : '';
  }
}

function importRows(content, rows, candidates, uploads, syncScope) {
  const { deleted, removedFiles } = syncDeletions(content, syncScope);
  const updated = { authors: new Set(), posts: new Set(), shortlists: new Set() };
  const reassignedAuthors = new Set();
  const initialIds = { posts: new Set(content.posts.map(p => p.id)), shortlists: new Set(content.shortlists.map(s => s.id)) };
  const bySource = {
    posts: new Map(content.posts.filter(p => p.sourceId).map(p => [p.sourceId, p])),
    shortlists: new Map(content.shortlists.filter(s => s.sourceId).map(s => [s.sourceId, s])),
  };
  const profiles = mergeProfiles(content, rows, bySource);
  const bySlot = {
    posts: new Map(content.posts.map(p => [slotKey(p), p])),
    shortlists: new Map(content.shortlists.map(s => [slotKey(s), s])),
  };
  const byContent = {
    posts: new Map(content.posts.map(p => [contentKey(p), p]).filter(([k]) => k)),
    shortlists: new Map(content.shortlists.map(s => [contentKey(s), s]).filter(([k]) => k)),
  };
  for (const row of rows) {
    const { author, type, sourceId, entry, skip } = row;
    const group = profiles.get(author);
    if (!group) { skip('存在多位同名作者，请补充年级和本科专业'); continue; }
    const { person, original } = group;
    if (!entry.major) {
      entry.major = inferMajor(row, group);
      if (!entry.major) { skip('无法从本科专业推断专业通道，请填写专业通道或补全本科专业'); continue; }
    }
    if (original) {
      if (!updated.authors.has(original.id) && fieldKeys.some(key => original[key] !== person[key])) {
        Object.assign(original, person);
        updated.authors.add(original.id);
      }
    } else if (!person.id) {
      const id = 'author-' + hash([norm(person.name), grade(person.grade), norm(person.undergrad_major)]);
      if (content.authors.some(a => a.id === id)) { skip('作者编号冲突，请核对姓名和年级'); continue; }
      person.id = id;
      content.authors.push(person);
    }
    entry.authorId = person.id;
    const slot = slotKey(entry);
    const cKey = contentKey(entry);
    const matchLegacy = item => item && (!sourceId || !item.sourceId || item.sourceId === sourceId) ? item : undefined;
    const existing = (sourceId && bySource[type].get(sourceId))
      || matchLegacy(bySlot[type].get(slot))
      || (cKey && matchLegacy(byContent[type].get(cKey)));
    if (row.uploadFiles.length) {
      const local = row.uploadFiles.map(name => resolveUpload(name, row, candidates, uploads, existing)).filter(Boolean);
      entry.attachments = mergeAttachments([], [...local, ...entry.attachments]);
    }
    if (existing) {
      const oldAuthorId = existing.authorId;
      const oldSlot = slotKey(existing);
      const oldCKey = contentKey(existing);
      if (mergeEntry(existing, entry, type, sourceId)) {
        if (oldAuthorId && oldAuthorId !== existing.authorId) reassignedAuthors.add(oldAuthorId);
        if (oldSlot !== slotKey(existing)) { bySlot[type].delete(oldSlot); bySlot[type].set(slotKey(existing), existing); }
        if (oldCKey && oldCKey !== contentKey(existing)) byContent[type].delete(oldCKey);
        if (contentKey(existing)) byContent[type].set(contentKey(existing), existing);
        if (sourceId) bySource[type].set(sourceId, existing);
        if (initialIds[type].has(existing.id)) updated[type].add(existing.id);
      } else {
        skip('已导入，跳过重复记录');
      }
      continue;
    }
    const prefix = type === 'posts' ? 'post-' : 'shortlist-';
    let id = prefix + fingerprint(entry);
    if (sourceId && content[type].some(item => item.id === id)) id = prefix + hash([id, sourceId]);
    const created = {
      id,
      ...(sourceId ? { sourceId } : {}),
      ...entry,
    };
    if (sourceId) bySource[type].set(sourceId, created);
    bySlot[type].set(slot, created);
    if (cKey) byContent[type].set(cKey, created);
    content[type].push(created);
  }
  if (reassignedAuthors.size) {
    const referenced = new Set([...content.posts, ...content.shortlists].map(item => item.authorId));
    content.authors = content.authors.filter(author => {
      if (!reassignedAuthors.has(author.id) || referenced.has(author.id)) return true;
      console.log(`清理无引用作者：${author.name}（${author.grade || '未填年级'}）`);
      deleted.authors.add(author.id);
      return false;
    });
  }
  return { updated, deleted, removedFiles };
}

function build(cwd) {
  console.log('正在运行 npm run build 校验全部页面…');
  const options = { cwd, stdio: 'inherit', windowsHide: true };
  if (process.platform === 'win32') execFileSync('cmd.exe', ['/d', '/c', 'npm run build'], options);
  else execFileSync('npm', ['run', 'build'], options);
}

// With --dir, compile only trusted project sources, using the isolated JSON files.
// Never execute scripts from the input directory or replace live content for a test.
function isolatedBuild(directory, removedFiles) {
  const stage = mkdtempSync(join(root, '.wps-build-'));
  try {
    for (const path of ['app', 'components', 'lib', 'public', 'package.json', 'tsconfig.json', 'next.config.ts', 'scripts/build.mjs', 'content/site.json']) {
      cpSync(join(root, path), join(stage, path), { recursive: true });
    }
    // The project's public/ may contain a copy of an attachment removed in the sandbox.
    for (const path of removedFiles) rmSync(join(stage, path), { force: true });
    for (const path of paths) cpSync(join(directory, path), join(stage, path));
    const attachments = join(directory, 'public/files');
    if (existsSync(attachments)) cpSync(attachments, join(stage, 'public/files'), { recursive: true });
    build(stage);
  } finally { rmSync(stage, { recursive: true, force: true, maxRetries: 3 }); }
}

function save(directory, originals, content, stagedFiles, removedFiles, isolated) {
  mkdirSync(join(directory, 'content'), { recursive: true });
  const written = [];
  const writtenFiles = [];
  const deletedFiles = [];
  try {
    for (const path of removedFiles) {
      const file = join(directory, path);
      if (!existsSync(file)) continue;
      deletedFiles.push({ file, original: readFileSync(file) });
      rmSync(file, { force: true });
    }
    if (stagedFiles.size) mkdirSync(join(directory, 'public/files'), { recursive: true });
    for (const [path, bytes] of stagedFiles) {
      const file = join(directory, path);
      const original = existsSync(file) ? readFileSync(file) : null;
      const temp = file + '.wps-tmp';
      writeFileSync(temp, bytes, { flag: 'wx' });
      try { renameSync(temp, file); } finally { rmSync(temp, { force: true }); }
      writtenFiles.push({ file, original });
    }
    for (const [i, path] of paths.entries()) {
      const file = join(directory, path);
      const original = originals[i];
      const data = content[files[i]];
      if (original !== null && JSON.stringify(JSON.parse(original)) === JSON.stringify(data)) continue;
      if ((existsSync(file) ? readFileSync(file, 'utf8') : null) !== original) throw Error(path + ' 已在导入期间被修改');
      const temp = file + '.wps-tmp';
      writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
      try { renameSync(temp, file); } finally { rmSync(temp, { force: true }); }
      written.push({ file, original });
    }
    if (isolated) isolatedBuild(directory, removedFiles);
    else build(directory);
  } catch (error) {
    for (const { file, original } of [...written, ...writtenFiles, ...deletedFiles]) {
      if (original === null) rmSync(file, { force: true });
      else writeFileSync(file, original);
    }
    throw Error('写入或构建失败，已回滚本次导入。' + error.message);
  }
}

function git(args, capture = false) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit' })?.trim();
}

function unpushedCommits() {
  try {
    if (git(['branch', '--show-current'], true) !== 'main') return 0;
    const count = Number(git(['rev-list', '--count', 'origin/main..HEAD'], true));
    return Number.isFinite(count) ? count : 0;
  } catch { return 0; }
}

function verifyCleanMain() {
  if (git(['branch', '--show-current'], true) !== 'main' || git(['status', '--porcelain', '--untracked-files=no'], true)) {
    throw Error('请先切换到 main 分支并处理已有改动，再重新导入。');
  }
  git(['remote', 'get-url', 'origin'], true);
}

function pushRemote() {
  try {
    git(['-c', 'http.version=HTTP/1.1', 'pull', '--rebase', 'origin', 'main']);
  } catch (error) {
    if (['rebase-merge', 'rebase-apply'].some(name => existsSync(resolve(root, git(['rev-parse', '--git-path', name], true))))) {
      git(['rebase', '--abort']);
    }
    throw Error('同步远端失败，已保留本地提交。请检查网络或处理冲突后再推送。' + error.message);
  }
  try { git(['-c', 'http.version=HTTP/1.1', '-c', 'http.postBuffer=524288000', 'push', 'origin', 'main']); }
  catch { throw Error('推送失败，本地提交已保留。请检查 GitHub 登录与网络后再次双击脚本即可自动补推。'); }
  console.log('已推送至 GitHub，请在 Actions 查看上线进度。');
}

function publish(addedFiles, removedFiles) {
  const tracked = removedFiles.size ? git(['ls-files', '--', ...removedFiles], true).split('\n').filter(Boolean) : [];
  const publishPaths = [...new Set([...paths, ...addedFiles, ...tracked])];
  git(['add', '--', ...publishPaths]);
  if (git(['diff', '--cached', '--name-only', '--', ...publishPaths], true)) {
    git(['commit', '-m', '导入已审核的 WPS 投稿', '--', ...publishPaths]);
  }
  pushRemote();
}

function formGroup(filename) {
  const stem = filename.replace(/\.(xlsx|csv|zip)$/i, '');
  return norm(stem.replace(/(?:\s*[(（]\d+[)）]|[-_\s]*(?:副本|copy|\d{8,14}(?:[-_]\d{4,6})?))+$/gi, '')) || norm(stem);
}

const newestFirst = (a, b) => b.mtime - a.mtime || b.name.localeCompare(a.name);

function selectLatestInputs(inbox, names) {
  const groups = Map.groupBy(names.map(name => ({ name, mtime: statSync(join(inbox, name)).mtimeMs })), item => formGroup(item.name));
  const selected = [];
  for (const list of groups.values()) {
    list.sort(newestFirst);
    selected.push(list[0]);
    if (list.length > 1) console.log('同一表单检测到多个导出版本，自动选取最新：' + list[0].name + '（跳过 ' + (list.length - 1) + ' 个旧版本）');
  }
  return selected.sort((a, b) => a.mtime - b.mtime || a.name.localeCompare(b.name));
}

async function main() {
  const { values } = parseArgs({ options: {
    'dry-run': { type: 'boolean' }, push: { type: 'boolean' }, dir: { type: 'string' }, help: { type: 'boolean' },
  } });
  if (values.help) return console.log('npm run import -- [--dry-run | --push] [--dir 路径]\n默认读取 inbox/，写入 content/ 并构建。--dir 指定含 inbox/ 和 content/ 的隔离根目录，不可推送。');
  if (values.push && (values.dir !== undefined || values['dry-run'])) throw Error('--push 不可与 --dir 或 --dry-run 同用');
  const directory = values.dir === undefined ? root : resolve(values.dir);
  if (values.dir !== undefined && (!values.dir.trim() || directory === root)) throw Error('--dir 请指定独立的测试目录');
  // Exit code 2 tells the double-click launcher to skip its confirmation prompt.
  const noChanges = () => {
    if (values['dry-run'] && process.env.WPS_BATCH_PREVIEW === '1') process.exitCode = 2;
  };
  const inbox = join(directory, 'inbox');
  const allInputs = (existsSync(inbox) ? readdirSync(inbox, { withFileTypes: true }) : [])
    .filter(item => item.isFile() && !item.name.startsWith('~$') && /\.(xlsx|csv)$/i.test(item.name))
    .map(item => item.name).sort();
  const ahead = values.dir === undefined ? unpushedCommits() : 0;
  if (!allInputs.length) {
    if (ahead) {
      if (values['dry-run']) {
        console.log('未找到新的投稿表格，但检测到本地有 ' + ahead + ' 个尚未推送到 GitHub 的提交，确认后将直接补推上线。');
        return;
      }
      if (values.push) {
        verifyCleanMain();
        console.log('检测到本地有 ' + ahead + ' 个未推送提交，正在补推至 GitHub…');
        return pushRemote();
      }
    }
    console.log('未找到投稿表格。请打开金山文档表单，在收集结果中导出 .xlsx 文件，放入以下目录后再次双击：\n' + inbox + sep + '\n也支持 CSV。旧版 .xls 请先另存为 .xlsx。');
    return noChanges();
  }
  const inputs = selectLatestInputs(inbox, allInputs);
  const originals = paths.map(path => {
    const file = join(directory, path);
    return values.dir !== undefined && !existsSync(file) ? null : readFileSync(file, 'utf8');
  });
  const content = {};
  const counts = {};
  files.forEach((key, i) => {
    const data = JSON.parse(originals[i] ?? '[]');
    if (!Array.isArray(data)) throw Error(paths[i] + ' 必须为数组');
    content[key] = data;
    counts[key] = data.length;
  });
  const rows = [];
  const syncScope = { syncedTypes: new Set(), keepSourceIds: { posts: new Set(), shortlists: new Set() } };
  let skipped = 0;
  console.log(values['dry-run'] ? '【只读预览】不会修改文件。' : '正在检查投稿…');
  for (const { name: filename, mtime } of inputs) {
    const book = await sheets(join(inbox, filename)).catch(error => { throw Error(filename + ' 读取失败，请重新导出。' + error.message); });
    for (const { sheet, data } of book) {
      const label = filename + ' / ' + sheet;
      const skip = (line, reason) => { skipped++; console.log(label + ' 第 ' + line + ' 行：' + reason); };
      console.log('检查 ' + label);
      processSheet(data, (parsed, line) => {
        rows.push({ ...parsed, location: label + ' 第 ' + line + ' 行', sourceFile: filename, fileMtime: mtime, skip: reason => skip(line, reason) });
      }, skip, warning => console.log('注意：' + warning), ({ syncedTypes, keepSourceIds }) => {
        for (const type of syncedTypes) syncScope.syncedTypes.add(type);
        for (const type of formTypes) {
          for (const id of keepSourceIds[type]) syncScope.keepSourceIds[type].add(id);
        }
      });
    }
  }
  const filesDir = join(inbox, 'files');
  const candidates = scanFiles(filesDir, rows);
  const uploads = new Map();
  const { updated, deleted, removedFiles } = importRows(content, rows, candidates, uploads, syncScope);
  const stagedFiles = new Map();
  const addedFiles = new Set();
  for (const post of content.posts) {
    for (const attachment of post.attachments || []) {
      if (!wpsAttachment.test(attachment.path)) continue;
      const path = 'public' + attachment.path;
      removedFiles.delete(path);
      const file = join(directory, path);
      const bytes = uploads.get(path);
      if (bytes && (!existsSync(file) || !readFileSync(file).equals(bytes))) stagedFiles.set(path, bytes);
      if (bytes || existsSync(file)) addedFiles.add(path);
    }
  }
  const [authors, posts, shortlists] = files.map(key => content[key].length - counts[key] + deleted[key].size);
  const cleanList = planInboxCleanup(candidates);
  const summary = [
    '新增作者 ' + authors, '补全作者 ' + updated.authors.size,
    '新增经验贴 ' + posts, ...(updated.posts.size ? ['补全经验贴 ' + updated.posts.size] : []),
    '新增入面信息 ' + shortlists, ...(updated.shortlists.size ? ['补全入面信息 ' + updated.shortlists.size] : []),
    '跳过 ' + skipped,
    '新增附件 ' + stagedFiles.size,
    ...(cleanList.size ? ['待清理重复附件 ' + cleanList.size] : []),
    ...(deleted.posts.size ? ['删除经验贴 ' + deleted.posts.size] : []),
    ...(deleted.shortlists.size ? ['删除入面信息 ' + deleted.shortlists.size] : []),
    ...(deleted.authors.size ? ['清理作者 ' + deleted.authors.size] : []),
    ...(removedFiles.size ? ['清理附件 ' + removedFiles.size] : []),
  ];
  console.log(summary.join('，') + '。');
  const repoChanged = stagedFiles.size || removedFiles.size || authors || posts || shortlists ||
    files.some(key => updated[key].size || deleted[key].size);
  if (!repoChanged && !cleanList.size && !ahead) {
    console.log('没有需要写入的内容。');
    return noChanges();
  }
  if (values['dry-run']) {
    if (cleanList.size) console.log('导入成功后将自动清理 inbox/files/ 中 ' + cleanList.size + ' 个重复下载的文件（保留每份文件的唯一正本）。');
    if (!repoChanged && ahead) console.log('没有新的表格改动，但检测到本地有 ' + ahead + ' 个尚未推送到 GitHub 的提交，确认后将直接补推上线。');
    if (!repoChanged) return;
    if (process.env.WPS_BATCH_PREVIEW === '1') console.log('请核对以上结果。确认后将公开发布，请勿在预览后改动表格。如需修改，请取消并重新双击。');
    return;
  }
  if (!repoChanged) {
    if (cleanList.size) {
      const count = cleanInboxFiles(filesDir, cleanList);
      console.log('已清理 inbox/files/ 中 ' + count + ' 个重复下载的文件（已保留唯一正本）。');
    }
    if (values.push && ahead) {
      verifyCleanMain();
      console.log('检测到本地有 ' + ahead + ' 个未推送提交，正在补推至 GitHub…');
      return pushRemote();
    }
    if (ahead) console.log('本地有 ' + ahead + ' 个未推送提交，请双击脚本或运行 npm run import -- --push 补推。');
    else console.log('线上内容无新改动，无需推送。');
    return;
  }
  if (values.push) verifyCleanMain();
  save(directory, originals, content, stagedFiles, removedFiles, values.dir !== undefined);
  console.log('导入完成，构建通过。');
  if (cleanList.size) {
    const count = cleanInboxFiles(filesDir, cleanList);
    console.log('已清理 inbox/files/ 中 ' + count + ' 个重复下载的文件（已保留唯一正本）。');
  }
  if (values.push) publish(addedFiles, removedFiles);
}

main().catch(error => { console.error('导入失败：' + error.message); process.exitCode = 1; });
