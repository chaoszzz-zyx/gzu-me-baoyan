import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { backgroundFields } from '../lib/catalog.ts';
import { norm, processSheet, sheets } from './wps-rows.mjs';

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

function fingerprint(item) {
  const details = 'process' in item ? [item.process, item.interview] : [item.college, item.note];
  return hash([item.authorId, item.major, item.university, item.batch, item.year, ...details.map(norm)]);
}

function importer(content) {
  const initial = new Set(content.authors.map(a => a.id));
  const updated = new Set();
  const seen = { posts: new Set(content.posts.map(fingerprint)), shortlists: new Set(content.shortlists.map(fingerprint)) };
  function add({ author, type, entry }) {
    const candidates = content.authors.filter(a => norm(a.name) === norm(author.name)
      && (!a.grade || !author.grade || grade(a.grade) === grade(author.grade))
      && (!a.undergrad_major || !author.undergrad_major || degree(a.undergrad_major) === degree(author.undergrad_major)));
    if (candidates.length > 1) return '存在多位同名作者，请补充年级和本科专业';
    let person = candidates[0];
    if (!person) {
      const id = 'author-' + hash([norm(author.name), grade(author.grade), norm(author.undergrad_major)]);
      if (content.authors.some(a => a.id === id)) return '作者编号冲突，请核对姓名和年级';
      person = { id, ...author };
      content.authors.push(person);
    } else {
      for (const key of fieldKeys) {
        if (!norm(person[key]) && author[key]) {
          person[key] = author[key];
          if (initial.has(person.id)) updated.add(person.id);
        }
      }
    }
    entry.authorId = person.id;
    const key = fingerprint(entry);
    if (seen[type].has(key)) return '已导入，跳过重复记录';
    seen[type].add(key);
    content[type].push({ id: (type === 'posts' ? 'post-' : 'shortlist-') + key, ...entry });
  }
  return { add, updated };
}

function build(cwd) {
  console.log('正在运行 npm run build 校验全部页面…');
  const options = { cwd, stdio: 'inherit', windowsHide: true };
  if (process.platform === 'win32') execFileSync('cmd.exe', ['/d', '/c', 'npm run build'], options);
  else execFileSync('npm', ['run', 'build'], options);
}

// With --dir, compile only trusted project sources, using the isolated JSON files.
// Never execute scripts from the input directory or replace live content for a test.
function isolatedBuild(directory) {
  const stage = mkdtempSync(join(root, '.wps-build-'));
  try {
    for (const path of ['app', 'components', 'lib', 'public', 'package.json', 'tsconfig.json', 'next.config.ts', 'scripts/build.mjs', 'content/site.json']) {
      cpSync(join(root, path), join(stage, path), { recursive: true });
    }
    for (const path of paths) cpSync(join(directory, path), join(stage, path));
    build(stage);
  } finally { rmSync(stage, { recursive: true, force: true, maxRetries: 3 }); }
}

function save(directory, originals, content, isolated) {
  mkdirSync(join(directory, 'content'), { recursive: true });
  const written = [];
  try {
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
    if (isolated) isolatedBuild(directory);
    else build(directory);
  } catch (error) {
    for (const { file, original } of written) {
      if (original === null) rmSync(file, { force: true });
      else writeFileSync(file, original);
    }
    throw Error('写入或构建失败，已回滚本次导入。' + error.message);
  }
}

function git(args, capture = false) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit' })?.trim();
}

function publish() {
  git(['add', '--', ...paths]);
  git(['commit', '-m', '导入已审核的 WPS 投稿', '--', ...paths]);
  try {
    git(['pull', '--rebase', 'origin', 'main']);
  } catch (error) {
    if (['rebase-merge', 'rebase-apply'].some(name => existsSync(resolve(root, git(['rev-parse', '--git-path', name], true))))) {
      git(['rebase', '--abort']);
    }
    throw Error('同步远端失败，已保留本地提交。请检查网络或处理冲突后再推送。' + error.message);
  }
  try { git(['push', 'origin', 'main']); }
  catch { throw Error('推送失败，本地提交已保留。请检查 GitHub 登录与网络后重试 git push origin main。'); }
  console.log('已推送至 GitHub，请在 Actions 查看上线进度。');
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
  const inputs = (existsSync(inbox) ? readdirSync(inbox, { withFileTypes: true }) : [])
    .filter(item => item.isFile() && !item.name.startsWith('~$') && /\.(xlsx|csv)$/i.test(item.name))
    .map(item => item.name).sort();
  if (!inputs.length) {
    console.log('未找到投稿表格。请打开金山文档表单，在收集结果中导出 .xlsx 文件，放入以下目录后再次双击：\n' + inbox + sep + '\n也支持 CSV。旧版 .xls 请先另存为 .xlsx。');
    return noChanges();
  }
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
  const { add, updated } = importer(content);
  let skipped = 0;
  console.log(values['dry-run'] ? '【只读预览】不会修改文件。' : '正在检查投稿…');
  for (const filename of inputs) {
    const book = await sheets(join(inbox, filename)).catch(error => { throw Error(filename + ' 读取失败，请重新导出。' + error.message); });
    for (const { sheet, data } of book) {
      const label = filename + ' / ' + sheet;
      const skip = (line, reason) => { skipped++; console.log(label + ' 第 ' + line + ' 行：' + reason); };
      console.log('检查 ' + label);
      processSheet(data, (parsed, line) => {
        const reason = add(parsed);
        if (reason) skip(line, reason);
      }, skip, warning => console.log('注意：' + warning));
    }
  }
  const [authors, posts, shortlists] = files.map(key => content[key].length - counts[key]);
  console.log('新增作者 ' + authors + '，补全作者 ' + updated.size + '，新增经验贴 ' + posts + '，新增入面信息 ' + shortlists + '，跳过 ' + skipped + '。');
  if (!authors && !updated.size && !posts && !shortlists) {
    console.log('没有需要写入的内容。');
    return noChanges();
  }
  if (values['dry-run']) {
    if (process.env.WPS_BATCH_PREVIEW === '1') console.log('请核对以上结果。确认后将公开发布，请勿在预览后改动表格。如需修改，请取消并重新双击。');
    return;
  }
  if (values.push) {
    if (git(['branch', '--show-current'], true) !== 'main' || git(['status', '--porcelain', '--untracked-files=no'], true)) {
      throw Error('请先切换到 main 分支并处理已有改动，再重新导入。');
    }
    git(['remote', 'get-url', 'origin'], true);
  }
  save(directory, originals, content, values.dir !== undefined);
  console.log('导入完成，构建通过。');
  if (values.push) publish();
}

main().catch(error => { console.error('导入失败：' + error.message); process.exitCode = 1; });
