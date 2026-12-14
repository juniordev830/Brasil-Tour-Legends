const assert = require("node:assert/strict");
const MTB = require("./mtb.js");

function playSeason(uf, mode, tacticForAction) {
  let state = MTB.start(uf, mode);
  for (let action = 0; action < 28; action++) {
    state = MTB.ride(state, tacticForAction(action));
  }
  return state;
}

function testCalendar() {
  assert.equal(MTB.events.length, 27);
  assert.equal(new Set(MTB.events.map(event => event.uf)).size, 27);
  assert(MTB.events.every(event =>
    event.routeKm === 200 &&
    event.stages.length === 7 &&
    event.stages.reduce((total, stage) => total + stage.km, 0) === 200 &&
    event.stages.every(stage =>
      stage.km > 0 &&
      stage.gain > 0 &&
      stage.routeFrom &&
      stage.routeTo &&
      stage.highlight
    )
  ), "each state has a seven-leg, 200 km scenic and cultural route");
}

function testTransitionsAndImmutability() {
  assert.equal(MTB.start("XX", "solo"), null, "unknown state");
  assert.equal(MTB.start("RN", "invalid"), null, "unknown mode");

  const initial = MTB.start("RN", "solo");
  assert.equal(initial.stage, 0);
  assert.equal(initial.sector, 0);
  assert.equal(initial.energy, 100);
  assert.equal(MTB.ride(initial, "invalid"), initial, "invalid tactic");
  assert.equal(MTB.ride(initial, "toString"), initial, "inherited tactic name");

  const firstSector = MTB.ride(initial, "steady");
  assert.equal(initial.sector, 0);
  assert.equal(initial.energy, 100);
  assert.equal(initial.elapsed, 0);
  assert(initial.times.every(time => time === 0), "source times remain unchanged");
  assert.notEqual(firstSector, initial);
  assert.notEqual(firstSector.times, initial.times);
  assert.equal(firstSector.sector, 1);
  assert.equal(firstSector.history.length, 0);
  assert(firstSector.elapsed > 0);

  let afterStage = firstSector;
  for (let sector = 1; sector < 4; sector++) {
    afterStage = MTB.ride(afterStage, "steady");
  }
  assert.equal(afterStage.stage, 1);
  assert.equal(afterStage.sector, 0);
  assert.equal(afterStage.history.length, 1);
}

function testDeterministicResults() {
  const season = playSeason("RN", "solo", () => "steady");
  assert.equal(season.rank, 2);
  assert.deepEqual(season.times, [43049, 42366, 43288, 44196, 45248, 46504]);
  assert.deepEqual(
    season.history.map(stage => stage.times[0]),
    [4187, 5871, 7103, 7651, 6653, 6642, 4942]
  );

  const duo = playSeason("RN", "duo", action => action % 4 === 3 ? "attack" : "steady");
  assert(duo.done && duo.history.length === 7 && duo.rank >= 1 && duo.rank <= 6);
  assert(duo.history.every(stage =>
    stage.times.length === 6 && stage.times.every(time => time > 0)
  ), "each stage records all rider times");
  assert.equal(MTB.ride(duo, "steady"), duo, "finished race is immutable");
}

function testDuoPacingAndLimits() {
  let solo = MTB.start("RN", "solo");
  let duo = MTB.start("RN", "duo");
  for (let sector = 0; sector < 4; sector++) {
    solo = MTB.ride(solo, "steady");
    duo = MTB.ride(duo, "steady");
  }
  assert(duo.history[0].times[0] >= solo.history[0].times[0], "duo waits for partner");

  const fatigued = playSeason("AM", "solo", () => "attack");
  assert(fatigued.energy >= 0 && fatigued.energy <= 100);
  assert(fatigued.fatigue >= 0 && fatigued.fatigue <= 100);

  const normalBike = MTB.start("RN", "solo");
  const upgradedBike = MTB.start("RN", "solo", { bikeId: "test", speedFactor: 1.05 });
  let normal = normalBike;
  let upgraded = upgradedBike;
  for (let sector = 0; sector < 3; sector++) {
    normal = MTB.ride(normal, "steady");
    upgraded = MTB.ride(upgraded, "steady");
  }
  assert(upgraded.elapsed < normal.elapsed, "bike speed improves stage pace");
}

function testChampionshipAndAllEvents() {
  assert(MTB.points(1) > MTB.points(2));
  assert(MTB.points(6) > 0);
  assert.equal(MTB.points(0), 0);
  assert.equal(MTB.points(7), 0);
  assert.equal(MTB.nextEventUF("RN"), "SE");
  assert.equal(MTB.nextEventUF("SC"), "AC");
  assert.equal(MTB.nextEventUF("XX"), null);

  for (const event of MTB.events) {
    const season = playSeason(event.uf, "solo", () => "steady");
    assert(season.done && season.history.length === 7, `completed race for ${event.uf}`);
  }
}

testCalendar();
testTransitionsAndImmutability();
testDeterministicResults();
testDuoPacingAndLimits();
testChampionshipAndAllEvents();
console.log("All MTB tests passed");
