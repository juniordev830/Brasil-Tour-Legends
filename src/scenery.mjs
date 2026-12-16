import * as T from '../vendor/three.module.min.js';
import { translate } from './strings.mjs';
import { clamp, mix, randomFrom } from './course.mjs';

const box = new T.BoxGeometry(1, 1, 1);
const rock = new T.IcosahedronGeometry(1, 0);
const cylinder = new T.CylinderGeometry(.72, 1, 1, 7);
const foliage = new T.IcosahedronGeometry(1, 1);
function palmFrond() {
  const vertices = [], indices = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const halfWidth = .27 * Math.sin(Math.PI * t) ** .85;
    const ridge = .45 * Math.sin(t * Math.PI * .91) - t ** 2 * .50;
    vertices.push(t * 1.9, ridge - .40 * halfWidth, -halfWidth,
      t * 1.9, ridge, 0, t * 1.9, ridge - .40 * halfWidth, halfWidth);
    if (i) {
      const a = i * 3;
      indices.push(a - 3, a, a - 2, a - 2, a, a + 1, a - 2, a + 1, a - 1, a - 1, a + 1, a + 2);
    }
  }
  const leaf = new T.BufferGeometry();
  leaf.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  leaf.setIndex(indices);
  leaf.computeVertexNormals();
  return leaf;
}
const palmLeaf = palmFrond();

const roofShape = new T.Shape();
roofShape.moveTo(-.5, 0);
roofShape.lineTo(.5, 0);
roofShape.lineTo(0, 1);
roofShape.closePath();
const gable = new T.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5);

function surface(positions, colors, indices) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const uv = [];
  for (let i = 0; i < positions.length; i += 3) uv.push(positions[i] * .16, positions[i + 2] * .16);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function strip(course, points, columns, at, near, far, skip = -1) {
  const position = [], color = [], indices = [];
  const count = Math.max(2, Math.ceil((far - near) / points));
  for (let i = 0; i <= count; i++) {
    const d = near + i / count * (far - near);
    for (let j = 0; j < columns.length; j++) {
      const x = columns[j];
      const [height, c] = at(d, x);
      position.push(course.path(d) + x, height, -d);
      color.push(c.r, c.g, c.b);
      if (i && j && j !== skip) {
        const k = i * columns.length + j, prior = k - columns.length;
        indices.push(prior - 1, prior, k - 1, prior, k, k - 1);
      }
    }
  }
  return surface(position, color, indices);
}

function makeBanner(scene, course, d, title, mainColor, checkered) {
  const x = course.path(d), y = course.roadY(d), z = -d;
  const material = new T.MeshStandardMaterial({ color: mainColor });
  const group = new T.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = mainColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#162b21';
  context.fillRect(0, 96, canvas.width, 32);
  context.font = '900 82px sans-serif';
  context.textAlign = 'center';
  context.fillText(title, 384, 78, 710);
  context.fillStyle = '#eef4ed';
  context.font = '700 18px sans-serif';
  context.fillText('BRAZIL CYCLING LEGENDS', 384, 118);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  function piece(geometry, mat, px, py, pz, sx, sy, sz) {
    const item = new T.Mesh(geometry, mat);
    item.position.set(px, py, pz);
    item.scale.set(sx, sy, sz);
    item.castShadow = true;
    group.add(item);
  }
  const width = course.width + .8;
  const sign = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide });
  piece(box, material, -width, 1.9, 0, .34, 3.8, .34);
  piece(box, material, width, 1.9, 0, .34, 3.8, .34);
  piece(box, material, 0, 3.45, 0, width * 2, .98, .31);
  piece(new T.PlaneGeometry(1, 1), sign, 0, 3.51, .17, width * 1.95, 1, 1);
  group.position.set(x, y, z);
  scene.add(group);

  if (checkered) {
    const marker = new T.Object3D();
    const geometry = box;
    for (const color of ['#f3f0e4', '#171c1a']) {
      const row = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ color }), 9);
      let instance = 0;
      for (let i = 0; i < 18; i++) {
        const col = i % 9;
        if (Boolean((col + (i > 8 ? 1 : 0)) % 2) !== (color === '#171c1a')) continue;
        marker.position.set((col - 4) * .87, .038, i > 8 ? .3 : -.2);
        marker.scale.set(.87, .023, .50);
        marker.updateMatrix();
        row.setMatrixAt(instance++, marker.matrix);
      }
      group.add(row);
    }
  }
  return group;
}

function grainTexture(seed, road = false) {
  const random = randomFrom(seed), size = 128, pixels = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const u = i / size * 2 * Math.PI, v = j / size * 2 * Math.PI;
      const mottling = Math.sin(3 * u + Math.cos(4 * v)) * Math.sin(4 * v + 3 * u);
      const flecks = random() > .91 ? 12 : -5;
      const streak = road ? 7 * Math.sin(u * 12 + Math.sin(v * 3)) * Math.cos(v * 2) : 0;
      const value = clamp(219 + mottling * 22 + streak + flecks + random() * 34, 0, 255);
      const alpha = (j * size + i) * 4;
      pixels[alpha] = pixels[alpha + 1] = pixels[alpha + 2] = value;
      pixels[alpha + 3] = 255;
    }
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeRNWater(scene, course, preset, sections) {
  const { water: shore, waterBounds } = course.landscape;
  const near = new T.Color(shore.sea ? '#34a396' : '#4e7770');
  const deep = new T.Color(shore.sea ? '#176382' : '#385a58');
  const foam = new T.Color(shore.sea ? '#c9e4c7' : '#849581');
  const color = new T.Color();
  const across = shore.sea ? [0, .009, .021, .055, .20, .55, 1] : [0, .04, .38, .62, .96, 1];
  const texture = grainTexture(course.seed + 37, true);
  texture.repeat.set(.22, .57);
  const material = new T.MeshStandardMaterial({ map: texture, vertexColors: true, roughness: .52 });

  for (let start = shore.from; start < shore.to; start += 224) {
    const end = Math.min(start + 224, shore.to);
    const count = Math.ceil((end - start) / (preset.detail >= 15 ? 15 : 8));
    const vertices = [], colors = [], indices = [];
    for (let i = 0; i <= count; i++) {
      const d = mix(start, end, i / count);
      const [left, right] = waterBounds(d);
      for (let j = 0; j < across.length; j++) {
        const proportion = across[j];
        vertices.push(course.path(d) + mix(left, right, proportion), shore.level, -d);
        const edge = shore.sea ? proportion : Math.min(proportion, 1 - proportion);
        color.copy(near).lerp(deep, clamp(edge * (shore.sea ? 7 : 3), 0, 1));
        if (edge < .01) color.lerp(foam, .34 + .22 * Math.sin(d / 14));
        colors.push(color.r, color.g, color.b);
        if (i && j) {
          const k = i * across.length + j, p = k - across.length;
          indices.push(p - 1, p, k - 1, p, k, k - 1);
        }
      }
    }
    const mesh = new T.Mesh(surface(vertices, colors, indices), material);
    mesh.userData.distance = (start + end) / 2;
    sections.push(mesh);
    scene.add(mesh);
  }
  return texture;
}

export function makeScenery(scene, course, preset, language = 'pt-BR') {
  const random = randomFrom(course.seed);
  const potiguar = course.landscape;
  const ground = new T.MeshStandardMaterial({ map: grainTexture(course.seed), vertexColors: true, roughness: .94 });
  const road = new T.MeshStandardMaterial({ map: potiguar ? grainTexture(course.seed + 5, true) : ground.map, vertexColors: true, roughness: .98 });
  const asphalt = course.surface === 'asphalt';
  const roadColors = asphalt ? ['#41454a', '#737a7d'] : course.zone === 'dunes' ? ['#b2916c', '#d6bb91'] : ['#8c6046', '#c18d64'];
  const [darkTint, lightTint, edgeTint] = potiguar?.trackTints ?? roadColors;
  const roadEdge = new T.Color(edgeTint ?? potiguar?.roadside ?? lightTint);
  const darkRoad = new T.Color(darkTint), lightRoad = new T.Color(lightTint);
  const earth = new T.Color(potiguar?.sand ?? course.ground), plants = new T.Color(potiguar?.scrub ?? course.meadow);
  const stone = new T.Color(potiguar?.rock ?? course.ground), shoulder = new T.Color(potiguar?.roadside ?? course.ground);
  const color = new T.Color();
  // The asphalt and its shoulders share station and boundary vertices to avoid terrain clipping on crests.
  const lanes = potiguar ?
    [-310, -150, -83, -45, -24, -12, -course.width, course.width, 12, 22, 30, 39, 53, 76, 120, 208, 340, 470] :
    [-310, -175, -104, -65, -42, -25, -16, -10, -course.width, course.width, 10, 16, 25, 42, 65, 104, 175, 310];
  const track = (asphalt ? [-1, -.73, -.47, 0, .47, .73, 1] : [-1, -.49, 0, .49, 1]).map(k => k * course.width);
  const terrainStep = preset.detail >= 15 ? 11.2 : Math.min(preset.detail, 9.5);
  const sections = [];
  const allTurbines = [];
  const roadRange = 112;
  const rowStep = roadRange / Math.ceil(roadRange / terrainStep);
  function groundAt(d, x) {
    if (!potiguar) return course.terrainY(d, x);
    const row = Math.floor(d / rowStep) * rowStep, next = row + rowStep, t = (d - row) / rowStep;
    const lateral = x + course.path(d) - mix(course.path(row), course.path(next), t);
    const right = lanes.findIndex(offset => offset >= lateral);
    if (right < 1) return course.terrainY(d, x);
    const a = lanes[right - 1], b = lanes[right], u = (lateral - a) / (b - a);
    // Use the same diagonal as the rendered grid so props rest on it at every quality level.
    const h00 = course.terrainY(row, a), h10 = course.terrainY(row, b);
    const h01 = course.terrainY(next, a);
    if (u + t <= 1) return h00 * (1 - u - t) + h10 * u + h01 * t;
    return h10 * (1 - t) + h01 * (1 - u) + course.terrainY(next, b) * (u + t - 1);
  }
  for (let near = -112; near < course.length + 240; near += roadRange) {
    const group = new T.Group();
    const far = near + roadRange;
    const landscape = new T.Mesh(strip(course, terrainStep, lanes, (d, x) => {
      const y = course.terrainY(d, x);
      const { grass, stone: rockCover, edge } = potiguar?.tile(d, x, y) ??
        { grass: .48 + .3 * Math.sin(d / 36 + x / 18), stone: 0, edge: 1 };
      color.copy(earth).lerp(plants, grass).lerp(stone, rockCover).lerp(shoulder, 1 - edge);
      return [y, color];
    }, near, far, lanes.indexOf(course.width)), ground);
    landscape.receiveShadow = true;
    group.add(landscape);
    const roadMesh = strip(course, terrainStep, track, (d, x) => {
      const cross = Math.abs(x / course.width);
      const rut = Math.exp(-(((cross - .48) * 8) ** 2));
      const variation = .53 + .10 * Math.sin(d * .28 + x) - .28 * rut;
      const amount = clamp((cross - .75) * 4, 0, 1) * (asphalt ? .20 : .74);
      color.copy(darkRoad).lerp(lightRoad, variation).lerp(roadEdge, amount);
      return [course.roadY(d), color];
    }, near, far);
    const path = new T.Mesh(roadMesh, road);
    path.receiveShadow = true;
    group.add(path);

    const random = randomFrom(course.seed + Math.round(near + 112) * 103);
    const matrices = new Map();
    const helper = new T.Object3D();
    function item(kind, x, y, z, sx, sy, sz, ry = 0, rz = 0, rx = 0) {
      if (!matrices.has(kind)) matrices.set(kind, []);
      helper.position.set(x, y, z);
      helper.rotation.set(rx, ry, rz);
      helper.scale.set(sx, sy, sz);
      helper.updateMatrix();
      matrices.get(kind).push(helper.matrix.clone());
    }
    if (asphalt) {
      for (let d = near + 2; d < far - 3; d += 8) {
        const direction = -Math.atan2(course.path(d + 1) - course.path(d - 1), 2);
        item('paint', course.path(d), course.roadY(d) + .018, -d, .11, .009, 2.7, direction, 0, course.grade(d));
      }
    }
    const density = course.zone === 'rainforest' ? 1.4 : course.zone === 'dunes' ? .62 : 1;
    for (let k = 0; k < Math.round(preset.foliage * density); k++) {
      const d = near + random() * roadRange;
      const side = random() < .5 ? -1 : 1;
      const lateral = (course.width + 3 + random() ** 1.6 * 90) * side;
      const x = course.path(d) + lateral, y = groundAt(d, lateral), z = -d;
      const size = .68 + random() * 1.05;
      if (potiguar ? potiguar.waterDepth(d, lateral) > -3 || y < (potiguar.water?.level ?? -Infinity) + .16 :
        course.scenicWater && lateral > 22 && y < 5) continue;
      const inland = potiguar?.plant === 'caatinga' || potiguar?.plant === 'woodland';
      const sandScrub = potiguar?.plant === 'restinga' && Math.abs(lateral) > 26 && random() > .46;
      if (random() < .22) {
        item('rock', x, y + .15 * size, z, 1.28 * size, (inland ? .78 : .56) * size, size, random() * 6, .17);
      } else if (course.plants === 'palm' && !sandScrub) {
        const height = size * (2.9 + random() * 3);
        item('trunk', x, y + height / 2, z, .16 * size, height, .17 * size, 0, .09);
        const fronds = preset.detail >= 15 ? 5 : 8;
        for (let n = 0; n < fronds; n++) {
          item('palm', x - height * .04, y + height, z, size * 1.2, size, size, n * Math.PI * 2 / fronds + k, (n % 3) * .10);
        }
      } else if ((course.plants === 'cactus' || potiguar?.plant === 'caatinga') && random() < .63) {
        const height = size * 1.5;
        item('cactus', x, y + height / 2, z, .18 * size, height, .18 * size);
        item('cactus', x + size * .19, y + height * .60, z, .085 * size, height * .63, .085 * size, 0, -.45);
        item('cactus', x - size * .19, y + height * .49, z, .083 * size, height * .56, .083 * size, 0, .49);
      } else {
        const w = sandScrub ? .28 : inland ? .83 : course.plants === 'tree' ? 1.4 : .70;
        item('trunk', x, y + w * size * .7, z, .12 * size, 1.8 * w * size, .13 * size, 0, .08);
        item('tree', x, y + 1.8 * w * size, z, w * size, 1.32 * w * size, w * size, random() * 6);
        if (preset.detail < 12) item('treeLight', x + .43 * size, y + 2 * w * size, z + .28, .75 * w * size, .84 * w * size, .79 * w * size);
      }
    }

    if (course.zone === 'wind' && near >= 0 && near < course.length && near % 224 === 0) {
      for (const side of [-1, 1]) {
        const d = near + 35 + random() * 63, lateral = side * (34 + random() * 39);
        const x = course.path(d) + lateral, y = groundAt(d, lateral);
        item('paint', x, y + 10, -d, .74, 20, .74);
        const fan = new T.Group();
        fan.position.set(x, y + 20, -d + .52);
        const blades = new T.MeshStandardMaterial({ color: '#eaece6' });
        for (let arm = 0; arm < 3; arm++) {
          const pivot = new T.Group();
          pivot.rotation.z = arm * Math.PI * 2 / 3;
          const blade = new T.Mesh(box, blades);
          blade.scale.set(.47, 6.5, .25);
          blade.position.y = 3.1;
          pivot.add(blade);
          fan.add(pivot);
        }
        group.add(fan);
        allTurbines.push(fan);
      }
    }

    const settlement = course.zone === 'urban' || course.id === 'rn-01' || course.id === 'rn-04' || course.id === 'rn-07';
    if (settlement && near >= -112 && near < 335) {
      for (let i = 0; i < 12; i++) {
        const d = near + random() * roadRange, lateral = (i % 2 ? 1 : -1) * (15 + random() * 33);
        const x = course.path(d) + lateral;
        if (potiguar && potiguar.waterDepth(d, lateral) > -5) continue;
        const footprint = [-2.3, 2.3].flatMap(depth =>
          [-2.5, 2.5].map(edge => groundAt(d + depth, lateral + edge + course.path(d) - course.path(d + depth))));
        const y = Math.min(...footprint) - .12;
        if (Math.max(...footprint) - y > 2.1) continue;
        const height = course.zone === 'urban' && i % 4 === 0 ? 5 + random() * 7 : 2.5 + random() * 2;
        item(i % 2 ? 'wall' : 'plaster', x, y + height / 2, -d, 5.2, height, 4.8);
        item(potiguar ? 'tileRoof' : 'roof', x, y + height, -d, 5.7, .95 + random() * .31, 5.2);
        for (const offset of [-1.4, .05, 1.45]) item('window', x + offset, y + height * .65, -d + 2.42, .62, .75, .04);
      }
    }
    for (const base of [11, course.length * .56, course.length - 22]) {
      if (base < near || base >= far) continue;
      const spectators = Math.floor(preset.foliage * .72);
      for (let n = 0; n < spectators; n++) {
        const d = base + random() * 25, side = n % 2 ? 1 : -1;
        const lateral = (course.width + 1.9 + random() * 2.3) * side;
        const x = course.path(d) + lateral, y = groundAt(d, lateral);
        const shirt = n % 3 ? 'shirt' : 'roof', facing = -side * Math.PI / 2;
        const cheering = n % 4 === 0;
        // Face the riders, with relaxed or raised arms. Reuse the existing
        // instanced boxes so the extra silhouettes do not add draw batches.
        item(shirt, x, y + 1.13, -d, .36, .53, .21, facing);
        item('face', x, y + 1.51, -d, .19, .22, .19);
        for (const hand of [-1, 1]) {
          item('window', x, y + .434, -d + hand * .102, .132, .75, .17, facing);
          const raised = cheering && hand === 1;
          item(shirt, x, y + (raised ? 1.47 : 1.095), -d + hand * .248,
            .115, .43, .13, facing, 0, hand * (raised ? .49 : -.24));
        }
        if (cheering) {
          item('trunk', x + side * .27, y + 1.31, -d + .35, .026, 2.47, .023, 0, -side * .11);
          item(n % 3 ? 'shirt' : 'paint', x + side * .61, y + 2.42, -d + .35, .68, .42, .05, side * .16);
        }
      }
    }

    const meshes = {
      trunk: [cylinder, '#815f45'], cactus: [cylinder, '#4c7544'], tree: [foliage, course.canopy],
      palm: [palmLeaf, potiguar?.scrub ?? course.canopy], treeLight: [foliage, course.meadow], rock: [rock, potiguar?.rock ?? '#8d7761'],
      paint: [box, '#e4e3ce'], wall: [box, '#d7b07b'], plaster: [box, '#e4d6b9'], roof: [box, '#9f563a'],
      tileRoof: [gable, '#a05f43'], window: [box, '#2f484b'], shirt: [box, '#dfd65e'], face: [foliage, '#bd8b67']
    };
    for (const [kind, transforms] of matrices) {
      const [geometry, tint] = meshes[kind];
      const material = new T.MeshStandardMaterial({ color: tint, roughness: .89, side: kind === 'palm' ? T.DoubleSide : T.FrontSide });
      const instances = new T.InstancedMesh(geometry, material, transforms.length);
      const varied = ['palm', 'tree', 'rock', 'trunk', 'cactus', 'wall', 'plaster', 'tileRoof'].includes(kind);
      transforms.forEach((matrix, i) => {
        instances.setMatrixAt(i, matrix);
        if (varied) {
          const shade = .76 + ((i * 61 + course.seed) % 47) / 100;
          instances.setColorAt(i, color.setRGB(shade, shade * .99, shade * .96));
        }
      });
      instances.castShadow = kind !== 'paint' && preset.shadows > 0;
      group.add(instances);
    }
    group.userData.distance = (near + far) / 2;
    sections.push(group);
    scene.add(group);
  }

  const water = potiguar?.water ? makeRNWater(scene, course, preset, sections) : null;
  if (course.scenicWater && !potiguar) {
    const d = course.id === 'rn-06' || course.id === 'rn-07' ? 540 : 245;
    const shape = new T.CircleGeometry(1, 76);
    const big = course.zone === 'coast';
    const water = new T.Mesh(shape, new T.MeshStandardMaterial({ color: course.waterColor, metalness: .23, roughness: .30 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(course.path(d) + (big ? 140 : 58), course.roadY(d) - (big ? 2.8 : .8), -d);
    water.scale.set(big ? 154 : 46, big ? 525 : 149, 1);
    scene.add(water);
  }

  for (const [d, key, checkered] of [[8, 'raceGateStart', true], [course.length * .56, 'raceGateFeed', false], [course.length - .4, 'raceGateFinish', true]]) {
    const banner = makeBanner(scene, course, d, translate(language, key), checkered ? '#f5da57' : '#a3e2a6', checkered);
    banner.userData.distance = d;
    sections.push(banner);
  }

  const podium = new T.Group();
  const d = course.length - 7, x = course.width + 6.4;
  podium.position.set(course.path(d) + x, groundAt(d, x), -d);
  const paint = new T.MeshStandardMaterial({ color: '#295448' });
  for (const [offset, height] of [[-1.25, .68], [0, 1.05], [1.25, .46]]) {
    const step = new T.Mesh(box, paint);
    step.scale.set(1.25, height, 1.18);
    step.position.set(offset, height / 2, 0);
    podium.add(step);
  }
  podium.userData.distance = d;
  sections.push(podium);
  scene.add(podium);

  return { sections, turbines: allTurbines, road, water };
}
