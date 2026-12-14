const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadData(fileName, dataKey) {
  const context = { window: {} };
  const filePath = path.join(__dirname, "..", "data", fileName);
  vm.runInNewContext(readFileSync(filePath, "utf8"), context, { filename: filePath });
  return context.window.FrancisTourData[dataKey];
}

test("the route contains 21 valid stages", () => {
  const stages = loadData("stages.js", "stages");
  const terrains = new Set(["flat", "hilly", "mountain", "tt"]);

  assert.equal(stages.length, 21);
  for (const stage of stages) {
    assert.ok(stage.from);
    assert.ok(stage.to);
    assert.ok(Number.isFinite(stage.km) && stage.km > 0);
    assert.ok(terrains.has(stage.terrain));
    assert.ok(Array.isArray(stage.profile) && stage.profile.length >= 2);
    assert.ok(stage.profile.every((height) => Number.isFinite(height) && height >= 0 && height <= 100));
  }
});

test("the peloton contains five named riders with valid attributes", () => {
  const riders = loadData("riders.js", "riders");
  const names = new Set(riders.map((rider) => rider.name));

  assert.equal(riders.length, 5);
  assert.equal(names.size, riders.length);
  for (const rider of riders) {
    assert.ok(rider.name);
    assert.ok(rider.role);
    assert.ok(Number.isFinite(rider.mountain) && rider.mountain > 0);
    assert.ok(Number.isFinite(rider.flat) && rider.flat > 0);
  }
});
