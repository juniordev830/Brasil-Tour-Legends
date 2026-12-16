import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stages } from './data/atlas-data.mjs';
import { createCourse } from './src/course.mjs';
import { translate } from './src/strings.mjs';
import { createRace, tick } from './src/physics.mjs';
import { advanceCrank, pedalPosition } from './src/rider-pose.mjs';
import { makeRider } from './src/models.mjs';
import { Color, Vector3 } from './vendor/three.module.min.js';

const getCourse = stage => createCourse(stages.find(row => row[0] === stage),
  JSON.parse(readFileSync(new URL(`./data/rn/${stage}.json`, import.meta.url))));
const config = { bike: 'mtb', team: 'potiguar', rider: 'allround', tires: 'balanced' };

test('as águas e formas do cenário potiguar preservam o leito e a inclinação da pista', () => {
  const shapes = new Set();
  for (const stage of stages.filter(([, uf]) => uf === 'RN')) {
    const course = getCourse(stage[0]), landscape = course.landscape;
    shapes.add(landscape.shape);
    for (let d = -100; d < course.length + 100; d += 5) {
      for (const x of [-course.width, 0, course.width]) assert.equal(course.terrainY(d, x), course.roadY(d));
      if (!landscape.water || d < landscape.water.from || d > landscape.water.to) continue;
      const [left, right] = landscape.waterBounds(d);
      assert.ok(left > course.width + 3, `${stage[0]} ${d} ${left}`);
      assert.ok(right >= left);
    }
  }
  assert.equal(shapes.size, 6);
});

test('a areia da pista de Genipabu se distingue da margem sem alterar os outros percursos', () => {
  const geo = getCourse('rn-02').landscape;
  const luminance = value => {
    const { r, g, b } = new Color(value);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  assert.equal(geo.trackTints.length, 3);
  assert.ok(luminance(geo.roadside) - luminance(geo.trackTints[2]) > .18);
  assert.ok(luminance(geo.trackTints[0]) < luminance(geo.trackTints[1]));
  for (const [id] of stages.filter(([id, uf]) => uf === 'RN' && id !== 'rn-02')) {
    assert.equal(getCourse(id).landscape.trackTints, undefined);
  }
});

test('a roda livre preserva a fase dos pedais e o replay guarda o esforço', () => {
  assert.equal(advanceCrank(1, 12, 0, .1), 1);
  assert.ok(advanceCrank(1, 12, 1, .1) > advanceCrank(1, 12, .56, .1));
  const race = createRace(getCourse('rn-03'), config);
  for (let i = 0; i < 90; i++) tick(race, { pedal: true }, 1 / 60);
  const before = race.athletes[0];
  const crankAngle = before.crankAngle, distance = before.distance;
  for (let i = 0; i < 15; i++) tick(race, {}, 1 / 60);
  assert.equal(race.athletes[0].crankAngle, crankAngle);
  assert.ok(race.athletes[0].distance > distance);
  assert.ok(race.frames.some(frame => frame.athletes[0].effort > 0));
  assert.equal(race.frames.at(-1).athletes[0].effort, 0);
  const left = pedalPosition(.6, -1), right = pedalPosition(.6, 1);
  assert.ok(left.every((value, i) => Math.abs(value + right[i]) < 1e-10));
});

test('o ciclista móvel usa uma malha animada com vértices e transformações válidos', () => {
  for (const bike of ['mtb', 'gravel', 'road']) {
    const rider = makeRider(bike, '#e6ed43', 0, false);
    const mesh = rider.object;
    const geometry = mesh.geometry;
    assert.ok(mesh.isSkinnedMesh);
    assert.ok(geometry.index.count / 3 < 2300);
    rider.update({ distance: 52, speed: 8.5, effort: .85, sideSpeed: -.9, crankAngle: 1.1 }, .06, .8, false, -.11);
    mesh.updateMatrixWorld(true);
    const original = geometry.getAttribute('position'), vector = new Vector3();
    for (let i = 0; i < original.count; i += 7) {
      mesh.applyBoneTransform(i, vector.fromBufferAttribute(original, i));
      assert.ok(vector.toArray().every(Number.isFinite));
      assert.ok(Math.abs(vector.x) < .75 && vector.y > -.15 && vector.y < 1.9 && Math.abs(vector.z) < 1);
    }
    assert.ok(mesh.visible);
    rider.update({ distance: 52, speed: 8.5, effort: .85, sideSpeed: 0, crankAngle: 1.1 }, .02, .8, true, 0);
    assert.equal(mesh.visible, false);
    mesh.skeleton.dispose();
    geometry.dispose();
  }
});

test('os pórticos usam rótulos distintos de acordo com o idioma escolhido', () => {
  const keys = ['raceGateStart', 'raceGateFeed', 'raceGateFinish'];
  assert.deepEqual(keys.map(key => translate('pt-BR', key)), ['LARGADA', 'APOIO', 'CHEGADA']);
  assert.deepEqual(keys.map(key => translate('en', key)), ['START', 'FEED ZONE', 'FINISH']);
  assert.deepEqual(keys.map(key => translate('es', key)), ['SALIDA', 'AVITUALLAMIENTO', 'META']);
});
