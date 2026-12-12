import { statSync } from 'node:fs';
import { join } from 'node:path';
import rawAuthors from '@/content/authors.json';
import rawPosts from '@/content/posts.json';
import rawShortlists from '@/content/shortlists.json';
import rawSite from '@/content/site.json';
import { backgroundFields, batches, findMajor, findUniversity, tipFields } from './catalog';
import { avatars, type Attachment, type FeedPost, type Person, type ShortlistEntry, type SiteConfig } from './models';

type Row = Record<string, unknown>;
const invalid = (where: string, message: string): never => { throw new Error('content/' + where + ' · ' + message); };

function object(value: unknown, where: string): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid(where, '需要 JSON 对象');
  return value as Row;
}

function field(row: Row, key: string, where: string, required = true) {
  const value = row[key];
  if (!required && value === undefined) return '';
  if (typeof value !== 'string' || (required && !value.trim())) return invalid(where, key + ' 需要文本');
  return value.trim();
}

function readList<T>(file: string, input: unknown, parse: (row: Row, where: string, id: string) => T) {
  if (!Array.isArray(input)) return invalid(file, '需要 JSON 数组');
  const ids = new Set<string>();
  return input.map((value, index) => {
    const path = file + ' 第 ' + (index + 1) + ' 条';
    const row = object(value, path);
    const id = field(row, 'id', path);
    const where = file + ' (' + id + ')';
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || ids.has(id)) return invalid(where, 'id 重复或含非法字符');
    ids.add(id);
    return parse(row, where, id);
  });
}

function localFile(path: string, where: string) {
  if (!/^\/(?:images|files)\//.test(path) || /[\\?#%\u0000-\u001f]/.test(path) ||
    path.slice(1).split('/').some((part) => !part || part === '.' || part === '..')) {
    return invalid(where, '静态图片和文件应位于 /images/ 或 /files/');
  }
  const file = statSync(join(process.cwd(), 'public', path.slice(1)), { throwIfNoEntry: false });
  if (!file?.isFile() || !file.size) return invalid(where, '找不到资源 ' + path);
  return file.size;
}

function webLink(value: string, where: string) {
  if (value) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch { /* Report the content location below. */ }
    return invalid(where, '需要完整的 http:// 或 https:// 链接');
  }
  return '';
}

function readSite(): SiteConfig {
  const where = 'site.json';
  const row = object(rawSite, where);
  const repositoryUrl = webLink(field(row, 'repositoryUrl', where, false), where).replace(/\/$/, '');
  const contactEmail = field(row, 'contactEmail', where, false);
  if (repositoryUrl && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repositoryUrl)) return invalid(where, 'repositoryUrl 需要 GitHub 仓库主页地址');
  if (contactEmail && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(contactEmail)) return invalid(where, 'contactEmail 格式无效');
  if (typeof row.donateEnabled !== 'boolean') return invalid(where, 'donateEnabled 需要 true 或 false');
  return {
    repositoryUrl, contactEmail, donateEnabled: row.donateEnabled,
    experienceFormUrl: webLink(field(row, 'experienceFormUrl', where, false), where),
    shortlistFormUrl: webLink(field(row, 'shortlistFormUrl', where, false), where),
  };
}

export const site = readSite();

const authors = readList<Person>('authors.json', rawAuthors, (row, where, id) => {
  const avatar = avatars.find((value) => value === row.avatar) ?? 'teal';
  const identity = field(row, 'identity', where, false);
  if (identity !== '' && identity !== 'admitted' && identity !== 'preparing') return invalid(where, 'identity 需要 admitted、preparing 或空字符串');
  const photo = field(row, 'photo', where, false);
  if (photo) localFile(photo, where);
  return {
    id, avatar, identity, photo: photo || undefined, name: field(row, 'name', where), grade: field(row, 'grade', where, false),
    ...Object.fromEntries(backgroundFields.map(([key]) => [key, field(row, key, where, false)])) as Pick<Person, (typeof backgroundFields)[number][0]>,
  };
});
const authorsById = new Map(authors.map((author) => [author.id, author]));

function entry(row: Row, where: string, id: string) {
  const authorId = field(row, 'authorId', where);
  const author = authorsById.get(authorId);
  const major = field(row, 'major', where);
  const university = field(row, 'university', where);
  const batch = batches.find((value) => value === row.batch);
  const year = row.year;
  if (!author || !findMajor(major) || !findUniversity(university) || !batch ||
    typeof year !== 'number' || !Number.isInteger(year) || year < 2000 || year > 2100) {
    return invalid(where, '请核对作者 ID、专业通道、高校、批次和年份');
  }
  return { id, authorId, author, major, university, batch, year };
}

function readAttachment(value: unknown, where: string): Attachment {
  const row = object(value, where);
  const name = field(row, 'name', where);
  const type = row.type;
  if (type === 'cloud') return { type, name, url: webLink(field(row, 'url', where), where), code: field(row, 'code', where, false) };
  if (type !== 'file' && type !== 'image') return invalid(where, '附件 type 需要 file、image 或 cloud');
  const path = field(row, 'path', where);
  return { type, name, path, size: localFile(path, where) };
}

export const posts = readList<FeedPost>('posts.json', rawPosts, (row, where, id) => {
  const date = field(row, 'date', where);
  const parsed = new Date(date);
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) {
    return invalid(where, 'date 需要有效的 YYYY-MM-DD 日期');
  }
  const attachments = row.attachments ?? [];
  if (!Array.isArray(attachments)) return invalid(where, 'attachments 需要 JSON 数组');
  return {
    ...entry(row, where, id), date, process: field(row, 'process', where), interview: field(row, 'interview', where),
    ...Object.fromEntries(tipFields.map(([key]) => [key, field(row, key, where, false)])) as Pick<FeedPost, (typeof tipFields)[number][0]>,
    attachments: attachments.map((item) => readAttachment(item, where)),
  };
}).sort((a, b) => b.date.localeCompare(a.date));

export const shortlists = readList<ShortlistEntry>('shortlists.json', rawShortlists, (row, where, id) => ({
  ...entry(row, where, id), college: field(row, 'college', where, false), note: field(row, 'note', where, false),
})).sort((a, b) => b.year - a.year);

export function countPosts(major?: string) {
  const counts: Record<string, number> = {};
  for (const post of posts) {
    if (major && post.major !== major) continue;
    const key = major ? post.university : post.major;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function countShortlistedPeople(major: string) {
  const people = new Map<string, Set<string>>();
  for (const record of shortlists) {
    if (record.major !== major) continue;
    const ids = people.get(record.university) ?? new Set<string>();
    ids.add(record.authorId);
    people.set(record.university, ids);
  }
  return Object.fromEntries([...people].map(([id, ids]) => [id, ids.size]));
}
