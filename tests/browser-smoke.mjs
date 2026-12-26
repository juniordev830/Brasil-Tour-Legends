/*
  Run with Playwright installed: node tests/browser-smoke.mjs
  Optional: BCL_REPLAY=1 runs a complete touch race to test replay exit.
            BCL_PLAYWRIGHT=file:///path/to/playwright/index.mjs
            BCL_CHROMIUM=/path/to/chromium BCL_EVIDENCE=/absolute/output/path
*/
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium, devices } = await import(process.env.BCL_PLAYWRIGHT || 'playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const mount = '/jogos/ciclismo/';
const server = createServer(async (request, response) => {
  const req = new URL(request.url, 'http://localhost');
  try {
    if (!req.pathname.startsWith(mount)) throw new Error('outside test mount');
    const filename = resolve(root, req.pathname.slice(mount.length) || 'index.html');
    if (!filename.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('outside test directory');
    response.setHeader('Content-Type', types[extname(filename)] || 'application/octet-stream');
    response.end(await readFile(filename));
  } catch {
    response.statusCode = 404;
    response.end();
  }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}${mount.slice(0, -1)}`;
const evidence = process.env.BCL_EVIDENCE;
if (evidence) await mkdir(evidence, { recursive: true });

const chromiumArgs = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--no-proxy-server'];
const browser = await chromium.launch({ executablePath: process.env.BCL_CHROMIUM || undefined, args: chromiumArgs });
const issues = [];
async function watch(page) {
  // Existing navigation cases intentionally abandon the active race.
  page.on('dialog', dialog => dialog.accept());
  page.on('pageerror', error => issues.push(error.message));
  page.on('console', message => { if (message.type() === 'error') issues.push(`${message.text()} ${message.location().url}`); });
  page.on('requestfailed', request => issues.push(`${request.failure().errorText} ${request.url()}`));
  page.on('response', response => { if (response.status() >= 400) issues.push(`${response.status()} ${response.url()}`); });
}
async function screen(page, file, fullPage = false) {
  if (evidence) await page.screenshot({ path: resolve(evidence, file), fullPage, animations: 'disabled' });
}
async function measure(page) {
  return page.locator('#race-canvas').evaluate(canvas => ({ ...canvas.dataset, cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight }));
}
async function begin(page) {
  await page.locator('#launch').click();
  await page.locator('#race-canvas[data-triangles]').waitFor();
  assert.ok(Number((await measure(page)).triangles) > 1000);
}
async function touch(page, selector) {
  const target = await page.locator(selector).boundingBox();
  const resting = await page.locator(selector).evaluate(button => getComputedStyle(button).backgroundColor);
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: target.x + target.width/2, y: target.y + target.height/2 }] });
  await page.waitForFunction(() => Number.parseInt(document.getElementById('hud-speed').textContent) >= 7);
  assert.equal(await page.locator(selector).getAttribute('data-active'), '');
  assert.notEqual(await page.locator(selector).evaluate(button => getComputedStyle(button).backgroundColor), resting);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(sel => !document.querySelector(sel).hasAttribute('data-active'), selector);
}

async function overlappingPedalPresses(page) {
  await page.locator('[data-control="pedal"]').evaluate(button => {
    // The real touch/capture path is also exercised by touch() below.
    // Deliver deterministic pointer IDs to cover partial release and late capture loss.
    const capture = button.setPointerCapture;
    button.setPointerCapture = () => {};
    const send = (type, pointerId) => button.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: 'touch' }));
    try {
      send('pointerdown', 11);
      send('pointerdown', 12);
      send('pointerup', 12);
      send('lostpointercapture', 12);
    } finally {
      button.setPointerCapture = capture;
    }
  });
  assert.equal(await page.locator('[data-control="pedal"]').getAttribute('data-active'), '');
  await page.waitForFunction(() => Number.parseInt(document.getElementById('hud-speed').textContent) >= 7,
    null, { timeout: 5000 });
  await page.locator('[data-control="pedal"]').evaluate(button =>
    button.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 11, pointerType: 'touch' })));
  assert.equal(await page.locator('[data-control="pedal"]').getAttribute('data-active'), null);
}

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await desktop.newPage();
  await watch(page);
  assert.equal((await page.request.get(new URL('/atlas.html', origin).href)).status(), 404);
  await page.goto(origin + '/');
  await page.getByRole('button', {name:'Iniciar ultramaratona'}).click();
  await page.getByRole('button', {name:'Ritmo'}).click();
  const prior = await page.locator('#race-clock').innerText();
  assert.notEqual(prior, '00:00:00');
  await page.reload();
  assert.equal(await page.locator('#race-clock').innerText(), prior);
  await page.locator('#current-atlas').click();
  await page.waitForFunction(() => document.getElementById("state-select")?.value === "RN");
  assert.equal(await page.locator('#state-select').inputValue(), 'RN');
  assert.equal(await page.locator('#state-shapes path').count(), 27);
  assert.equal(await page.locator('#stage-list button').count(), 7);
  await page.locator('#reference-image').evaluate(img => img.decode());
  await page.locator('#route-graphics').waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await screen(page, 'atlas-brasil.png', true);
  // An unavailable renderer returns to the atlas and focuses the retry action.
  await page.evaluate(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (this.id === 'race-canvas' && kind === 'webgl2') {
        HTMLCanvasElement.prototype.getContext = getContext;
        return null;
      }
      return getContext.call(this, kind, ...args);
    };
  });
  await page.locator('#launch').click();
  await page.locator('#load-status').getByText('Corrida 3D indisponível.', { exact: false }).waitFor();
  assert.ok(await page.locator('#ride-screen').isHidden());
  assert.ok(await page.locator('#launch').evaluate(button => document.activeElement === button));
  await begin(page);
  assert.equal(await page.locator('#load-status').textContent(), '');
  const defaultStats = await measure(page);
  const videoFrames = [];
  let capture;
  if (process.env.BCL_VIDEO && evidence) {
    capture = await desktop.newCDPSession(page);
    capture.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
      videoFrames.push({ data, timestamp: metadata.timestamp });
      void capture.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await capture.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 1120, maxHeight: 780, everyNthFrame: 1 });
  }
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => Number.parseInt(document.getElementById('hud-speed').textContent) > 15);
  await screen(page, 'corrida-natal.png');
  await page.keyboard.press('KeyC');
  assert.equal(await page.locator('#camera').inputValue(), 'helmet');
  await page.locator('#camera').selectOption('drone');
  await page.waitForTimeout(1200);
  await screen(page, 'drone-natal.png');
  if (capture) {
    await capture.send('Page.stopScreencast');
    if (videoFrames.length > 1) {
      const escaped = [];
      for (const [i, frame] of videoFrames.entries()) {
        const name = `demo-${String(i).padStart(4, '0')}.jpg`;
        await writeFile(resolve(evidence, name), Buffer.from(frame.data, 'base64'));
        const duration = videoFrames[i + 1]?.timestamp - frame.timestamp;
        escaped.push(`file '${name}'`);
        escaped.push(`duration ${Number.isFinite(duration) ? Math.max(.03, duration).toFixed(4) : '0.15'}`);
        if (i === videoFrames.length - 1) escaped.push(`file '${name}'`);
      }
      await writeFile(resolve(evidence, 'demo-frames.txt'), escaped.join('\n') + '\n');
    }
  }
  await page.keyboard.up('ArrowUp');
  await page.locator('#pause').click();
  const paused = await page.locator('#hud-time').innerText();
  await page.waitForTimeout(180);
  assert.equal(await page.locator('#hud-time').innerText(), paused);
  const pedal = page.locator('[data-control="pedal"]');
  await page.keyboard.down('ArrowUp'); // Press during the pause.
  await page.locator('#pause').click();
  await page.keyboard.down('ArrowUp'); // Repeat while the same key remains held.
  assert.equal(await pedal.getAttribute('data-active'), null);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowUp');
  assert.equal(await pedal.getAttribute('data-active'), '');
  await page.keyboard.up('ArrowUp');
  await page.locator('#exit').click();

  await page.locator('#state-select').selectOption('AM');
  assert.equal(await page.locator('#stage-list button').count(), 7);
  assert.match(await page.locator('#route-provenance').innerText(), /regional/);
  await page.locator('#stage-list button').nth(1).click();
  await page.waitForFunction(() => document.getElementById("elevation-summary").textContent.includes("Mapzen"));
  await page.locator('#language').selectOption('en');
  assert.equal(await page.locator('#launch').innerText(), 'Start 3D race');
  await page.locator('#language').selectOption('es');
  assert.equal(await page.locator('#launch').innerText(), 'Iniciar carrera 3D');
  await page.locator('#language').selectOption('pt-BR');
  await page.locator('#bike').selectOption('gravel');
  await page.locator('#quality').selectOption('high');
  await begin(page);
  const highStats = await measure(page);
  await screen(page, 'corrida-amazonia.png');
  await page.locator('#exit').click();

  await page.locator('#state-select').selectOption('RN');
  await page.locator('#stage-list button').nth(5).click();
  await page.locator('#quality').selectOption('ultra');
  await begin(page);
  const ultraStats = await measure(page);
  await page.locator('#camera').selectOption('drone');
  await screen(page, 'corrida-serido.png');
  await desktop.close();

  const mobile = await browser.newContext({ ...devices['Pixel 7'] });
  const phone = await mobile.newPage();
  await watch(phone);
  await phone.goto(origin + '/index.html');
  // A previously visited stage must survive the service-worker version change.
  await phone.evaluate(async () => {
    const previous = await caches.open('bcl-v31');
    const file = new URL('./data/rn/rn-06.json', location.href);
    await previous.put(file, await fetch(file));
  });
  await phone.goto(origin + '/atlas.html?stage=rn-03');
  assert.equal(await phone.locator('#quality').inputValue(), 'low');
  assert.equal(await phone.locator('#route-title').innerText(), 'Rota dos Ventos');
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await phone.evaluate(async () => (await navigator.serviceWorker.ready).scope), origin + '/');
  const manifest = await phone.request.get(origin + '/manifest.webmanifest');
  assert.equal((await manifest.json()).display, 'standalone');
  const touchLabels = {"pt-BR": ["Virar à esquerda", "Virar à direita", "Frear", "Pedalar", "Sprint"], "en": ["Steer left", "Steer right", "Brake", "Pedal", "Sprint"], "es": ["Girar a la izquierda", "Girar a la derecha", "Frenar", "Pedalear", "Esprintar"]};
  for (const lang of ['en', 'es', 'pt-BR']) {
    await phone.locator('#language').selectOption(lang);
    assert.deepEqual(await phone.locator('#touch button').evaluateAll(buttons =>
      buttons.map(button => button.getAttribute('aria-label'))), touchLabels[lang]);
  }
  await begin(phone);
  for (const label of touchLabels['pt-BR']) {
    await phone.getByRole('button', { name: label, exact: true }).waitFor();
  }
  await overlappingPedalPresses(phone);
  await touch(phone, '[data-control="pedal"]');
  const androidStats = await measure(phone);
  assert.ok(Number(androidStats.width) < 400, JSON.stringify(androidStats));
  assert.ok(Number(androidStats.calls) < 95, JSON.stringify(androidStats));
  assert.ok(Number(androidStats.triangles) < 26000, JSON.stringify(androidStats));
  assert.ok(Number(androidStats.calls) < Number(highStats.calls), JSON.stringify({ highStats, androidStats }));
  await screen(phone, 'android-rota-dos-ventos.png');
  await phone.locator('#exit').click();
  await mobile.setOffline(true);
  await phone.reload();
  await phone.locator('#route-graphics').waitFor();
  await begin(phone);
  await phone.locator('#exit').click();
  await phone.locator('#stage-list button').nth(5).click();
  await phone.locator('#route-graphics').waitFor();
  await begin(phone);
  const narrow = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', viewport: { width: 320, height: 700 } });
  const smallPhone = await narrow.newPage();
  await watch(smallPhone);
  await smallPhone.goto(origin + '/atlas.html?stage=rn-02');
  await smallPhone.locator('#state-shapes [data-uf="RN"]').press('Enter');
  assert.equal(await smallPhone.locator('#stage-list [data-stage="rn-02"]').getAttribute('aria-pressed'), 'true',
    'Reabrir o mesmo estado no mapa deve manter a etapa selecionada');
  await smallPhone.locator('#state-shapes [data-uf="RN"]').dispatchEvent('click');
  assert.equal(await smallPhone.locator('#stage-list [data-stage="rn-02"]').getAttribute('aria-pressed'), 'true');
  await smallPhone.locator('#state-shapes [data-uf="AM"]').dispatchEvent('click');
  assert.equal(await smallPhone.locator('#state-select').inputValue(), 'AM');
  assert.equal(await smallPhone.locator('#stage-list button').first().getAttribute('aria-pressed'), 'true');
  await smallPhone.goto(origin + '/atlas.html?stage=rn-02');


  const setupTargets = await smallPhone.locator('#state-select, .setup-panel select').evaluateAll(items =>
    items.map(item => item.getBoundingClientRect().height));
  assert.equal(setupTargets.length, 6);
  assert.ok(setupTargets.every(height => height >= 44), 'Seletores do atlas devem ter 44 px no toque');
  await smallPhone.evaluate(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (this.id === 'race-canvas' && kind === 'webgl2') {
        HTMLCanvasElement.prototype.getContext = getContext;
        return null;
      }
      return getContext.call(this, kind, ...args);
    };
  });
  await smallPhone.locator('#launch').tap();
  await smallPhone.locator('#load-status').getByText('Corrida 3D indisponível.', { exact: false }).waitFor();
  await smallPhone.locator('#stage-list [data-stage="rn-03"]').tap();
  assert.equal(await smallPhone.locator('#load-status').textContent(), '',
    'O erro da etapa anterior não acompanha a nova seleção');
  await smallPhone.goto(origin + '/atlas.html?stage=rn-02');
  const stageTargets = await smallPhone.locator('#stage-list button').evaluateAll(buttons =>
    buttons.map(button => button.getBoundingClientRect().height));
  assert.ok(stageTargets.length > 1 && stageTargets.every(height => height >= 44),
    'Etapas no atlas devem ter alvos de toque de pelo menos 44 px');
  const compactChoices = {
    'pt-BR': ['3ª pessoa', '1ª pessoa', 'Cinema'],
    en: ['Chase', 'First person', 'Cinema'],
    es: ['3.ª persona', '1.ª persona', 'Cine'],
  };
  for (const lang of ['en', 'es', 'pt-BR']) {
    await smallPhone.locator('#language').selectOption(lang);
    assert.deepEqual(await smallPhone.locator('#camera option').evaluateAll(
      options => [options[0].textContent, options[1].textContent, options[4].textContent]), compactChoices[lang]);
  }
  let rendererRequested, releaseRenderer;
  const requested = new Promise(resolve => { rendererRequested = resolve; });
  const release = new Promise(resolve => { releaseRenderer = resolve; });
  await smallPhone.route('**/src/renderer.mjs', async route => {
    rendererRequested();
    await release;
    await route.continue();
  }, { times: 1 });
  await smallPhone.locator('#launch').tap();
  await requested;
  const setupLocked = await smallPhone.locator('#state-select, .setup-panel select, #stage-list button')
    .evaluateAll(items => items.every(item => item.disabled));
  releaseRenderer();
  assert.ok(setupLocked, 'A preparação e as etapas ficam bloqueadas durante o carregamento da corrida');
  await smallPhone.locator('#race-canvas[data-triangles]').waitFor();
  assert.equal(await smallPhone.locator('#bike').isDisabled(), false);

  assert.ok(await smallPhone.locator('#drink').isDisabled(), 'Água indisponível com hidratação cheia');
  assert.ok(await smallPhone.locator('#eat').isDisabled(), 'Alimento indisponível com energia cheia');
  await smallPhone.locator('#camera').selectOption('helmet');
  await smallPhone.setViewportSize({ width: 500, height: 700 });
  await smallPhone.waitForFunction(() => document.querySelector('#camera option:checked').textContent === 'Primeira pessoa');
  assert.equal(await smallPhone.locator('#camera').inputValue(), 'helmet');
  await smallPhone.setViewportSize({ width: 320, height: 700 });
  await smallPhone.waitForFunction(() => document.querySelector('#camera option:checked').textContent === '1ª pessoa');
  assert.equal(await smallPhone.locator('#camera').inputValue(), 'helmet');
  const fits = await smallPhone.locator('#camera').evaluate(select => {
    const ctx = document.createElement('canvas').getContext('2d');
    const css = getComputedStyle(select);
    ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const width = select.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 20;
    return [...select.options].every(option => ctx.measureText(option.textContent).width <= width);
  });
  assert.ok(fits, 'Os nomes compactos cabem ao lado do indicador do seletor');
  await smallPhone.locator('#camera').selectOption('chase');
  await screen(smallPhone, 'genipabu-320.png');
  const smallStats = await measure(smallPhone);
  assert.equal(await smallPhone.locator('#race-title').innerText(), 'Dunas de Genipabu');
  assert.ok(Number(smallStats.calls) < 95 && Number(smallStats.triangles) < 26000, JSON.stringify(smallStats));
  // HUD refreshes the clock but should not replace unchanged accessibility text.
  await smallPhone.evaluate(() => {
    window.stableRaceHud = {
      label: document.querySelector('#hud-time').previousElementSibling.firstChild,
      clock: document.querySelector('#hud-time').textContent
    };
  });
  await touch(smallPhone, '[data-control="pedal"]');
  await smallPhone.waitForFunction(() => document.querySelector('#hud-time').textContent !== window.stableRaceHud.clock);
  assert.ok(await smallPhone.evaluate(() =>
    document.querySelector('#hud-time').previousElementSibling.firstChild === window.stableRaceHud.label));
  // Changing the native camera select must not interrupt repeated navigation.
  await smallPhone.locator("#camera").focus();
  await smallPhone.locator("#camera").press("ArrowDown");
  assert.equal(await smallPhone.locator("#camera").inputValue(), "helmet");
  assert.equal(await smallPhone.evaluate(() => document.activeElement.id), "camera");
  await smallPhone.keyboard.press("ArrowDown");
  assert.equal(await smallPhone.locator("#camera").inputValue(), "side");
  await smallPhone.locator("#camera").selectOption("chase");
  await smallPhone.locator("#viewport").focus();
  const targets = await smallPhone.locator('#viewport').evaluate(viewport => {
    const bounds = viewport.getBoundingClientRect();
    const groups = [...viewport.querySelectorAll('#touch > div')].map(group =>
      [...group.querySelectorAll('button')].map(btn => btn.getBoundingClientRect()));
    const hud = viewport.querySelector('.hud').getBoundingClientRect();
    const actions = viewport.querySelector('.race-actions').getBoundingClientRect();
    return {
      separated: hud.right + 6 <= actions.left && actions.right <= bounds.right,
      inside: groups.flat().every(r => r.width >= 45 && r.height >= 45 && r.left >= bounds.left && r.right <= bounds.right),
      spaced: groups.every(group => group.slice(1).every((r, i) => r.left - group[i].right >= 6)),
      actions: [...viewport.querySelectorAll('.race-actions button, .race-actions select')]
        .every(el => el.getBoundingClientRect().height >= 44)
    };
  });
  assert.deepEqual(targets, { separated: true, inside: true, spaced: true, actions: true });
  const longPressMenu = await smallPhone.locator('[data-control="pedal"]').evaluate(button => ({
    control: button.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
    outside: document.querySelector('#viewport').dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
  }));
  assert.deepEqual(longPressMenu, { control: false, outside: true });
  await smallPhone.locator('#pause').press('Enter');
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Continuar');
  assert.equal(await smallPhone.evaluate(() => document.activeElement.id), 'pause',
    'A pausa pelo teclado deve manter o botão Continuar focado');
  await smallPhone.keyboard.press('Enter');
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Pausar');
  assert.equal(await smallPhone.evaluate(() => document.activeElement.id), 'viewport');
  await touch(smallPhone, '[data-control="pedal"]');
  // A native overlay or another window can steal focus without hiding the page.
  await smallPhone.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Continuar');
  const unfocusedClock = await smallPhone.locator('#hud-time').innerText();
  await smallPhone.waitForTimeout(350);
  assert.equal(await smallPhone.locator('#hud-time').innerText(), unfocusedClock);
  await smallPhone.evaluate(() => window.dispatchEvent(new Event('focus')));
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Continuar');
  assert.equal(await smallPhone.locator('#touch button:disabled').count(), 5);
  await smallPhone.locator('#pause').tap();
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Pausar');
  // Simulate an Android app switch while Chromium keeps firing animation frames.
  await smallPhone.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Continuar');
  assert.equal(await smallPhone.locator('#race-notice').innerText(), 'Corrida pausada. Selecione Continuar.');
  const touchControlsEnabled = () => smallPhone.locator('#touch button').evaluateAll(buttons =>
    buttons.every(button => !button.disabled));
  assert.equal(await smallPhone.locator('#touch button:disabled').count(), 5);
  const hiddenClock = await smallPhone.locator('#hud-time').innerText();
  await smallPhone.locator('#pause').evaluate(button => button.click());
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Continuar');
  await smallPhone.waitForTimeout(350);
  assert.equal(await smallPhone.locator('#hud-time').innerText(), hiddenClock);
  await smallPhone.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await smallPhone.locator('#pause').innerText(), 'Continuar');
  assert.equal(await smallPhone.locator('#touch button:disabled').count(), 5);
  for (const [language, label] of [['en', 'Resume'], ['es', 'Continuar'], ['pt-BR', 'Continuar']]) {
    await smallPhone.locator('#language').selectOption(language);
    assert.equal(await smallPhone.locator('#pause').innerText(), label,
      'Trocar idioma durante a pausa deve manter a ação de continuar');
  }
  await smallPhone.locator('#pause').tap();
  assert.ok(await touchControlsEnabled());
  assert.doesNotMatch(await smallPhone.locator('#race-notice').innerText(), /Corrida pausada/);
  await smallPhone.waitForFunction(prior => document.querySelector('#hud-time').textContent !== prior, hiddenClock);
  await smallPhone.setViewportSize({ width: 600, height: 300 });
  assert.equal(await smallPhone.locator('#hud > div:visible').count(), 6);
  for (const id of ['speed', 'position', 'distance', 'time', 'energy', 'hydration']) {
    assert.ok(await smallPhone.locator('#hud-' + id).isVisible(), id);
  }
  const landscape = await smallPhone.locator('#viewport').evaluate(viewport => {
    const hud = viewport.querySelector('.hud').getBoundingClientRect();
    const touch = viewport.querySelector('#touch').getBoundingClientRect();
    return { clear: hud.bottom + 12 <= touch.top, size: [...viewport.querySelectorAll('#touch button')].every(
      button => button.getBoundingClientRect().height >= 45) };
  });
  assert.deepEqual(landscape, { clear: true, size: true });
  await smallPhone.setViewportSize({ width: 320, height: 700 });
  assert.equal(await smallPhone.locator('#hud > div:visible').count(), 8);
  await smallPhone.locator('#exit').tap();
  await smallPhone.waitForFunction(() => {
    const launch = document.querySelector('#launch');
    const bounds = launch.getBoundingClientRect();
    return document.activeElement === launch && bounds.top >= 0 && bounds.bottom <= innerHeight;
  }, null, { timeout: 3000 });
  if (process.env.BCL_REPLAY === '1') {
    await smallPhone.locator('#bike').selectOption('gravel');
    await smallPhone.locator('#tires').selectOption('grip');
    await smallPhone.locator('#language').selectOption('en');
    await begin(smallPhone);
    const pedal = smallPhone.locator('[data-control="pedal"]');
    await pedal.scrollIntoViewIfNeeded();
    const target = await pedal.boundingBox();
    const cdp = await narrow.newCDPSession(smallPhone);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: target.x + target.width / 2, y: target.y + target.height / 2 }]
    });
    const results = smallPhone.locator('#results');
    try {
      await results.waitFor({ state: 'visible', timeout: 240000 });
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    const saveState = () => smallPhone.evaluate(() => [
      localStorage.getItem('bcl-atlas-records-v1'), localStorage.getItem('bcl-atlas-career-v1')
    ]);
    const before = await saveState();
    assert.ok(JSON.parse(before[0])['rn-02:gravel'] > 0);
    const replay = smallPhone.locator('#replay');
    const stop = smallPhone.locator('#pause');
    await replay.tap();
    assert.ok(await results.isHidden());
    assert.ok(await smallPhone.locator('#touch').isHidden(), 'Comandos de corrida não devem cobrir o replay');
    assert.equal(await smallPhone.locator('#race-notice').evaluate(el => getComputedStyle(el).bottom), '14px');
    await smallPhone.setViewportSize({ width: 600, height: 300 });
    assert.ok(await smallPhone.locator('#touch').isHidden());
    assert.ok(await stop.isVisible());
    await smallPhone.setViewportSize({ width: 320, height: 700 });
    for (const [locale, label] of [['es', 'Salir de la repetición'], ['pt-BR', 'Encerrar replay'], ['en', 'End replay']]) {
      await smallPhone.locator('#language').selectOption(locale);
      assert.equal(await stop.innerText(), label);
      assert.ok(await stop.evaluate(button => {
        const b = button.getBoundingClientRect();
        const hud = document.querySelector('.hud').getBoundingClientRect();
        const viewport = document.querySelector('#viewport').getBoundingClientRect();
        return b.height >= 44 && b.left >= hud.right && b.right <= viewport.right;
      }), 'O botão de encerrar não invade o HUD nem é cortado');
    }
    assert.ok(await stop.isEnabled());
    await stop.tap();
    assert.ok(await results.isVisible());
    assert.ok(await stop.isDisabled());
    assert.equal(await stop.innerText(), 'Pause');
    assert.equal(await smallPhone.locator('#camera').inputValue(), 'finish');
    await replay.press('Enter');
    assert.ok(await results.isHidden());
    await smallPhone.keyboard.press('Escape');
    assert.ok(await results.isVisible());
    assert.equal(await smallPhone.evaluate(() => document.activeElement.id), 'replay');
    assert.deepEqual(await saveState(), before);
    assert.ok(await smallPhone.locator('#touch').isHidden());
    await smallPhone.locator('#restart').tap();
    await pedal.waitFor({ state: 'visible' });
    assert.ok(await pedal.isEnabled());
    await touch(smallPhone, '[data-control="pedal"]');
    console.log('Replay: toque e Esc retornam aos resultados sem alterar recorde ou carreira.');
  }
  await narrow.close();
  await mobile.close();

  const result = { chromium: browser.version(), defaultStats, highStats, ultraStats, androidStats, smallStats, errors: issues, videoFrames: videoFrames.length };
  if (evidence) await writeFile(resolve(evidence, 'medicoes.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
  await new Promise(done => server.close(done));
}
