const stages = [
  { from: "Barcelona", to: "Barcelona", km: 19.6, type: "CRE", terrain: "tt", profile: [18, 19, 17, 18, 16, 18, 17, 19] },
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
const saveKey = "francis-tour-legends-2026-rules-v2";
const riders = [{name:"Você", birth:2003}, ...opponents.map((r,i)=>({...r,birth:[2000,2003,2002,1998,1999][i]}))];
const teams = [{name:"Francis",ids:[0,2,4]},{name:"Peloton",ids:[1,3,5]}];
const zero = () => riders.map(()=>0);
const $ = (selector) => document.querySelector(selector);
let invalidSave = false;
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
    partialJerseys: false,
    points: zero(), kom: zero(), wins: zero(), sprintWins: zero(), places: zero(), lastPlace: zero(), ttFraction: zero(),
    climbWins: riders.map(()=>[0,0,0,0,0]), out: riders.map(()=>false), teamTotals: [0,0], provisional: null,
    stageDone: false,
    actions: [],
    result: null
  };
}

// Older valid saves may omit classification counters or action effort, but
// inconsistent checkpoints cannot be reconstructed without inventing progress.
function isPlayableSave(saved) {
  const score = value => Number.isSafeInteger(value) && value >= 0;
  const vector = (value, length, valid) =>
    Array.isArray(value) && value.length === length && value.every(valid);
  const riderVector = (value, valid = score) => vector(value, riders.length, valid);
  const boundedPercent = value => Number.isFinite(value) && value >= 0 && value <= 100;
  const rank = value => Number.isInteger(value) && value >= 1 && value <= riders.length;
  const riderIndex = value => Number.isInteger(value) && value >= 0 && value < riders.length;
  return typeof saved.started === "boolean" && typeof saved.stageDone === "boolean" &&
    Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage < stages.length &&
    Number.isInteger(saved.sector) && saved.sector >= 0 && saved.sector <= sectors.length &&
    saved.stageDone === (saved.sector === sectors.length) &&
    (saved.started || (saved.stage === 0 && saved.sector === 0)) &&
    boundedPercent(saved.energy) && boundedPercent(saved.fatigue) &&
    riderVector(saved.gc) &&
    score(saved.stageWins) && [saved.wins, saved.sprintWins, saved.places, saved.lastPlace].every(value => riderVector(value)) &&
    riderVector(saved.ttFraction, Number.isFinite) &&
    riderVector(saved.climbWins, value => vector(value, 5, score)) &&
    riderVector(saved.out, value => typeof value === "boolean") &&
    (!saved.out[0] || saved.stageDone) && saved.out.some(value => !value) &&
    vector(saved.teamTotals, teams.length, value => value === null || score(value)) &&
    (saved.provisional === null || (riderIndex(saved.provisional?.green) && riderIndex(saved.provisional?.kom))) &&
    vector(saved.actions, saved.sector, action =>
      action && Number.isFinite(action.score) && typeof action.message === "string" &&
      (action.effort === undefined || Object.hasOwn(effort, action.effort))) &&
    (saved.stageDone
      ? rank(saved.result?.rank) && typeof saved.result.copy === "string"
      : saved.result === null);
}

function loadGame() {
  try {
    const raw = localStorage.getItem(saveKey);
    if (raw === null) return freshGame();
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object" || Array.isArray(saved) ||
        !["gc", "stage", "sector", "energy", "fatigue", "started", "stageDone", "actions", "result"]
          .every(key => Object.hasOwn(saved, key))) {
      throw new Error("Formato de partida inválido");
    }
    const candidate = {...freshGame(), ...saved};
    if (!isPlayableSave(candidate)) throw new Error("Progresso de partida inconsistente");
    const validScores = scores => Array.isArray(scores) && scores.length === riders.length &&
      scores.every(value => Number.isSafeInteger(value) && value >= 0);
    const hasPoints = validScores(saved.points);
    const hasKom = validScores(saved.kom);
    const hasProgress = saved.stage > 0 || saved.sector > 0 || saved.stageDone === true;
    return {
      ...candidate,
      points: hasPoints ? saved.points : zero(),
      kom: hasKom ? saved.kom : zero(),
      partialJerseys: saved.partialJerseys === true || (hasProgress && (!hasPoints || !hasKom))
    };
  } catch {
    // Loading a damaged save must never overwrite it automatically. The
    // start button remains available as an explicit replacement decision.
    invalidSave = true;
    console.warn("Não foi possível carregar o jogo salvo.");
    return freshGame();
  }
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

function renderMinimap(stage, progress, stageIndex = state.stage) {
  const svg = $("#minimap-route");
  const values = stage.profile;
  const min = Math.min(...values);
  const range = Math.max(1, Math.max(...values) - min);
  const points = values.map((height, index) => {
    const x = 8 + (index / (values.length - 1)) * 144;
    const y = 68 - ((height - min) / range) * 52;
    return [x, y];
  });
  const route = points.map(([x, y]) => `${x},${y}`).join(" ");
  const position = clamp(progress, 0, sectors.length) / sectors.length * (points.length - 1);
  const pointIndex = Math.floor(position);
  const nextIndex = Math.min(pointIndex + 1, points.length - 1);
  const ratio = position - pointIndex;
  const markerX = points[pointIndex][0] + (points[nextIndex][0] - points[pointIndex][0]) * ratio;
  const markerY = points[pointIndex][1] + (points[nextIndex][1] - points[pointIndex][1]) * ratio;
  const fill = `8,76 ${route} 152,76`;
  const checkpoints = [1, 2, 3].map((sector) => {
    const checkpoint = points[Math.round((sector / sectors.length) * (points.length - 1))];
    return `<circle class="minimap-checkpoint" cx="${checkpoint[0]}" cy="${checkpoint[1]}" r="2.5"/>`;
  }).join("");

  svg.innerHTML = `<polygon class="minimap-area" points="${fill}"/><polyline class="minimap-line" points="${route}"/>${checkpoints}<circle class="minimap-player" cx="${markerX}" cy="${markerY}" r="4"/>`;
  svg.setAttribute("aria-label", `Perfil da etapa ${stageIndex + 1}: setor ${Math.min(progress + 1, sectors.length)} de ${sectors.length}`);
  $("#minimap-status").textContent = `ETAPA ${String(stageIndex + 1).padStart(2, "0")} · SETOR ${Math.min(progress + 1, sectors.length)}/${sectors.length}`;
}

function getSectorContext(stage, sector) {
  if (stage.terrain === "tt") {
    return {
      label: "Contrarrelógio",
      hint: "No contrarrelógio, atacar ou manter ritmo rende bônus.",
      bonuses: { steady: 3, attack: 4 }
    };
  }
  if (stage.terrain === "flat" && sector === 1) {
    return {
      label: "Sprint intermediário",
      hint: "Dispute os pontos verdes: atacar rende o maior bônus.",
      bonuses: { steady: 4, attack: 8 },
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
    };
  }
  if (rise >= 6) {
    return {
      label: "Rampa",
      hint: "Na rampa, ataque para ganhar tempo ou mantenha o ritmo.",
      bonuses: { steady: 2, attack: 5 },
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
  return riders.map((r,i)=>({name:r.name,time:state.gc[i],player:i===0,i}))
    .filter(r=>!state.out[r.i]).sort((a,b)=>a.time-b.time || state.ttFraction[a.i]-state.ttFraction[b.i] || state.places[a.i]-state.places[b.i] || state.lastPlace[a.i]-state.lastPlace[b.i] || a.i-b.i);
}

function renderClassification() {
  const standings = getStandings();
  const leader = standings[0]?.time ?? 0;
  $("#gc-list").innerHTML = standings.map((rider, index) => {
    const gap = rider.time - leader;
    const timeLabel = index === 0 ? formatTime(rider.time) : `+${formatTime(gap)}`;
    return `<li class="gc-row ${rider.player ? "player" : ""}"><span class="gc-rank">${String(index + 1).padStart(2, "0")}</span><span class="gc-name">${rider.name}</span><span class="gc-time">${timeLabel}</span></li>`;
  }).join("");
  const playerGap = state.gc[0] - leader;
  $("#gc-gap").textContent = state.out[0] ? "Fora do tempo limite" : playerGap === 0 ? "Líder" : `+${formatTime(playerGap)}`;
  const ids = standings.map(r=>r.i);
  const gcOrder = (a,b)=>ids.indexOf(a)-ids.indexOf(b);
  const green = [...ids].sort((a,b)=>state.points[b]-state.points[a] || state.wins[b]-state.wins[a] || state.sprintWins[b]-state.sprintWins[a] || gcOrder(a,b));
  const polka = [...ids].sort((a,b)=>state.kom[b]-state.kom[a] || state.climbWins[b].reduce((d,v,k)=>d||v-state.climbWins[a][k],0) || gcOrder(a,b));
  const white = ids.filter(i=>TourRules.young(riders[i].birth));
  const name = i=>riders[i]?.name || "—";
  const provisional = (state.stage===0 && state.stageDone) || (state.stage===1 && !state.stageDone) ? state.provisional : null;
  const team = teams.map((t,i)=>({name:t.name,time:state.teamTotals[i]})).filter(t=>t.time!==null).sort((a,b)=>a.time-b.time)[0];
  const rows = [
    ["🟨 Amarela",name(ids[0])],
    ["🟩 Verde",provisional ? name(provisional.green)+" · provisória" : name(green[0])+" · "+(state.points[green[0]]||0)+" pts"],
    ["⚪🔴 Bolinhas",provisional ? name(provisional.kom)+" · provisória" : name(polka[0])+" · "+(state.kom[polka[0]]||0)+" pts"],
    ["⬜ Branca",name(white[0])],
    ["Equipes",team ? team.name+" · "+formatTime(team.time) : "—"]
  ];
  $("#jersey-warning").hidden = !state.partialJerseys;
  $("#jersey-list").textContent = "";
  rows.forEach(([label,value])=>{const li=document.createElement("li");li.className="gc-row";li.style.gridTemplateColumns="1fr 1fr";li.textContent=label+" — "+value;$("#jersey-list").append(li);});
}

function renderRace() {
  $("#save-warning").hidden = !invalidSave;
  const stage = currentStage();
  const isFinal = state.stageDone && (state.stage === stages.length - 1 || state.out[0]);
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
  $("#stage-meta").textContent = `${stage.km} km de jogo · ${stage.type === "CRE" ? "contrarrelógio por equipes (simulado)" : stage.type === "CRI" ? "contrarrelógio individual" : stage.type.toLowerCase()}`;
  $("#stage-badge").textContent = stage.type;
  $("#route-distance").textContent = `${stage.km} KM`;
  $("#route-start").textContent = stage.from;
  $("#route-finish").textContent = stage.to;
  const progress = state.stageDone ? sectors.length : state.sector;
  globalThis.raceScene?.update({terrain: stage.terrain, stage: state.stage, sector: progress,
    effort: state.actions.at(-1)?.effort ?? "steady", riders: opponents});
  renderProfile(stage, progress);
  renderMinimap(stage, progress);
  $("#tactic-hint").textContent = state.stageDone ? "" : getSectorContext(stage, state.sector).hint;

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
  if (state.out[0]) {
    $("#result-kicker").textContent = "FORA DO TEMPO LIMITE";
    $("#result-title").textContent = "Eliminado da competição";
    $("#result-copy").textContent = state.result.copy;
    $("#next-stage-button").textContent = "Recomeçar o Tour";
    return;
  }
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
  invalidSave = false;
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
  state.fatigue = clamp(state.fatigue + Math.max(0, choice.cost) * 0.8 - (choice.cost < 0 ? 2 : 0), 0, 100);
  const message = effortKey === "save"
    ? `${choice.label} Energia +${Math.abs(energyCost)}%.`
    : `${choice.label}${terrainBonus ? ` Vantagem tática no perfil: +${terrainBonus}.` : ""}`;
  state.actions.push({ score, message, effort: effortKey });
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
  const active = scores.map((_,i)=>i).filter(i=>!state.out[i]);
  const bestScore = Math.max(...active.map(i=>scores[i]));
  const rawTimes = scores.map(score=>stage.km*(stage.terrain==="tt"?112:108)+(bestScore-score)*9);
  const times = rawTimes.map(t=>Math.round(t));
  const order = TourRules.rank(rawTimes,state.out);
  const winner = times[order[0]];
  const limit = TourRules.timeLimit(state.stage,stage.km,winner);
  const stageRank = order.indexOf(0)+1;
  // Checkpoints are abstractions of the four playable sectors, not real GPS positions.
  const checkpoint = sector => TourRules.rank([ -state.actions[sector].score, ...opponents.map((r,i)=>-(scores[i+1]/4 + (seeded(state.stage+sector,i+30)-0.5)*8)) ],state.out);
  const sprintOrder = checkpoint(1);
  const climbOrder = checkpoint(2);
  if (state.stage===0) state.provisional={green:sprintOrder[0],kom:checkpoint(3)[0]};
  if (TourRules.road(state.stage)) {
    sprintOrder.forEach((i,p)=>{state.points[i]+=TourRules.sprint(p);if(p===0)state.sprintWins[i]++;});
    // One representative categorized climb per hilly/mountain stage in this prototype.
    const category = stage.terrain==="mountain" ? (TourRules.coefficients[state.stage]===5?"HC":"1") : stage.terrain==="hilly"?"3":null;
    if(category) climbOrder.forEach((i,p)=>{state.kom[i]+=TourRules.climb(category,p);if(p===0)state.climbWins[i][["HC","1","2","3","4"].indexOf(category)]++;});
  }
  order.forEach((i,p)=>{
    state.gc[i]+=times[i]-TourRules.bonus(state.stage,p);
    state.points[i]+=TourRules.finishPoints(state.stage,p);
    state.places[i]+=p+1; state.lastPlace[i]=p+1;
    if(state.stage===15)state.ttFraction[i]=rawTimes[i]-times[i];
    if(p===0)state.wins[i]++;
    if(times[i]>limit)state.out[i]=true;
  });
  teams.forEach((t,i)=>{const time=TourRules.teamTime(times,t.ids,state.out);state.teamTotals[i]=time===null||state.teamTotals[i]===null?null:state.teamTotals[i]+time;});
  const playerTime = times[0];
  state.stageWins += stageRank===1?1:0;
  const bonus = TourRules.bonus(state.stage,stageRank-1);
  const copy = (state.out[0] ? "Fora do tempo limite." : stageRank===1?"Vitória de etapa!":`Diferença para o vencedor: ${formatTime(playerTime-winner)}.`)
    + ` Tempo: ${formatTime(playerTime)} · Limite: ${formatTime(limit)} · Bonificação: ${bonus}s · Verde: ${state.points[0]} pts · Montanha: ${state.kom[0]} pts.`;
  state.stageDone=true;
  state.result={rank:stageRank,copy,time:playerTime,gap:playerTime-winner,limit,bonus};
}

function nextStage() {
  if (!state.stageDone) return;
  if (state.stage === stages.length - 1 || state.out[0]) {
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
  globalThis.raceScene?.update({terrain: stage.terrain, stage: index, sector: sectors.length,
    effort: "steady", riders: opponents});
  renderProfile(stage, sectors.length);
  renderMinimap(stage, sectors.length, index);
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
$("#route-minimap").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const expanded = button.getAttribute("aria-expanded") !== "true";
  button.setAttribute("aria-expanded", String(expanded));
  button.setAttribute("aria-label", expanded
    ? "Recolher o mapa esquemático da etapa"
    : "Ampliar o mapa esquemático da etapa");
});
$("#stage-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-stage]");
  if (button) showStage(Number(button.dataset.stage));
});

renderRace();
