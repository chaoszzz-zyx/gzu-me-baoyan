import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { processSheet } from './wps-rows.mjs';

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
    if (typeof value === 'number') return cell + (j === 0 ? ' s="1"' : '') + '><v>' + value + '</v></c>';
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

test('隔离导入、完整构建、幂等、失败回滚', t => {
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
  writeFileSync(join(content, 'authors.json'), JSON.stringify([{ id: 'existing', name: '小林', grade: '2022级', ranking: '2/100' }]));
  const before = snapshot();
  assert.match(run(['--dry-run']), /未找到投稿表格/);
  const post = [45658.5, '通过', '保研经验投稿', '小 林', 2022, '机械设计', '浙大', '夏令营', 2025,
    '签到\n专业面试', '第一题\n第二题', '国家奖学金', 'https://pan.baidu.com/s/xxx 提取码: abcd', '不应公开', '3/100'];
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
    ['jizi', 'cas-sia', '九推'], ['chengxing', 'casic-10', '冬令营'], ['gongshe', 'hust', '十推'],
  ]);
  assert.match(run(), /没有需要写入/);
  assert.deepEqual(snapshot(), after);
  // Deliberately fail the site's own content validator, in the sandbox only.
  writeFileSync(join(content, 'authors.json'), '[{"id":"invalid id","name":"无效"}]');
  const invalid = snapshot();
  assert.match(run([], false), /已回滚/);
  assert.deepEqual(snapshot(), invalid);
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
