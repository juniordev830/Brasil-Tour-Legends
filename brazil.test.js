const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const MTB = require("./mtb.js");
const Career = require("./career.js");

const read = file => fs.readFileSync(path.join(__dirname, file), "utf8");

function createElement(tag = "div") {
  return {
    tag,
    children: [],
    dataset: {},
    style: {},
    value: "",
    hidden: false,
    disabled: false,
    append(child) {
      this.children.push(child);
    },
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute(name, value) {
      this[name] = value;
    }
  };
}

function runBrowserFlow(html, app) {
  assert(html.includes("<title>Brazil Cycling Legends"));
  assert(html.includes('src="career.js"'));
  assert(!html.includes('src="game.js"'), "national home must not load legacy mode");
  const missingIds = [...new Set([...app.matchAll(/\$\("([^"]+)"\)/g)].map(match => match[1]))]
    .filter(id => !html.includes('id="' + id + '"'));
  assert.deepEqual(missingIds, [], "all app selectors must exist in the page");

  const storage = new Map();
  const document = {
    nodes: new Map(),
    tactics: [],
    getElementById(id) {
      if (!this.nodes.has(id)) this.nodes.set(id, createElement());
      return this.nodes.get(id);
    },
    createElement,
    querySelectorAll() {
      this.tactics = ["save", "steady", "attack"].map(tactic => {
        const button = createElement("button");
        button.dataset.tactic = tactic;
        return button;
      });
      return this.tactics;
    }
  };
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  };
  const open = () => {
    const page = new Function(
      "document",
      "localStorage",
      "confirm",
      "MTB",
      "Career",
      app
    )(document, localStorage, () => true, MTB, Career);
    return {
      nodes: document.nodes,
      buttons: document.tactics
    };
  };
  const findProduct = (page, containerId, productId) =>
    page.nodes.get(containerId).children.find(card => card.dataset.productId === productId);
  const productButton = card => card.children.find(child => child.tag === "button");
  let page = open();

  const initialEvents = page.nodes.get("events").children;
  assert.equal(initialEvents.filter(button => !button.disabled).length, 1, "only the starting state is unlocked");
  assert(initialEvents.find(button => button.textContent.startsWith("RN ·") && !button.disabled));
  assert.equal(page.nodes.get("event-stats").textContent.startsWith("200 km de percurso"), true);
  const itinerary = page.nodes.get("itinerary").children;
  assert.equal(itinerary.length, 7, "the route is displayed as seven legs");
  assert(itinerary[0].children[0].textContent.includes("Martins →"));
  assert(itinerary.some(item => item.children[1].textContent.includes("serras")));
  assert.equal(page.nodes.get("credits").textContent, "1.200 créditos");

  const bike = findProduct(page, "bike-store", "sertao-carbon");
  productButton(bike).onclick();
  assert(page.nodes.get("shop-status").textContent.includes("comprada"));
  page = open();
  assert.equal(page.nodes.get("credits").textContent, "300 créditos");

  const supplement = findProduct(page, "supplement-store", "rapadura-gel");
  productButton(supplement).onclick();
  page = open();
  const preparedSupplement = page.nodes.get("prepared-supplement");
  preparedSupplement.value = "rapadura-gel";
  preparedSupplement.onchange();
  page = open();

  page.nodes.get("start").onclick();
  assert.equal(page.nodes.get("travel").hidden, false);
  assert.equal(page.nodes.get("board").hidden, false);
  page = open();
  assert.equal(page.nodes.get("travel").hidden, false, "airport step restores after reload");
  page.nodes.get("board").onclick();
  assert.equal(page.nodes.get("arrive").hidden, false);
  page = open();
  page.nodes.get("arrive").onclick();
  assert.equal(page.nodes.get("race").hidden, false);
  assert.equal(page.nodes.get("travel").hidden, true);

  let savedRace = JSON.parse(storage.get("uci-copa-mtb-v1"));
  assert.equal(savedRace.raceLoadout.bikeId, "sertao-carbon");
  assert.equal(savedRace.raceLoadout.supplementId, "rapadura-gel");
  assert.equal(JSON.parse(storage.get(Career.storageKey)).supplements["rapadura-gel"], undefined);

  for (let sector = 0; sector < 4; sector++) page.buttons[2].onclick();
  assert.equal(page.nodes.get("stage-history").children.length, 1);
  assert(page.nodes.get("status").textContent.includes("desbloqueado"));
  assert(page.nodes.get("events").children.find(button => button.textContent.startsWith("SE ·")).disabled === false);
  assert(JSON.parse(storage.get(Career.storageKey)).unlockedEvents.includes("SE"));

  for (let action = 0; action < 24; action++) {
    page.buttons[action % 4 === 3 ? 2 : 1].onclick();
  }
  assert.equal(page.nodes.get("career-progress").value, 1);
  assert.equal(page.nodes.get("podium").children.length, 3);
  assert(page.nodes.get("status").textContent.includes("Posição final"));
  assert.equal(page.nodes.get("stage-history").children.length, 7);

  page = open();
  assert.equal(page.nodes.get("stage-history").children.length, 7, "race history restores after reload");
  const nextEvent = page.nodes.get("events").children.find(button => button.textContent.startsWith("SE ·"));
  nextEvent.onclick();
  page.nodes.get("mode").value = "duo";
  page.nodes.get("mode").onchange();
  assert.equal(page.nodes.get("career-progress").value, 0, "career standings stay separate by mode");
  page.nodes.get("start").onclick();
  page.nodes.get("board").onclick();
  page.nodes.get("arrive").onclick();
  assert.equal(page.nodes.get("metrics").children.length, 3, "duo displays partner energy");

  storage.set("uci-copa-mtb-v1", JSON.stringify({
    uf: "RN",
    mode: "solo",
    actions: ["steady", "invalid"],
    records: { "solo:RN": 1 },
    active: true
  }));
  page = open();
  assert.equal(page.nodes.get("race").hidden, true, "reject invalid saved tactics");

  storage.set("uci-copa-mtb-v1", JSON.stringify({
    uf: "RN",
    mode: "solo",
    actions: [],
    records: { "solo:RN": 99 },
    active: false
  }));
  page = open();
  assert.equal(page.nodes.get("career-progress").value, 0, "reject invalid saved career result");
}

runBrowserFlow(read("index.html"), read("copa.js"));
console.log("National game browser-flow tests passed");
