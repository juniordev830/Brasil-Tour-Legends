const stages = [
  { from: "Barcelona", to: "Barcelona", km: 19, type: "CRI", terrain: "tt", profile: [18, 19, 17, 18, 16, 18, 17, 19] },
  { from: "Tarragona", to: "Barcelona", km: 178, type: "Plano", terrain: "flat", profile: [15, 17, 16, 20, 17, 18, 16, 15] },
  { from: "Granollers", to: "Les Angles", km: 196, type: "Montanha", terrain: "mountain", profile: [15, 19, 28, 38, 53, 65, 77, 82] },
  { from: "Carcassonne", to: "Foix", km: 170, type: "Montanha", terrain: "mountain", profile: [17, 20, 23, 31, 39, 57, 48, 65] },
  { from: "Lannemezan", to: "Pau", km: 166, type: "Plano", terrain: "flat", profile: [17, 16, 20, 18, 16, 19, 17, 16] },
  { from: "Pau", to: "Gavarnie-Gèdre", km: 186, type: "Montanha", terrain: "mountain", profile: [15, 19, 24, 35, 40, 62, 57, 84] },
  { from: "Hagetmau", to: "Bordeaux", km: 175, type: "Plano", terrain: "flat", profile: [16, 19, 17, 16, 18, 17, 16, 19] },
  { from: "Périgueux", to: "Bergerac", km: 183, type: "Plano", terrain: "flat", profile: [16, 18, 20, 18, 16, 17, 19, 16] },
  { from: "Malemort", to: "Ussel", km: 202, type: "Ondulado", terrain: "hilly", profile: [17, 24, 33, 25, 45, 37, 57, 48] },
  { from: "Aurillac", to: "Le Lioran", km: 167, type: "Montanha", terrain: "mountain", profile: [18, 25, 32, 45, 40, 67, 55, 80] },
  { from: "Vichy", to: "Nevers", km: 174, type: "Plano", terrain: "flat", profile: [15, 17, 18, 16, 19, 17, 16, 15] },
  { from: "Nevers Magny-Cours", to: "Chalon-sur-Saône", km: 201, type: "Ondulado", terrain: "hilly", profile: [16, 23, 27, 21, 33, 25, 39, 31] },
  { from: "Dole", to: "Belfort", km: 175, type: "Ondulado", terrain: "hilly", profile: [16, 21, 27, 22, 38, 28, 43, 35] },
  { from: "Mulhouse", to: "Le Markstein Fellering", km: 155, type: "Montanha", terrain: "mountain", profile: [16, 24, 37, 32, 52, 48, 71, 84] },
  { from: "Champagnole", to: "Plateau de Solaison", km: 197, type: "Montanha", terrain: "mountain", profile: [14, 25, 34, 30, 50, 56, 68, 87] },
  { from: "Évian-les-Bains", to: "Thonon-les-Bains", km: 26, type: "CRI", terrain: "tt", profile: [16, 18, 17, 18, 17, 18, 17, 18] },
  { from: "Chambéry", to: "Voiron", km: 173, type: "Ondulado", terrain: "hilly", profile: [17, 25, 22, 38, 31, 47, 42, 30] },
  { from: "Voiron", to: "Orcières-Merlette", km: 186, type: "Montanha", terrain: "mountain", profile: [15, 22, 35, 40, 52, 45, 63, 83] },
  { from: "Gap", to: "Alpe d'Huez", km: 165, type: "Montanha", terrain: "mountain", profile: [17, 23, 34, 43, 40, 62, 71, 92] },
  { from: "Le Bourg d'Oisans", to: "Alpe d'Huez", km: 109, type: "Montanha", terrain: "mountain", profile: [16, 22, 34, 49, 40, 58, 76, 94] },
  { from: "Thoiry", to: "Paris Champs-Élysées", km: 130, type: "Plano", terrain: "flat", profile: [17, 18, 16, 19, 18, 16, 19, 17] }
];

const sectors = ["Saída", "Meio da etapa", "Trecho decisivo", "Final"];
const opponents = [
  { name: "Léo Martin", mountain: 1.3, flat: 0.9 },
  { name: "Enzo Costa", mountain: 0.8, flat: 1.4 },
  { name: "Mateo Silva", mountain: 1.1, flat: 1.1 },
  { name: "Hugo Laurent", mountain: 1.5, flat: 0.7 },
  { name: "Nico Rossi", mountain: 0.7, flat: 1.2 }
];
const effort = {
  save: { score: 13, cost: -4, label: "Você guardou energia para a próxima subida." },
  steady: { score: 19, cost: 5, label: "Ritmo constante: sem perder contato com o pelotão." },
  attack: { score: 27, cost: 13, label: "Ataque lançado! O pelotão precisa responder." }
};
const saveKey = "francis-tour-legends-2026";
const $ = (selector) => document.querySelector(selector);
let state = loadGame();

function freshGame() {
  return {
    started: false,
    stage: 0,
    sector: 0,
    energy: 100,
    fatigue: 0,
    gc: [0, ...opponents.map(() => 0)],
    stageWins: 0,
    stageDone: false,
    actions: [],
    result: null
  };
}

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved && Array.isArray(saved.gc) && saved.gc.length === opponents.length + 1 &&
        Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage < stages.length &&
        Number.isInteger(saved.sector) && saved.sector >= 0 && saved.sector <= sectors.length &&
        Number.isFinite(saved.energy) && Number.isFinite(saved.fatigue)) {
      return { ...freshGame(), ...saved };
    }
  } catch (error) {
    console.warn("Não foi possível carregar o jogo salvo.", error);
  }
  return freshGame();
}

function saveGame() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(state));
  } catch (error) {
    console.warn("Não foi possível salvar o jogo neste navegador.", error);
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "—";
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${hours ? `${hours}h ` : ""}${String(minutes).padStart(2, "0")}'${String(secs).padStart(2, "0")}"`;
}

function seeded(stage, rider) {
  const value = Math.sin((stage + 1) * 91.73 + (rider + 3) * 17.31) * 43758.5453;
  return value - Math.floor(value);
}

function currentStage() {
  return stages[state.stage];
}

function renderProfile(stage) {
  const svg = $("#route-profile");
  const points = stage.profile.map((height, index) => {
    const x = (index / (stage.profile.length - 1)) * 640;
    const y = 130 - height;
    return `${x},${y}`;
  }).join(" ");
  svg.innerHTML = `<defs><linearGradient id="profileFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#f4ca36" stop-opacity=".35"/><stop offset="100%" stop-color="#f4ca36" stop-opacity="0"/></linearGradient></defs><polygon points="0,140 ${points} 640,140" fill="url(#profileFill)"/><polyline points="${points}" fill="none" stroke="#f4ca36" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><line x1="0" y1="140" x2="640" y2="140" stroke="#40515a" stroke-width="1"/>`;
}

function renderStages() {
  $("#stage-list").innerHTML = stages.map((stage, index) => {
    const classes = ["stage-item"];
    if (index === state.stage && state.started) classes.push("current");
    if (index < state.stage || (index === state.stage && state.stageDone)) classes.push("complete");
    return `<button class="${classes.join(" ")}" data-stage="${index}" aria-label="Etapa ${index + 1}: ${stage.from} a ${stage.to}"><span class="stage-number">${String(index + 1).padStart(2, "0")}</span><span class="stage-name">${stage.from} → ${stage.to}</span><span class="stage-type">${stage.type}</span></button>`;
  }).join("");
  $("#stage-count").textContent = `${state.stageDone ? state.stage + 1 : state.stage} / 21`;
}

function getStandings() {
  return [
    { name: "Você", time: state.gc[0], player: true },
    ...opponents.map((rider, index) => ({ name: rider.name, time: state.gc[index + 1], player: false }))
  ].sort((a, b) => a.time - b.time);
}

function renderClassification() {
  const standings = getStandings();
  const leader = standings[0].time;
  $("#gc-list").innerHTML = standings.map((rider, index) => {
    const gap = rider.time - leader;
    const timeLabel = index === 0 ? formatTime(rider.time) : `+${formatTime(gap)}`;
    return `<li class="gc-row ${rider.player ? "player" : ""}"><span class="gc-rank">${String(index + 1).padStart(2, "0")}</span><span class="gc-name">${rider.name}</span><span class="gc-time">${timeLabel}</span></li>`;
  }).join("");
  const playerGap = state.gc[0] - leader;
  $("#gc-gap").textContent = playerGap === 0 ? "Líder" : `+${formatTime(playerGap)}`;
}

function renderRace() {
  const stage = currentStage();
  const isFinal = state.stage === stages.length - 1 && state.stageDone;
  $("#welcome-panel").classList.toggle("hidden", state.started);
  $("#race-panel").classList.toggle("hidden", !state.started);
  $("#race-label").textContent = state.started ? "TOUR DE FRANCE · 2026" : "GRANDE VOLTA · 21 ETAPAS";
  if (!state.started) {
    renderStages();
    renderClassification();
    return;
  }

  $("#stage-kicker").textContent = `ETAPA ${String(state.stage + 1).padStart(2, "0")} / 21`;
  $("#stage-route").textContent = `${stage.from} → ${stage.to}`;
  $("#stage-meta").textContent = `${stage.km} km de jogo · ${stage.type === "CRI" ? "contrarrelógio individual" : stage.type.toLowerCase()}`;
  $("#stage-badge").textContent = stage.type;
  $("#route-distance").textContent = `${stage.km} KM`;
  $("#route-start").textContent = stage.from;
  $("#route-finish").textContent = stage.to;
  renderProfile(stage);

  $("#energy-fill").style.width = `${state.energy}%`;
  $("#energy-value").textContent = `${Math.round(state.energy)}%`;
  $("#fatigue-fill").style.width = `${state.fatigue}%`;
  $("#fatigue-value").textContent = `${Math.round(state.fatigue)}%`;
  $("#sector-value").textContent = state.stageDone ? "🏁" : `${state.sector + 1} / ${sectors.length}`;
  $("#sector-name").textContent = state.stageDone ? "Etapa concluída" : sectors[state.sector];
  $(".action-area").classList.toggle("hidden", state.stageDone);
  $("#stage-result").classList.toggle("hidden", !state.stageDone);
  document.querySelectorAll(".tactic-button").forEach((button) => {
    button.disabled = state.stageDone;
  });
  if (state.stageDone) {
    renderResult(isFinal);
  } else {
    $("#race-message").textContent = state.actions.length ? state.actions[state.actions.length - 1].message : "Escolha sua tática para este setor.";
  }

  renderStages();
  renderClassification();
}

function renderResult(isFinal) {
  const playerRank = getStandings().findIndex((rider) => rider.player) + 1;
  const stageRank = state.result.rank;
  $("#result-kicker").textContent = isFinal ? "CHEGADA EM PARIS" : `ETAPA ${state.stage + 1} CONCLUÍDA`;
  $("#result-title").textContent = isFinal ? (playerRank === 1 ? "Você é o campeão!" : `Você terminou em ${playerRank}º na geral`) : `${stageRank}º na etapa`;
  $("#result-copy").textContent = isFinal
    ? `Tempo total: ${formatTime(state.gc[0])}. ${state.stageWins} vitória(s) de etapa.`
    : `${state.result.copy} Energia para a próxima etapa: ${Math.round(state.energy)}%.`;
  const button = $("#next-stage-button");
  button.textContent = isFinal ? "Recomeçar o Tour" : "Próxima etapa →";
}

function startTour() {
  state.started = true;
  saveGame();
  renderRace();
}

function ride(effortKey) {
  if (!state.started || state.stageDone) return;
  const choice = effort[effortKey];
  if (!choice) return;
  const stage = currentStage();
  const terrainBonus = stage.terrain === "mountain" && effortKey === "attack" ? 6
    : stage.terrain === "flat" && effortKey === "steady" ? 3
      : stage.terrain === "tt" && effortKey !== "save" ? 4 : 0;
  const fatiguePenalty = state.fatigue * 0.08;
  const energyPenalty = state.energy < 25 ? (25 - state.energy) * 0.22 : 0;
  const score = choice.score + terrainBonus - fatiguePenalty - energyPenalty + (seeded(state.stage, state.sector) * 2);
  state.energy = clamp(state.energy - choice.cost, 0, 100);
  state.fatigue = clamp(state.fatigue + Math.max(0, choice.cost) * 0.8 - (choice.cost < 0 ? 2 : 0), 0, 100);
  const message = effortKey === "save"
    ? `${choice.label} Energia +${Math.abs(choice.cost)}%.`
    : `${choice.label}${terrainBonus ? ` Vantagem tática no perfil: +${terrainBonus}.` : ""}`;
  state.actions.push({ score, message });
  state.sector += 1;

  if (state.sector >= sectors.length) finishStage();
  else $("#race-message").textContent = message;
  saveGame();
  renderRace();
}

function finishStage() {
  const stage = currentStage();
  const playerScore = state.actions.reduce((total, action) => total + action.score, 0);
  const scores = [playerScore, ...opponents.map((rider, index) => {
    const terrainSkill = stage.terrain === "mountain" ? rider.mountain : rider.flat;
    const effortBase = stage.terrain === "tt" ? 72 : 68;
    return effortBase + terrainSkill * 5 + seeded(state.stage, index + 10) * 13 - state.fatigue * 0.025;
  })];
  const bestScore = Math.max(...scores);
  const times = scores.map((score) => Math.round(stage.km * (stage.terrain === "tt" ? 112 : 108) + (bestScore - score) * 9));
  const stageRank = times.map((time, index) => ({ time, index })).sort((a, b) => a.time - b.time)
    .findIndex((rider) => rider.index === 0) + 1;
  const playerTime = times[0];
  state.gc = state.gc.map((time, index) => time + times[index]);
  state.stageWins += stageRank === 1 ? 1 : 0;
  const gap = Math.max(0, ...times) - playerTime;
  const copy = stageRank === 1
    ? "Vitória! Você ganhou tempo e a torcida vibra."
    : `Você chegou ${formatTime(Math.max(0, playerTime - Math.min(...times)))} atrás do vencedor.`;
  state.stageDone = true;
  state.result = { rank: stageRank, copy, time: playerTime, gap };
}

function nextStage() {
  if (state.stage === stages.length - 1) {
    state = freshGame();
  } else {
    const finishedStage = state.stage;
    state.stage += 1;
    state.sector = 0;
    state.stageDone = false;
    state.actions = [];
    state.result = null;
    state.energy = clamp(state.energy + 13, 30, 100);
    state.fatigue = clamp(state.fatigue - 9, 0, 100);
    if (finishedStage === 8 || finishedStage === 14) {
      state.energy = clamp(state.energy + 22, 0, 100);
      state.fatigue = clamp(state.fatigue - 18, 0, 100);
    }
  }
  saveGame();
  renderRace();
}

function showStage(index) {
  if (!Number.isInteger(index) || index < 0 || index >= stages.length) return;
  if (index > state.stage || !state.started) return;
  if (index === state.stage) {
    renderRace();
    return;
  }
  const stage = stages[index];
  $("#stage-kicker").textContent = `ETAPA ${String(index + 1).padStart(2, "0")} / 21 · CONCLUÍDA`;
  $("#stage-route").textContent = `${stage.from} → ${stage.to}`;
  $("#stage-meta").textContent = `${stage.km} km de jogo · ${stage.type}`;
  $("#stage-badge").textContent = stage.type;
  $("#route-distance").textContent = `${stage.km} KM`;
  $("#route-start").textContent = stage.from;
  $("#route-finish").textContent = stage.to;
  renderProfile(stage);
  $("#action-area").classList.add("hidden");
  $("#stage-result").classList.add("hidden");
  $("#sector-value").textContent = "✓";
  $("#sector-name").textContent = "Etapa concluída";
  $("#energy-fill").style.width = `${state.energy}%`;
  $("#energy-value").textContent = `${Math.round(state.energy)}%`;
  $("#fatigue-fill").style.width = `${state.fatigue}%`;
  $("#fatigue-value").textContent = `${Math.round(state.fatigue)}%`;
  renderStages();
}

document.querySelectorAll(".tactic-button").forEach((button) => {
  button.addEventListener("click", () => ride(button.dataset.effort));
});
$("#start-button").addEventListener("click", startTour);
$("#next-stage-button").addEventListener("click", nextStage);
$("#stage-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-stage]");
  if (button) showStage(Number(button.dataset.stage));
});

renderRace();
