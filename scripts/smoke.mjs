import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { previewServer } from './serve.mjs';

const pages = [
  '/', '/home/', '/majors/jizi/', '/majors/chengxing/', '/majors/gongshe/',
  '/majors/jizi/zju/', '/majors/jizi/sjtu/', '/majors/jizi/calt/', '/majors/jizi/casic-10/', '/majors/jizi/cas-sia/',
  '/bookmarks/', '/contribute/',
];
const assetChecks = {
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
  const majors = ['jizi', 'chengxing', 'gongshe'];
  await Promise.all(majors.map(async (major) => {
    const folder = join('out', 'majors', major);
    const schools = (await readdir(folder, { withFileTypes: true })).filter((entry) => entry.isDirectory() && !entry.name.startsWith('__next.'));
    assert.equal(schools.length, 174, major + ' exported schools');
    await Promise.all(schools.map(async ({ name }) => {
      assert.ok((await stat(join(folder, name, 'index.html'))).size > 0, major + '/' + name);
    }));
  }));
  assert.equal((await readdir('out/images/universities/banners')).length, 172);
  assert.equal((await readdir('out/images/universities/logos')).length, 168);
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
    assert.match(html['/home/'], /最近上岸/);
    assert.equal((html['/majors/jizi/'].match(/<a\b[^>]*class="university-card"/g) ?? []).length, 174);
    assert.match(html['/majors/jizi/'], /仅看有内容/);
    assert.match(html['/majors/jizi/'], /人入面/);
    const zju = html['/majors/jizi/zju/'];
    assert.match(zju, /id="post-zju-camp"/);
    assert.match(zju, /考核流程/);
    assert.match(zju, /id="shortlist-demo-shortlist-zju"/);
    assert.ok(zju.includes('href="' + basePath + '/files/zju-interview-guide.pdf"'));
    assert.ok(html['/majors/jizi/sjtu/'].includes('id="shortlist-demo-shortlist-sjtu"'));
    assert.match(html['/contribute/'], /分享经验与登记入面/);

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
    console.log('PASS: ' + (basePath || '/') + ' · 3 majors, 522 school routes, public files and static bundles');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

for (const basePath of ['/gzu-me-baoyan', '']) {
  await build(basePath);
  await verify(basePath);
}
