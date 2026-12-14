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

const weatherConditions = {
  tailwind: {
    label: "Vento favorável",
    icon: "↗",
    description: "O vento ajuda nas acelerações. Atacar rende mais.",
    score: { save: -1, steady: 1, attack: 4 },
    extraAttackCost: 0
  },
  headwind: {
    label: "Vento contrário",
    icon: "↙",
    description: "Resista ao vento: poupar e manter o ritmo são mais eficientes.",
    score: { save: 3, steady: 1, attack: -3 },
    extraAttackCost: 1
  },
  crosswind: {
    label: "Vento lateral",
    icon: "↔",
    description: "O pelotão fica exposto. Ritmo constante oferece mais controle.",
    score: { save: -1, steady: 4, attack: 1 },
    extraAttackCost: 0
  },
  rain: {
    label: "Chuva",
    icon: "☂",
    description: "Pista escorregadia: ataques custam mais energia e são arriscados.",
    score: { save: 3, steady: 1, attack: -4 },
    extraAttackCost: 2
  },
  heat: {
    label: "Calor",
    icon: "☀",
    description: "O calor aumenta o desgaste. Poupar energia ganha valor.",
    score: { save: 3, steady: 1, attack: -4 },
    extraAttackCost: 3
  }
};
const weatherByStage = [
  "crosswind", "tailwind", "rain", "headwind", "heat", "rain", "tailwind",
  "crosswind", "headwind", "heat", "tailwind", "rain", "crosswind", "heat",
  "headwind", "tailwind", "rain", "crosswind", "headwind", "rain", "tailwind"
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
    points: zero(), kom: zero(), wins: zero(), sprintWins: zero(), places: zero(), lastPlace: zero(), ttFraction: zero(),
    climbWins: riders.map(()=>[0,0,0,0,0]), out: riders.map(()=>false), teamTotals: [0,0], provisional: null,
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
  return { ...stages[state.stage], weather: weatherConditions[weatherByStage[state.stage]] };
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

function renderWeather(stage) {
  $("#weather-icon").textContent = stage.weather.icon;
  $("#weather-title").textContent = stage.weather.label;
  $("#weather-copy").textContent = stage.weather.description;
  $("#weather-tactics").textContent = `Poupar ${stage.weather.score.save > 0 ? "+" : ""}${stage.weather.score.save} · Manter ${stage.weather.score.steady > 0 ? "+" : ""}${stage.weather.score.steady} · Atacar ${stage.weather.score.attack > 0 ? "+" : ""}${stage.weather.score.attack}`;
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
  $("#jersey-list").textContent = "";
  rows.forEach(([label,value])=>{const li=document.createElement("li");li.className="gc-row";li.style.gridTemplateColumns="1fr 1fr";li.textContent=label+" — "+value;$("#jersey-list").append(li);});
}

function renderRace() {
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
  renderWeather(stage);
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
  const weatherBonus = stage.weather.score[effortKey];
  const extraAttackCost = effortKey === "attack" ? stage.weather.extraAttackCost : 0;
  const fatiguePenalty = state.fatigue * 0.08;
  const energyPenalty = state.energy < 25 ? (25 - state.energy) * 0.22 : 0;
  const score = choice.score + terrainBonus + weatherBonus - fatiguePenalty - energyPenalty + (seeded(state.stage, state.sector) * 2);
  const energyCost = choice.cost + extraAttackCost;
  state.energy = clamp(state.energy - energyCost, 0, 100);
  state.fatigue = clamp(state.fatigue + Math.max(0, energyCost) * 0.8 - (energyCost < 0 ? 2 : 0), 0, 100);
  const message = effortKey === "save"
    ? `${choice.label} Energia +${Math.abs(choice.cost)}%.`
    : `${choice.label}${terrainBonus ? ` Vantagem tática no perfil: +${terrainBonus}.` : ""}`;
  const weatherMessage = ` Clima: ${weatherBonus > 0 ? "+" : ""}${weatherBonus} tático${extraAttackCost ? ` · +${extraAttackCost} energia gasta` : ""}.`;
  state.actions.push({ score, message: message + weatherMessage });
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
  const stageWithWeather = { ...stage, weather: weatherConditions[weatherByStage[index]] };
  $("#stage-kicker").textContent = `ETAPA ${String(index + 1).padStart(2, "0")} / 21 · CONCLUÍDA`;
  $("#stage-route").textContent = `${stage.from} → ${stage.to}`;
  $("#stage-meta").textContent = `${stage.km} km de jogo · ${stage.type}`;
  $("#stage-badge").textContent = stage.type;
  renderWeather(stageWithWeather);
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
