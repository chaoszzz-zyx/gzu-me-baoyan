import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { normalizeDegreeLevel, normalizeGrade, normalizeYear, processSheet } from './wps-rows.mjs';

const validYears = [
  ...[2025, '2025年推免', '2025.9', '2025.09', '2025/09/15', '2025-09-15', '2025年9月',
    '2025保研', '202509', '20250915', '2025.9-2025.10', '25年', '25年推免', '25年-25届',
    '推免２０２５', '2025级', '2025年（26届）'].map(input => [input, 2025]),
  ['26届', 2026], ['00级', 2000], ['49年', 2049], ['20000101', 2000], ['21001231', 2100],
];
const invalidYears = ['', '暂无', '1999', '2101', '2024-2025', '2025/2026年', '25', '25年-26年',
  '2025123456', '202500', '202513', '20250900', '20250932', '19991231', '50届', '1999年（25届）'];

test('年份识别自然写法、紧凑日期和带标记的两位年份，拒绝越界或歧义输入', () => {
  for (const [input, year] of validYears) assert.equal(normalizeYear(input), year, String(input));
  for (const input of invalidYears) assert.equal(normalizeYear(input), NaN, input);
});

test('导入时写入数字年份并逐行报告无效年份', () => {
  const inputs = [...validYears.map(([input]) => input), ...invalidYears];
  const rows = inputs.map(input => ['小林', '浙大', '夏令营', input]);
  const accepted = [];
  const skipped = [];
  processSheet([['昵称', '目标高校', '批次', '年份'], ...rows],
    row => accepted.push(row.entry.year), (line, reason) => skipped.push([line, reason]));
  assert.deepEqual(accepted, validYears.map(([, year]) => year));
  assert.deepEqual(skipped, invalidYears.map((_, i) => [validYears.length + i + 2, '请填写 2000 至 2100 之间的四位年份']));
});

test('年级识别入学年份、专业班号和简写，明确年级优先于毕业届别', () => {
  const cases = {
    '2020级': ['机自2001', '机自2001班', '2001班', '2009', '机自2010班', '2019班'],
    '2022级': [
      '机自2201', '机自2201班', '机自 2201', '机自２２０１', '2201', '2201班', 2201,
      '22级', '机自22级', '22机自1班', '22机自01', '机自22-1', '机自22-01班', '22-01',
      '机自22_1', '机自22·1', '机自22—1', '机自22/1', '机自221', '机自221班', '221班',
      '22', '2022', 2022, '2022级', '2022级（2026届）', '22级（26届）', '机自2022级',
      '机自2022', '2022机自1班', '2022班', '23级 2022级',
    ],
    '2023级': ['成型2302', '成型2302班', '新能源与智能汽车2301', '23级机自1班',
      '23成型2班', '机自23.2', '2023年入学', '2023年', '2023机自1班', '机自2201 23级'],
    '2010级': ['机自2010', '2010级'],
    '2049级': ['2049班'],
    '': ['', '  ', null, undefined],
  };
  for (const [expected, inputs] of Object.entries(cases)) {
    for (const input of inputs) assert.equal(normalizeGrade(input), expected, String(input));
  }
});

test('保留毕业届别、非数字年级、裸三位数和无法识别的原文', () => {
  for (const input of ['四年级', '大四', '研一', '已毕业', '2026届', '26届', '２０２６届',
    '机自2201（2026届）', '221', '2200', '123456', '机自22010', '机自22-003', 'Ａ班']) {
    assert.equal(normalizeGrade(' ' + input + ' '), input);
  }
});

test('年级和班级表头均清除占位符并解析班号', () => {
  for (const header of ['年级', '入学年份', '班级', '班级/年级']) {
    const grades = [];
    const rows = ['机自2201', '1', '同上', '已填'].map(value => ['小林', value, '浙大', '夏令营', 2025]);
    processSheet([['昵称', header, '目标高校', '批次', '年份'], ...rows],
      row => grades.push(row.author.grade), (_, reason) => assert.fail(reason));
    assert.deepEqual(grades, ['2022级', '', '', ''], header);
  }
});

test('双一流分组支持深圳大学和南方科技大学的全称及简称', () => {
  const schools = [];
  const rows = ['深圳大学', '深大', '南方科技大学', '南科大'].map(name => ['小林', name, '夏令营', 2026]);
  processSheet([['昵称', '目标高校', '批次', '年份'], ...rows],
    row => schools.push(row.entry.university), (_, reason) => assert.fail(reason));
  assert.deepEqual(schools, ['szu', 'szu', 'sustech', 'sustech']);
});

// Construct a real OOXML workbook. Text uses shared strings except the nickname
// (inlineStr). The submission timestamp is a numeric cell with a date style.
function workbook(rows) {
  const ns = 'http://schemas.openxmlformats.org/';
  const main = ns + 'spreadsheetml/2006/main';
  const rel = ns + 'officeDocument/2006/relationships';
  const relationships = items => '<Relationships xmlns="' + ns + 'package/2006/relationships">' +
    items.map(([type, path], i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + rel + '/' + type + '" Target="' + path + '"/>').join('') + '</Relationships>';
  const strings = [];
  const xml = rows.map((row, i) => '<row r="' + (i + 1) + '">' + row.map((value, j) => {
    const cell = '<c r="' + String.fromCharCode(65 + j) + (i + 1) + '"';
    if (typeof value === 'number') return cell + (rows[0][j] === '提交时间' ? ' s="1"' : '') + '><v>' + value + '</v></c>';
    if (j === 3) return cell + ' t="inlineStr"><is><t>' + value + '</t></is></c>';
    return cell + ' t="s"><v>' + (strings.push(value) - 1) + '</v></c>';
  }).join('') + '</row>').join('');
  const types = { 'workbook.xml': 'sheet.main', 'worksheets/sheet1.xml': 'worksheet', 'sharedStrings.xml': 'sharedStrings', 'styles.xml': 'styles' };
  return zipSync({
    '[Content_Types].xml': strToU8('<Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      Object.entries(types).map(([file, type]) => '<Override PartName="/xl/' + file + '" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.' + type + '+xml"/>').join('') + '</Types>'),
    '_rels/.rels': strToU8(relationships([['officeDocument', 'xl/workbook.xml']])),
    'xl/_rels/workbook.xml.rels': strToU8(relationships([['worksheet', 'worksheets/sheet1.xml'], ['styles', 'styles.xml'], ['sharedStrings', 'sharedStrings.xml']])),
    'xl/workbook.xml': strToU8('<workbook xmlns="' + main + '" xmlns:r="' + rel + '"><sheets><sheet name="合并投稿" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/styles.xml': strToU8('<styleSheet xmlns="' + main + '"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>'),
    'xl/sharedStrings.xml': strToU8('<sst xmlns="' + main + '">' + strings.map(v => '<si><t>' + v + '</t></si>').join('') + '</sst>'),
    'xl/worksheets/sheet1.xml': strToU8('<worksheet xmlns="' + main + '"><sheetData>' + xml + '</sheetData></worksheet>'),
  });
}

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'wps-import-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const inbox = join(root, 'inbox');
  const content = join(root, 'content');
  mkdirSync(inbox);
  mkdirSync(content);
  const names = ['authors', 'posts', 'shortlists'];
  const snapshot = () => names.map(name => readFileSync(join(content, name + '.json'), 'utf8'));
  const run = (args = [], success = true) => {
    const result = spawnSync(process.execPath, [resolve(import.meta.dirname, 'import-wps.mjs'), '--dir', root, ...args], {
      encoding: 'utf8', windowsHide: true, env: { ...process.env, EMAIL_TEST_MODE: '1', NEXT_TELEMETRY_DISABLED: '1' },
    });
    const log = result.stdout + result.stderr;
    assert.equal(result.status, success ? 0 : 1, log);
    return log;
  };
  for (const name of names) writeFileSync(join(content, name + '.json'), '[\r\n]\r\n');
  return { inbox, content, run, snapshot, published: join(root, 'public/files') };
}

test('专业通道区分机自和农机，旧通道留待合并作者资料后处理', () => {
  const inputs = ['农机', '农业机械化及其自动化', 'nongji', '机自', '机械设计', 'jizi', '机自含农机', '机自（含农机）'];
  const parsed = [];
  processSheet([['昵称', '本科专业通道', '目标高校', '批次', '年份'],
    ...inputs.map(value => ['小林', value, '浙大', '夏令营', 2026])],
    row => parsed.push(row), (_, reason) => assert.fail(reason));
  assert.deepEqual(parsed.map(row => row.entry.major), ['nongji', 'nongji', 'nongji', 'jizi', 'jizi', 'jizi', '', '']);
  assert.deepEqual(parsed.filter(row => row.legacyMajor).map(row => row.legacyMajor), ['jizi-nongji', 'jizi-nongji']);
});

test('旧通道按合并后的本科专业分流，按填写ID原地更新两类投稿', t => {
  const { inbox, content, run, snapshot } = sandbox(t);
  const degree = '农业机械化及其自动化';
  writeFileSync(join(content, 'authors.json'), JSON.stringify([
    { id: 'lin', name: '小林', grade: '2022级', undergrad_major: degree },
  ]));
  const entry = { authorId: 'lin', major: 'jizi', batch: '夏令营', year: 2026 };
  writeFileSync(join(content, 'posts.json'), JSON.stringify([{
    ...entry, id: 'old-p', sourceId: 'p1', university: 'zju', process: '面试', interview: '原理', date: '2026-01-01', attachments: [],
  }]));
  writeFileSync(join(content, 'shortlists.json'), JSON.stringify([
    { ...entry, id: 'old-s', sourceId: 's1', university: 'hust' },
  ]));
  writeFileSync(join(inbox, 'tracks.xlsx'), workbook([
    ['填写ID', '投稿类型', '昵称', '年级', '本科专业', '本科专业通道', '目标高校', '批次', '年份', '考核流程', '面试真题回忆'],
    ['p1', '经验', '小林', 2022, degree, '机自（含农机）', '浙大', '夏令营', 2026, '面试', '原理'],
    ['s1', '入面', '小林', 2022, '1', '机自含农机', '华科', '夏令营', 2026],
    ['s2', '入面', '小周', 2022, '智能制造', '1', '浙大', '夏令营', 2026],
    ['s3', '入面', '小周', 2022, '智能制造', '机自含农机', '华科', '夏令营', 2026],
    ['s4', '入面', '小吴', 2022, '新能源与智能汽车', '机自（含农机）', '浙大', '夏令营', 2026],
    ['s5', '入面', '小吴', 2022, '1', '工设', '华科', '夏令营', 2026],
    ['s6', '入面', '小吴', 2022, '1', '', '上交', '夏令营', 2026],
  ]));
  assert.match(run(), /无法从本科专业推断专业通道/);
  const [authors, posts, shortlists] = snapshot().map(value => JSON.parse(value));
  assert.equal(authors.length, 3);
  const records = [...posts, ...shortlists];
  assert.equal(records.length, 6);
  assert.deepEqual(records.filter(item => item.authorId === 'lin').map(item => [item.id, item.sourceId, item.major]),
    [['old-p', 'p1', 'nongji'], ['old-s', 's1', 'nongji']]);
  assert.deepEqual(Object.fromEntries(shortlists.map(item => [item.sourceId, item.major])),
    { s1: 'nongji', s2: 'jizi', s3: 'jizi', s4: 'jizi', s5: 'gongshe' });
});

const uploadHeaders = ['填写ID', '专业通道', '目标高校', '昵称', '批次', '年份', '考核流程', '面试真题回忆',
  ...Array.from({ length: 10 }, (_, i) => '可以用上的复试资料:文件_' + (i + 1))];
const submission = ['id123', '机自', '浙大', '小周', '夏令营', 2026, '流程', '真题'];

const collegeHeaders = ['填写ID', '专业通道', '入面学校和学院', '昵称', '批次', '年份', '考核流程', '面试真题回忆', '入面专业方向'];

test('经验贴合并学院与专业方向，按规范化文本双向去重', () => {
  for (const [suffix, direction, expected] of [
    ['仪器科学与工程学院', '085400电子信息', '仪器科学与工程学院 · 085400电子信息'],
    ['机械工程学院', '机械工程学院', '机械工程学院'],
    ['机械工程学院', '机械 工程学院085500机械', '机械 工程学院085500机械'],
    ['机械工程学院085500机械', '０８５５００机械', '机械工程学院085500机械'],
    ['', '航天学院', '航天学院'],
    ['机械工程学院', '', '机械工程学院'],
    ['', '', ''],
  ]) {
    const rows = [];
    processSheet([collegeHeaders, [...submission.with(2, '浙江大学' + suffix), direction]],
      row => rows.push(row), (_, reason) => assert.fail(reason));
    assert.deepEqual(rows.map(({ type, entry }) => [type, entry.university, entry.college]), [['posts', 'zju', expected]]);
  }
});

test('按填写ID原位补全旧经验贴的面试方向，完整构建后重复导入无变化', t => {
  const { inbox, content, run, snapshot } = sandbox(t);
  const post = {
    id: 'legacy', sourceId: submission[0], authorId: 'zhou', major: 'jizi', university: 'zju',
    batch: '夏令营', year: 2026, date: '2026-06-01', process: '流程', interview: '真题',
  };
  writeFileSync(join(content, 'authors.json'), JSON.stringify([{ id: 'zhou', name: '小周' }]));
  writeFileSync(join(content, 'posts.json'), JSON.stringify([post]));
  const file = join(inbox, '保研经验投稿.xlsx');
  writeFileSync(file, workbook([collegeHeaders, [...submission, '']]));
  assert.doesNotMatch(run(['--dry-run']), /补全经验贴/);
  writeFileSync(file, workbook([collegeHeaders, [...submission.with(2, '浙江大学机械工程学院'), '085500机械']]));
  const log = run();
  assert.match(log, /新增经验贴 0，补全经验贴 1/);
  assert.match(log, /构建通过/);
  assert.deepEqual(JSON.parse(snapshot()[1]), [{ ...post, college: '机械工程学院 · 085500机械' }]);
  assert.doesNotMatch(run(['--dry-run']), /补全经验贴/);
});

test('混合表按投稿类型同步，审核拒绝优先，其他错误保护两类填写ID', () => {
  const metadata = [];
  const inspect = data => processSheet(data, () => {}, () => {}, undefined, meta => metadata.push(meta));
  inspect([['审核状态', '投稿类型', ...uploadHeaders],
    ['待审', '入面', 's1'], ['通过', '经验', ...submission],
    ['通过', '错误类型', 'bad'], ['通过', '经验', 'missing'],
  ]);
  inspect([uploadHeaders]);
  inspect([uploadHeaders.slice(1), submission.slice(1)]);
  inspect([['填写ID', '无效表头']]);
  assert.deepEqual(metadata[0].syncedTypes, new Set(['posts', 'shortlists']));
  assert.deepEqual(metadata[0].keepSourceIds, {
    posts: new Set(['id123', 'bad', 'missing']), shortlists: new Set(['bad', 'missing']),
  });
  assert.deepEqual(metadata[1].syncedTypes, new Set(['posts']));
  for (const meta of metadata.slice(2)) {
    assert.equal(meta.hasSourceId, false);
    assert.equal(meta.syncedTypes.size, 0);
  }
});

test('只同步经验表，预览只读，删除孤立作者和附件，保留共享附件、手工文件和入面记录', t => {
  const { inbox, content, published, run, snapshot } = sandbox(t);
  const postsFile = join(inbox, '保研经验投稿.xlsx');
  const shortlistFile = join(inbox, '入面信息投稿.xlsx');
  const survivor = ['p2', '机自', '华科', '小张', ...submission.slice(4), '共享.pdf'];
  mkdirSync(join(inbox, 'files'));
  writeFileSync(join(inbox, 'files/独有.pdf'), 'unique');
  writeFileSync(join(inbox, 'files/共享.pdf'), 'shared');
  writeFileSync(postsFile, workbook([uploadHeaders, [...submission, '独有.pdf', '共享.pdf'], survivor]));
  writeFileSync(shortlistFile, workbook([uploadHeaders.slice(0, 6), ['s1', '工设', '浙大', '小林', '九推', 2026]]));
  assert.match(run(), /构建通过/);
  const [authors, posts, shortlists] = snapshot().map(value => JSON.parse(value));
  assert.deepEqual([authors.length, posts.length, shortlists.length], [3, 2, 1]);
  const [unique, shared] = posts[0].attachments.map(a => join(published, a.path.slice('/files/'.length)));
  const manual = 'zju-interview-guide.pdf';
  writeFileSync(join(published, manual), 'manual');
  posts[0].attachments.push({ type: 'file', name: manual, path: '/files/' + manual });
  writeFileSync(join(content, 'posts.json'), JSON.stringify(posts));
  rmSync(shortlistFile);
  writeFileSync(postsFile, workbook([uploadHeaders, survivor]));
  const before = snapshot();
  const preview = run(['--dry-run']);
  assert.match(preview, /删除经验贴：浙江大学 · 小周 · 2026 夏令营（填写ID：id123）/);
  assert.match(preview, /清理无引用作者：小周/);
  assert.match(preview, /新增经验贴 0.*删除经验贴 1，清理作者 1，清理附件 1/);
  assert.doesNotMatch(preview, /没有需要写入|删除入面信息/);
  assert.deepEqual(snapshot(), before);
  assert.equal(readFileSync(unique, 'utf8'), 'unique');

  // A broken reference on the untouched form must fail the build after file removal.
  const shortlistPath = join(content, 'shortlists.json');
  writeFileSync(shortlistPath, JSON.stringify([{ ...shortlists[0], authorId: 'missing' }]));
  const invalid = snapshot();
  assert.match(run([], false), /已回滚/);
  assert.deepEqual(snapshot(), invalid);
  assert.equal(readFileSync(unique, 'utf8'), 'unique');
  writeFileSync(shortlistPath, before[2]);

  assert.match(run(), /构建通过/);
  const after = snapshot();
  assert.deepEqual(after.map(value => JSON.parse(value)), [
    authors.filter(a => a.id !== posts[0].authorId), [posts[1]], shortlists,
  ]);
  assert.ok(!existsSync(unique));
  assert.equal(readFileSync(shared, 'utf8'), 'shared');
  assert.equal(readFileSync(join(published, manual), 'utf8'), 'manual');
  assert.match(run(), /没有需要写入/);
  assert.deepEqual(snapshot(), after);
});

test('撤销入面审核仅删除对应记录，保留同作者同填写ID的经验贴', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const postFile = join(inbox, '保研经验投稿.xlsx');
  const submit = status => writeFileSync(join(inbox, '入面信息投稿.xlsx'), workbook([
    ['审核状态', ...uploadHeaders.slice(0, 6)], [status, ...submission.slice(0, 6)],
  ]));
  writeFileSync(postFile, workbook([uploadHeaders, submission]));
  submit('通过');
  run();
  const before = snapshot();
  assert.equal(JSON.parse(before[2]).length, 1);
  rmSync(postFile);
  submit('未通过');
  const log = run();
  assert.match(log, /删除入面信息：浙江大学 · 小周/);
  assert.match(log, /删除入面信息 1/);
  assert.deepEqual(snapshot().slice(0, 2), before.slice(0, 2));
  assert.deepEqual(JSON.parse(snapshot()[2]), []);
});

test('高校拼写错误、无填写ID的表格和手工记录均不会导致误删', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const path = join(inbox, '保研经验投稿.xlsx');
  const legacy = ['机自', '华科', '小林', ...submission.slice(4)];
  writeFileSync(path, workbook([uploadHeaders, submission, ['', ...legacy]]));
  run();
  const before = snapshot();
  const [post, manual] = JSON.parse(before[1]);
  assert.equal(post.sourceId, 'id123');
  assert.equal(manual.sourceId, undefined);
  writeFileSync(path, workbook([uploadHeaders, submission.with(2, '不存在的大学')]));
  const typo = run();
  assert.match(typo, /目标高校未匹配/);
  assert.match(typo, /没有需要写入/);
  writeFileSync(path, workbook([uploadHeaders.slice(1), legacy]));
  assert.match(run(), /没有需要写入/);
  assert.deepEqual(snapshot(), before);
  writeFileSync(path, workbook([uploadHeaders]));
  assert.match(run(), /删除经验贴 1/);
  assert.deepEqual(JSON.parse(snapshot()[1]), [manual]);
});

test('十列上传文件按顺序去重，网盘列优先，入面信息忽略附件', () => {
  const names = Array.from({ length: 10 }, (_, i) => i + '.pdf');
  const rows = [];
  processSheet([
    [...uploadHeaders, '网盘资料链接', '文件名称', '提取码'],
    [...submission, ...names.slice(0, 9), '9.pdf\n 0.pdf\n同上\n暂无\n地图.png\nhttps://example.com/a',
      'https://example.com/b', '资料', '1234'],
    [...submission, 'https://example.com/c 提取码：abc', '无', '1'],
    [...submission.slice(0, 6), '', '', '跳过.pdf'],
  ].map((row, i) => [...row, ...Array(21 - row.length).fill(''), i === 0 ? '投稿类型' : i === 3 ? '入面' : '经验']),
  row => rows.push(row), (_, reason) => assert.fail(reason));
  assert.deepEqual(rows[0].uploadFiles, [...names, '地图.png']);
  assert.deepEqual(rows[0].entry.attachments, [{ type: 'cloud', name: '资料', url: 'https://example.com/b', code: '1234' }]);
  assert.deepEqual(rows[1].uploadFiles, []);
  assert.equal(rows[1].entry.attachments[0].code, 'abc');
  assert.deepEqual(rows[2].uploadFiles, []);
});

test('附件预览、嵌套目录与批量压缩包、补全、替换和构建失败回滚', t => {
  const { inbox, content, run, snapshot, published } = sandbox(t);
  const dir = join(inbox, 'files');
  const put = (name, bytes) => writeFileSync(join(dir, name), bytes);
  const url = (bytes, ext) => '/files/wps-' + createHash('sha256').update(bytes).digest('hex').slice(0, 16) + ext;
  mkdirSync(join(dir, '下载'), { recursive: true });
  put('下载/4_地图.PNG', 'png');
  put('批量.zip', zipSync({ '资料/浙大机械.pdf': strToU8('pdf'), '__MACOSX/浙大机械.pdf': strToU8('ignore') }));
  const originalZip = zipSync({ '缺失.docx': strToU8('private') });
  put('原件.zip', originalZip);
  put('超限.pdf', Buffer.alloc(20 * 1024 * 1024 + 1));
  put('空.txt', '');
  put('程序.exe', 'unsafe');
  put('网页.html', 'unsafe');
  writeFileSync(join(inbox, '投稿.xlsx'), workbook([
    [...uploadHeaders, '复试资料', '资料名称'],
    [...submission, '浙大机械.pdf', '地图.png', '缺失.docx', '原件.zip', '超限.pdf', '空.txt',
      '程序.exe', '网页.html', '', '', 'https://example.com/link', '云盘'],
  ]));
  const before = snapshot();
  const preview = run(['--dry-run']);
  assert.match(preview, /第 2 行附件「缺失.docx」尚未放入 inbox\/files\//);
  assert.match(preview, /新增附件 3/);
  assert.match(preview, /超过 20 MB/);
  assert.match(preview, /空.txt」为空/);
  for (const ext of ['exe', 'html']) assert.ok(preview.includes('不支持的附件类型：.' + ext));
  assert.deepEqual(snapshot(), before);
  assert.ok(!existsSync(published));
  assert.match(run(), /构建通过/);
  assert.ok(existsSync(join(dir, '原件.zip')));
  assert.ok(existsSync(join(dir, '批量.zip')));
  const after = snapshot();
  const [post] = JSON.parse(after[1]);
  assert.deepEqual(post.attachments, [
    { type: 'file', name: '浙大机械.pdf', path: url('pdf', '.pdf') },
    { type: 'image', name: '地图.png', path: url('png', '.png') },
    { type: 'file', name: '原件.zip', path: url(originalZip, '.zip') },
    { type: 'cloud', name: '云盘', url: 'https://example.com/link', code: '' },
  ]);
  const saved = attachment => readFileSync(join(published, attachment.path.slice('/files/'.length)));
  assert.equal(saved(post.attachments[0]).toString(), 'pdf');
  assert.equal(saved(post.attachments[1]).toString(), 'png');
  assert.equal(readdirSync(published).length, 3);
  assert.match(run(), /没有需要写入/);
  rmSync(dir, { recursive: true });
  const missing = run(['--dry-run']);
  assert.match(missing, /附件「缺失.docx」尚未放入/);
  assert.doesNotMatch(missing, /附件「(?:浙大机械.pdf|地图.png|原件.zip)」尚未放入/);
  assert.match(run(), /没有需要写入/);
  assert.deepEqual(snapshot(), after);
  mkdirSync(dir);
  put('缺失.docx', 'docx');
  put('浙大机械.pdf', 'corrected');
  assert.match(run(), /补全经验贴 1/);
  const posts = JSON.parse(snapshot()[1]);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].id, post.id);
  assert.deepEqual(posts[0].attachments, [
    { ...post.attachments[0], path: url('corrected', '.pdf') }, ...post.attachments.slice(1, 3),
    { type: 'file', name: '缺失.docx', path: url('docx', '.docx') }, post.attachments[3],
  ]);
  const existing = readdirSync(published);
  writeFileSync(join(content, 'authors.json'), '[{"id":"invalid id","name":"无效"}]');
  put('地图.png', 'other');
  const invalid = snapshot();
  assert.match(run([], false), /已回滚/);
  assert.deepEqual(snapshot(), invalid);
  assert.deepEqual(readdirSync(published), existing);
  assert.equal(saved(post.attachments[1]).toString(), 'png');
});

test('同名文件按填写ID、姓名和内容消歧，精确匹配优先于前缀', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const dir = join(inbox, 'files');
  for (const folder of ['id123', '小周', '其他']) {
    mkdirSync(join(dir, folder), { recursive: true });
    for (const name of ['编号', '姓名', '相同']) {
      if (name === '姓名' && folder === 'id123') continue;
      writeFileSync(join(dir, folder, name + '.pdf'), name === '相同' ? 'same' : folder + name);
    }
  }
  writeFileSync(join(dir, '其他', '1-歧义.pdf'), 'one');
  writeFileSync(join(dir, '其他', '2-歧义.pdf'), 'two');
  for (const name of ['1-歧义.pdf', '2-歧义.pdf']) utimesSync(join(dir, '其他', name), 100, 100);
  writeFileSync(join(dir, '4_编号.pdf'), 'prefix');
  writeFileSync(join(dir, '损坏.zip'), 'bad');
  writeFileSync(join(inbox, '投稿.xlsx'), workbook([uploadHeaders, [...submission, '编号.pdf', '姓名.pdf', '相同.pdf', '歧义.pdf']]));
  const log = run();
  assert.match(log, /匹配到多个同名文件/);
  assert.match(log, /无法读取压缩包/);
  const [post] = JSON.parse(snapshot()[1]);
  assert.deepEqual(post.attachments.map(a => readFileSync(join(inbox, '../public', a.path), 'utf8')), ['id123编号', '小周姓名', 'same']);
});

test('跨表班号与年级简写归入已有作者，新作者保存标准年级', t => {
  const { inbox, content, run, snapshot } = sandbox(t);
  writeFileSync(join(content, 'authors.json'), JSON.stringify([{ id: 'existing', name: '小林', grade: '2022级' }]));
  const headers = ['昵称', '年级', '专业通道', '目标高校', '批次', '年份'];
  writeFileSync(join(inbox, 'a.xlsx'), workbook([
    headers, ['小林', '机自2201', '机自', '浙大', '夏令营', 2025],
    ['小周', '机自2201', '机自', '浙大', '夏令营', 2025],
  ]));
  writeFileSync(join(inbox, 'b.xlsx'), workbook([
    ['昵称', '班级', ...headers.slice(2)], ['小林', '22级', '机自', '沈自所', '九推', 2025],
  ]));
  run();
  const [authors, , shortlists] = snapshot().map(value => JSON.parse(value));
  assert.deepEqual(authors.map(a => [a.name, a.grade]), [['小林', '2022级'], ['小周', '2022级']]);
  assert.equal(shortlists.length, 3);
  assert.equal(shortlists.filter(item => item.authorId === 'existing').length, 2);
});

test('隔离导入、完整构建、幂等、失败回滚', t => {
  const { inbox, content, run, snapshot } = sandbox(t);
  writeFileSync(join(content, 'authors.json'), JSON.stringify([{ id: 'existing', name: '小林', grade: '2022级', ranking: '2/100' }]));
  const before = snapshot();
  assert.match(run(['--dry-run']), /未找到投稿表格/);
  const post = [45658.5, '通过', '保研经验投稿', '小 林', 2022, '机械设计', '浙大', '夏令营', 2025,
    '签到\n专业面试', '第一题\n第二题', '国家奖学金', 'https://pan.baidu.com/s/xxx 提取码: abcd', '不应公开', '1'];
  const shortlist = ['2025-06-01', 'YES', '入面信息投稿', '小林', 2022, '农机', '沈自所', '9推', 2025];
  writeFileSync(join(inbox, '1.xlsx'), workbook([
    ['提交时间', '审核状态', '投稿类型', '昵称', '年级', '专业通道', '目标高校或研究所名称', '批次', '年份',
      '考核流程', '面试真题回忆', '荣誉奖项', '网盘资料链接', '提交人', '专业排名'],
    post, shortlist, ['', 1, '入面信息', '小赵', 2023, '材料成型', '航天十院', '冬令营', 2026],
    ['', '待审', '经验', '未审核', ...post.slice(4)], ['', '是', '入面', '不明确', 2022, '机自', '清北', '夏令营', 2025],
    ['', '已通过', '经验', '缺题目', ...post.slice(4, 10)],
  ]));
  // GBK CSV: 小陈，工设，华科，10推，无审核列。
  writeFileSync(join(inbox, '2.csv'), Buffer.from('0NXD+yzXqNK1zai1wCy439Cjw/uzxizF+rTOLMTqt90syOvD5tGn1LossbjXog0K0KGzwiy5pMnoLLuqv8YsMTDNxiwyMDI1LMnovMbRp9S6LMqxvOSz5c27','base64'));
  writeFileSync(join(inbox, '3.csv'), '是否通过,姓名,专业通道,目标高校,批次,年份,考核流程,面试真题回忆,提交时间\nok,小林,机自,浙江大学,预推免,2025,"签到,笔试\n面试",题目,2025/9/2\n否,不要公开,机自,上交,预推免,2025,流程,题目,');
  const preview = run(['--dry-run']);
  assert.match(preview, /新增作者 2，补全作者 1，新增经验贴 2，新增入面信息 3，跳过 4/);
  assert.match(preview, /第 6 行：高校简称匹配多所/);
  assert.match(preview, /第 7 行：经验投稿缺少/);
  assert.deepEqual(snapshot(), before);
  assert.match(run(), /构建通过/);
  const after = snapshot();
  const [authors, posts, shortlists] = after.map(value => JSON.parse(value));
  assert.doesNotMatch(after.join(''), /不应公开|未审核|不要公开|identity/);
  assert.equal(authors[0].honors, '国家奖学金');
  assert.equal(authors[0].ranking, '2/100');
  assert.equal(posts[0].authorId, 'existing');
  assert.equal(posts[0].date, '2025-01-01');
  assert.equal(posts[0].university, 'zju');
  assert.equal(posts[0].process, '签到\n专业面试');
  assert.equal(posts[0].interview, '第一题\n第二题');
  assert.deepEqual(posts[0].attachments, [{ type: 'cloud', name: '网盘复试资料', url: 'https://pan.baidu.com/s/xxx', code: 'abcd' }]);
  assert.equal(posts[1].date, '2025-09-02');
  assert.deepEqual(shortlists.map(x => [x.major, x.university, x.batch]), [
    ['nongji', 'cas-sia', '九推'], ['chengxing', 'casic-10', '冬令营'], ['gongshe', 'hust', '十推'],
  ]);
  assert.match(run(), /没有需要写入/);
  assert.deepEqual(snapshot(), after);
  // Deliberately fail the site's own content validator, in the sandbox only.
  writeFileSync(join(content, 'authors.json'), '[{"id":"invalid id","name":"无效"}]');
  const invalid = snapshot();
  assert.match(run([], false), /已回滚/);
  assert.deepEqual(snapshot(), invalid);
});

const profileHeaders = ['专业通道', '目标高校', '批次', '昵称', '年份', '年级', '保研院校及学院', '保研专业',
  '本科专业', '专业排名', '科研情况', '竞赛情况', '荣誉奖项'];
const first = ['机自', '浙大', '夏令营', '小周', 2026, '2023级', '浙江大学机械工程学院', '机械工程',
  '机械设计制造及其自动化', '2/118', '参与课题', '竞赛一等奖', '国家奖学金'];
const repeat = [1, '华科', '9推', '小 周', 2026, 1, '同上', '已填', '１', 1, '见前', '见上', '已填写'];

function timedWorkbook(inbox, name, rows, time) {
  const path = join(inbox, name);
  writeFileSync(path, workbook(rows));
  utimesSync(path, time, time);
}

test('层次识别标准名称、简称和占位符，保留自定义文本', () => {
  const cases = {
    工程博士: ['工程博士', '工博', '工程直博', '卓工博', '卓越工程师博士'],
    工程硕士: ['工程硕士', '工硕', '卓工硕', '卓越工程师硕士'],
    直博: ['直博', '直博生', '直接攻博', '本科直博'],
    学硕: ['学硕', '学术硕士', '学术型硕士'],
    专硕: ['专硕', '专业硕士', '专业型硕士', '专业学位硕士', ' 专 硕 '],
    '': ['', ' ', null, undefined, 1, '１', '同上', '已填'],
    '联合 培养': [' 联合 培养 '],
  };
  for (const [expected, values] of Object.entries(cases)) {
    for (const value of values) assert.equal(normalizeDegreeLevel(value), expected, String(value));
  }
});

test('层次表头与专业、院校、学院和批次分别识别', () => {
  const admissions = ['录取层次', '保研层次', '拟录取层次', '最终层次', '读研层次', '学位类型'];
  const interviews = ['入面层次', '入营层次', '考核层次', '面试层次', '申请层次', '报考层次', '项目层次'];
  for (const [i, header] of interviews.entries()) {
    const rows = [];
    processSheet([
      [...profileHeaders, admissions[i % admissions.length], header, '入面学院'],
      [...first, '专硕', '工博', '机械学院'],
      [...repeat, '同上', 1, '机械学院'],
    ], row => rows.push(row), (_, reason) => assert.fail(reason));
    assert.deepEqual(rows.map(({ author, entry }) =>
      [author.graduate_major, author.admission_level, entry.interview_level, entry.university, entry.college, entry.batch]), [
      ['机械工程', '专硕', '工程博士', 'zju', '机械学院', '夏令营'],
      ['', '', '', 'hust', '机械学院', '九推'],
    ]);
  }
});

test('录取层次随作者保留，经验和入面层次分别保存并原位更新', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const submit = (time, admission, post, placeholder, shortlist) => {
    const headers = [...profileHeaders, '录取层次', '入面层次'];
    timedWorkbook(inbox, '保研经验投稿.xlsx', [
      [...headers, '考核流程', '面试真题回忆'], [...first, admission, post, '面试', '原理'],
    ], time);
    timedWorkbook(inbox, '入面信息投稿.xlsx', [headers, [...repeat, placeholder, shortlist]], time + 1);
  };
  const read = () => snapshot().map(value => JSON.parse(value));
  submit(1700000000, '专业硕士', '直接攻博', 1, '工程直博');
  assert.match(run(), /构建通过/);
  const before = read();
  const [[author], [post], [shortlist]] = before;
  assert.deepEqual([post.authorId, shortlist.authorId], [author.id, author.id]);
  assert.deepEqual([author.admission_level, post.interview_level, shortlist.interview_level], ['专硕', '直博', '工程博士']);

  submit(1700000100, '学术型硕士', '工硕', '同上', '直博');
  assert.match(run(), /新增作者 0，补全作者 1，新增经验贴 0，补全经验贴 1，新增入面信息 0，补全入面信息 1/);
  assert.deepEqual(read(), [
    [{ ...author, admission_level: '学硕' }],
    [{ ...post, interview_level: '工程硕士' }],
    [{ ...shortlist, interview_level: '直博' }],
  ]);
  assert.match(run(['--dry-run']), /新增作者 0，补全作者 0，新增经验贴 0，新增入面信息 0，跳过 2/);
});

const student = [...first.slice(0, 3), '施丹宸', 2026, '2023级', first[6], first[7], '新能源与智能汽车', '3/77'];
function editedGrade(inbox) {
  timedWorkbook(inbox, '入面信息投稿.xlsx', [
    [...profileHeaders, '填写ID'],
    [...student.slice(0, 5), '四年级', ...student.slice(6), ...first.slice(10), 's1'],
  ], 1700000000);
  timedWorkbook(inbox, '保研经验投稿(1).xlsx', [
    [...profileHeaders, '填写ID', '考核流程', '面试真题回忆'],
    [...student, '新课题', '', '', 'p1', '面试', '原理'],
  ], 1700000100);
}

test('跨表年级修改按文件时间合并，较旧的完整资料只补空缺', t => {
  const { inbox, run, snapshot } = sandbox(t);
  editedGrade(inbox);
  run();
  const [authors, posts, shortlists] = snapshot().map(value => JSON.parse(value));
  assert.equal(authors.length, 1);
  assert.equal(authors[0].grade, '2023级');
  assert.equal(authors[0].research, '新课题');
  assert.equal(authors[0].honors, '国家奖学金');
  assert.equal(posts[0].authorId, authors[0].id);
  assert.equal(shortlists[0].authorId, authors[0].id);
  assert.match(run(['--dry-run']), /没有需要写入/);
});

test('跨表年级修改沿用已有投稿的作者编号', t => {
  const { inbox, content, run, snapshot } = sandbox(t);
  editedGrade(inbox);
  const entry = { authorId: 'existing', major: 'jizi', university: 'zju', batch: '夏令营', year: 2026 };
  writeFileSync(join(content, 'authors.json'), JSON.stringify([{
    id: 'existing', name: '施丹宸', grade: '四年级', undergrad_major: student[8], research: '旧课题',
  }]));
  writeFileSync(join(content, 'posts.json'), JSON.stringify([{
    ...entry, id: 'post-1', sourceId: 'p1', date: '2026-01-01', process: '面试', interview: '原理', attachments: [],
  }]));
  writeFileSync(join(content, 'shortlists.json'), JSON.stringify([{ ...entry, id: 'shortlist-1', sourceId: 's1' }]));
  assert.match(run(), /新增作者 0，补全作者 1/);
  const [authors, posts, shortlists] = snapshot().map(value => JSON.parse(value));
  assert.equal(authors.length, 1);
  assert.equal(authors[0].id, 'existing');
  assert.equal(authors[0].grade, '2023级');
  assert.equal(authors[0].research, '新课题');
  assert.deepEqual([...posts, ...shortlists].map(item => item.authorId), ['existing', 'existing']);
});

test('已有同名作者时，填写ID可定位同时修改年级和专业的投稿人', t => {
  const { inbox, content, run } = sandbox(t);
  writeFileSync(join(content, 'authors.json'), JSON.stringify([
    { id: 'a', name: '小周', grade: '四年级', undergrad_major: '农机' },
    { id: 'b', name: '小周', grade: '2022级', undergrad_major: '工业设计' },
  ]));
  writeFileSync(join(content, 'shortlists.json'), JSON.stringify([{
    id: 'shortlist-1', authorId: 'a', sourceId: 's1', major: 'jizi', university: 'zju', batch: '夏令营', year: 2026,
  }]));
  timedWorkbook(inbox, '入面信息投稿.xlsx', [[...profileHeaders, '填写ID'], [...first, 's1']], 1700000000);
  assert.match(run(['--dry-run']), /新增作者 0，补全作者 1，新增经验贴 0，新增入面信息 0，跳过 1/);
});

test('较新的入面表占位符不覆盖旧经验表的背景资料', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const headers = [...profileHeaders, '考核流程', '面试真题回忆'];
  timedWorkbook(inbox, '补充投稿.xlsx', [headers, [...first, '旧流程', '旧题目']], 1699999900);
  timedWorkbook(inbox, '保研经验投稿.xlsx', [
    headers, [...first, '面试', '原理'],
  ], 1700000000);
  timedWorkbook(inbox, '入面信息投稿.xlsx', [profileHeaders, repeat], 1700000100);
  run();
  const [authors, posts, shortlists] = snapshot().map(value => JSON.parse(value));
  assert.equal(authors.length, 1);
  const { id, ...profile } = authors[0];
  assert.deepEqual(posts.map(post => [post.process, post.interview]), [['面试', '原理']]);
  assert.deepEqual(profile, {
    name: '小周', grade: '2023级', destination: '浙江大学机械工程学院', graduate_major: '机械工程', admission_level: '',
    undergrad_major: '机械设计制造及其自动化', ranking: '2/118', research: '参与课题', competitions: '竞赛一等奖', honors: '国家奖学金',
  });
  assert.equal(posts[0].authorId, id);
  assert.equal(shortlists[0].authorId, id);
});

test('倒序双表先合并背景，再回推通道、构建和去重', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const experience = [
    [...profileHeaders, '考核流程', '面试真题回忆', '交通方式', '酒店选择', '入校方式', '其他提示', '网盘链接', '资料名称', '提取码'],
    [...repeat, '专业面试', '机械原理', 1, '同上', '１', '已填写', 'https://pan.baidu.com/s/test', 1, '见上'],
    [...first, '英语面试', '英语自我介绍', '见前', 1, '已填', '１', 1, 1, 1],
  ];
  const shortlist = [
    [...profileHeaders, '入面学院', '未参营备注'],
    ['１', '沈自所', '预推免', ...repeat.slice(3), 1, '同上'],
    ['1', '上交', '冬令营', '无资料', 2026],
  ];
  writeFileSync(join(inbox, '1-入面信息.xlsx'), workbook(shortlist));
  writeFileSync(join(inbox, '2-保研经验.xlsx'), workbook(experience));
  const before = snapshot();
  const preview = run(['--dry-run']);
  assert.match(preview, /新增作者 1，补全作者 0，新增经验贴 2，新增入面信息 1，跳过 1/);
  assert.match(preview, /第 3 行：无法从本科专业推断/);
  assert.deepEqual(snapshot(), before);
  assert.match(run(), /构建通过/);
  const after = snapshot();
  const [authors, posts, shortlists] = after.map(value => JSON.parse(value));
  assert.equal(authors.length, 1);
  const { id, ...profile } = authors[0];
  assert.deepEqual(profile, {
    name: '小周', grade: '2023级', destination: '浙江大学机械工程学院', graduate_major: '机械工程', admission_level: '',
    undergrad_major: '机械设计制造及其自动化', ranking: '2/118', research: '参与课题', competitions: '竞赛一等奖', honors: '国家奖学金',
  });
  assert.doesNotMatch(after.join(''), /"(?:1|１|同上|已填|已填写|见前|见上)"/);
  assert.deepEqual([...posts, ...shortlists].map(item => item.university), ['hust', 'zju', 'cas-sia']);
  for (const item of [...posts, ...shortlists]) {
    assert.equal(item.authorId, id);
    assert.equal(item.major, 'jizi');
  }
  assert.equal(posts[0].attachments[0].code, '');
  assert.equal(posts[0].attachments[0].name, '网盘复试资料');
  assert.deepEqual(posts[1].attachments, []);
  assert.equal(shortlists[0].college, '');
  assert.equal(shortlists[0].note, '');
  assert.match(run(), /没有需要写入/);
  assert.deepEqual(snapshot(), after);
});

test('忽略占位或忘记的排名，保留规范排名与一行一所', () => {
  const accepted = [];
  const skipped = [];
  const bareOne = [...first];
  bareOne[9] = 1;
  const forgot = [...first];
  forgot[9] = '忘记了';
  const realFirst = [...first];
  realFirst[9] = '1/155';
  processSheet([profileHeaders, bareOne, forgot, realFirst, repeat, ['工设', '上交、浙大', '夏令营', '小陈', 2026]],
    item => accepted.push(item), line => skipped.push(line));
  assert.equal(accepted.length, 4);
  assert.equal(accepted[0].author.ranking, '');
  assert.equal(accepted[1].author.ranking, '');
  assert.equal(accepted[2].author.ranking, '1/155');
  assert.equal(accepted[3].author.ranking, '');
  assert.deepEqual(skipped, [6]);
});

test('同名不同年级或本科专业不混用，资料不足时跳过歧义行', t => {
  const { inbox, run } = sandbox(t);
  const rows = [profileHeaders, repeat, first,
    ['工设', '上交', '九推', '小周', 2026, '2023级', '', '', '工业设计'],
    ['机自', '华科', '九推', '小周', 2026, '2022级', '', '', '机自']];
  for (const data of [rows, [profileHeaders, ...rows.slice(1).reverse()]]) {
    writeFileSync(join(inbox, '同名.xlsx'), workbook(data));
    const preview = run(['--dry-run']);
    assert.match(preview, /存在多位同名作者/);
    assert.match(preview, /新增作者 3，补全作者 0，新增经验贴 0，新增入面信息 3，跳过 1/);
  }
});

test('审核白名单、重复审核列与缺失姓名', () => {
  const accepted = [];
  const headers = ['姓名', '专业通道', '目标高校', '批次', '年份', '状态', '是否通过'];
  const data = ['通过', '已通过', '是', 1, 'Ok', 'yEs', '', '不通过', '未审核'].map(v => ['小周', '机自', '浙大', '九推', '2026', v, 1]);
  processSheet([headers, ...data, [...data[0].slice(0, 6), '否'], ['', ...data[0].slice(1)]], item => accepted.push(item), () => {});
  assert.equal(accepted.length, 6);
});

test('Windows 双击入口预览后取消', { skip: process.platform !== 'win32' }, t => {
  const project = resolve(import.meta.dirname, '..');
  const dir = mkdtempSync(join(project, '.wps-build-launcher-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const launcher = '双击导入投稿并上线.bat';
  for (const folder of ['inbox', 'content', 'scripts', 'lib']) {
    mkdirSync(join(dir, folder), { recursive: true });
  }
  for (const path of [launcher, 'scripts/import-wps.mjs', 'scripts/wps-rows.mjs', 'lib/catalog.ts']) {
    copyFileSync(join(project, path), join(dir, path));
  }
  for (const file of ['authors', 'posts', 'shortlists']) writeFileSync(join(dir, 'content', file + '.json'), '[]');
  writeFileSync(join(dir, 'inbox', '待确认.csv'), '昵称,专业通道,目标高校,批次,年份\n小王,工设,华科,夏令营,2026');
  const result = spawnSync('cmd.exe', ['/d', '/c', launcher], {
    cwd: dir, windowsHide: true, input: 'N\r\n\r\n', encoding: 'utf8', timeout: 15000,
  });
  assert.match(result.stdout, /新增入面信息 1/, result.stderr);
  assert.match(result.stdout, /已取消/);
  assert.equal(result.stderr, '');
  assert.equal(readFileSync(join(dir, 'content', 'shortlists.json'), 'utf8'), '[]');
});

test('WPS 下划线、真实数字后缀和更新的下载副本保留表格原名', t => {
  const { inbox, run, snapshot } = sandbox(t);
  const dir = join(inbox, 'files');
  mkdirSync(dir);
  const names = ['4 保研预推免面试自我介绍PPT  学术绿1.pptx', '周浪玲 (1).pptx', '简历.docx', '简历(1)(1).docx', '浙大机械.pdf'];
  writeFileSync(join(inbox, '投稿.xlsx'), workbook([uploadHeaders, [...submission, ...names]]));
  for (const name of names) {
    const path = join(dir, name.replaceAll(' ', '_'));
    writeFileSync(path, name);
    utimesSync(path, 100, 100);
  }
  writeFileSync(join(dir, '浙大机械(1).pdf'), '新版');
  utimesSync(join(dir, '浙大机械(1).pdf'), 200, 200);
  const log = run();
  assert.match(log, /构建通过/);
  assert.doesNotMatch(log, /提示：/);
  const [{ attachments }] = JSON.parse(snapshot()[1]);
  assert.deepEqual(attachments.map(a => a.name), names);
  assert.deepEqual(attachments.map(a => readFileSync(join(inbox, '../public', a.path), 'utf8')), [...names.slice(0, -1), '新版']);
  assert.deepEqual(readdirSync(dir).sort(), [...names.map(name => name.replaceAll(' ', '_')), '浙大机械(1).pdf'].sort());
});

test('成功后仅清理重复下载和旧 ZIP，保留唯一正本，纯清理跳过构建', t => {
  const { inbox, content, run, snapshot, published } = sandbox(t);
  const dir = join(inbox, 'files');
  mkdirSync(join(dir, 'sub'), { recursive: true });
  mkdirSync(published, { recursive: true });
  const old = 'wps-' + createHash('sha256').update('old').digest('hex').slice(0, 16) + '.pdf';
  writeFileSync(join(published, old), 'old');
  writeFileSync(join(inbox, '投稿.xlsx'), workbook([uploadHeaders, [...submission, '浙大机械.pdf', '新资料.pdf']]));
  const put = (name, bytes) => writeFileSync(join(dir, name), bytes);
  put('浙大机械.pdf', 'old');
  put('浙大机械(1).pdf', 'old');
  put('新资料.pdf', 'new');
  put('sub/新资料.pdf', 'new');
  put('其他资料.pdf', 'other');
  put('旧包.zip', zipSync({ '新资料.pdf': strToU8('stale') }));
  put('旧包(1).zip', zipSync({ '新资料.pdf': strToU8('new') }));
  utimesSync(join(dir, '旧包.zip'), 100, 100);
  utimesSync(join(dir, '旧包(1).zip'), 200, 200);
  const listing = () => readdirSync(dir, { recursive: true }).sort();
  const before = listing();
  const preview = run(['--dry-run']);
  assert.match(preview, /新增附件 1，待清理重复附件 3/);
  assert.match(preview, /导入成功后将自动清理 inbox\/files\/ 中 3 个重复下载的文件（保留每份文件的唯一正本）/);
  assert.deepEqual(listing(), before);
  const broken = join(content, 'shortlists.json');
  writeFileSync(broken, '[{"id":"broken","authorId":"missing"}]');
  const invalid = snapshot();
  assert.match(run([], false), /已回滚/);
  assert.deepEqual(snapshot(), invalid);
  assert.deepEqual(listing(), before);
  assert.deepEqual(readdirSync(published), [old]);
  writeFileSync(broken, '[]');
  assert.match(run(), /构建通过[\s\S]*已清理 inbox\/files\/ 中 3 个重复下载的文件（已保留唯一正本）/);
  assert.equal(readdirSync(published).length, 2);
  const kept = ['浙大机械.pdf', '新资料.pdf', '旧包(1).zip', '其他资料.pdf'].sort();
  assert.deepEqual(listing(), kept);
  assert.match(run(), /没有需要写入的内容/);

  put('浙大机械(2).pdf', 'old');
  writeFileSync(broken, invalid[2]);
  const after = snapshot();
  const previous = process.env.WPS_BATCH_PREVIEW;
  try {
    process.env.WPS_BATCH_PREVIEW = '1';
    assert.match(run(['--dry-run']), /新增附件 0，待清理重复附件 1/);
  } finally {
    if (previous === undefined) delete process.env.WPS_BATCH_PREVIEW;
    else process.env.WPS_BATCH_PREVIEW = previous;
  }
  const log = run();
  assert.match(log, /线上内容无新改动，无需推送/);
  assert.doesNotMatch(log, /npm run build/);
  assert.deepEqual(snapshot(), after);
  assert.deepEqual(listing(), kept);
  for (const name of kept) rmSync(join(dir, name));
  assert.doesNotMatch(run(['--dry-run']), /尚未放入 inbox\/files\//);
});

test('保留含超限、歧义、未匹配内容的 ZIP 以及不允许的散件', t => {
  const { inbox, run } = sandbox(t);
  const dir = join(inbox, 'files');
  mkdirSync(dir);
  writeFileSync(join(inbox, '投稿.xlsx'), workbook([uploadHeaders, [...submission, '好.pdf', '大.pdf', '同名.pdf']]));
  const good = strToU8('good');
  writeFileSync(join(dir, '部分.zip'), zipSync({ '好.pdf': good, '大.pdf': new Uint8Array(20 * 1024 * 1024 + 1) }));
  writeFileSync(join(dir, '歧义.zip'), zipSync({ '甲/同名.pdf': good, '乙/同名.pdf': strToU8('different') }));
  writeFileSync(join(dir, '无关.zip'), zipSync({ '其它.pdf': good }));
  writeFileSync(join(dir, '程序.exe'), good);
  const before = readdirSync(dir);
  const log = run();
  assert.match(log, /超过 20 MB/);
  assert.match(log, /匹配到多个同名文件/);
  assert.match(log, /新增附件 1/);
  assert.deepEqual(readdirSync(dir), before);
});

test('按内容跨组去重 ZIP，保留表格中的真实数字后缀和不同内容的同大小文件', t => {
  const { inbox, run } = sandbox(t);
  const dir = join(inbox, 'files');
  mkdirSync(dir);
  writeFileSync(join(inbox, '投稿.xlsx'), workbook([uploadHeaders, [...submission, '周浪玲 (1).pptx']]));
  const archive = zipSync({ '资料.pdf': strToU8('pdf') });
  const put = (name, bytes, time) => {
    writeFileSync(join(dir, name), bytes);
    utimesSync(join(dir, name), time, time);
  };
  put('资料.zip', archive, 200);
  put('另一组(1).zip', archive, 100);
  put('周浪玲_(1).pptx', 'ppt', 100);
  put('副本.pptx', 'ppt', 200);
  put('异名.pdf', 'abc', 100);
  put('异名(1).pdf', 'def', 200);
  put('空.txt', '', 100);
  put('空(1).txt', '', 200);
  assert.match(run(), /待清理重复附件 2/);
  assert.deepEqual(readdirSync(dir).sort(), [
    '资料.zip', '周浪玲_(1).pptx', '异名.pdf', '异名(1).pdf', '空.txt', '空(1).txt',
  ].sort());
});
