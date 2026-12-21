import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { previewServer } from './serve.mjs';

const pages = [
  '/', '/home/', '/majors/jizi/', '/majors/nongji/', '/majors/chengxing/', '/majors/gongshe/',
  '/majors/jizi/zju/', '/majors/jizi/sjtu/', '/majors/jizi/calt/', '/majors/jizi/casic-10/', '/majors/jizi/cas-sia/',
  '/majors/jizi/szu/', '/majors/jizi/sustech/', '/majors/nongji/cqu/',
  '/bookmarks/', '/contribute/',
];
const assetChecks = {
  '/images/universities/banners/szu.jpg': 'image/jpeg',
  '/images/universities/banners/sustech.jpg': 'image/jpeg',
  '/images/universities/logos/szu.png': 'image/png',
  '/images/universities/logos/sustech.png': 'image/png',
  '/images/gate-snow-bg.jpg': 'image/jpeg',
  '/images/gzu-me-bg.jpg': 'image/jpeg',
  '/images/donate-wechat.png': 'image/png',
  '/images/donate-alipay.jpg': 'image/jpeg',
  '/files/zju-interview-guide.pdf': 'application/pdf',
  '/images/universities/banners/zju.jpg': 'image/jpeg',
  '/images/universities/banners/calt.jpg': 'image/jpeg',
  '/images/universities/banners/casic-10.jpg': 'image/jpeg',
  '/images/universities/banners/cas-sia.jpg': 'image/jpeg',
  '/images/universities/logos/zju.svg': 'image/svg+xml',
  '/images/universities/logos/cas-sia.png': 'image/png',
  '/images/universities/logos/ucas.png': 'image/png',
};

async function build(basePath) {
  const processBuild = spawn(process.execPath, ['scripts/build.mjs'], {
    stdio: 'inherit', windowsHide: true,
    env: { ...process.env, NEXT_PUBLIC_BASE_PATH: basePath, NEXT_TELEMETRY_DISABLED: '1', EMAIL_TEST_MODE: '1' },
  });
  const [code] = await once(processBuild, 'exit');
  assert.equal(code, 0, 'Build for ' + (basePath || '/'));
}

async function verify(basePath) {
  await access('out/.nojekyll');
  const routes = (await readdir('out', { recursive: true })).filter(path => /(^|[\\/])index\.html$/.test(path));
  assert.equal(routes.length, 834, 'exported routes');
  const majors = ['jizi', 'nongji', 'chengxing', 'gongshe'];
  await Promise.all(majors.map(async (major) => {
    const folder = join('out', 'majors', major);
    const schools = (await readdir(folder, { withFileTypes: true })).filter((entry) => entry.isDirectory() && !entry.name.startsWith('__next.'));
    assert.equal(schools.length, 206, major + ' exported schools');
    await Promise.all(schools.map(async ({ name }) => {
      assert.ok((await stat(join(folder, name, 'index.html'))).size > 0, major + '/' + name);
    }));
  }));
  assert.equal((await readdir('out/images/universities/banners')).length, 204);
  assert.equal((await readdir('out/images/universities/logos')).length, 200);
  await assert.rejects(access('out/.env.local'));
  await assert.rejects(access('out/data'));
  await assert.rejects(access('out/api'));

  const server = previewServer({ basePath });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const get = async (path, status = 200) => {
    const response = await fetch(origin + basePath + path, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, status, basePath + path);
    return response;
  };
  try {
    const html = Object.fromEntries(await Promise.all(pages.map(async (path) => [path, await (await get(path)).text()])));
    assert.ok(html['/'].includes('点击进入经验站'));
    assert.ok(html['/'].includes('href="' + basePath + '/home/"'));
    assert.ok(html['/'].includes('src="' + basePath + '/images/gate-snow-bg.jpg"'));
    assert.match(html['/'], /<canvas\b/);
    assert.doesNotMatch(html['/'], /<input\b|name="passphrase"|\/api\/gate/);
    assert.doesNotMatch(html['/home/'], /type="search"|审核后台|登录\s*\/\s*注册/);
    assert.ok(html['/home/'].includes('src="' + basePath + '/images/gzu-me-bg.jpg"'));
    const stats = html['/home/'].match(/<div class="visit-stats"[^>]*>(.*?)<\/div>/s);
    assert.match(stats?.[1] ?? '', /今日访问.*总访问/s);
    const posts = JSON.parse(await readFile('content/posts.json', 'utf8'));
    const shortlists = JSON.parse(await readFile('content/shortlists.json', 'utf8'));
    assert.ok(!html['/home/'].includes('class="recent-experience"'));
    for (const name of ['机自', '农机', '成型', '工设']) {
      assert.ok(html['/home/'].includes('<h3>' + name + '</h3>'), name);
    }
    assert.doesNotMatch(html['/home/'], /机自（含农机）/);
    for (const major of majors) {
      assert.equal((html['/majors/' + major + '/'].match(/<a\b[^>]*class="university-card"/g) ?? []).length, 206, major);
    }
    assert.match(html['/majors/jizi/'], /仅看有内容/);
    assert.match(html['/majors/jizi/'], />211<\/button><button[^>]*class="pill"[^>]*>双一流<\/button>/);
    const doubleFirstCards = (html['/majors/jizi/'].match(/<a\b[^>]*class="university-card"[\s\S]*?<\/a>/g) ?? [])
      .filter(card => card.includes('class="chip tier-double-first-class"'));
    assert.deepEqual(doubleFirstCards.map(card => card.match(/data-school-crest="([^"]+)"/)?.[1]), [
      'sustech', 'shanghaitech', 'szu', 'nbu', 'njupt', 'njfu', 'henu', 'nuist',
      'cnu', 'sxu', 'scau', 'xtu', 'swpu', 'cdut', 'tiangong', 'shou',
      'pumc', 'njmu', 'shutcm', 'njucm', 'gzucm', 'cfau', 'tjutcm', 'cdutcm', 'sus', 'ppsuc', 'gzhmu',
      'shcmusic', 'caa', 'ccmusic', 'cafa', 'chntheatre',
    ]);
    assert.equal(html['/majors/jizi/'].includes('人入面'), shortlists.some(item => item.major === 'jizi'));
    const schoolPath = item => '/majors/' + item.major + '/' + item.university + '/';
    for (const path of new Set(['/majors/jizi/zju/', '/majors/jizi/sjtu/', ...posts.map(schoolPath)])) {
      const detail = html[path] ?? await (await get(path)).text();
      const matches = item => schoolPath(item) === path;
      const schoolShortlists = shortlists.filter(matches);
      if (!posts.some(matches)) assert.ok(detail.includes('这个批次还没有经验分享'));
      assert.ok(detail.includes('入营门槛参考<small>' + schoolShortlists.length + '</small>'));
      for (const post of posts.filter(matches)) {
        const card = detail.split('id="post-' + post.id + '"')[1]?.split('</article>')[0];
        assert.ok(card?.includes('考核流程'), post.id);
        if (post.college) {
          const target = card.split('class="post-target"')[1]?.split('</div>')[0];
          assert.ok(target?.includes(renderToStaticMarkup(post.college)), post.id);
        }
        for (const [, marker] of post.process.matchAll(/^\s*(\d+)．/gm)) {
          assert.ok(card.includes('class="note-marker" aria-hidden="true">' + marker + '</span>'), post.id);
        }
      }
    }
    const contribute = html['/contribute/'];
    assert.ok(contribute.includes('分享经验与入面信息'));
    assert.ok(!/<form\b|<textarea\b|投稿内容生成器|复制 JSON|contribute-editor/.test(contribute));
    const experienceUrl = 'https://f.kdocs.cn/g/0slJDv4o/';
    const shortlistUrl = 'https://f.kdocs.cn/g/pMaeU7c0/';
    function checkFormLink(page, title, url) {
      const link = page.match(/<a\b[^>]*>[\s\S]*?<\/a>/g)?.find(a => a.includes(title) && a.includes('href="' + url + '"'));
      assert.ok(link?.includes('target="_blank"') && link.includes('rel="noopener noreferrer"'), title);
      return link;
    }
    for (const [title, url] of [['保研经验投稿', experienceUrl], ['入面信息投稿', shortlistUrl]]) {
      const card = checkFormLink(contribute, title, url);
      assert.ok(card.includes('打开 WPS 表单') && card.includes('class="contribute-card"'));
    }
    for (const path of pages.filter(path => /^\/majors\/(?:jizi|nongji)\/[^/]+\/$/.test(path))) {
      const detail = html[path];
      assert.ok(detail.includes('href="' + basePath + '/contribute/"'), '顶栏投稿入口');
      checkFormLink(detail, '分享该校经验', experienceUrl);
      if (detail.includes('这个批次还没有经验分享')) checkFormLink(detail, '分享经验', experienceUrl);
    }

    await Promise.all(Object.entries(assetChecks).map(async ([path, mime]) => {
      const response = await get(path);
      assert.equal(response.headers.get('content-type'), mime, path);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.ok(bytes.length > 100, path);
      if (mime === 'application/pdf') assert.match(bytes.toString('ascii'), /^%PDF-1\.4[\s\S]+%%EOF\n$/);
    }));
    const built = new Set(pages.flatMap((path) => [...html[path].matchAll(/(?:src|href)="([^"]*\/_next\/static\/[^"]+)"/g)].map((match) => match[1])));
    assert.ok(built.size > 0);
    await Promise.all([...built].map(async (url) => {
      assert.ok(url.startsWith(basePath + '/_next/static/'), url);
      const response = await get(url.slice(basePath.length));
      assert.ok((await response.arrayBuffer()).byteLength > 0, url);
    }));
    for (const payload of ['/home/__next.!KHNpdGUp.home.__PAGE__.txt', '/majors/jizi/zju/__next.!KHNpdGUp.majors.$d$major.$d$universityId.__PAGE__.txt']) {
      const response = await get(payload);
      assert.ok((await response.arrayBuffer()).byteLength > 0, payload);
    }
    for (const removed of ['/api/auth/login', '/gate/', '/auth/', '/admin/', '/profile/', '/submit/', '/majors/jizi/unknown/']) {
      await (await get(removed, 404)).arrayBuffer();
    }
    console.log('PASS: ' + (basePath || '/') + ' · 4 majors, 824 school routes, public files and static bundles');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

for (const basePath of ['/gzu-me-baoyan', '']) {
  await build(basePath);
  await verify(basePath);
}
