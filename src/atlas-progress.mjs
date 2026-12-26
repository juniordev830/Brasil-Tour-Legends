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
