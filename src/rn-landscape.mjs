import { clamp, mix } from './math.mjs';

const styles = {
  'rn-01': { sand: '#d9bd91', rock: '#b87149', scrub: '#487348', sky: '#579dcc', horizon: '#f0dfbc', sun: '#ffe2b3',
    coast: { shore: 29, level: -8, bend: 9 }, shape: 'cliffs', plant: 'coastal', roadside: '#bb966b' },
  'rn-02': { sand: '#dfc9a0', rock: '#c2a47a', scrub: '#788951', sky: '#5ba6d3', horizon: '#f1e7cc', sun: '#fff0cc',
    // Warm, compacted sand: a continuous edge, not painted lines or extra geometry.
    trackTints: ['#816448', '#b4936b', '#9a7751'],
    lake: { d: 220, x: 46, along: 100, across: 28, level: -10 }, shape: 'dunes', plant: 'restinga', roadside: '#c9ad82' },
  'rn-03': { sand: '#beab83', rock: '#a77757', scrub: '#5b7947', sky: '#66acd2', horizon: '#dbe6d8', sun: '#fff0cb',
    coast: { shore: 65, level: -6.5, bend: 15 }, shape: 'coastalPlain', plant: 'restinga', roadside: '#aa805f' },
  'rn-04': { sand: '#ad8561', rock: '#8d6c58', scrub: '#5b7548', sky: '#7aafd1', horizon: '#eed6aa', sun: '#ffe0ad',
    shape: 'outcrops', plant: 'caatinga', roadside: '#a87553' },
  'rn-05': { sand: '#978056', rock: '#796d5c', scrub: '#4f7045', sky: '#86b4cc', horizon: '#deebdf', sun: '#fff1d7',
    shape: 'ridge', plant: 'woodland', roadside: '#987955' },
  'rn-06': { sand: '#a67d55', rock: '#966749', scrub: '#697547', sky: '#7e9eb4', horizon: '#f2bd81', sun: '#ffce92',
    lake: { d: 300, x: 70, along: 132, across: 47, level: -10.5 }, shape: 'outcrops', plant: 'caatinga', roadside: '#ae734f' },
  'rn-07': { sand: '#937b60', rock: '#926d54', scrub: '#546e40', sky: '#719fb6', horizon: '#e0d8aa', sun: '#ffe6bd',
    shape: 'escarpment', plant: 'woodland', roadside: '#a37a58' }
};

const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const gaussian = (x, width) => Math.exp(-((x / width) ** 2));

// Dimensions are gameplay metres. Water bodies and landforms are scenic interpretations of each region.
export function createRNLandscape(id, width, length) {
  const style = styles[id];
  if (!style) return null;

  const shore = d => style.coast.shore + style.coast.bend * Math.sin(d / 82) + 3 * Math.sin(d / 26);
  const lakeRadius = (d, x) => {
    const { d: center, x: lateral, along, across } = style.lake;
    const offset = d - center;
    // Bulges and inlets break up the reservoir or dune lagoon outline.
    const r = Math.hypot(offset / along, (x - lateral - 5 * Math.sin(offset / 23)) / across);
    return r + Math.sin(d / 11 + x / 13) * .038;
  };
  const waterDepth = (d, x) => {
    if (style.coast) return x - shore(d);
    if (style.lake) return (1 - lakeRadius(d, x)) * style.lake.across;
    return -Infinity;
  };

  function adjustTerrain(d, x, elevation) {
    const side = Math.abs(x);
    const clearRoad = smooth(width + 2.5, width + 14, side);
    let terrain = elevation;
    switch (style.shape) {
      case 'cliffs': {
        const headland = 10 * gaussian(x - 19, 21) * (.59 + .41 * Math.cos(d / 68));
        terrain += headland * smooth(0, 28, x);
        break;
      }
      case 'dunes': {
        const ridge = Math.sin(d / 71 - x / 20 + .32 * Math.cos(x / 12));
        terrain += 18 * ((ridge + 1) / 2) ** 2.4 * gaussian(side - 46, 65);
        break;
      }
      case 'outcrops': {
        const crest = (.5 + .5 * Math.sin(d / 66 + x / 35)) ** 4;
        terrain += 20 * crest * gaussian(side - 57, 29) + 2.2 * Math.sin(x / 11 + d / 19);
        break;
      }
      case 'ridge':
        terrain += 27 * gaussian(x + 93, 48) * (.72 + .28 * Math.sin(d / 85));
        break;
      case 'escarpment':
        terrain += 24 * gaussian(x + 71, 31) - 31 * smooth(35, 125, x) * (.86 + .14 * Math.sin(d / 100));
        break;
    }
    terrain = mix(elevation, terrain, clearRoad);
    const depth = waterDepth(d, x);
    const level = (style.coast ?? style.lake)?.level;
    if (level === undefined) return terrain;

    if (depth >= 0) return level - Math.min(8, depth * .4 + .12);
    const shoreElevation = level + (-depth) * (style.shape === 'cliffs' ? 1.75 : .56) - .12;
    return mix(terrain, shoreElevation, smooth(-16, 0, depth) * clearRoad);
  }

  function tile(d, x, y) {
    const depth = waterDepth(d, x);
    const edge = smooth(width, width + 6, Math.abs(x));
    const variation = .42 + .22 * Math.sin(d / 13 + x / 11) + .17 * Math.sin(d / 31 - x / 6);
    const exposure = .55 + .42 * Math.cos(d / 56 + x / 28);
    const cliff = style.shape === 'cliffs' && x > 10 && depth > -26 && depth < -1;
    const stone = cliff ? .76 + .20 * Math.sin(y * 1.15 + Math.sin(d / 12)) :
      (style.shape === 'outcrops' || style.shape === 'escarpment') ? smooth(.58, .97, exposure) * edge : 0;
    const grass = depth > -9 || style.shape === 'dunes' && exposure > .44 ? .02 : clamp(variation * edge, 0, .75);
    return { grass, stone, edge };
  }

  function waterBounds(d) {
    if (style.coast) return [shore(d), 467];
    if (!style.lake) return null;
    const { d: center, x, along, across } = style.lake;
    const offset = (d - center) / along;
    const span = across * Math.sqrt(Math.max(0, 1 - offset ** 2));
    const middle = x + 5 * Math.sin((d - center) / 23);
    return [middle - span, middle + span];
  }
  const water = style.coast ? { level: style.coast.level, from: -112, to: length + 224, sea: true } :
    style.lake ? { level: style.lake.level, from: style.lake.d - style.lake.along, to: style.lake.d + style.lake.along, sea: false } : null;
  return { ...style, water, waterBounds, waterDepth, adjustTerrain, tile };
}
