import { createRNLandscape } from './rn-landscape.mjs';

import { clamp, mix } from './math.mjs';

export { clamp, mix } from './math.mjs';
export const offsets = [-1600, -900, -420, -180, -65, 0, 65, 180, 420, 900, 1600];

const palettes = {
  coast: ['#75bad4', '#e3e0b3', '#6f9347', '#227e91', '#70864a', 'palm'],
  dunes: ['#70baeb', '#f2e2ae', '#ddc98e', '#429ca9', '#879447', 'palm'],
  wind: ['#7dbde3', '#c5b687', '#789554', '#428e9d', '#708a4b', 'palm'],
  drylands: ['#e59d66', '#a66a44', '#6b7550', '#72776a', '#678352', 'cactus'],
  highlands: ['#9ec4d4', '#9a7451', '#668040', '#3e8280', '#427047', 'tree'],
  canyon: ['#b5c9c6', '#ad7650', '#7a874c', '#4a8b86', '#4b784c', 'scrub'],
  rainforest: ['#86aaa5', '#735a42', '#345a35', '#3d8176', '#355d32', 'tree'],
  forest: ['#93b5c0', '#81694b', '#4d733b', '#468d82', '#3d7548', 'tree'],
  river: ['#8cbec8', '#a99065', '#63864d', '#4b9394', '#537a43', 'tree'],
  savanna: ['#9fbcc4', '#a88b55', '#88944e', '#5a9196', '#708347', 'scrub'],
  wetlands: ['#90b6bd', '#a6a171', '#678844', '#4a8586', '#567846', 'scrub'],
  urban: ['#95bfd2', '#b4a879', '#78955d', '#388b99', '#5e8254', 'palm']
};

export function seedFor(id) {
  return [...id].reduce((n, letter) => (n * 31 + letter.charCodeAt(0)) >>> 0, 17);
}

export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function blendPalette(base, reference) {
  if (!reference) return base;
  const channels = [1, 3, 5].map(i => {
    const a = parseInt(base.slice(i, i + 2), 16), b = parseInt(reference.slice(i, i + 2), 16);
    return Math.round(mix(a, b, .27)).toString(16).padStart(2, '0');
  });
  return '#' + channels.join('');
}

export function createCourse(stage, source, satelliteTint) {
  const [id, , , , , zone, surface] = stage;
  const seed = seedFor(id);
  const [sky, ground, meadow, waterColor, canopy, plants] = palettes[zone];
  const isRN = id.startsWith('rn-');
  const center = isRN ? source.samples : source.map((row, index) => [index, 0, ...row]);
  const columns = isRN ? source.offsets : offsets;
  const windowStart = { 'rn-01': .12, 'rn-02': .25, 'rn-03': .70, 'rn-04': .70, 'rn-05': .46, 'rn-06': .36, 'rn-07': .08 };
  const windowWidth = isRN ? Math.min(42, center.length) : center.length;
  const start = isRN ? Math.round((center.length - windowWidth) * windowStart[id]) : 0;
  const window = center.slice(start, start + windowWidth);
  const length = 1020 + seed % 240;
  const base = window[0][7];
  const amplitude = zone === 'highlands' || zone === 'canyon' ? 14 : zone === 'dunes' ? 7 : 4;
  const phase = seed % 371 / 100;
  const path = (d) => {
    const p = d / length;
    return 25 * Math.sin(p * Math.PI * 4.3 + phase) + 17 * Math.sin(p * Math.PI * 8 + phase);
  };
  const bump = (d) => Math.sin(d / 37 + phase) * Math.sin(d / 88 + 1.2) * amplitude * .14;
  const rawProfile = (d, lateral) => {
    const row = clamp(d / length, 0, 1) * (window.length - 1);
    const lo = Math.floor(row), hi = Math.min(window.length - 1, lo + 1);
    const offset = clamp(lateral * 4.5, columns[0], columns.at(-1));
    const right = Math.max(1, columns.findIndex(x => x >= offset));
    const t = (offset - columns[right - 1]) / (columns[right] - columns[right - 1]);
    const heightAt = (i) => mix(window[i][right + 1], window[i][right + 2], t);
    return mix(heightAt(lo), heightAt(hi), row - lo);
  };
  const roadY = (d) => {
    const smoothed = (rawProfile(d - 30, 0) + 2 * rawProfile(d, 0) + rawProfile(d + 30, 0)) / 4;
    return (smoothed - base) * .47 + bump(d);
  };
  const width = surface === 'trail' ? 3.3 : surface === 'asphalt' ? 5 : 4.25;
  const landscape = createRNLandscape(id, width, length);
  const outer = (d, x) => {
    const s = x / 100;
    const landscape = Math.sin(d / 87 + s * 3 + phase) * Math.cos(d / 161 - s * 5) * amplitude;
    return landscape + Math.sin(d / 127 + s * 13) * amplitude * .19;
  };
  const terrainY = (d, x) => {
    const blend = clamp((Math.abs(x) - width - 1) / 29, 0, 1);
    const elevation = roadY(d) + blend * ((rawProfile(d, x) - rawProfile(d, 0)) * .65 + outer(d, x));
    return landscape ? landscape.adjustTerrain(d, x, elevation) : elevation;
  };
  return {
    id, zone, surface, seed, length, width, path, roadY, terrainY, landscape, sky: landscape?.sky ?? sky, ground, meadow: blendPalette(meadow, satelliteTint), waterColor, canopy: blendPalette(canopy, satelliteTint), plants,
    scenicWater: ['coast', 'wetlands', 'river', 'dunes'].includes(zone),
    stormReady: ['rainforest', 'forest', 'wetlands', 'river', 'highlands'].includes(zone),
    grade: d => clamp((roadY(d + 4) - roadY(d - 4)) / 8, -.19, .19),
    curvature: d => (path(d + 12) - 2 * path(d) + path(d - 12)) / 144
  };
}
