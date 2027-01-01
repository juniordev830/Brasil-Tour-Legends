import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cleanAtlasProgress, createAtlasSaver, courseCompletion} from './src/atlas-progress.mjs';

test('atlas progress keeps only positive times and integer ranks from known stage and bike ids', () => {
  const stages = [['rn-01'], ['rn-02'], ['rn-03'], ['rn-04']];
  const records = {'rn-01:mtb': 0, 'rn-02:road': 100, 'rn-03:mtb': Infinity, 'rn-04:road': -2, 'unknown:mtb': 10, 'rn-01:other': 10};
  const career = {'rn-01':{position:0,time:100}, 'rn-02':{position:3,time:100,title:'invalid title'}, 'rn-03':{position:1.2,time:100}, 'rn-04':{position:6,time:-1}, 'unknown':{position:1,time:1}};
  assert.deepEqual(cleanAtlasProgress(records, career, stages, ['mtb','road']), {
    records:{'rn-02:road':100}, career:{'rn-02':{position:3,time:100}}
  });
  assert.equal(records['rn-01:mtb'], 0);
  assert.equal(career['rn-02'].title, 'invalid title');
});

test('valid ranks at both boundaries survive, incorrect types do not', () => {
  const stages = [['rn-01'],['rn-02'],['rn-03'],['rn-04']];
  const career = {'rn-01':{position:1,time:2},'rn-02':{position:6,time:3},'rn-03':{position:'2',time:9},'rn-04':{position:7,time:8}};
  const {records, career: cleaned} = cleanAtlasProgress({'rn-01:mtb':'20','rn-02:mtb':48}, career, stages,['mtb']);
  assert.deepEqual(records, {'rn-02:mtb':48});
  assert.deepEqual(cleaned, {'rn-01':{position:1,time:2},'rn-02':{position:6,time:3}});
});

test('failed record writes stay pending across unrelated successful saves and retries', () => {
  const persisted = new Map();
  const failed = new Set(['records', 'career']);
  const saver = createAtlasSaver((key, value) => {
    if (failed.has(key)) throw new Error('synthetic quota');
    persisted.set(key, JSON.parse(value));
  });
  const records = { 'rn-01:mtb': 30 };
  const career = { 'rn-01': { position: 3, time: 30 } };
  saver.save('records', records);
  saver.save('career', career);
  saver.save('settings', { bike: 'mtb' });
  assert.equal(saver.hasPending, true);
  assert.deepEqual([...persisted.keys()], ['settings']);
  // Keep the latest in-memory result, not the stale failed snapshot.
  records['rn-01:mtb'] = 28;
  failed.delete('career');
  saver.retry();
  assert.deepEqual(persisted.get('career'), career);
  assert.equal(saver.hasPending, true);
  failed.delete('records');
  saver.retry();
  assert.deepEqual(persisted.get('records'), records);
  assert.equal(saver.hasPending, false);
});


test('race progress is bounded, integer and does not round up to a premature finish', () => {
  assert.equal(courseCompletion(0, 1200), 0);
  assert.equal(courseCompletion(120, 1200), 10);
  assert.equal(courseCompletion(1199.99, 1200), 99);
  assert.equal(courseCompletion(1200, 1200), 100);
  assert.equal(courseCompletion(1300, 1200), 100);
  assert.equal(courseCompletion(-1, 1200), 0);
  for (const [distance, length] of [[NaN, 100], [50, 0], [50, Infinity], [Infinity, 100]]) {
    assert.equal(courseCompletion(distance, length), 0);
  }
});

// Regression for a missing runtime import: unit tests of the pure calculation
// alone cannot detect an unresolved identifier inside the DOM entrypoint.
test('atlas HUD imports the progress calculation it invokes on race launch', async () => {
  const {readFile} = await import('node:fs/promises');
  const source = await readFile(new URL('./src/atlas.mjs', import.meta.url), 'utf8');
  const binding = source.match(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/atlas-progress\.mjs['"]/);
  assert.ok(binding, 'progress module is imported');
  const names = binding[1].split(',').map(name => name.trim());
  assert.ok(names.includes('courseCompletion'), 'HUD requires the courseCompletion binding');
  assert.match(source, /courseCompletion\(a\.distance, course\.length\)/);
});

test('atlas eager geography hydration shares the service worker cache version', async () => {
  const {readFile} = await import('node:fs/promises');
  const atlas = await readFile(new URL('./src/atlas.mjs', import.meta.url), 'utf8');
  const worker = await readFile(new URL('./sw.js', import.meta.url), 'utf8');
  const version = worker.match(/const version = '([^']+)'/)?.[1];
  assert.ok(version);
  assert.ok(atlas.includes(`caches.open('${version}')`));
});

test('first pending stage stays in the selected state and ignores bike-only records', async () => {
  const progress = await import('./src/atlas-progress.mjs');
  const routes = [['rn-01', 'RN'], ['rn-02', 'RN'], ['rn-03', 'RN'], ['ac-01', 'AC']];
  const {career} = cleanAtlasProgress({'rn-02:road': 12}, {'rn-01': {position: 1, time: 10}, 'rn-03': {position: 7, time: 10}}, routes, ['road']);
  assert.equal(progress.firstPendingStage(routes, 'RN', career), routes[1]);
  assert.equal(progress.firstPendingStage(routes, 'AC', career), routes[3]);
  assert.equal(progress.firstPendingStage(routes, 'ZZ', career), null);
  assert.equal(progress.firstPendingStage(routes, 'RN', {'rn-01': {}, 'rn-02': {}, 'rn-03': {}}), null);
  assert.equal(progress.firstPendingStage(routes, 'RN', {}), routes[0]);
});

test('pending stage selector is integrated in the atlas and translations', async () => {
  const {readFile} = await import('node:fs/promises');
  const {languages, translate} = await import('./src/strings.mjs');
  const html = await readFile(new URL('./atlas.html', import.meta.url), 'utf8');
  const atlas = await readFile(new URL('./src/atlas.mjs', import.meta.url), 'utf8');
  assert.match(html, /<button[^>]+id="first-pending"[^>]+data-msg="firstPending"/);
  assert.match(atlas, /import[^\n]+firstPendingStage[^\n]+atlas-progress\.mjs/);
  assert.match(atlas, /\$\('first-pending'\)\.onclick\s*=/);
  assert.match(atlas, /setCurrent\(pending, pending\[0\]\)/);
  for (const lang of languages) assert.notEqual(translate(lang, 'firstPending'), 'firstPending');
});

test('national stage progress aggregates each UF without counting unknown or inherited entries', async () => {
  const {nationalStageProgress} = await import('./src/atlas-progress.mjs');
  const stages = [['rn-01','RN'],['rn-02','RN'],['ac-01','AC'],['ac-02','AC'],['df-01','DF']];
  const career = Object.assign(Object.create({'rn-02': {position:1,time:2}}), {'rn-01': {position:1,time:3}, 'ac-01': {position:2,time:4}, 'unknown': {position:1,time:8}});
  assert.deepEqual(nationalStageProgress(stages, career), {
    total:5, completed:2, states: new Map([
      ['RN',{total:2,completed:1}],['AC',{total:2,completed:1}],['DF',{total:1,completed:0}]
    ])
  });
  assert.equal(Object.hasOwn(career, 'rn-02'), false);
  assert.deepEqual(nationalStageProgress([], {}), {total:0,completed:0,states:new Map()});
});

test('national completion reconciles the real catalog and fully completed states', async () => {
  const {nationalStageProgress} = await import('./src/atlas-progress.mjs');
  const {stages} = await import('./data/atlas-data.mjs');
  const career = Object.fromEntries(stages.filter(([,uf]) => uf === 'RN').map(([id]) => [id,{position:6,time:1}]));
  const result = nationalStageProgress(stages, career);
  assert.equal(result.total,189);
  assert.equal(result.completed,7);
  assert.equal(result.states.size,27);
  assert.deepEqual(result.states.get('RN'),{total:7,completed:7});
  assert.deepEqual(result.states.get('DF'),{total:7,completed:0});
  assert.equal([...result.states.values()].reduce((n,s)=>n+s.completed,0), result.completed);
});

test('national progress and state counts are connected to the atlas and localized', async () => {
  const {readFile} = await import('node:fs/promises');
  const {languages, translate} = await import('./src/strings.mjs');
  const html = await readFile(new URL('./atlas.html', import.meta.url),'utf8');
  const atlas = await readFile(new URL('./src/atlas.mjs',import.meta.url),'utf8');
  assert.match(html, /id="national-progress"[^>]*role="status"/);
  assert.match(atlas,/nationalStageProgress\(stages, career\)/);
  assert.match(atlas,/\$\('state-select'\)\.options/);
  assert.match(atlas,/setTextIfChanged\(\$\('national-progress'\)/);
  for (const lang of languages) assert.notEqual(translate(lang,'nationalFinished'),'nationalFinished');
});
