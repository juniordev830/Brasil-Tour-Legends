// Keep only recognized, valid results from a possibly corrupted local store.
// Do not trust stored names or UF: presentation comes from the stage catalogue.
const validTime = time => Number.isFinite(time) && time > 0;
const validPosition = position => Number.isInteger(position) && position >= 1 && position <= 6;

export function cleanAtlasProgress(records, career, stages, bikes) {
  const cleanRecords = {}, cleanCareer = {};
  for (const [id] of stages) {
    for (const bike of bikes) {
      const key = `${id}:${bike}`;
      if (validTime(records[key])) cleanRecords[key] = records[key];
    }
    const result = career[id];
    if (validPosition(result?.position) && validTime(result?.time)) {
      cleanCareer[id] = {position: result.position, time: result.time};
    }
  }
  return {records: cleanRecords, career: cleanCareer};
}

// Retry only failed keys. Values retain their live references so a retry writes
// the latest in-memory progress, not a stale copy of the failed attempt.
export function createAtlasSaver(write) {
  const pending = new Map();
  function save(key, value) {
    try {
      write(key, JSON.stringify(value));
      pending.delete(key);
    } catch {
      pending.set(key, value);
    }
  }
  return {
    save,
    retry() {
      for (const [key, value] of [...pending]) save(key, value);
    },
    get hasPending() { return pending.size > 0; }
  };
}


// Distance in the simulated course, not the real-world reference route.
// Floor instead of rounding to keep the final 100% exclusive to the finish.
export function courseCompletion(distance, length) {
  if (!Number.isFinite(distance) || !Number.isFinite(length) || length <= 0) return 0;
  return Math.floor(Math.max(0, Math.min(1, distance / length)) * 100);
}

// Career contains only validated stage-wide results, not bike-specific records.
export function firstPendingStage(stages, uf, career) {
  return stages.find(([id, state]) => state === uf && !Object.hasOwn(career, id)) ?? null;
}

// Stage-wide local career only. Catalogue supplies both denominators and
// identifiers; unknown stored keys and bike-specific records cannot count.
export function nationalStageProgress(stages, career) {
  const states = new Map();
  let completed = 0;
  for (const [id, uf] of stages) {
    if (!states.has(uf)) states.set(uf, {total:0, completed:0});
    const state = states.get(uf);
    state.total++;
    if (Object.hasOwn(career, id)) {
      state.completed++;
      completed++;
    }
  }
  return {total:stages.length, completed, states};
}
