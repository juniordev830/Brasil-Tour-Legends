/* Local synthetic storage regression; no external calls or physical device claims. */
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
  browser = await chromium.launch({executablePath:process.env.BCL_CHROMIUM || undefined,args:['--no-proxy-server']});
  const context = await browser.newContext({...devices['Pixel 7']});
  const page = await context.newPage();
  const origin = 'http://127.0.0.1:' + server.address().port;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('bcl-atlas-records-v1', JSON.stringify({'rn-01:mtb':-1,'rn-02:mtb':120}));
    localStorage.setItem('bcl-atlas-career-v1', JSON.stringify({'rn-01':{position:0,time:-3},'rn-02':{position:3,time:120,title:'FAKE-TITLE',uf:'FAKE-UF'},'rn-03':{position:2.5,time:92}}));
  });
  await page.goto(origin + '/atlas.html?stage=rn-01');
  await page.locator('#route-graphics').waitFor();
  assert.match(await page.locator('#career3d-summary').textContent(), /^1\/189/);
  assert.equal(await page.locator('#career3d-list li').count(),1);
  assert.doesNotMatch(await page.locator('#career3d-list').textContent(), /FAKE/);
  await page.locator('#stage-list button').nth(1).click();
  assert.match(await page.locator('#best').innerText(), /02:00\.0/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  console.log('Mobile atlas synthetic progress: valid record retained, corrupt entries ignored, canonical stage title and UF preserved.');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
