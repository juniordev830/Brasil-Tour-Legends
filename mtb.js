function createMTB() {
  const eventData = [
    { uf: "AC", name: "Acre", region: "Norte", base: "Rio Branco", terrain: "Floresta amazônica", technical: 1.15, altitude: 1.0 },
    { uf: "AP", name: "Amapá", region: "Norte", base: "Macapá", terrain: "Floresta e savana", technical: 1.05, altitude: 1.0 },
    { uf: "AM", name: "Amazonas", region: "Norte", base: "Presidente Figueiredo", terrain: "Floresta úmida", technical: 1.25, altitude: 1.1 },
    { uf: "PA", name: "Pará", region: "Norte", base: "Santarém", terrain: "Floresta e areia", technical: 1.15, altitude: 1.15 },
    { uf: "RO", name: "Rondônia", region: "Norte", base: "Ji-Paraná", terrain: "Floresta e terra", technical: 1.1, altitude: 1.1 },
    { uf: "RR", name: "Roraima", region: "Norte", base: "Boa Vista", terrain: "Lavrado e serras", technical: 1.0, altitude: 1.2 },
    { uf: "TO", name: "Tocantins", region: "Norte", base: "Ponte Alta do Tocantins", terrain: "Cerrado e areia", technical: 1.18, altitude: 1.12 },
    { uf: "AL", name: "Alagoas", region: "Nordeste", base: "Piranhas", terrain: "Caatinga e cânions", technical: 1.12, altitude: 1.25 },
    { uf: "BA", name: "Bahia", region: "Nordeste", base: "Lençóis", terrain: "Chapada Diamantina", technical: 1.28, altitude: 1.55 },
    { uf: "CE", name: "Ceará", region: "Nordeste", base: "Guaramiranga", terrain: "Serra e mata", technical: 1.15, altitude: 1.45 },
    { uf: "MA", name: "Maranhão", region: "Nordeste", base: "Barreirinhas", terrain: "Areia e restinga", technical: 1.25, altitude: 0.8 },
    { uf: "PB", name: "Paraíba", region: "Nordeste", base: "Cabaceiras", terrain: "Cariri e serras", technical: 1.2, altitude: 1.3 },
    { uf: "PE", name: "Pernambuco", region: "Nordeste", base: "Triunfo", terrain: "Sertão e serra", technical: 1.2, altitude: 1.4 },
    { uf: "PI", name: "Piauí", region: "Nordeste", base: "São Raimundo Nonato", terrain: "Caatinga e rochas", technical: 1.16, altitude: 1.25 },
    { uf: "RN", name: "Rio Grande do Norte", region: "Nordeste", base: "Martins", terrain: "Dunas, caatinga e serras", technical: 1.15, altitude: 1.25 },
    { uf: "SE", name: "Sergipe", region: "Nordeste", base: "Canindé de São Francisco", terrain: "Sertão e cânions", technical: 1.08, altitude: 1.2 },
    { uf: "DF", name: "Distrito Federal", region: "Centro-Oeste", base: "Brasília", terrain: "Cerrado e trilhas", technical: 1.0, altitude: 1.1 },
    { uf: "GO", name: "Goiás", region: "Centro-Oeste", base: "Pirenópolis", terrain: "Cerrado e serras", technical: 1.15, altitude: 1.4 },
    { uf: "MT", name: "Mato Grosso", region: "Centro-Oeste", base: "Chapada dos Guimarães", terrain: "Chapada e cerrado", technical: 1.16, altitude: 1.4 },
    { uf: "MS", name: "Mato Grosso do Sul", region: "Centro-Oeste", base: "Bonito", terrain: "Cerrado e calcário", technical: 1.06, altitude: 1.12 },
    { uf: "ES", name: "Espírito Santo", region: "Sudeste", base: "Domingos Martins", terrain: "Montanhas e mata", technical: 1.25, altitude: 1.55 },
    { uf: "MG", name: "Minas Gerais", region: "Sudeste", base: "Conceição do Mato Dentro", terrain: "Espinhaço e rochas", technical: 1.3, altitude: 1.65 },
    { uf: "RJ", name: "Rio de Janeiro", region: "Sudeste", base: "Petrópolis", terrain: "Serra e Mata Atlântica", technical: 1.27, altitude: 1.65 },
    { uf: "SP", name: "São Paulo", region: "Sudeste", base: "São Bento do Sapucaí", terrain: "Mantiqueira", technical: 1.22, altitude: 1.55 },
    { uf: "PR", name: "Paraná", region: "Sul", base: "Morretes", terrain: "Serra do Mar", technical: 1.2, altitude: 1.45 },
    { uf: "RS", name: "Rio Grande do Sul", region: "Sul", base: "Cambará do Sul", terrain: "Campos e cânions", technical: 1.16, altitude: 1.4 },
    { uf: "SC", name: "Santa Catarina", region: "Sul", base: "Urubici", terrain: "Serra catarinense", technical: 1.3, altitude: 1.7 }
  ];

  const stageTemplates = [
    { title: "Prólogo", km: 22, gain: 420 },
    { title: "Maratona", km: 82, gain: 1250 },
    { title: "Trilhas técnicas", km: 66, gain: 1500 },
    { title: "Etapa rainha", km: 105, gain: 2200 },
    { title: "Resistência", km: 88, gain: 1350 },
    { title: "Subidas", km: 73, gain: 1800 },
    { title: "Final", km: 58, gain: 950 }
  ];

  const events = eventData.map(event => {
    const { altitude, ...eventInfo } = event;
    return {
      ...eventInfo,
      stages: stageTemplates.map((template, index) => ({
        title: template.title,
        km: Math.round(template.km * (0.92 + (event.technical - 1) * 0.45)),
        gain: Math.round(template.gain * altitude / 10) * 10,
        technical: Math.min(1.6, event.technical + (index === 2 ? 0.15 : 0))
      }))
    };
  });
  const riders = ["Você", "L. Martins", "G. Moreau", "T. Ribeiro", "M. Duarte", "P. Laurent"];
  const tactics = {
    save: { speed: 0.88, cost: -3 },
    steady: { speed: 1, cost: 5 },
    attack: { speed: 1.13, cost: 12 }
  };
  const stageCount = stageTemplates.length;
  const sectorsPerStage = 4;
  const recovery = { energy: 24, partner: 24, fatigue: 20 };
  const championshipPoints = [100, 75, 60, 45, 35, 25];

  const clamp = value => Math.max(0, Math.min(100, value));
  const boundedFactor = (value, min, max) => Math.max(min, Math.min(max, value));

  function start(uf, mode, loadout = {}) {
    if (!events.some(event => event.uf === uf) || !["solo", "duo"].includes(mode)) return null;
    return {
      uf,
      mode,
      equipment: {
        bikeId: loadout.bikeId || "starter",
        supplementId: loadout.supplementId || null,
        speedFactor: boundedFactor(Number.isFinite(loadout.speedFactor) ? loadout.speedFactor : 1, 1, 1.1),
        fatigueFactor: boundedFactor(Number.isFinite(loadout.fatigueFactor) ? loadout.fatigueFactor : 1, 0.8, 1)
      },
      stage: 0,
      sector: 0,
      energy: 100,
      fatigue: 0,
      partner: 100,
      elapsed: 0,
      times: riders.map(() => 0),
      history: [],
      done: false,
      rank: null
    };
  }

  function order(times) {
    return times.map((_, index) => index).sort((a, b) => times[a] - times[b] || a - b);
  }

  function nextEventUF(uf) {
    const index = events.findIndex(event => event.uf === uf);
    return index < 0 ? null : events[(index + 1) % events.length].uf;
  }

  function sectorBaseSeconds(stage) {
    return stage.km / sectorsPerStage / (24 / stage.technical) * 3600
      + stage.gain / sectorsPerStage * 0.6;
  }

  function riderSpeed(state, tactic) {
    return tactic.speed * state.equipment.speedFactor * Math.max(
      0.62,
      1 - state.fatigue / 300 - Math.max(0, 25 - state.energy) / 180
    );
  }

  function partnerSpeed(state) {
    return Math.max(
      0.62,
      1.02 - state.fatigue / 340 - Math.max(0, 30 - state.partner) / 140
    );
  }

  function calculateStageTimes(state, event, stage) {
    const baseline = sectorBaseSeconds(stage) * sectorsPerStage;
    const rivalTimes = riders.slice(1).map((_, index) => {
      const variation = Math.sin((state.stage + 1) * (index + 2) + event.technical) * 0.045;
      const pace = 1 + index * 0.025 + variation;
      return Math.round(baseline * pace);
    });

    return [state.elapsed, ...rivalTimes];
  }

  function completeStage(state, event, stage) {
    const stageTimes = calculateStageTimes(state, event, stage);
    const totalTimes = state.times.map((time, index) => time + stageTimes[index]);
    const stageRank = order(stageTimes).indexOf(0) + 1;
    const next = {
      ...state,
      times: totalTimes,
      history: [...state.history, {
        stage: state.stage + 1,
        times: stageTimes,
        rank: stageRank
      }],
      rank: order(totalTimes).indexOf(0) + 1,
      elapsed: 0,
      sector: 0
    };

    if (state.stage === stageCount - 1) {
      next.done = true;
      return next;
    }

    next.stage += 1;
    next.energy = clamp(next.energy + recovery.energy);
    next.partner = clamp(next.partner + recovery.partner);
    next.fatigue = clamp(next.fatigue - recovery.fatigue);
    return next;
  }

  function ride(state, tacticName) {
    const tactic = tactics[tacticName];
    if (!state || state.done || !Object.hasOwn(tactics, tacticName)) return state;

    const event = events.find(candidate => candidate.uf === state.uf);
    const stage = event.stages[state.stage];
    const speed = state.mode === "duo"
      ? Math.min(riderSpeed(state, tactic), partnerSpeed(state))
      : riderSpeed(state, tactic);
    const next = {
      ...state,
      times: [...state.times],
      history: [...state.history]
    };

    next.elapsed += Math.round(sectorBaseSeconds(stage) / speed);
    next.energy = clamp(state.energy - tactic.cost * stage.technical);
    next.fatigue = clamp(
      state.fatigue + Math.max(0, tactic.cost) * 0.7 * state.equipment.fatigueFactor
        - (tactic.cost < 0 ? 3 : 0)
    );
    next.partner = clamp(state.partner - (tactic.cost < 0 ? -4 : tactic.cost * 0.83));
    next.sector += 1;

    if (next.sector === sectorsPerStage) return completeStage(next, event, stage);
    return next;
  }

  function points(rank) {
    return championshipPoints[rank - 1] || 0;
  }

  return { events, riders, start, ride, order, points, nextEventUF };
}

const MTB = createMTB();
if (typeof module !== "undefined") module.exports = MTB;
