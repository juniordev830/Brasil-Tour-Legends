import { boundaries, stages } from '../data/atlas-data.mjs';
import { createCourse, mix } from './course.mjs';
import { bikes, canSupply, createRace, ranking, riders, rivals, supply, teams, tick } from './physics.mjs';
import { photos } from '../data/photos.mjs';
import { colors } from '../data/colors.mjs';
import { languages, translate } from './strings.mjs';
import { cleanAtlasProgress, createAtlasSaver, courseCompletion, firstPendingStage, nationalStageProgress } from './atlas-progress.mjs';

const $ = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const settingsKey = 'bcl-atlas-settings-v1';
const recordsKey = 'bcl-atlas-records-v1';
const statsKey = 'bcl-atlas-career-v1';
const urls = {
  osm: 'https://www.openstreetmap.org/copyright',
  dem: 'https://registry.opendata.aws/copernicus-dem/',
  mapzen: 'https://registry.opendata.aws/terrain-tiles/',
  tourism: 'https://www.mapa.turismo.gov.br/mapa/init.html',
  rn: 'https://www.rn.gov.br/postagem/turismo/'
};
const cameraModes = ['chase', 'helmet', 'side', 'drone', 'cinematic', 'broadcast', 'finish'];
const compactCamera = matchMedia('(max-width: 420px)');
const compactCameraLabels = { chase: 'chaseShort', helmet: 'helmetShort', cinematic: 'cinematicShort', broadcast: 'broadcastShort' };
const tier = ['low', 'medium', 'high', 'ultra'];
const isMobile = matchMedia('(pointer: coarse)').matches || /Android/i.test(navigator.userAgent);
const media = new Map();
const controls = Object.create(null);
const controlSources = new Map();
const touchButtons = new Map([...$('touch').querySelectorAll('button[data-control]')]
  .map(button => [button.dataset.control, button]));
const keyMap = { KeyW: 'pedal', ArrowUp: 'pedal', KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'boost', ShiftRight: 'boost' };
const regions = {
  AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
  ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso',
  PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte', RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina',
  SE: 'Sergipe', SP: 'São Paulo', TO: 'Tocantins'
};

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }
  catch { return {}; }
}
const saver = createAtlasSaver((key, value) => localStorage.setItem(key, value));
function showStorageWarning() {
  for (const view of ['atlas', 'race']) {
    $(view + '-storage-recovery').hidden = !saver.hasPending;
    setTextIfChanged($(view + '-storage-warning'), saver.hasPending ? text('storageWarning') : '');
  }
}
function save(key, value) {
  saver.save(key, value);
  showStorageWarning();
}
function retrySaves() {
  saver.retry();
  showStorageWarning();
  if (!saver.hasPending) $(race ? 'exit' : 'launch').focus({preventScroll: true});
}

const settings = read(settingsKey);
// APK ships every route locally. A service worker could retain stale assets after an upgrade.
const packaged = location.origin === 'https://appassets.androidplatform.net';
const worker = !packaged && 'serviceWorker' in navigator && isSecureContext ?
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).then(() => navigator.serviceWorker.ready).catch(() => null) :
  Promise.resolve(null);
const {records, career} = cleanAtlasProgress(read(recordsKey), read(statsKey), stages, Object.keys(bikes));
if (!settings.quality) settings.quality = isMobile ? 'low' : 'medium';
const params = new URLSearchParams(location.search);
let language = languages.includes(settings.language) ? settings.language : 'pt-BR';
let current = stages.find(([id]) => id === params.get('stage')) ??
  stages.find(([, uf]) => uf === params.get('uf')?.toUpperCase()) ?? stages.find(([, uf]) => uf === 'RN');
let viewer = null, race = null, loop = 0, last = 0, hudClock = 0, lastFrame = null, presentation = null;
let viewVersion = 0, playingReplay = false, replayTime = 0, replayIndex = 0, cursor = 0, launching = false;

const text = id => translate(language, id);
const val = id => $(id).value;
const number = (n, digits = 0) => new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(n);
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor(t % 1 * 10)}`;
const node = (tag, label) => Object.assign(document.createElement(tag), { textContent: label });
const graphic = (tag, attrs) => {
  const obj = document.createElementNS(svgNS, tag);
  for (const [name, value] of Object.entries(attrs)) obj.setAttribute(name, value);
  return obj;
};
const byState = uf => stages.filter(stage => stage[1] === uf);
const routeIsRN = stage => stage[1] === 'RN';
const screen = $('ride-screen');

function setupSelect(id, opts, initial) {
  const select = $(id);
  const former = select.value || initial;
  select.replaceChildren(...opts.map(([value, label]) => Object.assign(node('option', label), { value })));
  if (opts.some(([value]) => value === former)) select.value = former;
}
const translatedOptions = names => names.map(id => [id, text(id)]);

function updateCameraOptions() {
  setupSelect('camera', cameraModes.map(id => [
    id, text(compactCamera.matches ? compactCameraLabels[id] ?? id : id)
  ]), settings.camera);
}
compactCamera.addEventListener('change', updateCameraOptions);

function applyLanguage() {
  document.documentElement.lang = language;
  for (const el of document.querySelectorAll('[data-msg]')) el.textContent = text(el.dataset.msg);
  for (const el of document.querySelectorAll('[data-aria-msg]')) {
    el.setAttribute('aria-label', text(el.dataset.ariaMsg));
  }
  showStorageWarning();
  setupSelect('bike', translatedOptions(Object.keys(bikes)), settings.bike);
  setupSelect('team', Object.entries(teams).map(([id, v]) => [id, v.name]), settings.team);
  setupSelect('rider', Object.entries(riders).map(([id, v]) => [id, v.name]), settings.rider);
  setupSelect('tires', translatedOptions(['balanced','grip','slick']), settings.tires);
  setupSelect('quality', translatedOptions(tier), settings.quality);
  updateCameraOptions();
  showBest();
  showCareer();
  if (race) {
    const stage = stages.find(([id]) => id === race.course.id);
    $('race-stage').textContent = `${regions[stage[1]]} · ${text('reference')}`;
    addCredits(stage);
    if (playingReplay) $('pause').textContent = text('endReplay');
    else if (race.paused && race.playerFinish === null) $('pause').textContent = text('resume');
    updateHUD();
  }
}
function loadGeo(stage) {
  const [id, uf] = stage;
  const cache = routeIsRN(stage) ? id : uf.toLowerCase();
  if (!media.has(cache)) {
    const file = routeIsRN(stage) ? `../data/rn/${id}.json` : `../data/national/${cache}.json`;
    media.set(cache, fetch(new URL(file, import.meta.url)).then(response => {
      if (!response.ok) throw new Error(response.statusText);
      // The first stage can load before the worker controls its initial tab.
      if ('caches' in globalThis) {
        const copy = response.clone();
        void worker.then(registration => registration && caches.open('bcl-v51'))
          .then(cache => cache?.put(copy.url, copy)).catch(() => {});
      }
      return response.json();
    }).catch(error => {
      media.delete(cache);
      throw error;
    }));
  }
  return media.get(cache).then(data => routeIsRN(stage) ? data : data[id]);
}

function polyline(svg, points, intensity) {
  const minX = Math.min(...points.map(a => a[0])), maxX = Math.max(...points.map(a => a[0]));
  const minY = Math.min(...points.map(a => a[1])), maxY = Math.max(...points.map(a => a[1]));
  const scaleX = intensity ? 296 / Math.max(.001, maxX - minX) : Math.min(296 / (maxX - minX || 1), 84 / (maxY - minY || 1));
  const scaleY = intensity ? 75 / Math.max(1, maxY - minY) : scaleX;
  const x0 = (320 - (maxX - minX) * scaleX) / 2;
  const y0 = (104 + (maxY - minY) * scaleY) / 2;
  const mapped = points.map(([x, y]) => [(x0 + (x - minX) * scaleX).toFixed(1), (y0 - (y - minY) * scaleY).toFixed(1)]);
  svg.replaceChildren();
  if (intensity) {
    const fill = [...mapped, [mapped.at(-1)[0], 95], [mapped[0][0], 95]];
    svg.append(graphic('polygon', { points: fill.map(a => a.join(',')).join(' '), fill: '#b0de81', 'fill-opacity': '.27' }));
  }
  svg.append(graphic('polyline', { points: mapped.map(a => a.join(',')).join(' '), fill: 'none',
    stroke: intensity ? '#b0de81' : '#f9e76b', 'stroke-width': '3', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  if (!intensity) for (const [cx, cy] of [mapped[0], mapped.at(-1)]) {
    svg.append(graphic('circle', { cx, cy, r: 4, fill: '#fbf6e9' }));
  }
}

function anchorMap(svg, first, second) {
  const [, lon, lat] = first;
  const [, endLon, endLat] = second;
  const centerX = (lon + endLon) / 2, centerY = (lat + endLat) / 2;
  const scale = Math.min(250 / Math.max(.62, Math.abs(lon - endLon)), 75 / Math.max(.26, Math.abs(lat - endLat)));
  const x = value => 160 + (value - centerX) * scale;
  const y = value => 52 + (centerY - value) * scale;
  svg.replaceChildren(
    graphic('image', { href: new URL('../assets/brasil-satelite.webp', import.meta.url),
      x: x(-74), y: y(6), width: 41 * scale, height: 41 * scale, preserveAspectRatio: 'none' }),
    graphic('line', { x1: x(lon), y1: y(lat), x2: x(endLon), y2: y(endLat), stroke: '#ffe976', 'stroke-width': 2, 'stroke-dasharray': '4 3' }),
    graphic('circle', { cx: x(lon), cy: y(lat), r: 4.1, fill: '#ffe976', stroke: '#152018', 'stroke-width': 1.2 }),
    graphic('circle', { cx: x(endLon), cy: y(endLat), r: 3, fill: '#ffffff', stroke: '#152018', 'stroke-width': 1.2 })
  );
}

function nationalMarker(stage) {
  const [, , , [, lon, lat], [, endLon, endLat]] = stage;
  const project = (x, y) => [(x + 74) * 11, (6 - y) * 11.5];
  const [x1, y1] = project(lon, lat), [x2, y2] = project(endLon, endLat);
  $('map-focus').replaceChildren(
    graphic('line', { x1, y1, x2, y2, stroke: '#f9e76b', opacity: .85, 'stroke-dasharray': '3 2', 'stroke-width': 2 }),
    graphic('circle', { cx: x1, cy: y1, r: 4 }),
    graphic('circle', { cx: x2, cy: y2, r: 3 })
  );
}

function setCurrent(stage, focusStage = null) {
  if (current !== stage) $('load-status').textContent = '';
  current = stage;
  const version = ++viewVersion;
  const [id, uf, title, start, end, , , detail] = stage;
  const rn = routeIsRN(stage);
  $('state-name').textContent = regions[uf];
  $('state-tag').textContent = uf;
  $('state-select').value = uf;
  $('route-title').textContent = title;
  $('route-detail').textContent = `${start[0] === end[0] ? start[0] : start[0] + ' → ' + end[0]}. ${detail}.`;
  $('route-provenance').textContent = text(rn ? 'corridor' : 'terrain');
  $('route-graphics').hidden = true;
  const photo = photos[id];
  $('reference-photo').hidden = !photo;
  if (photo) {
    $('reference-image').src = new URL('../assets/' + photo.file, import.meta.url);
    $('reference-image').alt = photo.title;
    const credit = Object.assign(node('a', photo.title + ' · ' + photo.author), { href: photo.url, target: '_blank', rel: 'noopener' });
    const license = Object.assign(node('a', 'CC ' + photo.license.replace('/', ' ').toUpperCase()), {
      href: 'https://creativecommons.org/licenses/' + photo.license + '/', target: '_blank', rel: 'noopener'
    });
    $('reference-credit').replaceChildren(credit, document.createTextNode(' · '), license);
  }
  $('source-link').href = rn ? urls.rn : urls.tourism;
  $('openstreetmap-link').href = `https://www.openstreetmap.org/#map=12/${start[2]}/${start[1]}`;
  $('route-map-title').textContent = text(rn ? 'routeMap' : 'anchorMap');
  $('google-link').href = start[0] === end[0] ?
    'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${start[0]}, ${regions[uf]}, Brasil`) :
    'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(`${start[0]}, ${uf}, Brasil`) +
    '&destination=' + encodeURIComponent(`${end[0]}, ${uf}, Brasil`) + '&travelmode=bicycling';
  $('stage-list').replaceChildren(...byState(uf).map((v, index) => {
    const button = node('button', '');
    button.type = 'button';
    button.disabled = launching;
    button.dataset.stage = v[0];
    const label = node('span', v[2]);
    label.className = 'stage-label';
    const completion = node('small', '');
    completion.className = 'stage-completion';
    label.append(completion);
    button.append(node('strong', String(index + 1).padStart(2, '0')), label);
    button.setAttribute('aria-pressed', String(v === stage));
    button.onclick = () => setCurrent(v, v[0]);
    return button;
  }));
  showStageProgress();
  if (focusStage) $('stage-list').querySelector(`[data-stage="${focusStage}"]`)?.focus({ preventScroll: true });
  for (const path of $('state-shapes').children) path.setAttribute('aria-pressed', String(path.dataset.uf === uf));
  nationalMarker(stage);
  showBest();
  loadGeo(stage).then(data => {
    if (version !== viewVersion) return;
    const lines = rn ? data.samples.map(row => [row[0], row[1]]) : [];
    const elevations = rn ? data.samples.map(row => row[7]) : data.map(row => row[5]);
    if (rn) polyline($('route-line'), lines, false);
    else anchorMap($('route-line'), start, end);
    polyline($('elevation-line'), elevations.map((e, i) => [i, e]), true);
    $('elevation-line').setAttribute('aria-label', text('profile'));
    $('route-line').setAttribute('aria-label', text(rn ? 'routeMap' : 'anchorMap'));
    $('elevation-summary').textContent = rn ?
      `${number(data.meters / 1000, 1)} km · ${number(data.gain)} m D+ · © OpenStreetMap · Copernicus` :
      `${text('regionElev')} ${number(Math.min(...data.flat()))}–${number(Math.max(...data.flat()))} m · Mapzen`;
    $('route-graphics').hidden = false;
  }).catch(() => { if (version === viewVersion) $('route-provenance').textContent = text('geoError'); });
}

function showBest() {
  const best = records[`${current[0]}:${val('bike')}`];
  $('best').textContent = Number.isFinite(best) && best > 0 ? `${text('best')} · ${clock(best)}` : text('unset');
}
// Validated career results are stage-wide. A personal best for one bike alone
// need not have a matching completed career entry.
function showStageProgress() {
  const progress = nationalStageProgress(stages, career);
  const state = progress.states.get(current[1]);
  const counts = ({completed, total}) => `${number(completed)}/${number(total)}`;
  setTextIfChanged($('national-progress'), `${text('nationalFinished')}: ${counts(progress)}`);
  // Keep existing options, selected value and focus. Counts first remain
  // visible on compact mobile selects even when a state name is truncated.
  for (const option of $('state-select').options) {
    const summary = progress.states.get(option.value);
    if (summary) setTextIfChanged(option, `${counts(summary)} · ${option.value} · ${regions[option.value]}`);
  }
  updatePendingButton();
  setTextIfChanged($('state-progress'), `${text('stagesFinished')}: ${counts(state)}`);
  for (const button of $('stage-list').children) {
    const badge = button.querySelector('.stage-completion');
    const finished = Object.hasOwn(career, button.dataset.stage);
    badge.hidden = !finished;
    setTextIfChanged(badge, finished ? text('finished') : '');
  }
}

function updatePendingButton() {
  $('first-pending').disabled = launching || !firstPendingStage(stages, current[1], career);
}

$('first-pending').onclick = () => {
  if (launching || race) return;
  const pending = firstPendingStage(stages, current[1], career);
  if (pending) {
    setCurrent(pending, pending[0]);
    $('stage-list').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }
};

function showCareer() {
  const ridden = stages.flatMap(([id, uf, title]) => {
    const best = career[id];
    return Number.isFinite(best?.position) && Number.isFinite(best?.time) ? [{ id, uf, title, ...best }] : [];
  });
  const podiums = ridden.filter(row => row.position <= 3).length;
  $('career3d-summary').textContent = `${ridden.length}/189 · ${text('podiums')} ${podiums}`;
  $('career3d-list').replaceChildren(...ridden.map(row => node('li', `${row.uf} · ${row.title} · ${row.position}/6 · ${clock(row.time)}`)));
}

function addCredits(stage) {
  const link = (name, href) => Object.assign(node('a', name), { href, target: '_blank', rel: 'noopener' });
  $('race-credits').replaceChildren(document.createTextNode(text('reference') + ' · '),
    ...(routeIsRN(stage) ? [link('© OpenStreetMap contributors', urls.osm), document.createTextNode(' · '), link('Copernicus GLO-90', urls.dem)] :
      [link('Mapzen Terrain Tiles', urls.mapzen)]));
}

function setControl(key, source, pressed) {
  if (!controlSources.has(key)) controlSources.set(key, new Set());
  const sources = controlSources.get(key);
  if (pressed) sources.add(source);
  else sources.delete(source);
  const active = sources.size > 0;
  if (controls[key] === active) return;
  controls[key] = active;
  touchButtons.get(key)?.toggleAttribute('data-active', active);
}

function clearControls() {
  controlSources.clear();
  for (const key of Object.keys(controls)) controls[key] = false;
  for (const button of touchButtons.values()) button.removeAttribute('data-active');
}

const stats = ['speed','position','distance','time','energy','hydration','grade','condition','wear','fatigue'];
function buildHUD() {
  $('hud').replaceChildren(...stats.map(id => {
    const item = node('div', '');
    item.append(node('span', text(id)), Object.assign(node('b', ''), { id: `hud-${id}` }));
    if (id === 'distance') {
      const progress = Object.assign(document.createElement('progress'), {id: 'hud-course-progress', max: 100, value: 0});
      progress.setAttribute('aria-label', text('courseProgress'));
      item.append(progress);
    }
    return item;
  }));
}

function setTextIfChanged(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function updateHUD() {
  const a = race.athletes[0], course = race.course;
  const values = {
    speed: `${number(a.speed * 3.6)} km/h`, position: `${ranking(race).indexOf(0) + 1}/6`,
    distance: `${number(Math.max(0, course.length - a.distance))} m`, time: clock(a.finish ?? race.elapsed),
    energy: `${number(a.energy)}%`, hydration: `${number(a.hydration)}% · ${a.bottles}`,
    grade: `${number(course.grade(a.distance) * 100, 1)}%`,
    condition: text(race.rain ? 'rain' : race.heat ? 'heat' : 'clear'),
    wear: `${number(a.wear)}%`, fatigue: `${number(a.fatigue)}%`
  };
  for (const id of stats) {
    const element = $(`hud-${id}`);
    setTextIfChanged(element.previousElementSibling, text(id));
    setTextIfChanged(element, values[id]);
  }
  const progress = $('hud-course-progress');
  const completion = courseCompletion(a.distance, course.length);
  if (progress.value !== completion) progress.value = completion;
  const label = text('courseProgress');
  if (progress.getAttribute('aria-label') !== label) progress.setAttribute('aria-label', label);
  $('viewport').toggleAttribute('data-race-finished', a.finish !== null);
  for (const button of touchButtons.values()) button.disabled = race.paused || a.finish !== null;
  $('drink').disabled = !canSupply(race, 'drink');
  $('eat').disabled = !canSupply(race, 'eat');
  setTextIfChanged($('race-notice'), playingReplay ? text('replaying') :
    a.finish !== null ? text('finished') : race.paused ? text('pausedNotice') :
      race.elapsed === 0 ? text('start') : race.noticeTime > 0 ? text(race.notice) : '');
}

function finalize() {
  const start = race.playerFinish;
  if (start === null || !race.athletes.every(a => a.finish !== null) && race.elapsed < start + 12) return;
  const resultKey = `${race.course.id}:${race.config.bike}`;
  if (!Number.isFinite(records[resultKey]) || start < records[resultKey]) {
    records[resultKey] = start;
    save(recordsKey, records);
  }
  const names = [riders[race.config.rider].name, ...rivals.map(r => r.name)];
  const rank = ranking(race);
  const position = rank.indexOf(0) + 1;
  const old = career[race.course.id];
  if (!old || position < old.position || position === old.position && start < old.time) {
    career[race.course.id] = { position, time: start };
    save(statsKey, career);
  }
  showCareer();
  showStageProgress();
  $('result-summary').textContent = `${rank.indexOf(0) + 1}/6 · ${clock(start)} · ${teams[race.config.team].name}`;
  const results = list => list.map(i => node('li', `${names[i]} · ${race.athletes[i].finish === null ? '—' : clock(race.athletes[i].finish)}`));
  $('podium3d').replaceChildren(...results(rank.slice(0, 3)));
  $('standings3d').replaceChildren(...results(rank));
  $('results').hidden = false;
  $('replay').disabled = race.frames.length < 2;
  race.paused = true;
  $('pause').disabled = true;
  clearControls();
  showBest();
  // The result panel is below the race viewport on a narrow screen.
  // Move focus and reveal its heading once, when results are first saved.
  const heading = $('result-heading');
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'start' });
}

function endReplay(early = false) {
  const pause = $('pause');
  const active = document.activeElement;
  playingReplay = false;
  $('results').hidden = false;
  pause.textContent = text('pause');
  pause.disabled = true;
  if (early) {
    $('camera').value = 'finish';
    lastFrame = viewer.draw(race.athletes, race.elapsed, 0, val('camera'), race.rain);
  }
  // Preserve focus outside the replay controls.
  if (active === $('viewport') || active === pause) $('replay').focus();
  updateHUD();
}

function animate(now) {
  if (!viewer || !race || document.hidden) return;
  const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
  last = now;
  if (playingReplay) {
    replayTime += dt;
    while (replayIndex < race.frames.length - 2 && race.frames[replayIndex + 1].t < replayTime) replayIndex++;
    const a = race.frames[replayIndex], b = race.frames[replayIndex + 1];
    const m = Math.max(0, Math.min(1, (replayTime - a.t) / (b.t - a.t)));
    const frame = a.athletes.map((r, i) => Object.fromEntries(Object.keys(r).map(k => [k, mix(r[k], b.athletes[i][k], m)])));
    lastFrame = viewer.draw(frame, replayTime, dt, val('camera'), a.rain);
    if (replayTime >= race.frames.at(-1).t) endReplay();
  } else if (!race.paused && (controls.pedal || controls.boost || race.elapsed > 0)) {
    cursor += dt;
    const step = 1 / 60;
    while (cursor >= step) {
      tick(race, controls, step);
      cursor -= step;
    }
    lastFrame = viewer.draw(race.athletes, race.elapsed, dt, val('camera'), race.rain);
    if (race.playerFinish !== null && presentation !== 'finish') {
      presentation = 'finish';
      $('camera').value = 'finish';
    }
    if (race.playerFinish !== null && $('results').hidden) finalize();
  }
  hudClock += dt;
  if (hudClock > .10) {
    updateHUD();
    hudClock = 0;
    if (lastFrame) Object.assign($('race-canvas').dataset, lastFrame);
  }
  loop = requestAnimationFrame(animate);
}

function lockSetup(locked) {
  for (const item of document.querySelectorAll('#state-select, .setup-panel select, #stage-list button')) {
    item.disabled = locked;
  }
  $('state-shapes').inert = locked;
  updatePendingButton();
}

async function launch() {
  if (launching) return;
  const stage = current;
  const config = Object.fromEntries(['bike', 'team', 'rider', 'tires', 'quality'].map(id => [id, val(id)]));
  launching = true;
  lockSetup(true);
  $('launch').disabled = true;
  $('load-status').textContent = text('loading');
  try {
    const [data, { createRenderer }] = await Promise.all([loadGeo(stage), import('./renderer.mjs')]);
    const course = createCourse(stage, data, colors[stage[0]]);
    clearControls();
    stopViewer();
    $('atlas').hidden = true;
    document.querySelector('.hero').hidden = true;
    screen.hidden = false;
    $('results').hidden = true;
    $('pause').disabled = false;
    $('pause').textContent = text('pause');
    $('camera').value = cameraModes.includes(settings.camera) ? settings.camera : 'chase';
    $('race-title').textContent = stage[2];
    $('race-stage').textContent = `${regions[stage[1]]} · ${text('reference')}`;
    const oldCanvas = $('race-canvas');
    const canvas = document.createElement('canvas');
    canvas.id = oldCanvas.id;
    canvas.setAttribute('aria-label', oldCanvas.getAttribute('aria-label'));
    $('race-canvas').replaceWith(canvas);
    canvas.addEventListener('webglcontextlost', onContextLost);
    viewer = createRenderer(canvas, course, { ...config, language });
    race = createRace(course, config);
    addCredits(stage);
    buildHUD();
    updateHUD();
    last = 0;
    cursor = 0;
    hudClock = 0;
    presentation = null;
    lastFrame = viewer.draw(race.athletes, 0, 0, val('camera'), false);
    if (document.hidden) setPaused(true);
    else loop = requestAnimationFrame(animate);
    screen.scrollIntoView();
    $('viewport').focus({ preventScroll: true });
    $('load-status').textContent = '';
  } catch (error) {
    $('launch').disabled = false; // Allow exit() to restore focus to Retry.
    exit();
    $('load-status').textContent = text('unavailable');
    console.info('BCL:', error.message);
  } finally {
    launching = false;
    lockSetup(false);
    $('launch').disabled = false;
  }
}
function stopViewer() {
  cancelAnimationFrame(loop);
  if (viewer) {
    $('race-canvas').removeEventListener('webglcontextlost', onContextLost);
    viewer.dispose();
  }
  viewer = null;
  race = null;
  playingReplay = false;
}
function exit() {
  clearControls();
  stopViewer();
  screen.hidden = true;
  $('atlas').hidden = false;
  document.querySelector('.hero').hidden = false;
  const launch = $('launch');
  launch.focus({ preventScroll: true });
  launch.scrollIntoView({ block: 'center' });
}
function setPaused(paused) {
  race.paused = paused;
  clearControls();
  $('pause').textContent = text(paused ? 'resume' : 'pause');
  updateHUD();
}
function togglePause() {
  if (!race || race.playerFinish !== null || document.hidden) return;
  setPaused(!race.paused);
}
function cycleCamera() {
  $('camera').value = cameraModes[(cameraModes.indexOf(val('camera')) + 1) % cameraModes.length];
  $('camera').dispatchEvent(new Event('change'));
}

for (const [uf, d] of Object.entries(boundaries)) {
  const path = graphic('path', { d, tabindex: 0, role: 'button', 'aria-label': regions[uf], 'fill-rule': 'evenodd' });
  path.dataset.uf = uf;
  path.append(graphic('title', {}));
  path.lastChild.textContent = regions[uf];
  const selectState = () => {
    if (current[1] !== uf) setCurrent(byState(uf)[0]);
  };
  path.addEventListener('click', selectState);
  path.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectState();
    }
  });
  $('state-shapes').append(path);
}
setupSelect('state-select', Object.entries(regions).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).map(([id, name]) => [id, `${name} · ${id}`]), current[1]);
$('state-select').onchange = () => setCurrent(byState(val('state-select'))[0]);
$('language').value = language;
$('language').onchange = () => {
  settings.language = language = val('language');
  save(settingsKey, settings);
  applyLanguage();
  setCurrent(current);
};
for (const id of ['bike', 'team', 'rider', 'tires', 'quality', 'camera']) {
  $(id).addEventListener('change', () => {
    settings[id] = val(id);
    save(settingsKey, settings);
    if (id === 'camera' && race && !playingReplay) {
      lastFrame = viewer.draw(race.athletes, race.elapsed, 0, val('camera'), race.rain);
    }
    showBest();
  });
}
$('atlas-save-retry').onclick = retrySaves;
$('race-save-retry').onclick = retrySaves;
$('launch').onclick = launch;
function confirmExit() {
  // A completed race can still be awaiting its final results and record save.
  if (!race || race.elapsed === 0 || !$('results').hidden || playingReplay) return true;
  if (race.playerFinish === null && !race.paused) setPaused(true);
  return window.confirm(text('abandonRace'));
}
$('exit').onclick = () => { if (confirmExit()) exit(); };
for (const link of document.querySelectorAll('.masthead a, .footer a')) {
  link.addEventListener('click', event => {
    if (!race || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!confirmExit()) {
      event.preventDefault();
      return;
    }
    if (link.getAttribute('href') === '#atlas') exit();
  });
}
$('restart').onclick = launch;
$('pause').onclick = event => {
  if (playingReplay) {
    endReplay(true);
    return;
  }
  togglePause();
  // Keyboard activation should leave Continue focused until the rider resumes.
  if (event.detail === 0 && race?.paused) return;
  $('viewport').focus({ preventScroll: true });
};
$('drink').onclick = () => { if (race) supply(race, 'drink'); $('viewport').focus({ preventScroll: true }); };
$('eat').onclick = () => { if (race) supply(race, 'eat'); $('viewport').focus({ preventScroll: true }); };
$('replay').onclick = () => {
  replayTime = race.frames[0].t;
  replayIndex = 0;
  playingReplay = true;
  $('pause').textContent = text('endReplay');
  $('pause').disabled = false;
  $('camera').value = 'cinematic';
  $('results').hidden = true;
  $('viewport').focus();
};
document.addEventListener('keydown', e => {
  // Leave browser shortcuts and editable/select fields to their native
  // handlers. Ordinary buttons still permit the standard race shortcuts;
  // their Space/Enter activation is handled separately.
  if (!race || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
      /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  // Escape also works when focus stays on a race button. Let native
  // form fields handle Escape themselves (for example, an open camera selector).
  if (e.code === 'Escape' && !e.repeat) {
    e.preventDefault();
    if (playingReplay) endReplay(true);
    else togglePause();
    return;
  }
  if (Object.hasOwn(keyMap, e.code)) {
    if (!race.paused && !e.repeat) setControl(keyMap[e.code], e.code, true);
    e.preventDefault();
  } else if (!e.repeat) {
    if (e.code === 'KeyC') cycleCamera();
    if (e.code === 'KeyF') supply(race, 'drink');
    if (e.code === 'KeyG') supply(race, 'eat');
  }
});
document.addEventListener('keyup', e => {
  if (Object.hasOwn(keyMap, e.code)) setControl(keyMap[e.code], e.code, false);
});
function pauseForInterruption() {
  clearControls();
  if (playingReplay) {
    endReplay(true);
    return;
  }
  if (race && !race.paused && race.playerFinish === null) setPaused(true);
}
window.addEventListener('blur', pauseForInterruption);
document.addEventListener('visibilitychange', () => {
  if (!race || !viewer) return;
  cancelAnimationFrame(loop);
  last = 0; // Do not advance the clock or replay for elapsed time in the background.
  if (document.hidden) {
    pauseForInterruption();
  } else {
    loop = requestAnimationFrame(animate);
  }
});
for (const [key, button] of touchButtons) {
  // Connected keyboards can hold a focused touch control. Keep each key
  // independent from pointer and viewport inputs, and release on focus loss.
  const activationKeys = ['Space', 'Enter', 'NumpadEnter'];
  const sourceFor = code => 'button:' + code;
  button.addEventListener('keydown', e => {
    if (!activationKeys.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (race && !button.disabled && !e.repeat) setControl(key, sourceFor(e.code), true);
  });
  button.addEventListener('keyup', e => {
    if (!activationKeys.includes(e.code)) return;
    if (!e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault();
    setControl(key, sourceFor(e.code), false);
  });
  button.addEventListener('blur', () => {
    for (const code of activationKeys) setControl(key, sourceFor(code), false);
  });
  // Android may open a context menu during a sustained press.
  button.addEventListener('contextmenu', e => e.preventDefault());
  button.addEventListener('pointerdown', e => {
    if (!race || button.disabled || e.button !== 0) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    setControl(key, e.pointerId, true);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(event, e => {
    setControl(key, e.pointerId, false);
  });
}
function onContextLost(e) {
  if (!race) return;
  e.preventDefault();
  exit();
  $('load-status').textContent = text('unavailable');
}

applyLanguage();
setCurrent(current);
