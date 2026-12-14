(function exposeCareer(global) {
  const game = typeof MTB !== "undefined" ? MTB : require("./mtb.js");
  const storageKey = "brazil-cycling-career-v1";
  const initialCredits = 1200;
  const stageRewards = [250, 150, 100, 75, 50, 35];
  const bikes = [
    {
      id: "starter",
      name: "Trilha Brasil Alumínio",
      origin: "Nacional",
      price: 0,
      speedFactor: 1,
      fatigueFactor: 1,
      description: "Sua primeira MTB, pronta para qualquer terreno."
    },
    {
      id: "sertao-carbon",
      name: "Sertão Carbon 29",
      origin: "Nacional",
      price: 900,
      speedFactor: 1.025,
      fatigueFactor: 1,
      description: "Quadro leve para acelerar nas longas maratonas."
    },
    {
      id: "mantiqueira-pro",
      name: "Mantiqueira Trail Pro",
      origin: "Nacional",
      price: 1800,
      speedFactor: 1.045,
      fatigueFactor: 1,
      description: "Suspensão e geometria ajustadas para trilhas técnicas."
    },
    {
      id: "alpine-xc",
      name: "Alpine XC 29",
      origin: "Internacional",
      price: 2600,
      speedFactor: 1.06,
      fatigueFactor: 1,
      description: "Uma máquina de competição leve e responsiva."
    }
  ];
  const supplements = [
    {
      id: "rapadura-gel",
      name: "Gel de Rapadura",
      origin: "Nacional",
      price: 160,
      speedFactor: 1.015,
      fatigueFactor: 1,
      description: "Bônus de ritmo durante uma ultramaratona."
    },
    {
      id: "caju-electrolytes",
      name: "Eletrólitos de Caju",
      origin: "Nacional",
      price: 220,
      speedFactor: 1,
      fatigueFactor: 0.88,
      description: "Reduz o desgaste causado pelas táticas de esforço."
    },
    {
      id: "endurance-blend",
      name: "Endurance Blend",
      origin: "Internacional",
      price: 430,
      speedFactor: 1.02,
      fatigueFactor: 0.9,
      description: "Combina ritmo extra e menor acúmulo de desgaste."
    }
  ];

  const bikeById = new Map(bikes.map(bike => [bike.id, bike]));
  const supplementById = new Map(supplements.map(item => [item.id, item]));
  const validUF = uf => game.events.some(event => event.uf === uf);

  function createDefault(legacyUnlocked = []) {
    const unlockedEvents = new Set(["RN"]);
    legacyUnlocked.filter(validUF).forEach(uf => unlockedEvents.add(uf));
    return {
      credits: initialCredits,
      ownedBikes: ["starter"],
      equippedBike: "starter",
      supplements: {},
      preparedSupplement: null,
      unlockedEvents: [...unlockedEvents]
    };
  }

  function isValid(career) {
    if (!career || typeof career !== "object" || Array.isArray(career)) return false;
    if (!Number.isInteger(career.credits) || career.credits < 0) return false;
    if (!Array.isArray(career.ownedBikes) || !career.ownedBikes.includes("starter")) return false;
    if (new Set(career.ownedBikes).size !== career.ownedBikes.length) return false;
    if (!career.ownedBikes.every(id => bikeById.has(id))) return false;
    if (!career.ownedBikes.includes(career.equippedBike)) return false;
    if (!career.supplements || typeof career.supplements !== "object" || Array.isArray(career.supplements)) return false;
    if (!Object.entries(career.supplements).every(([id, count]) =>
      supplementById.has(id) && Number.isInteger(count) && count > 0
    )) return false;
    if (career.preparedSupplement !== null &&
        (!supplementById.has(career.preparedSupplement) || !career.supplements[career.preparedSupplement])) return false;
    if (!Array.isArray(career.unlockedEvents) || career.unlockedEvents.length === 0) return false;
    if (new Set(career.unlockedEvents).size !== career.unlockedEvents.length) return false;
    return career.unlockedEvents.includes("RN") && career.unlockedEvents.every(validUF);
  }

  function load(storage, legacyUnlocked = []) {
    try {
      const saved = storage.getItem(storageKey);
      if (saved === null) return createDefault(legacyUnlocked);
      const career = JSON.parse(saved);
      if (isValid(career)) return career;
      console.warn("A carreira salva está inválida e será reiniciada.");
    } catch (error) {
      console.warn("Não foi possível carregar a carreira salva.", error);
    }
    return createDefault(legacyUnlocked);
  }

  function save(storage, career) {
    try {
      storage.setItem(storageKey, JSON.stringify(career));
    } catch (error) {
      console.warn("Não foi possível salvar a carreira neste navegador.", error);
    }
  }

  function purchaseBike(career, id) {
    const bike = bikeById.get(id);
    if (!bike) return { ok: false, reason: "not-found" };
    if (career.ownedBikes.includes(id)) return { ok: false, reason: "already-owned" };
    if (career.credits < bike.price) return { ok: false, reason: "insufficient-credits" };
    return {
      ok: true,
      career: {
        ...career,
        credits: career.credits - bike.price,
        ownedBikes: [...career.ownedBikes, id],
        equippedBike: id
      }
    };
  }

  function equipBike(career, id) {
    if (!career.ownedBikes.includes(id)) return { ok: false, reason: "not-owned" };
    return { ok: true, career: { ...career, equippedBike: id } };
  }

  function purchaseSupplement(career, id) {
    const item = supplementById.get(id);
    if (!item) return { ok: false, reason: "not-found" };
    if (career.credits < item.price) return { ok: false, reason: "insufficient-credits" };
    return {
      ok: true,
      career: {
        ...career,
        credits: career.credits - item.price,
        supplements: {
          ...career.supplements,
          [id]: (career.supplements[id] || 0) + 1
        }
      }
    };
  }

  function prepareSupplement(career, id) {
    if (id !== null && !career.supplements[id]) return { ok: false, reason: "not-owned" };
    return { ok: true, career: { ...career, preparedSupplement: id } };
  }

  function loadoutFor(career, supplementId = null) {
    const bike = bikeById.get(career.equippedBike);
    const supplement = supplementById.get(supplementId);
    return {
      bikeId: bike.id,
      supplementId: supplement?.id || null,
      speedFactor: bike.speedFactor * (supplement?.speedFactor || 1),
      fatigueFactor: bike.fatigueFactor * (supplement?.fatigueFactor || 1)
    };
  }

  function prepareRace(career) {
    const supplement = supplementById.get(career.preparedSupplement);
    let nextCareer = career;

    if (supplement) {
      const stock = { ...career.supplements };
      if (stock[supplement.id] === 1) delete stock[supplement.id];
      else stock[supplement.id] -= 1;
      nextCareer = { ...career, supplements: stock, preparedSupplement: null };
    }

    return {
      career: nextCareer,
      loadout: loadoutFor(career, supplement?.id || null)
    };
  }

  function settleStage(career, uf, rank) {
    const reward = stageRewards[rank - 1] || 0;
    const nextUF = rank === 1 ? game.nextEventUF(uf) : null;
    const unlockedUF = nextUF && !career.unlockedEvents.includes(nextUF) ? nextUF : null;
    return {
      career: {
        ...career,
        credits: career.credits + reward,
        unlockedEvents: unlockedUF
          ? [...career.unlockedEvents, unlockedUF]
          : [...career.unlockedEvents]
      },
      reward,
      unlockedUF
    };
  }

  const Career = {
    bikes,
    supplements,
    storageKey,
    initialCredits,
    createDefault,
    isValid,
    load,
    save,
    purchaseBike,
    equipBike,
    purchaseSupplement,
    prepareSupplement,
    loadoutFor,
    prepareRace,
    settleStage
  };

  if (typeof module !== "undefined") module.exports = Career;
  else global.Career = Career;
})(globalThis);
