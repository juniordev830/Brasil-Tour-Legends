// Local Chromium checks independent of GPU availability (synthetic legacy save).
// BCL_PLAYWRIGHT and BCL_CHROMIUM select installed test tools, as in browser-smoke.mjs.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const {chromium} = await import(process.env.BCL_PLAYWRIGHT || 'playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const mount = '/jogos/ciclismo/';
const types = {'.html':'text/html', '.mjs':'text/javascript', '.js':'text/javascript',
  '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json',
  '.webp':'image/webp', '.png':'image/png'};
const server = createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (!pathname.startsWith(mount)) throw new Error('Outside test mount');
    const filename = resolve(root, pathname.slice(mount.length));
    if (!filename.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('Outside test directory');
    response.setHeader('Content-Type', types[extname(filename)] || 'application/octet-stream');
    response.end(await readFile(filename));
  } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = path => 'http://127.0.0.1:' + server.address().port + mount + path;
let browser;
try {
  browser = await chromium.launch({executablePath: process.env.BCL_CHROMIUM || undefined, args:['--no-sandbox']});
  for (const width of [375,390]) {
    const context = await browser.newContext({viewport:{width,height:844}, hasTouch:true,isMobile:true});
    await context.addInitScript(() => {
      // Test the documented fallback even on browsers with a capable GPU.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
        return this.id === 'race-scene' && kind === 'webgl2' ? null : getContext.call(this, kind, ...args);
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url('legacy-tour.html'));
    const key = 'francis-tour-legends-2026-rules-v2';
    const raw = JSON.stringify({started:true, stage:0, sector:1, stageDone:false,
      energy:95, fatigue:4, gc:[0,0,0,0,0,0], actions:null, result:null});
    await page.evaluate(({key,raw}) => localStorage.setItem(key,raw), {key,raw});
    await page.reload();
    assert.equal(await page.locator('#save-warning').isVisible(),true);
    assert.equal(await page.evaluate(key => localStorage.getItem(key),key),raw);
    await page.locator('#start-button').tap();
    assert.equal(await page.locator('#save-warning').isHidden(),true);
    assert.match(await page.locator('#scene-error').textContent(),/corrida continua jogável/);
    assert.equal(await page.locator('#rear-view-button').isHidden(),true);
    await page.locator('#route-minimap').tap();
    assert.equal(await page.locator('#route-minimap').getAttribute('aria-expanded'),'true');
    await page.locator('#route-minimap').tap();
    await page.locator('[data-effort="steady"]').tap();
    assert.match(await page.locator('#minimap-status').textContent(),/2\/4/);
    await page.reload();
    assert.match(await page.locator('#minimap-status').textContent(),/2\/4/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width);
    assert.deepEqual(errors,[]);
    console.log('OK: historical save, touch, fallback and reloading at ' + width + 'px');
    await context.close();
  }

  // Simulate an existing v34 cache at the real application scope, then install
  // the current worker. The previous geography response is from the public
  // repository fixture, not an external service.
  const context = await browser.newContext({viewport:{width:390,height:844}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url('legacy-tour.html'));
  await page.evaluate(async () => {
    const old = await caches.open('bcl-v34');
    await old.put('styles.css', new Response('stale-css'));
    await old.put('data/national/sp.json', await fetch('data/national/sp.json'));
  });
  await page.goto(url('atlas.html'));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout:15000});
  await page.waitForSelector('#stage-list button');
  const cached = await page.evaluate(async () => {
    const names = (await caches.keys()).filter(name => name.startsWith('bcl-'));
    const cache = await caches.open(names[0]);
    return {names, css:await (await cache.match('styles.css')).text(),
      visited:!!(await cache.match('data/national/sp.json')),
      legacy:!!(await cache.match('legacy-tour.html'))};
  });
  const installedVersion = (await readFile(resolve(root,'sw.js'),'utf8')).match(/const version = '(bcl-v\d+)'/)?.[1];
  assert.ok(installedVersion && installedVersion !== 'bcl-v34');
  assert.deepEqual(cached.names,[installedVersion]);
  assert.equal(cached.css,await readFile(resolve(root,'styles.css'),'utf8'));
  assert.ok(cached.visited);
  assert.equal(cached.legacy,false);
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#stage-list button');
  assert.equal(await page.locator('#state-select').inputValue(),'RN');
  assert.equal(await page.locator('#stage-list button').count(),7);
  assert.deepEqual(errors,[]);
  console.log('OK: real worker replaced stale shell, preserved visited SP geography, reopened RN atlas offline');
  await context.close();
} finally {
  await browser?.close();
  await new Promise(done=>server.close(done));
}
