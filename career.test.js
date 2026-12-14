const assert = require("node:assert/strict");
const Career = require("./career.js");

function createStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
}

function testInitialCareerAndMigration() {
  const storage = createStorage();
  const career = Career.load(storage, ["SP"]);
  assert.equal(career.credits, 1200);
  assert.deepEqual(career.ownedBikes, ["starter"]);
  assert.equal(career.equippedBike, "starter");
  assert(career.unlockedEvents.includes("RN"));
  assert(career.unlockedEvents.includes("SP"));
  assert(Career.isValid(career));
}

function testBikePurchases() {
  const career = Career.load(createStorage());
  const purchased = Career.purchaseBike(career, "sertao-carbon");
  assert(purchased.ok);
  assert.equal(purchased.career.credits, 300);
  assert.equal(purchased.career.equippedBike, "sertao-carbon");
  assert.deepEqual(career.ownedBikes, ["starter"], "purchases do not mutate the source career");
  assert.equal(Career.purchaseBike(purchased.career, "sertao-carbon").reason, "already-owned");
  assert.equal(Career.purchaseBike(purchased.career, "alpine-xc").reason, "insufficient-credits");
  assert.equal(Career.equipBike(career, "alpine-xc").reason, "not-owned");
}

function testSupplementsAndRaceLoadout() {
  let career = Career.load(createStorage());
  const purchasedBike = Career.purchaseBike(career, "sertao-carbon");
  career = purchasedBike.career;
  const purchasedSupplement = Career.purchaseSupplement(career, "rapadura-gel");
  assert(purchasedSupplement.ok);
  career = purchasedSupplement.career;
  assert.equal(career.supplements["rapadura-gel"], 1);
  assert(Career.prepareSupplement(career, "endurance-blend").reason === "not-owned");

  career = Career.prepareSupplement(career, "rapadura-gel").career;
  const prepared = Career.prepareRace(career);
  assert.equal(prepared.career.supplements["rapadura-gel"], undefined);
  assert.equal(prepared.career.preparedSupplement, null);
  assert.equal(prepared.loadout.bikeId, "sertao-carbon");
  assert.equal(prepared.loadout.supplementId, "rapadura-gel");
  assert(prepared.loadout.speedFactor > 1.025);

  const withoutSupplement = Career.prepareRace(prepared.career);
  assert.equal(withoutSupplement.loadout.supplementId, null);
  assert.equal(withoutSupplement.loadout.speedFactor, 1.025);
}

function testStageRewardsAndUnlocks() {
  const career = Career.load(createStorage());
  const secondPlace = Career.settleStage(career, "RN", 2);
  assert.equal(secondPlace.reward, 150);
  assert.equal(secondPlace.unlockedUF, null);
  assert.equal(secondPlace.career.credits, 1350);
  assert(!secondPlace.career.unlockedEvents.includes("SE"));

  const victory = Career.settleStage(secondPlace.career, "RN", 1);
  assert.equal(victory.reward, 250);
  assert.equal(victory.unlockedUF, "SE");
  assert(victory.career.unlockedEvents.includes("SE"));
  assert.equal(Career.settleStage(victory.career, "RN", 1).unlockedUF, null);
}

function testPersistence() {
  const storage = createStorage();
  let career = Career.load(storage);
  career = Career.purchaseSupplement(career, "caju-electrolytes").career;
  Career.save(storage, career);
  assert.deepEqual(Career.load(storage), career);
}

testInitialCareerAndMigration();
testBikePurchases();
testSupplementsAndRaceLoadout();
testStageRewardsAndUnlocks();
testPersistence();
console.log("Career, shop, and unlock tests passed");
