/* Mobile atlas storage regression; renderer alone substituted; no physical device claims. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium, devices} = await import(process.env.BCL_PLAYWRIGHT || 'playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const types = {'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, new URL(req.url, 'http://localhost').pathname.slice(1));
    if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('outside root');
    res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
    res.end(await readFile(path));
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.BCL_CHROMIUM || undefined,args:['--no-proxy-server','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const context = await browser.newContext({...devices['Pixel 7'], serviceWorkers:'block'});
  const page = await context.newPage();
  const origin = 'http://127.0.0.1:' + server.address().port;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  // Exercise real game logic and DOM controls without depending on GPU availability.
  // The renderer alone is substituted; the physics, input and clock are unchanged.
  await page.route('**/src/renderer.mjs', route => route.fulfill({contentType:'text/javascript', body:'export function createRenderer() { return {draw() { return {triangles: 2000}; }, dispose() {}}; }'}));
  await page.goto(origin + '/atlas.html?stage=rn-02');
  await page.locator('#route-graphics').waitFor();
  await page.evaluate(() => {
    window.originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('Synthetic failure', 'QuotaExceededError'); };
  });
  await page.locator('#bike').selectOption('road');
  await page.locator('#atlas-storage-warning').waitFor({timeout:2000});
  assert.match(await page.locator('#atlas-storage-warning').innerText(), /Não foi possível salvar/);
  assert.equal(await page.locator('#bike').inputValue(), 'road');
  await page.locator('#language').selectOption('en');
  assert.match(await page.locator('#atlas-storage-warning').innerText(), /Could not save/);
  await page.locator('#launch').tap();
  await page.locator('#race-canvas[data-triangles]').waitFor();

  await page.locator('#race-storage-warning').waitFor({timeout:2000});
  assert.match(await page.locator('#race-storage-warning').innerText(), /Could not save/);
  await page.locator('#camera').selectOption('helmet');
  assert.match(await page.locator('#race-storage-warning').innerText(), /Could not save/);
  await page.locator('#race-save-retry').tap();
  assert.match(await page.locator('#race-storage-warning').innerText(), /Could not save/);
  await page.locator('#exit').tap();
  assert.match(await page.locator('#atlas-storage-warning').innerText(), /Could not save/);
  await page.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
  await page.locator('#atlas-save-retry').tap();
  assert.equal(await page.locator('#atlas-storage-warning').isHidden(), true);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bcl-atlas-settings-v1')).camera), 'helmet');
  await page.locator('#bike').selectOption('gravel');
  assert.equal(await page.locator('#atlas-storage-warning').isHidden(), true);
  await page.reload();
  assert.equal(await page.locator('#bike').inputValue(), 'gravel');
  assert.equal(await page.locator('#language').inputValue(), 'en');
  assert.equal(await page.locator('#atlas-storage-warning').isHidden(), true);
  console.log('PASS: Pixel 7 emulation, quota failure visible in atlas and race; successful save clears warning and settings survive reload.');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
