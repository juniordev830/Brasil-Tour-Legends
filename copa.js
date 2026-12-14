(function browserApp() {
  const $ = id => document.getElementById(id);
  const saveKey = "uci-copa-mtb-v1";
  const tactics = new Set(["save", "steady", "attack"]);
  const travelStages = new Set(["selection", "airport", "en-route"]);

  function isValidLoadout(loadout) {
    if (loadout === undefined || loadout === null) return true;
    return typeof loadout === "object" &&
      Career.bikes.some(bike => bike.id === loadout.bikeId) &&
      (loadout.supplementId === null ||
        Career.supplements.some(item => item.id === loadout.supplementId)) &&
      Number.isFinite(loadout.speedFactor) &&
      loadout.speedFactor >= 1 && loadout.speedFactor <= 1.1 &&
      Number.isFinite(loadout.fatigueFactor) &&
      loadout.fatigueFactor >= 0.8 && loadout.fatigueFactor <= 1;
  }

  function readSave() {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey));
      if (saved === null) return null;

      const validActions = Array.isArray(saved?.actions) &&
        saved.actions.length <= 28 &&
        saved.actions.every(action => tactics.has(action));
      const validRecords = saved?.records &&
        typeof saved.records === "object" &&
        !Array.isArray(saved.records) &&
        Object.entries(saved.records).every(([key, rank]) => {
          const [mode, uf, ...extra] = key.split(":");
          return extra.length === 0 &&
            ["solo", "duo"].includes(mode) &&
            MTB.events.some(event => event.uf === uf) &&
            Number.isInteger(rank) && rank >= 1 && rank <= 6;
        });
      const validTravelStage = saved?.travelStage === undefined ||
        travelStages.has(saved.travelStage);

      if (!saved || typeof saved !== "object" || Array.isArray(saved) ||
          !validActions || !validRecords ||
          typeof saved.active !== "boolean" ||
          !isValidLoadout(saved.raceLoadout) ||
          !validTravelStage) {
        console.warn("O progresso salvo está inválido e será reiniciado.");
        return null;
      }
      return saved;
    } catch (error) {
      console.warn("Não foi possível carregar o progresso salvo.", error);
      return null;
    }
  }

  let saved = readSave();
  let records = saved?.records || {};
  let selected = saved?.uf || "RN";
  let mode = saved?.mode || "solo";
  let actions = saved?.actions || [];
  let career = Career.load(localStorage, [
    selected,
    ...Object.keys(records).map(key => key.split(":")[1])
  ]);
  let raceLoadout = saved?.raceLoadout || null;
  let travelStage = saved?.travelStage || "selection";
  let state = saved?.active || actions.length
    ? MTB.start(selected, mode, raceLoadout || Career.loadoutFor(career))
    : null;
  let statusAnnouncement = "";
  let shopAnnouncement = "";

  if (!MTB.events.some(event => event.uf === selected)) {
    selected = career.unlockedEvents[0] || "RN";
    state = null;
    actions = [];
    travelStage = "selection";
  }
  if (!["solo", "duo"].includes(mode)) {
    mode = "solo";
    state = null;
    actions = [];
  }
  if (!career.unlockedEvents.includes(selected)) {
    selected = career.unlockedEvents[0] || "RN";
    state = null;
    actions = [];
    travelStage = "selection";
  }
  if (state) {
    for (const action of actions) state = MTB.ride(state, action);
  }

  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify({
        uf: selected,
        mode,
        actions,
        records,
        active: !!state,
        travelStage,
        raceLoadout: state ? raceLoadout : null
      }));
    } catch (error) {
      console.warn("Não foi possível salvar o progresso neste navegador.", error);
    }
  }

  function formatTime(seconds) {
    const total = Math.round(seconds);
    return [Math.floor(total / 3600), Math.floor(total % 3600 / 60), total % 60]
      .map(value => String(value).padStart(2, "0"))
      .join(":");
  }

  function formatCredits(credits) {
    return credits.toLocaleString("pt-BR") + " créditos";
  }

  function add(parent, tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }

  function renderEventList() {
    const events = $("events");
    events.replaceChildren();
    MTB.events
      .filter(event => !$("region").value || event.region === $("region").value)
      .forEach(event => {
        const unlocked = career.unlockedEvents.includes(event.uf);
        const label = event.uf + " · " + event.name + (unlocked ? "" : " · Bloqueado");
        const button = add(events, "button", label);
        button.type = "button";
        button.disabled = !unlocked;
        button.setAttribute("aria-pressed", String(event.uf === selected));
        button.setAttribute("aria-label", label);
        button.onclick = () => {
          if (!unlocked || event.uf === selected) return;
          if (state && !state.done && !confirm("Abandonar o evento em andamento?")) return;
          selected = event.uf;
          state = null;
          actions = [];
          raceLoadout = null;
          travelStage = "selection";
          statusAnnouncement = "";
          save();
          render();
        };
      });
  }

  function renderEventDetails(event) {
    $("event-title").textContent = event.name + " · " + event.base;
    $("event-desc").textContent = event.terrain + " · roteiro conceitual com referências cênicas e culturais; locais não formam trilha GPS verificada.";
    $("event-stats").textContent =
      event.routeKm +
      " km de percurso · " +
      event.stages.reduce((sum, stage) => sum + stage.gain, 0) +
      " m D+ · 7 etapas";

    const maxGain = Math.max(...event.stages.map(stage => stage.gain));
    $("elevation").replaceChildren();
    event.stages.forEach((stage, index) => {
      const column = add($("elevation"), "div", "");
      const bar = add(column, "span", "");
      bar.style.height = stage.gain / maxGain * 100 + "%";
      bar.title = stage.gain + " m D+";
      add(column, "small", String(index + 1));
    });

    $("itinerary").replaceChildren();
    event.stages.forEach(stage => {
      const item = add($("itinerary"), "li", "");
      item.className = "route-leg";
      add(item, "strong", stage.routeFrom + " → " + stage.routeTo);
      add(item, "span", stage.highlight).className = "route-highlight";
      add(item, "small", stage.title + " · " + stage.km + " km · " + stage.gain + " m D+");
    });
  }

  function renderTravel(event) {
    const inTravel = travelStage !== "selection" && !state;
    $("travel").hidden = !inTravel;
    $("start").hidden = inTravel || (!!state && !state.done);
    $("start").disabled = !!state && !state.done;
    $("start").textContent = state?.done ? "Nova ultramaratona" : "Ir ao aeroporto";
    $("mode").disabled = (!!state && !state.done) || inTravel;
    if (!inTravel) return;

    $("travel-title").textContent = "Viagem para " + event.name;
    $("airport-name").textContent = "Aeroporto regional simulado · " + event.region;
    $("race-start-name").textContent = "Largada · " + event.base;
    $("travel-status").textContent = travelStage === "airport"
      ? "Faça o check-in e embarque para a competição."
      : "Voo simulado concluído. Siga do aeroporto até a largada.";
    $("board").hidden = travelStage !== "airport";
    $("arrive").hidden = travelStage !== "en-route";
  }

  function renderRace(event) {
    $("race").hidden = !state;
    if (!state) return;

    const stage = event.stages[state.stage];
    $("stage").textContent = state.done
      ? "Ultramaratona concluída"
      : "Etapa " + (state.stage + 1) + "/7 · " + stage.title;
    $("terrain").textContent = state.done
      ? event.terrain
      : stage.km + " km · " + stage.gain + " m D+ · setor " + (state.sector + 1) + "/4";

    $("sector-track").replaceChildren();
    for (let sector = 0; sector < 4; sector++) {
      const marker = add($("sector-track"), "span", String(sector + 1));
      marker.className = state.done || sector < state.sector
        ? "complete"
        : sector === state.sector ? "current" : "";
    }

    $("metrics").replaceChildren();
    const metrics = [
      ["Energia", state.energy],
      ["Desgaste", state.fatigue]
    ];
    if (state.mode === "duo") metrics.push(["Energia da dupla", state.partner]);
    metrics.forEach(([label, value]) => {
      const row = add($("metrics"), "label", label + " · " + Math.round(value) + "%");
      const progress = document.createElement("progress");
      progress.max = 100;
      progress.value = value;
      row.append(progress);
    });

    $("standings").replaceChildren();
    MTB.order(state.times).forEach(index => {
      add($("standings"), "li", MTB.riders[index] + " · " + formatTime(state.times[index]));
    });

    $("podium").replaceChildren();
    const latest = state.history.at(-1);
    if (latest) {
      MTB.order(latest.times).slice(0, 3).forEach(index => {
        add($("podium"), "li", MTB.riders[index] + " · " + formatTime(latest.times[index]));
      });
    } else {
      add($("podium"), "li", "Aguardando chegada");
    }

    $("stage-history").replaceChildren();
    if (state.history.length) {
      state.history.forEach(result => {
        const completedStage = event.stages[result.stage - 1];
        const winner = MTB.order(result.times)[0];
        const gap = result.times[0] - result.times[winner];
        const detail = gap === 0 ? " · vitória" : " · +" + formatTime(gap);
        add(
          $("stage-history"),
          "li",
          "Etapa " + result.stage + " · " + completedStage.title + " — " +
            result.rank + "º · " + formatTime(result.times[0]) + detail
        );
      });
    } else {
      add($("stage-history"), "li", "Nenhuma etapa concluída");
    }

    const resultText = state.done
      ? "Posição final: " + state.rank + "º · " + MTB.points(state.rank) + " pontos"
      : state.history.length
        ? "Última etapa: " + state.history.at(-1).rank + "º"
        : "Escolha a tática para o setor.";
    $("status").textContent = [resultText, statusAnnouncement].filter(Boolean).join(" ");
    document.querySelectorAll("[data-tactic]").forEach(button => {
      button.disabled = state.done;
    });
  }

  function saveCareer() {
    Career.save(localStorage, career);
  }

  function renderShop() {
    const shopLocked = (!!state && !state.done) || travelStage !== "selection";
    $("credits").textContent = formatCredits(career.credits);

    const bikeStore = $("bike-store");
    bikeStore.replaceChildren();
    Career.bikes.forEach(bike => {
      const card = document.createElement("article");
      card.className = "shop-product";
      card.dataset.productId = bike.id;
      card.dataset.productType = "bike";
      add(card, "h4", bike.name);
      add(card, "p", bike.origin).className = "shop-origin";
      add(card, "p", bike.description);

      const owned = career.ownedBikes.includes(bike.id);
      const equipped = career.equippedBike === bike.id;
      const label = equipped ? "Equipado" : owned ? "Equipar" : "Comprar · " + bike.price + " cr";
      const button = add(card, "button", label);
      button.type = "button";
      button.disabled = shopLocked || equipped || (!owned && career.credits < bike.price);
      button.onclick = () => {
        const result = owned
          ? Career.equipBike(career, bike.id)
          : Career.purchaseBike(career, bike.id);
        if (!result.ok) {
          shopAnnouncement = "Não foi possível comprar ou equipar esse item.";
          render();
          return;
        }
        career = result.career;
        shopAnnouncement = equipped ? "" : owned ? "Bicicleta equipada." : "Bicicleta comprada e equipada.";
        saveCareer();
        save();
        render();
      };
      bikeStore.append(card);
    });

    const supplementStore = $("supplement-store");
    supplementStore.replaceChildren();
    Career.supplements.forEach(supplement => {
      const card = document.createElement("article");
      card.className = "shop-product";
      card.dataset.productId = supplement.id;
      card.dataset.productType = "supplement";
      add(card, "h4", supplement.name);
      add(card, "p", supplement.origin).className = "shop-origin";
      add(card, "p", supplement.description);
      const stock = career.supplements[supplement.id] || 0;
      const button = add(card, "button", "Comprar · " + supplement.price + " cr · estoque " + stock);
      button.type = "button";
      button.disabled = shopLocked || career.credits < supplement.price;
      button.onclick = () => {
        const result = Career.purchaseSupplement(career, supplement.id);
        if (!result.ok) {
          shopAnnouncement = "Créditos insuficientes para esse suplemento.";
          render();
          return;
        }
        career = result.career;
        shopAnnouncement = supplement.name + " adicionado ao estoque.";
        saveCareer();
        save();
        render();
      };
      supplementStore.append(card);
    });

    const prepared = $("prepared-supplement");
    prepared.replaceChildren();
    add(prepared, "option", "Sem suplemento").value = "";
    Career.supplements.forEach(supplement => {
      const stock = career.supplements[supplement.id] || 0;
      if (stock === 0) return;
      const option = add(
        prepared,
        "option",
        supplement.name + " · estoque " + stock
      );
      option.value = supplement.id;
    });
    prepared.value = career.preparedSupplement || "";
    prepared.disabled = shopLocked;
    prepared.onchange = () => {
      const result = Career.prepareSupplement(career, prepared.value || null);
      if (!result.ok) return;
      career = result.career;
      shopAnnouncement = career.preparedSupplement
        ? "Suplemento preparado para a próxima competição."
        : "Suplemento removido da preparação.";
      saveCareer();
      save();
      render();
    };

    $("shop-status").textContent = shopAnnouncement;
  }

  function render() {
    const event = MTB.events.find(candidate => candidate.uf === selected);
    renderEventList();
    renderEventDetails(event);
    renderTravel(event);
    renderRace(event);
    renderShop();

    $("start").disabled = (!!state && !state.done) ||
      travelStage !== "selection" ||
      !career.unlockedEvents.includes(selected);
    const rows = MTB.events
      .map(candidate => ({ event: candidate, rank: records[mode + ":" + candidate.uf] }))
      .filter(row => Number.isInteger(row.rank) && row.rank >= 1 && row.rank <= 6);
    $("career-progress").value = rows.length;
    $("championship").textContent = rows.length + "/27 eventos · " +
      rows.reduce((total, row) => total + MTB.points(row.rank), 0) +
      " pontos (" + mode + ")";
    $("completed").replaceChildren();
    rows.forEach(row => {
      add($("completed"), "li", row.event.uf + " · " + row.rank + "º · " +
        MTB.points(row.rank) + " pts");
    });
  }

  for (const region of new Set(MTB.events.map(event => event.region))) {
    const option = add($("region"), "option", region);
    option.value = region;
  }
  $("mode").value = mode;

  $("region").onchange = render;
  $("mode").onchange = () => {
    mode = $("mode").value;
    state = null;
    actions = [];
    raceLoadout = null;
    travelStage = "selection";
    statusAnnouncement = "";
    save();
    render();
  };
  $("start").onclick = () => {
    if (state && !state.done) return;
    state = null;
    actions = [];
    raceLoadout = null;
    travelStage = "airport";
    statusAnnouncement = "";
    save();
    render();
  };
  $("board").onclick = () => {
    if (travelStage !== "airport") return;
    travelStage = "en-route";
    save();
    render();
  };
  $("arrive").onclick = () => {
    if (travelStage !== "en-route") return;
    const prepared = Career.prepareRace(career);
    career = prepared.career;
    raceLoadout = prepared.loadout;
    state = MTB.start(selected, mode, raceLoadout);
    actions = [];
    travelStage = "selection";
    statusAnnouncement = "";
    saveCareer();
    save();
    render();
  };
  document.querySelectorAll("[data-tactic]").forEach(button => {
    button.onclick = () => {
      const previousHistoryLength = state?.history.length || 0;
      const nextState = MTB.ride(state, button.dataset.tactic);
      if (nextState === state) return;
      state = nextState;
      actions.push(button.dataset.tactic);
      statusAnnouncement = "";

      if (state.history.length > previousHistoryLength) {
        const stage = state.history.at(-1);
        const settlement = Career.settleStage(career, selected, stage.rank);
        career = settlement.career;
        const unlockedEvent = MTB.events.find(event => event.uf === settlement.unlockedUF);
        statusAnnouncement = "Créditos +" + settlement.reward + ".";
        if (unlockedEvent) statusAnnouncement += " " + unlockedEvent.name + " desbloqueado!";
        saveCareer();
      }

      if (state.done) {
        const recordKey = mode + ":" + selected;
        records[recordKey] = Math.min(records[recordKey] || 6, state.rank);
      }
      save();
      render();
    };
  });

  render();
})();
