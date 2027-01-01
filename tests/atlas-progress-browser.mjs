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
  const context = await browser.newContext({...devices['Pixel 7'], serviceWorkers:'block'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const origin = 'http://127.0.0.1:' + server.address().port;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  // A renderer substitute keeps this test independent of WebGL availability.
  await page.route('**/src/renderer.mjs', route => route.fulfill({contentType:'text/javascript', body:'export function createRenderer() { return {draw() { return {triangles: 2000}; }, dispose() {}}; }'}));
  await page.addInitScript(() => {
    localStorage.setItem('bcl-atlas-records-v1', JSON.stringify({'rn-01:mtb':-1,'rn-02:mtb':120,'rn-04:mtb':110}));
    localStorage.setItem('bcl-atlas-career-v1', JSON.stringify({'rn-01':{position:0,time:-3},'rn-02':{position:3,time:120,title:'FAKE-TITLE',uf:'FAKE-UF'},'rn-03':{position:2.5,time:92}}));
  });
  await page.goto(origin + '/atlas.html?stage=rn-01');
  await page.locator('#route-graphics').waitFor();
  assert.match(await page.locator('#career3d-summary').textContent(), /^1\/189/);
  assert.equal(await page.locator('#career3d-list li').count(),1);
  assert.doesNotMatch(await page.locator('#career3d-list').textContent(), /FAKE/);
  await page.locator('#stage-list button').nth(1).click();
  assert.match(await page.locator('#best').innerText(), /02:00\.0/);
  // The state list should identify completed stages without opening career.
  const stateProgress = page.locator('#state-progress');
  const nationalProgress = page.locator('#national-progress');
  const rnOption = page.locator('#state-select option[value=RN]');
  assert.equal(await nationalProgress.innerText(), 'Etapas concluídas no Brasil: 1/189');
  assert.match(await rnOption.textContent(), /^1\/7 · RN ·/);
  const completed = page.locator('#stage-list [data-stage="rn-02"]');
  assert.equal(await stateProgress.innerText({timeout:5000}), 'Etapas concluídas: 1/7');
  assert.match(await completed.innerText(), /Etapa concluída/);
  assert.equal(await page.locator('#stage-list [data-stage="rn-01"] .stage-completion').isVisible(), false);
  assert.equal(await page.locator('#stage-list [data-stage="rn-03"] .stage-completion').isVisible(), false);
  assert.equal(await page.locator('#stage-list [data-stage="rn-04"] .stage-completion').isVisible(), false); // record alone is not career completion
  assert.equal(await completed.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#stage-list .stage-completion:visible').count(), 1);
  const beforePick = await page.evaluate(() => localStorage.getItem('bcl-atlas-career-v1'));
  const pending = page.locator('#first-pending');
  assert.equal(await pending.isEnabled(), true);
  await pending.tap();
  assert.equal(await page.locator('#stage-list [data-stage="rn-01"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#stage-list [data-stage="rn-01"]').evaluate(el => el === document.activeElement), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('bcl-atlas-career-v1')), beforePick);
  await page.locator('#language').selectOption('en');
  assert.equal(await pending.innerText(), 'First unfinished stage');
  assert.equal(await stateProgress.innerText(), 'Stages finished: 1/7');
  assert.equal(await nationalProgress.innerText(), 'Stages finished in Brazil: 1/189');
  assert.match(await completed.innerText(), /Stage finished/);
  await page.locator('#language').selectOption('es');
  assert.equal(await stateProgress.innerText(), 'Etapas completadas: 1/7');
  assert.equal(await pending.innerText(), 'Primera etapa pendiente');
  assert.match(await completed.innerText(), /Etapa completada/);
  await page.locator('#state-select').selectOption('AC');
  assert.equal(await stateProgress.innerText(), 'Etapas completadas: 0/7');
  assert.equal(await page.locator('#stage-list .stage-completion:visible').count(), 0);
  await page.locator('#state-select').selectOption('RN');
  assert.equal(await stateProgress.innerText(), 'Etapas completadas: 1/7');
  assert.equal(await page.locator('#stage-list .stage-completion:visible').count(), 1);
  // Stage names can wrap on a narrow device while retaining full status text.
  await page.setViewportSize({width:320,height:720});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await completed.evaluate(button => button.scrollWidth <= button.clientWidth), true);
  assert.equal(await page.getByRole('button', {name:/Etapa completada/}).count(),1);
  if (process.env.BCL_PROGRESS_SCREENSHOT) {
    await completed.scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.BCL_PROGRESS_SCREENSHOT});
  }
  // Finish a previously uncompleted fictional race. Advance the game clock in
  // 50 ms frames using short timers; the course, inputs and physics are real.
  await page.evaluate(() => {
    let frameTime = performance.now();
    window.requestAnimationFrame = callback => setTimeout(() => callback(frameTime += 50), 0);
    window.cancelAnimationFrame = id => clearTimeout(id);
  });
  await page.locator('#stage-list [data-stage="rn-01"]').tap();
  await page.locator('#launch').tap();
  await page.locator('#race-canvas[data-triangles]').waitFor();
  await page.keyboard.down('w');
  try {
    await page.locator('#results').waitFor({state:'visible',timeout:60000});
  } finally {
    await page.keyboard.up('w');
  }
  assert.equal(await page.getByRole('progressbar', {name:'Progreso de la etapa'}).evaluate(el => el.value), 100);
  const heading = page.locator('#results h3');
  assert.equal(await heading.evaluate(element => document.activeElement === element), true, 'Completion must move focus to the result heading');
  // The page uses smooth scrolling; wait for the heading to enter the viewport.
  await page.waitForFunction(() => {
    const bounds = document.querySelector('#results h3').getBoundingClientRect();
    return bounds.top >= 0 && bounds.bottom <= innerHeight;
  });
  // An interrupted replay must return to the saved results rather than
  // running the replay while the window is no longer active.
  const savedProgress = await page.evaluate(() => [localStorage.getItem('bcl-atlas-career-v1'), localStorage.getItem('bcl-atlas-records-v1')]);
  await page.locator('#replay').tap();
  assert.equal(await page.locator('#results').isVisible(), false);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.locator('#results').isVisible(), true);
  assert.equal(await page.locator('#replay').evaluate(el => document.activeElement === el), true);
  assert.equal(await page.locator('#pause').isDisabled(), true);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  assert.equal(await page.locator('#results').isVisible(), true);
  await page.locator('#replay').tap();
  assert.equal(await page.locator('#results').isVisible(), false);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {configurable:true, value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.locator('#results').isVisible(), true);
  assert.equal(await page.locator('#pause').isDisabled(), true);
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('bcl-atlas-career-v1'), localStorage.getItem('bcl-atlas-records-v1')]), savedProgress);
  await page.locator('#exit').tap();
  assert.equal(await stateProgress.innerText(), 'Etapas completadas: 2/7');
  assert.equal(await nationalProgress.innerText(), 'Etapas completadas en Brasil: 2/189');
  assert.match(await rnOption.textContent(), /^2\/7 · RN ·/);
  assert.equal(await page.locator('#state-select').inputValue(), 'RN');
  assert.equal(await page.locator('#stage-list .stage-completion:visible').count(), 2);
  assert.match(await page.locator('#stage-list [data-stage="rn-01"]').innerText(), /Etapa completada/);
  assert.match(await page.locator('#career3d-summary').textContent(), /^2\/189/);
  await pending.tap();
  assert.equal(await page.locator('#stage-list [data-stage="rn-03"]').getAttribute('aria-pressed'), 'true');
  // A fresh page seeded with a fully completed synthetic DF calendar must
  // disable the shortcut without disabling manual route selection.
  await page.addInitScript(() => {
    localStorage.setItem('bcl-atlas-career-v1', JSON.stringify(Object.fromEntries(
      Array.from({length:7}, (_, i) => ['df-0' + (i + 1), {position:1,time:60}]))));
  });
  await page.goto(origin + '/atlas.html?stage=df-01');
  await page.locator('#stage-list button').first().waitFor();
  assert.equal(await pending.isDisabled(), true);
  assert.equal(await page.locator('#stage-list button').first().isEnabled(), true);
  await page.locator('#state-select').selectOption('RN');
  assert.equal(await pending.isEnabled(), true);
  assert.deepEqual(errors, []);
  console.log('PASS: Chromium mobile (renderer substitute and accelerated synthetic clock), validated career progress visible by state, PT/EN/ES, narrow layout, newly completed race focuses and reveals results and updates count without reload; blur and hidden replay interruption restore results without altering saved progress.');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
