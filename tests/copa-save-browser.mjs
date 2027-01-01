// Optional local browser regression: BCL_CHROMIUM and BCL_PLAYWRIGHT may select installed tools.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const { chromium } = await import(process.env.BCL_PLAYWRIGHT || 'playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const files = new Map([['/', 'index.html'], ['/index.html', 'index.html'], ['/copa.js', 'copa.js'],
    ['/mtb.js', 'mtb.js'], ['/styles.css', 'styles.css'], ['/copa.css', 'copa.css']]);
const server = createServer(async (req, res) => {
  try {
    const file = files.get(new URL(req.url, 'http://localhost').pathname);
    if (!file) throw new Error('Not a test asset');
    res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' :
      file.endsWith('.css') ? 'text/css' : 'text/html');
    res.end(await readFile(resolve(root, file)));
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({ executablePath: process.env.BCL_CHROMIUM, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  // A keyboard user must remain on the selected event after the list rerenders.
  const eventButtons = page.locator('#events button');
  const alternate = eventButtons.nth(1);
  const alternateName = await alternate.textContent();
  await alternate.focus();
  await page.keyboard.press('Enter');
  assert.equal(await alternate.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), alternateName,
    'event selection must retain keyboard focus');
  await page.keyboard.press('Tab');
  assert.equal(await eventButtons.nth(2).evaluate(el => el === document.activeElement), true,
    'Tab continues from the newly selected event');
  const key = 'uci-copa-mtb-v1';
  const starter = page.locator('#start');
  const clock = page.locator('#race-clock');
  async function restore(value) {
    await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key, value });
    await page.reload();
  }
  const base = { uf:'RN', mode:'solo', profile:'allround', records:{'solo:RN':2, 'solo:PB':'invalid'}, active:true };
  await restore({...base, actions:Array(28).fill('invalid')});
  assert.equal(await starter.isEnabled(), true, 'invalid action log must not lock the race');
  assert.match(await page.locator('#championship').textContent(), /1\/27 eventos/);
  await starter.tap();
  await page.getByRole('button', {name:'Ritmo'}).tap();
  const before = await clock.textContent();
  assert.notEqual(before, '00:00:00');
  await page.reload();
  assert.equal(await clock.textContent(), before, 'valid progress is restored');
  assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).records['solo:RN'], key), 2);
  assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).records['solo:PB'], key), undefined);
  await restore({...base, profile:'unknown', actions:['steady']});
  assert.equal(await starter.isEnabled(), true, 'invalid profile cannot replay progress under a different profile');
  assert.match(await page.locator('#championship').textContent(), /1\/27 eventos/);
  await restore({...base, actions:Array(28).fill('steady')});
  assert.equal(await page.locator('#stage').textContent(), 'Ultramaratona concluída');
  assert.equal(await starter.isEnabled(), true);
  assert.equal(await page.getByRole('button', {name:'Ritmo'}).isDisabled(), true);
  assert.match(await page.locator('#championship').textContent(), /1\/27 eventos/);
  await starter.tap();
  await page.getByRole('button', {name:'Ritmo'}).tap();
  const inProgress = await clock.textContent();
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', {name:'Abandonar partida'}).tap({timeout:2000});
  assert.equal(await clock.textContent(), inProgress);
  assert.equal(await starter.isDisabled(), true);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name:'Abandonar partida'}).tap();
  assert.equal(await starter.isEnabled(), true);
  assert.equal(await page.locator('#race').isHidden(), true);
  await page.reload();
  assert.equal(await starter.isEnabled(), true);
  assert.match(await page.locator('#championship').textContent(), /1\/27 eventos/);
  // A denied save must be visible; a later successful save clears the warning.
  await page.evaluate(() => {
    window.originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('Fixture', 'QuotaExceededError'); };
  });
  await starter.tap();
  await page.getByRole('button', {name:'Ritmo'}).tap();
  await page.getByRole('alert').filter({ hasText:'Não foi possível salvar' }).waitFor({timeout:2000});
  await page.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
  await page.getByRole('button', {name:'Poupar'}).tap();
  assert.equal(await page.locator('#storage-warning').isHidden(), true);
  assert.deepEqual(errors, []);
  console.log('PASS: tactical mobile save recovery, valid record preservation and race reload');
} finally {
  await browser.close();
  await new Promise(done => server.close(done));
}
