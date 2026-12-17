import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { boundaries, stages } from './data/atlas-data.mjs';
import { colors } from './data/colors.mjs';
import { createCourse } from './src/course.mjs';
import { canSupply, createRace, ranking, supply, tick } from './src/physics.mjs';

const data = (file) => JSON.parse(readFileSync(new URL('./data/' + file, import.meta.url), 'utf8'));
const config = { bike: 'mtb', team: 'potiguar', rider: 'allround', tires: 'balanced' };
const national = Object.fromEntries(Object.keys(boundaries).filter(uf => uf !== 'RN')
  .map(uf => [uf, data(`national/${uf.toLowerCase()}.json`)]));
const course = (stage) => createCourse(stage, stage[1] === 'RN' ? data(`rn/${stage[0]}.json`) : national[stage[1]][stage[0]], colors[stage[0]]);
const find = id => stages.find(stage => stage[0] === id);

test('189 distinct stages cover all 27 geographical units with sufficient raster data', () => {
  assert.equal(Object.keys(boundaries).length, 27);
  assert.equal(stages.length, 189);
  assert.equal(new Set(stages.map(([id]) => id)).size, 189);
  assert.equal(new Set(stages.map(([, , title]) => title)).size, 189);
  for (const uf of Object.keys(boundaries)) {
    assert.equal(stages.filter(s => s[1] === uf).length, 7);
    assert.match(boundaries[uf], /^M/);
  }
  assert.equal(Object.values(national).reduce((total, group) => total + Object.keys(group).length, 0), 182);
  for (const stage of stages) {
    assert.ok(['asphalt', 'gravel', 'mixed', 'trail'].includes(stage[6]));
    for (const [, lon, lat] of stage.slice(3, 5)) assert.ok(lon > -74 && lon < -33 && lat > -35 && lat < 6);
    if (stage[1] !== 'RN') {
      const grid = national[stage[1]][stage[0]];
      assert.equal(grid.length, 39);
      assert.ok(grid.every(row => row.length === 11 && row.every(Number.isFinite)));
    }
    const c = course(stage);
    assert.ok(c.length >= 1020 && c.length <= 1260);
    for (let d = 0; d < c.length; d += 50) {
      assert.ok(Number.isFinite(c.grade(d)));
      assert.equal(c.terrainY(d, 0), c.roadY(d));
    }
  }
});

test('RN routes contain geographic lines, cycling segments and aligned DEM samples', () => {
  const routes = data('rn/routes.geojson');
  assert.equal(routes.features.length, 7);
  assert.match(routes.source, /OpenStreetMap/);
  for (const route of routes.features) {
    const { id, meters, snapsMeters, routingModes } = route.properties;
    const p = data(`rn/${id}.json`);
    assert.ok(meters > 30000);
    assert.equal(p.meters, meters);
    assert.ok(p.gain > 0 && p.samples.length > 300);
    assert.ok(p.samples.every(row => row.length === 13 && row.every(Number.isFinite)));
    assert.equal(route.geometry.type, 'LineString');
    assert.ok(route.geometry.coordinates.length > p.samples.length);
    assert.ok(routingModes.includes('cycling'));
    assert.ok(!routingModes.includes('ferry'));
    assert.ok(snapsMeters.every(value => value < 450));
  }
});

test('all 189 3D stage simulations are finishable and produce unique ordered standings', () => {
  for (const stage of stages) {
    const race = createRace(course(stage), config);
    for (let i = 0; i < 5000 && race.athletes.some(a => a.finish === null); i++) {
      tick(race, { pedal: true, boost: i % 180 < 42 }, .05);
    }
    assert.ok(race.athletes.every(a => Number.isFinite(a.finish)), stage[0]);
    const order = ranking(race);
    assert.equal(new Set(order).size, 6);
    assert.deepEqual(order.map(i => race.athletes[i].finish), race.athletes.map(a => a.finish).sort((a,b) => a-b));
    assert.ok(race.frames.length > 10);
    assert.ok(race.frames.every((frame, i, frames) => !i || frame.t > frames[i-1].t));
  }
});

test('pedalling, braking, steering, hydration, wear, weather and replay remain deterministic', () => {
  const scenario = course(find('am-02'));
  function play() {
    const race = createRace(scenario, config);
    const a = race.athletes[0];
    for (let i = 0; i < 100; i++) tick(race, { pedal: true, boost: true }, .05);
    assert.ok(a.speed > 5 && a.energy < 100);
    assert.ok(supply(race, 'eat'));
    assert.equal(a.gels, 1);
    const before = a.speed;
    for (let i = 0; i < 20; i++) tick(race, { brake: true, left: true }, .05);
    assert.ok(a.speed < before);
    assert.ok(a.lateral < 0);
    a.hydration = 67;
    assert.ok(supply(race, 'drink'));
    assert.equal(a.bottles, 1);
    assert.equal(a.hydration, 94);
    a.distance = scenario.length * .45;
    a.lateral = scenario.width + 1;
    a.wear = 33.1;
    a.speed = 9.5;
    tick(race, { pedal: true }, .05);
    assert.equal(race.rain, true);
    assert.equal(race.notice, 'puncture');
    assert.ok(a.repair > 0);
    const t = race.elapsed;
    race.paused = true;
    tick(race, { pedal: true }, .05);
    assert.equal(race.elapsed, t);
    return race.frames;
  }
  assert.deepEqual(play(), play());
});

test('supply availability matches pause, finish, inventory and the 98 percent threshold', () => {
  const race = createRace(course(find('am-02')), config);
  const rider = race.athletes[0];
  for (const [kind, meter, stock] of [['drink', 'hydration', 'bottles'], ['eat', 'energy', 'gels']]) {
    rider[meter] = 98;
    assert.equal(canSupply(race, kind), false);
    assert.equal(supply(race, kind), false);
    rider[meter] = 97.9;
    race.paused = true;
    assert.equal(canSupply(race, kind), false);
    race.paused = false;
    rider.finish = 1;
    assert.equal(canSupply(race, kind), false);
    rider.finish = null;
    rider[stock] = 0;
    assert.equal(canSupply(race, kind), false);
    rider[stock] = 1;
    assert.equal(canSupply(race, kind), true);
    assert.equal(supply(race, kind), true);
    assert.equal(rider[stock], 0);
    assert.equal(rider[meter], 100);
  }
});

test('replay includes the finish when the last cyclist crosses between samples', () => {
  const route = course(find('rn-01'));
  const race = createRace(route, config);
  tick(race, { pedal: true }, .05);
  tick(race, { pedal: true }, .05);
  assert.equal(race.frames.length, 1);
  race.athletes.slice(1).forEach(a => { a.finish = race.elapsed; a.distance = route.length; });
  const player = race.athletes[0];
  player.distance = route.length - .05;
  player.speed = 9;
  tick(race, { pedal: true }, 1 / 60);
  assert.ok(Number.isFinite(player.finish));
  assert.equal(race.frames.length, 2);
  const [before, after] = race.frames;
  assert.ok(after.t > before.t);
  assert.equal(after.athletes[0].distance, route.length);
  tick(race, { pedal: true }, 1 / 60);
  assert.equal(race.frames.length, 2);
});
