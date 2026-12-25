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
