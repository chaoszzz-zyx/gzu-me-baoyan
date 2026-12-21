import { readFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import readExcel from 'read-excel-file/node';
import { universities, batches, backgroundFields, tipFields } from '../lib/catalog.ts';

const text = value => value instanceof Date ? value.toISOString().slice(0, 10)
  : String(value ?? '').replace(/\r\n?/g, '\n').trim();
export const norm = value => text(value).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const placeholder = value => /^(?:1|同上|已填|已填写|见前|见上)$/.test(norm(value));
export const emptyOrNone = value => /^(?:|无|暂无|没有|none|n\/a|-|—)$/.test(norm(value).replace(/[。.]+$/g, ''));
const background = ['grade', ...backgroundFields.map(([key]) => key)];
const optional = ['major', 'interview_level', ...tipFields.map(([key]) => key), 'college', 'note', 'cloudUrl', 'cloudName', 'cloudCode'];

const unknownRanking = value => /^(?:忘了|忘记了?|不记得了?|记不清了?|记不得了?|不知道|不清楚|未填|暂无)$/.test(norm(value).replace(/[。.~～]+$/g, ''));

function clean(row) {
  for (const key of [...background, ...optional]) {
    if (placeholder(row[key])) row[key] = '';
  }
  if (unknownRanking(row.ranking)) row.ranking = '';
}

export function normalizeYear(value) {
  const input = norm(value);
  if (!input) return NaN;

  const compact = input.match(/^(\d{4})(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])?$/);
  const years = new Set(compact ? [compact[1]] : input.match(/(?<!\d)\d{4}(?!\d)/g));
  if (years.size) {
    const [year] = years;
    return years.size === 1 && year >= 2000 && year <= 2100 ? Number(year) : NaN;
  }

  const shortYears = new Set(input.match(/(?<!\d)[0-4]\d(?=年|届|级)/g));
  const [shortYear] = shortYears;
  return shortYears.size === 1 ? 2000 + Number(shortYear) : NaN;
}

export function normalizeDegreeLevel(value) {
  const input = norm(value);
  if (!input || placeholder(input)) return '';
  if (/^(工程博士|工博|工程直博|卓工博|卓越工程师博士)$/.test(input)) return '工程博士';
  if (/^(工程硕士|工硕|卓工硕|卓越工程师硕士)$/.test(input)) return '工程硕士';
  if (/^(直博|直博生|直接攻博|本科直博)$/.test(input)) return '直博';
  if (/^(学硕|学术型?硕士)$/.test(input)) return '学硕';
  if (/^(专硕|专业型?硕士|专业学位硕士)$/.test(input)) return '专硕';
  return text(value);
}

export function normalizeGrade(value) {
  const raw = text(value);
  const input = raw.normalize('NFKC').trim();
  if (!input) return '';

  const full = input.match(/(?:^|\D)(20[1-4]\d)\s*(?:级|年)/);
  if (full) return full[1] + '级';
  const short = input.match(/(?:^|\D)([1-4]\d)\s*级/);
  if (short) return '20' + short[1] + '级';
  if (input.includes('届')) return raw;

  // 2010班–2019班 are class codes for 2020, while 2020–2049 remain years.
  const year = input.match(/(?:^|\D)(201\d(?!班)|20[2-4]\d)(?!\d)/);
  if (year) return year[1] + '级';
  if (/^\d{3}$/.test(input)) return raw;

  const code = input.match(/(?:^|\D)([1-4]\d)(?:0[1-9]|[1-9]\d)(?!\d)/)
    ?? input.match(/(?:^|\D)([1-4]\d)[-_.·—/]\d{1,2}(?!\d)/)
    ?? input.match(/(?:^|\D)([1-4]\d)[1-9](?:\s*班)?$/)
    ?? input.match(/^([1-4]\d)(?!\d)/);
  return code ? '20' + code[1] + '级' : raw;
}

export async function sheets(file) {
  if (/\.xlsx$/i.test(file)) return readExcel(file);
  const bytes = await readFile(file);
  let csv;
  try { csv = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { csv = new TextDecoder('gb18030', { fatal: true }).decode(bytes); }
  return [{ sheet: 'CSV', data: parse(csv, { bom: true, relax_column_count: true }) }];
}

// Only explicitly recognized columns may become public content.
const columns = {
  sourceId: /^填写id$|^记录id$|^提交id$/,
  status: /审核状态|是否通过|审核结果|^状态/,
  date: /提交时间|提交日期|填表时间/,
  type: /投稿类型|投稿类别|信息类型/,
  name: /昵称|显示名|^姓名|^你的姓名|^您的姓名|^作者姓名|^投稿人姓名/,
  grade: /年级|入学年份|^班级/,
  destination: /保研院校|保研去向|录取院校|最终去向|保研学校/,
  admission_level: /录取层次|保研层次|拟录取层次|最终层次|读研层次|学位类型/,
  graduate_major: /保研专业|录取专业|研究生专业/,
  major: /专业通道|专业类别|专业方向通道|^通道$|^专业$/,
  undergrad_major: /本科专业|本科所学专业/,
  ranking: /专业排名|专业名次|成绩排名|^排名/,
  research: /科研/,
  competitions: /竞赛|比赛经历/,
  honors: /荣誉|获奖情况|奖学金/,
  university: /目标高校|目标院校|目标学校|目标大学|高校名称|院校名称|学校名称|入[面营]院校|入[面营]高校|入[面营]学校|研究所名称|^高校|^院校|^学校/,
  college: /入面专业方向|入营专业方向|入面学院|入营学院|目标学院|学院或方向|学院\/方向|^学院$/,
  interview_level: /入[面营]层次|考核层次|面试层次|申请层次|报考层次|项目层次/,
  batch: /批次|推免阶段/,
  year: /年份|年度|^年$/,
  process: /考核流程|考核过程|面试流程|考核环节/,
  interview: /面试真题|真题回忆|面试问题|面试题|^真题/,
  transport: /交通/,
  hotel: /酒店|住宿/,
  entrance: /入校|进校/,
  note: /未参营|未参加|备注/,
  other_tip: /其他提示|其他补充|其它提示|暖心提示/,
  cloudName: /资料名称|文件名称/,
  cloudCode: /^(?:网盘)?提取码|^密码$/,
  cloudUrl: /网盘|资料链接|分享链接|复试资料/,
};

function column(header, hasPublicName = false) {
  const label = norm(header).replace(/^[*#\d.、()题:]+/, '').replace(/\*+$/, '');
  if (/^(提交人|序号|ip|提交者|填表人|手机号|联系方式|邮箱|答题时间)/.test(label)) return;
  if (hasPublicName && label === '昵称') return;
  if (/(?:[:：]\s*(?:文件|附件)_?\d+|上传(?:文件|附件|资料|图片)|(?:文件|附件|资料)上传|^附件(?:_?\d+)?$|^文件(?:_?\d+)?$)/.test(label)) return 'uploadFile';
  const short = label.split(/[(:]/)[0];
  const entries = Object.entries(columns);
  return entries.find(([, pattern]) => pattern.test(short))?.[0]
    ?? entries.find(([, pattern]) => pattern.test(label))?.[0];
}

const schools = universities.map(u => ({ id: u.id, terms: [u.name, u.id, ...u.aliases].map(norm).filter(Boolean) }));
function resolveSchool(value) {
  const raw = text(value);
  const q = norm(raw);
  if (!q) throw Error('缺少目标高校');
  let found = schools.filter(s => s.terms.includes(q));
  if (found.length === 1) return { id: found[0].id, suffix: '' };
  if (!found.length && q.length >= 2) {
    found = schools.filter(s => s.terms.some(term => term.includes(q)));
    if (found.length === 1) return { id: found[0].id, suffix: '' };
  }
  const pickLongest = (hits) => {
    if (!hits.length) return null;
    const maxLen = Math.max(...hits.map(h => h.term.length));
    const best = hits.filter(h => h.term.length === maxLen);
    const ids = [...new Set(best.map(h => h.id))];
    return ids.length === 1 ? { id: ids[0], term: best[0].term } : null;
  };
  const prefixHits = schools.flatMap(s => s.terms.filter(term => term.length >= 2 && q.startsWith(term)).map(term => ({ id: s.id, term })));
  const prefixMatch = pickLongest(prefixHits);
  if (prefixMatch) {
    const suffix = raw.trim().slice(prefixMatch.term.length).replace(/^[\s\-—·、,，;；:：/]+/, '').trim();
    const otherSchool = suffix && /[、,，;；|\n]/.test(raw) && schools.some(s => s.id !== prefixMatch.id && s.terms.some(t => t.length >= 2 && norm(suffix).includes(t)));
    if (otherSchool) throw Error('单元格包含多所院校，请每行仅填写一所');
    return { id: prefixMatch.id, suffix };
  }
  const innerHits = schools.flatMap(s => s.terms.filter(term => term.length >= 3 && q.includes(term)).map(term => ({ id: s.id, term })));
  const innerMatch = pickLongest(innerHits);
  if (innerMatch) return { id: innerMatch.id, suffix: '' };
  throw Error(found.length ? '高校简称匹配多所院校，请填写全称' : '目标高校未匹配到目录，请核对名称');
}

function choose(value, options, label) {
  const matches = Object.entries(options).filter(([, pattern]) => pattern.test(norm(value)));
  if (matches.length !== 1) throw Error(label + '缺失、无法识别或有多个选项');
  return matches[0][0];
}

function submissionDate(value) {
  if (/^\d{5}(?:\.\d+)?$/.test(value)) return new Date((Math.floor(Number(value)) - 25569) * 86400000).toISOString().slice(0, 10);
  const match = value.match(/^(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})/);
  if (match) {
    const iso = [match[1], match[2].padStart(2, '0'), match[3].padStart(2, '0')].join('-');
    if (Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso)) return iso;
  }
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
}

function attachments({ cloudName, cloudUrl = '', cloudCode }) {
  const link = cloudUrl.match(/https?:\/\/[^\s，。；、【】（）<>"]+/i)?.[0].split(/提取码|密码/)[0].replace(/[,;:]+$/, '');
  if (!link) return [];
  let url;
  try { url = new URL(link); } catch { throw Error('网盘链接格式错误'); }
  if (url.username || url.password) throw Error('网盘链接中不可包含登录信息');
  const code = cloudCode || cloudUrl.match(/(?:提取码|密码)\s*[:：=]?\s*([a-z0-9_-]+)/i)?.[1] || url.searchParams.get('pwd') || '';
  return [{ type: 'cloud', name: cloudName || '网盘复试资料', url: url.href, code: placeholder(code) ? '' : code }];
}

function isLegacyMajor(value) {
  const key = norm(value);
  return /机自|机械设计/.test(key) && /农机|农业机械/.test(key) && !/成型|成形|工设|工业设计/.test(key);
}

export function majorId(value) {
  return choose(value, {
    jizi: /机自|机械设计|^jizi$/,
    nongji: /农机|农业机械|^nongji$/,
    chengxing: /成型|成形|^chengxing$/,
    gongshe: /工设|工业设计|^gongshe$/,
  }, '专业通道');
}

function submissionType(value) {
  return choose(value, { posts: /经验|^post$/, shortlists: /入面|未参营|^shortlist$/ }, '投稿类型');
}

function combineCollege(inferred, direction = '') {
  const college = norm(inferred);
  const major = norm(direction);
  if (college.includes(major)) return inferred;
  if (major.includes(college)) return direction;
  return inferred + ' · ' + direction;
}

function convert(row, headers, explicit) {
  clean(row);
  const isPost = explicit ? explicit === 'posts' : Boolean(row.process || row.interview ||
    (headers.includes('process') || headers.includes('interview')) && !row.college && !row.note);
  if (!row.name) throw Error('缺少姓名或昵称（不使用系统提交人）');
  const legacyMajor = isLegacyMajor(row.major);
  const major = row.major && !legacyMajor ? majorId(row.major) : '';
  const { id: university, suffix: inferredCollege } = resolveSchool(row.university);
  const college = combineCollege(inferredCollege, row.college);
  const batch = choose(row.batch, {
    冬令营: /冬令营/, 夏令营: /夏令营/, 预推免: /预推免/, 九推: /九推|9推/, 十推: /十推|10推/,
  }, '批次');
  const year = normalizeYear(row.year);
  if (!batches.includes(batch) || !(year >= 2000 && year <= 2100)) throw Error('请填写 2000 至 2100 之间的四位年份');
  if (isPost && (!row.process || !row.interview)) throw Error('经验投稿缺少考核流程或面试真题回忆');
  const pick = fields => Object.fromEntries(fields.map(([key]) => [key, row[key] || '']));
  const author = { name: row.name, grade: normalizeGrade(row.grade), ...pick(backgroundFields) };
  author.admission_level = normalizeDegreeLevel(row.admission_level);
  const details = isPost ? {
    process: row.process, interview: row.interview, ...pick(tipFields),
    other_tip: row.other_tip || row.note || '',
    date: submissionDate(row.date || ''), attachments: attachments(row),
  } : {
    note: row.note || row.other_tip || '',
  };
  return {
    author, type: isPost ? 'posts' : 'shortlists', sourceId: row.sourceId || '',
    ...(legacyMajor ? { legacyMajor: 'jizi-nongji' } : {}),
    entry: { major, university, batch, year, interview_level: normalizeDegreeLevel(row.interview_level), college, ...details },
    uploadFiles: isPost ? [...new Set(row.uploadFiles)] : [],
  };
}

export function processSheet(data, accept, skip, warn = () => {}, onMeta = () => {}) {
  const syncedTypes = new Set();
  const keepSourceIds = { posts: new Set(), shortlists: new Set() };
  const start = data.findIndex(cells => {
    const keys = cells.map(c => column(c, false));
    return keys.includes('university') && keys.includes('batch');
  });
  if (start < 0) {
    skip(1, '未找到包含目标高校和批次的表头');
    return onMeta({ hasSourceId: false, syncedTypes, keepSourceIds });
  }
  const hasPublicName = data[start].some(c => /公开展示|显示名|作者姓名|投稿人姓名/.test(norm(c)));
  const headers = data[start].map(c => column(c, hasPublicName));
  const hasSourceId = headers.includes('sourceId');
  const sheetType = headers.includes('type') ? null
    : headers.includes('process') || headers.includes('interview') ? 'posts' : 'shortlists';
  if (hasSourceId && sheetType) syncedTypes.add(sheetType);
  if (!headers.includes('status')) warn('未检测到审核状态列，将导入全部有效行。请确认已删除未通过的投稿。');
  for (let i = start + 1; i < data.length; i++) {
    const cells = data[i];
    if (!cells.some(c => c != null && c !== '')) continue;
    const row = { uploadFiles: [] };
    let rejected = false;
    let parsed;
    try {
      let uploadUrl = '';
      headers.forEach((key, index) => {
        if (!key) return;
        const value = text(cells[index]);
        if (key === 'uploadFile') {
          for (const item of value.split('\n').map(text)) {
            if (placeholder(item) || emptyOrNone(item)) continue;
            if (/https?:\/\//i.test(item)) uploadUrl ||= item;
            else row.uploadFiles.push(item);
          }
          return;
        }
        if (key === 'status' && !/^(通过|已通过|是|1|ok|yes)$/i.test(value)) rejected = true;
        if (value && !row[key]) row[key] = value;
      });
      // A mixed sheet can revoke the last row of a type, even with no accepted rows.
      const type = row.type ? submissionType(row.type) : hasSourceId && sheetType;
      if (hasSourceId && type) syncedTypes.add(type);
      if (rejected) throw Error('审核未通过或状态为空');
      if (placeholder(row.cloudUrl) || emptyOrNone(row.cloudUrl)) row.cloudUrl = uploadUrl;
      parsed = convert(row, headers, type);
    } catch (error) {
      if (!rejected && row.sourceId) {
        for (const type of sheetType ? [sheetType] : Object.keys(keepSourceIds)) keepSourceIds[type].add(row.sourceId);
      }
      skip(i + 1, rejected ? '审核未通过或状态为空' : error.message);
      continue;
    }
    if (parsed.sourceId) {
      syncedTypes.add(parsed.type);
      keepSourceIds[parsed.type].add(parsed.sourceId);
    }
    accept(parsed, i + 1);
  }
  onMeta({ hasSourceId, syncedTypes, keepSourceIds });
}
