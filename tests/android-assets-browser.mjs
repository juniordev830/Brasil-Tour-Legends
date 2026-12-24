// Browser emulation of the packaged origin, not an Android WebView test.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { stage } from '../tools/stage-android.mjs';

const { chromium } = await import(process.env.BCL_PLAYWRIGHT || 'playwright');
const parent = await mkdtemp(join(tmpdir(), 'bcl-offline-'));
let browser;
try {
  const target = join(parent, 'www');
  const packaged = new Set(await stage(target));
  const origin = 'https://appassets.androidplatform.net';
  const prefix = '/assets/';
  const types = { '.html':'text/html', '.css':'text/css', '.mjs':'text/javascript',
    '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.webp':'image/webp',
    '.webmanifest':'application/manifest+json' };
  browser = await chromium.launch({ executablePath: process.env.BCL_CHROMIUM, args:['--no-sandbox'] });
  const context = await browser.newContext({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  const seen = new Set(), errors = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname.slice(prefix.length);
    if (url.origin !== origin || !url.pathname.startsWith(prefix) || !packaged.has(path)) {
      errors.push('Unexpected request: ' + url.href);
      return route.abort();
    }
    seen.add(path);
    await route.fulfill({body:await readFile(join(target,path)),contentType:types[extname(path)] || 'application/octet-stream'});
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + prefix + 'atlas.html?uf=RN');
  await page.locator('#route-graphics').waitFor();
  assert.equal(await page.locator('#state-select option').count(), 27);
  assert.ok(seen.has('data/rn/rn-01.json'));
  const amazon = page.waitForResponse(response => response.url().endsWith('/data/national/am.json'));
  await page.locator('#state-select').selectOption('AM');
  await amazon;
  await page.waitForFunction(() => document.getElementById('state-name').textContent.includes('Amazonas'));
  assert.ok(seen.has('data/national/am.json'));
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.getByRole('link', {name:'Campeonato tático'}).tap();
  await page.locator('#region').waitFor();
  assert.ok(await page.locator('#events').locator('button').count() > 0);
  assert.deepEqual(errors, []);
  console.log('PASS: staged appassets origin RN/AM, 27 UFs, no service worker, mobile viewport, tactical navigation, no remote requests');
} finally {
  if (browser) await browser.close();
  await rm(parent, {recursive:true,force:true});
}
