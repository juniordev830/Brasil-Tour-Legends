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
  { name: "Tadej Pogačar", role: "Escalador", mountain: 1.7, flat: 1.4 },
  { name: "Jonas Vingegaard", role: "Escalador", mountain: 1.8, flat: 0.9 },
  { name: "Remco Evenepoel", role: "Contrarrelogista", mountain: 1.2, flat: 1.7 },
  { name: "Mathieu van der Poel", role: "Clássicas e sprint", mountain: 1.1, flat: 1.8 },
  { name: "Wout van Aert", role: "Versátil", mountain: 1.3, flat: 1.7 }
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
    sprintPoints: Array(opponents.length + 1).fill(0),
    mountainPoints: Array(opponents.length + 1).fill(0),
    stageWins: 0,
    stageDone: false,
    actions: [],
    result: null
  };
}

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    const validScores = (scores) => Array.isArray(scores) &&
      scores.length === opponents.length + 1 && scores.every(Number.isFinite);
    if (saved && Array.isArray(saved.gc) && saved.gc.length === opponents.length + 1 &&
        saved.gc.every(Number.isFinite) &&
        Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage < stages.length &&
        Number.isInteger(saved.sector) && saved.sector >= 0 && saved.sector <= sectors.length &&
        Number.isFinite(saved.energy) && Number.isFinite(saved.fatigue)) {
      const initial = freshGame();
      return {
        ...initial,
        ...saved,
        sprintPoints: validScores(saved.sprintPoints) ? saved.sprintPoints : initial.sprintPoints,
        mountainPoints: validScores(saved.mountainPoints) ? saved.mountainPoints : initial.mountainPoints
      };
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

function renderPointsLeader(scores, leaderSelector, pointsSelector) {
  const leader = getPointsLeader(scores);
  $(leaderSelector).textContent = leader.name;
  $(pointsSelector).textContent = `${leader.points} pts`;
}

function getPointsLeader(scores) {
  const leaderIndex = scores.indexOf(Math.max(...scores));
  const points = scores[leaderIndex];
  const name = leaderIndex === 0 ? "Você" : opponents[leaderIndex - 1].name;
  return { name: points > 0 ? name : "Disputa aberta", points };
}

function awardClassificationEvent(context, effortKey, sector) {
  if (!context.classificationEvent) return { sprint: 0, mountain: 0 };
  const isSprint = context.classificationEvent === "sprint";
  const points = isSprint ? state.sprintPoints : state.mountainPoints;
  const before = points[0];
  const effortScore = effort[effortKey].score + (context.bonuses[effortKey] || 0) + state.energy * 0.03;
  const scores = [
    effortScore,
    ...opponents.map((rider, index) => {
      const skill = isSprint ? rider.flat : rider.mountain;
      return skill * 20 + seeded(state.stage, 100 + sector * 10 + index) * 12;
    })
  ];
  const order = scores.map((score, index) => ({ score, index }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  order.forEach((rider, rank) => {
    points[rider.index] += context.pointTable[rank] || 0;
  });
  return isSprint
    ? { sprint: points[0] - before, mountain: 0 }
    : { sprint: 0, mountain: points[0] - before };
}

function renderProfile(stage, progress = state.sector) {
  const svg = $("#route-profile");
  const clampedProgress = clamp(progress, 0, sectors.length);
  const points = stage.profile.map((height, index) => {
    const x = (index / (stage.profile.length - 1)) * 640;
    const y = 130 - height;
    return `${x},${y}`;
  }).join(" ");
  const profilePosition = (clampedProgress / sectors.length) * (stage.profile.length - 1);
  const pointIndex = Math.floor(profilePosition);
  const nextIndex = Math.min(pointIndex + 1, stage.profile.length - 1);
  const height = stage.profile[pointIndex] +
    (stage.profile[nextIndex] - stage.profile[pointIndex]) * (profilePosition - pointIndex);
  const markerX = clampedProgress * (640 / sectors.length);
  const markerY = 130 - height;
  svg.setAttribute("aria-label", `Perfil esquemático da etapa, setor ${Math.min(clampedProgress + 1, sectors.length)} de ${sectors.length}`);
  svg.innerHTML = `<defs><linearGradient id="profileFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#f4ca36" stop-opacity=".35"/><stop offset="100%" stop-color="#f4ca36" stop-opacity="0"/></linearGradient></defs><polygon points="0,140 ${points} 640,140" fill="url(#profileFill)"/><polyline points="${points}" fill="none" stroke="#f4ca36" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><line x1="0" y1="140" x2="640" y2="140" stroke="#40515a" stroke-width="1"/><line x1="${markerX}" y1="8" x2="${markerX}" y2="140" stroke="#f4ca36" stroke-width="1" stroke-dasharray="4 5" opacity=".8"/><circle cx="${markerX}" cy="${markerY}" r="5" fill="#f3f5f2" stroke="#f4ca36" stroke-width="3"/>`;
}

function getSectorContext(stage, sector) {
  if (stage.terrain === "tt") {
    return {
      label: "Contrarrelógio",
      hint: "No CRI, atacar ou manter ritmo rende bônus.",
      bonuses: { steady: 3, attack: 4 }
    };
  }
  if (stage.terrain === "flat" && sector === 1) {
    return {
      label: "Sprint intermediário",
      hint: "Dispute os pontos verdes: atacar rende o maior bônus.",
      bonuses: { steady: 4, attack: 8 },
      classificationEvent: "sprint",
      pointTable: [20, 15, 12, 10, 8, 6]
    };
  }
  if (sector === sectors.length - 1 && stage.terrain === "flat") {
    return {
      label: "Sprint final",
      hint: "No sprint final, atacar rende o maior bônus.",
      bonuses: { steady: 4, attack: 8 }
    };
  }

  const start = sector * 2;
  const end = Math.min(start + 2, stage.profile.length - 1);
  const rise = stage.profile[end] - stage.profile[start];
  if (rise >= 12) {
    return {
      label: "Subida",
      hint: "A subida favorece ataques; poupar também recupera energia.",
      bonuses: { steady: 2, attack: 7 },
      classificationEvent: "mountain",
      pointTable: [5, 3, 2, 1, 0, 0]
    };
  }
  if (rise >= 6) {
    return {
      label: "Rampa",
      hint: "Na rampa, ataque para ganhar tempo ou mantenha o ritmo.",
      bonuses: { steady: 2, attack: 5 },
      classificationEvent: "mountain",
      pointTable: [3, 2, 1, 0, 0, 0]
    };
  }
  if (rise <= -12) {
    return {
      label: "Descida",
      hint: "Na descida, poupar recupera energia extra.",
      bonuses: { save: 3, steady: 1 },
      saveRecovery: 3
    };
  }
  if (stage.terrain === "hilly") {
    return {
      label: "Terreno ondulado",
      hint: "Ritmo constante ajuda a atravessar o terreno ondulado.",
      bonuses: { steady: 2, attack: 1 }
    };
  }
  return {
    label: stage.terrain === "flat" ? "Plano" : "Transição",
    hint: "Poupe energia ou mantenha um ritmo regular neste setor.",
    bonuses: { steady: stage.terrain === "flat" ? 3 : 2 }
  };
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
    { name: "Você", role: "Seu ciclista", time: state.gc[0], player: true },
    ...opponents.map((rider, index) => ({ name: rider.name, role: rider.role, time: state.gc[index + 1], player: false }))
  ].sort((a, b) => a.time - b.time);
}

function renderClassification() {
  const standings = getStandings();
  const leader = standings[0].time;
  $("#gc-list").innerHTML = standings.map((rider, index) => {
    const gap = rider.time - leader;
    const timeLabel = index === 0 ? formatTime(rider.time) : `+${formatTime(gap)}`;
    return `<li class="gc-row ${rider.player ? "player" : ""}"><span class="gc-rank">${String(index + 1).padStart(2, "0")}</span><span class="gc-profile"><span class="gc-name">${rider.name}</span><small class="gc-role">${rider.role}</small></span><span class="gc-time">${timeLabel}</span></li>`;
  }).join("");
  const playerGap = state.gc[0] - leader;
  $("#gc-gap").textContent = playerGap === 0 ? "Líder" : `+${formatTime(playerGap)}`;
  renderPointsLeader(state.sprintPoints, "#sprint-leader", "#sprint-points");
  renderPointsLeader(state.mountainPoints, "#mountain-leader", "#mountain-points");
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
  if (window.raceScene) {
    const lastAction = state.actions[state.actions.length - 1];
    window.raceScene.update({
      terrain: stage.terrain,
      stage: state.stage,
      sector: state.stageDone ? sectors.length : state.sector,
      effort: lastAction ? lastAction.effort : "steady"
    });
  }
  renderProfile(stage, state.stageDone ? sectors.length : state.sector);

  $("#energy-fill").style.width = `${state.energy}%`;
  $("#energy-value").textContent = `${Math.round(state.energy)}%`;
  $("#fatigue-fill").style.width = `${state.fatigue}%`;
  $("#fatigue-value").textContent = `${Math.round(state.fatigue)}%`;
  $("#sector-value").textContent = state.stageDone ? "🏁" : `${state.sector + 1} / ${sectors.length}`;
  const context = state.stageDone ? null : getSectorContext(stage, state.sector);
  $("#sector-name").textContent = state.stageDone
    ? "Etapa concluída"
    : `${sectors[state.sector]} · ${context.label}`;
  $("#tactic-hint").textContent = context ? context.hint : "Etapa finalizada.";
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
  const pointsSummary = isFinal
    ? `Verde: ${getPointsLeader(state.sprintPoints).name} (${getPointsLeader(state.sprintPoints).points} pts) · Montanha: ${getPointsLeader(state.mountainPoints).name} (${getPointsLeader(state.mountainPoints).points} pts)`
    : [
      state.result.sprintPoints ? `Verde +${state.result.sprintPoints} pts` : "",
      state.result.mountainPoints ? `Montanha +${state.result.mountainPoints} pts` : ""
    ].filter(Boolean).join(" · ");
  $("#result-kicker").textContent = isFinal ? "CHEGADA EM PARIS" : `ETAPA ${state.stage + 1} CONCLUÍDA`;
  $("#result-title").textContent = isFinal ? (playerRank === 1 ? "Você é o campeão!" : `Você terminou em ${playerRank}º na geral`) : `${stageRank}º na etapa`;
  $("#result-copy").textContent = isFinal
    ? `Tempo total: ${formatTime(state.gc[0])}. ${state.stageWins} vitória(s) de etapa.${pointsSummary ? ` ${pointsSummary}.` : ""}`
    : `${state.result.copy} Energia para a próxima etapa: ${Math.round(state.energy)}%.${pointsSummary ? ` ${pointsSummary}.` : ""}`;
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
  const context = getSectorContext(stage, state.sector);
  const terrainBonus = context.bonuses[effortKey] || 0;
  const energyCost = choice.cost - (effortKey === "save" ? context.saveRecovery || 0 : 0);
  const fatiguePenalty = state.fatigue * 0.08;
  const energyPenalty = state.energy < 25 ? (25 - state.energy) * 0.22 : 0;
  const score = choice.score + terrainBonus - fatiguePenalty - energyPenalty + (seeded(state.stage, state.sector) * 2);
  state.energy = clamp(state.energy - energyCost, 0, 100);
  state.fatigue = clamp(state.fatigue + Math.max(0, energyCost) * 0.8 - (energyCost < 0 ? 2 : 0), 0, 100);
  const eventPoints = awardClassificationEvent(context, effortKey, state.sector);
  const message = effortKey === "save"
    ? `${choice.label} Energia +${Math.abs(energyCost)}% em ${context.label.toLowerCase()}.`
    : `${choice.label}${terrainBonus ? ` Bônus de ${context.label.toLowerCase()}: +${terrainBonus}.` : ""}`;
  const eventMessage = eventPoints.sprint
    ? ` Sprint intermediário: +${eventPoints.sprint} pts verdes.`
    : eventPoints.mountain
      ? ` Subida: +${eventPoints.mountain} pts da montanha.`
      : "";
  state.actions.push({ score, message: `${message}${eventMessage}`, effort: effortKey, ...eventPoints });
  state.sector += 1;

  if (state.sector >= sectors.length) finishStage();
  else $("#race-message").textContent = `${message}${eventMessage}`;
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
  const finishOrder = times.map((time, index) => ({ time, index }))
    .sort((a, b) => a.time - b.time || a.index - b.index);
  const stageRank = finishOrder.findIndex((rider) => rider.index === 0) + 1;
  const playerTime = times[0];
  const finishPoints = stage.terrain === "flat" ? [50, 30, 20, 15, 10, 8] : [25, 18, 14, 10, 8, 6];
  finishOrder.forEach((rider, rank) => {
    state.sprintPoints[rider.index] += finishPoints[rank] || 0;
  });
  state.gc = state.gc.map((time, index) => time + times[index]);
  state.stageWins += stageRank === 1 ? 1 : 0;
  const gap = Math.max(0, ...times) - playerTime;
  const copy = stageRank === 1
    ? "Vitória! Você ganhou tempo e a torcida vibra."
    : `Você chegou ${formatTime(Math.max(0, playerTime - Math.min(...times)))} atrás do vencedor.`;
  state.stageDone = true;
  state.result = {
    rank: stageRank,
    copy,
    time: playerTime,
    gap,
    sprintPoints: state.actions.reduce((total, action) => total + (action.sprint || 0), 0) + (finishPoints[stageRank - 1] || 0),
    mountainPoints: state.actions.reduce((total, action) => total + (action.mountain || 0), 0)
  };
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
  if (window.raceScene) {
    window.raceScene.update({
      terrain: stage.terrain,
      stage: index,
      sector: sectors.length,
      effort: "steady"
    });
  }
  renderProfile(stage, sectors.length);
  $("#action-area").classList.add("hidden");
  $("#stage-result").classList.add("hidden");
  $("#sector-value").textContent = "✓";
  $("#sector-name").textContent = "Etapa concluída";
  $("#tactic-hint").textContent = "Etapa finalizada.";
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
