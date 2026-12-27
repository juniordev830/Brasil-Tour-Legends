/* Mobile focus regression with simulated window events; no physical device claims. */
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
  await page.locator('#launch').tap();
  await page.locator('#race-canvas[data-triangles]').waitFor();
  const pedal = page.locator('[data-control="pedal"]');
  // A focused touch control must also be usable with a connected keyboard.
  await pedal.focus();
  await page.keyboard.down('Space');
  assert.equal(await pedal.getAttribute('data-active'), '', 'Space activates focused pedal');
  await page.waitForFunction(() => Number.parseInt(document.getElementById('hud-speed').textContent) >= 2);
  await page.keyboard.down('Enter');
  await page.keyboard.up('Space');
  assert.equal(await pedal.getAttribute('data-active'), '', 'releasing one key preserves the other');
  await page.keyboard.up('Enter');
  assert.equal(await pedal.getAttribute('data-active'), null);
  await page.keyboard.down('Space');
  await page.locator('#pause').focus();
  assert.equal(await pedal.getAttribute('data-active'), null, 'moving focus releases keyboard control');
  await page.keyboard.up('Space');
  const bounds = await pedal.boundingBox();
  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:bounds.x+bounds.width/2, y:bounds.y+bounds.height/2}]});
  await page.waitForFunction(() => Number.parseInt(document.getElementById('hud-speed').textContent) >= 7);
  assert.equal(await pedal.getAttribute('data-active'), '');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.locator('#pause').innerText(), 'Continuar');
  assert.equal(await pedal.getAttribute('data-active'), null);
  const pausedClock = await page.locator('#hud-time').innerText();
  await client.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#hud-time').innerText(), pausedClock);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  assert.equal(await page.locator('#pause').innerText(), 'Continuar');
  assert.equal(await page.locator('#touch button:disabled').count(), 5);
  await page.locator('#pause').tap();
  assert.equal(await page.locator('#pause').innerText(), 'Pausar');
  await page.waitForFunction(prior => document.querySelector('#hud-time').textContent !== prior, pausedClock);
  // Keyboard escape must work when focus remains on a race button.
  await page.locator('#exit').focus();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#pause').innerText(), 'Continuar');
  assert.equal(await page.locator('#exit').evaluate(el => document.activeElement === el), true);
  // A repeated keydown should not flip pause state back.
  await page.locator('#exit').dispatchEvent('keydown', {code:'Escape', key:'Escape', repeat:true});
  assert.equal(await page.locator('#pause').innerText(), 'Continuar');
  const keyboardClock = await page.locator('#hud-time').innerText();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#hud-time').innerText(), keyboardClock);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#pause').innerText(), 'Pausar');
  await page.waitForFunction(prior => document.querySelector('#hud-time').textContent !== prior, keyboardClock);
  // An open selector can use Escape natively without pausing the race.
  await page.locator('#camera').focus();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#pause').innerText(), 'Pausar');
  // Accidental exit must not discard an active race; resume stays explicit.
  let confirmation = '';
  page.once('dialog', async dialog => { confirmation = dialog.message(); await dialog.dismiss(); });
  await page.locator('#exit').tap();
  assert.match(confirmation, /corrida/i);
  assert.equal(await page.locator('#race-canvas').isVisible(), true);
  assert.equal(await page.locator('#pause').innerText(), 'Continuar');
  const retainedClock = await page.locator('#hud-time').innerText();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#hud-time').innerText(), retainedClock);
  await page.locator('#pause').tap();
  await page.waitForFunction(prior => document.querySelector('#hud-time').textContent !== prior, retainedClock);
  // Other links in the header must not silently abandon the race either.
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('link', {name:'Explorar etapas'}).tap();
  assert.equal(await page.locator('#race-canvas').isVisible(), true);
  // The same-tab data/credits link in the footer must not discard a race.
  let footerConfirmation = '';
  page.once('dialog', async dialog => { footerConfirmation = dialog.message(); await dialog.dismiss(); });
  const raceUrl = page.url();
  await page.locator('.footer a').tap();
  assert.match(footerConfirmation, /corrida/i);
  assert.equal(page.url(), raceUrl);
  assert.equal(await page.locator('#race-canvas').isVisible(), true);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#exit').tap();
  assert.equal(await page.locator('#atlas').isVisible(), true);
  console.log('PASS: Pixel 7 emulation (renderer substituted), focus loss pauses clock and releases touch; keyboard Escape with button focus; focused touch controls support keyboard holds; explicit resume; cancel/confirm race exit');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
