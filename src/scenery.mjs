import * as T from '../vendor/three.module.min.js';
import { clamp, randomFrom } from './course.mjs';

const box = new T.BoxGeometry(1, 1, 1);
const rock = new T.IcosahedronGeometry(1, 0);
const cylinder = new T.CylinderGeometry(.72, 1, 1, 7);
const foliage = new T.IcosahedronGeometry(1, 1);
const palmLeaf = new T.BufferGeometry();
palmLeaf.setAttribute('position', new T.Float32BufferAttribute([
  0,0,0, .65,.30,.26, .64,.24,-.27, .65,.30,.26, 1.54,-.05,0, .64,.24,-.27,
  0,0,0, .7,.41,0, .65,.30,.26, .7,.41,0, 1.54,-.05,0, .65,.30,.26,
  0,0,0, .64,.24,-.27, .7,.41,0, .7,.41,0, .64,.24,-.27, 1.54,-.05,0
], 3));
palmLeaf.computeVertexNormals();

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

function strip(course, points, columns, at, near, far, random, look) {
  const position = [], color = [], indices = [];
  const count = Math.max(2, Math.ceil((far - near) / points));
  const a = new T.Color(look[0]), b = new T.Color(look[1]), c = new T.Color();
  for (let i = 0; i <= count; i++) {
    const d = near + i / count * (far - near);
    for (let j = 0; j < columns.length; j++) {
      const x = columns[j];
      const [height, blend] = at(d, x);
      position.push(course.path(d) + x, height, -d);
      c.copy(a).lerp(b, clamp(blend + (random() - .5) * .18, 0, 1));
      color.push(c.r, c.g, c.b);
      if (i && j) {
        const k = i * columns.length + j, prior = k - columns.length;
        indices.push(prior - 1, prior, k - 1, prior, k, k - 1);
      }
    }
  }
  return surface(position, color, indices);
}

function makeBanner(scene, course, d, title, mainColor) {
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
  context.font = '900 68px sans-serif';
  context.textAlign = 'center';
  context.fillText(title, 384, 73);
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

  const stripe = new T.MeshBasicMaterial({ color: '#f3f0e4' });
  const dark = new T.MeshBasicMaterial({ color: '#171c1a' });
  for (let i = 0; i < 18; i++) {
    const col = i % 9;
    if (title === 'FEED ZONE') break;
    piece(box, (col + (i > 8 ? 1 : 0)) % 2 ? dark : stripe, (col - 4) * .87, .038, i > 8 ? .3 : -.2, .87, .023, .5);
  }
  return group;
}

export function makeScenery(scene, course, preset) {
  const random = randomFrom(course.seed);
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const value = 175 + Math.floor(random() ** .49 * 80);
    pixels.set([value, value, value, 255], i);
  }
  const grain = new T.DataTexture(pixels, 128, 128);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.needsUpdate = true;
  const ground = new T.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: .94 });
  const road = new T.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: .98 });
  const asphalt = course.surface === 'asphalt';
  const roadColors = asphalt ? ['#3f4848', '#657075'] : course.zone === 'dunes' ? ['#c79963', '#e9bc82'] : ['#8d5a3c', '#c0875a'];
  const lanes = [-310, -175, -104, -65, -42, -25, -16, -10, -6, 0, 6, 10, 16, 25, 42, 65, 104, 175, 310];
  const track = [-course.width, -course.width * .77, -course.width * .43, 0, course.width * .43, course.width * .77, course.width];
  const sections = [];
  const allTurbines = [];
  const roadRange = 112;
  for (let near = -112; near < course.length + 240; near += roadRange) {
    const group = new T.Group();
    const far = near + roadRange;
    const landscape = new T.Mesh(strip(course, preset.detail, lanes, (d, x) => [
      course.terrainY(d, x), .48 + .3 * Math.sin(d / 36 + x / 18) - (Math.abs(x) < 12 ? .21 : 0)
    ], near, far, random, [course.ground, course.meadow]), ground);
    landscape.receiveShadow = true;
    group.add(landscape);
    const path = new T.Mesh(strip(course, 3.1, track, (d, x) => [
      course.roadY(d) + .026, .42 + Math.cos(x * 2) * .12 + .15 * Math.sin(d * .51 + x) + (Math.abs(x) > course.width * .7 ? .14 : 0)
    ], near, far, random, roadColors), road);
    path.receiveShadow = true;
    group.add(path);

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
        item('paint', course.path(d), course.roadY(d) + .046, -d, .11, .009, 2.7);
      }
    }
    const density = course.zone === 'rainforest' ? 1.4 : course.zone === 'dunes' ? .62 : 1;
    for (let k = 0; k < Math.round(preset.foliage * density); k++) {
      const d = near + random() * roadRange;
      const side = random() < .5 ? -1 : 1;
      const lateral = (course.width + 3 + random() ** 1.6 * 90) * side;
      const x = course.path(d) + lateral, y = course.terrainY(d, lateral), z = -d;
      const size = .68 + random() * 1.05;
      if (course.scenicWater && lateral > 22 && y < 5) continue;
      if (random() < .22) {
        item('rock', x, y + .15 * size, z, 1.28 * size, .67 * size, size, random() * 6);
      } else if (course.plants === 'palm') {
        const height = size * (2.9 + random() * 3);
        item('trunk', x, y + height / 2, z, .16 * size, height, .17 * size, 0, .09);
        for (let n = 0; n < 7; n++) item('palm', x - height * .04, y + height, z, size * 1.1, size, size, n * .9 + k);
      } else if (course.plants === 'cactus' && random() < .72) {
        const height = size * 1.5;
        item('cactus', x, y + height / 2, z, .18 * size, height, .18 * size);
        item('cactus', x + size * .19, y + height * .60, z, .085 * size, height * .63, .085 * size, 0, -.45);
        item('cactus', x - size * .19, y + height * .49, z, .083 * size, height * .56, .083 * size, 0, .49);
      } else {
        const w = course.plants === 'tree' ? 1.4 : .70;
        item('trunk', x, y + w * size * .7, z, .12 * size, 1.8 * w * size, .13 * size, 0, .08);
        item('tree', x, y + 1.8 * w * size, z, w * size, 1.32 * w * size, w * size, random() * 6);
        if (preset.detail < 12) item('treeLight', x + .43 * size, y + 2 * w * size, z + .28, .75 * w * size, .84 * w * size, .79 * w * size);
      }
    }

    if (course.zone === 'wind' && near >= 0 && near < course.length && near % 224 === 0) {
      for (const side of [-1, 1]) {
        const d = near + 35 + random() * 63, lateral = side * (34 + random() * 39);
        const x = course.path(d) + lateral, y = course.terrainY(d, lateral);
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
        const x = course.path(d) + lateral, y = course.terrainY(d, lateral);
        const height = course.zone === 'urban' && i % 4 === 0 ? 5 + random() * 7 : 2.5 + random() * 2;
        item(i % 2 ? 'wall' : 'plaster', x, y + height / 2, -d, 5.2, height, 4.8);
        item('roof', x, y + height + .2, -d, 5.6, .45, 5.2);
        for (const offset of [-1.4, .05, 1.45]) item('window', x + offset, y + height * .65, -d + 2.42, .62, .75, .04);
      }
    }
    for (const base of [11, course.length * .56, course.length - 22]) {
      if (base < near || base >= far) continue;
      const spectators = Math.floor(preset.foliage * .72);
      for (let n = 0; n < spectators; n++) {
        const d = base + random() * 25, side = n % 2 ? 1 : -1;
        const lateral = (course.width + 1.9 + random() * 2.3) * side;
        const x = course.path(d) + lateral, y = course.terrainY(d, lateral);
        item(n % 3 ? 'shirt' : 'roof', x, y + 1.12, -d, .43, .61, .23);
        item('face', x, y + 1.55, -d, .154, .174, .143);
        item('window', x, y + .42, -d, .29, .72, .19);
        if (n % 4 === 0) {
          item('trunk', x + .27, y + 1.31, -d, .026, 2.47, .023, 0, -.11);
          item(n % 3 ? 'shirt' : 'paint', x + .61, y + 2.42, -d, .68, .42, .05, .16);
        }
      }
    }

    const meshes = {
      trunk: [cylinder, '#815f45'], cactus: [cylinder, '#4c7544'], tree: [foliage, course.canopy],
      palm: [palmLeaf, course.canopy], treeLight: [foliage, course.meadow], rock: [rock, '#8d7761'],
      paint: [box, '#e4e3ce'], wall: [box, '#d7b07b'], plaster: [box, '#e4d6b9'], roof: [box, '#9f563a'],
      window: [box, '#2f484b'], shirt: [box, '#dfd65e'], face: [foliage, '#bd8b67']
    };
    for (const [kind, transforms] of matrices) {
      const [geometry, color] = meshes[kind];
      const material = new T.MeshStandardMaterial({ color, roughness: .89, side: kind === 'palm' ? T.DoubleSide : T.FrontSide });
      const instances = new T.InstancedMesh(geometry, material, transforms.length);
      transforms.forEach((matrix, i) => instances.setMatrixAt(i, matrix));
      instances.castShadow = kind !== 'paint' && preset.shadows > 0;
      group.add(instances);
    }
    group.userData.distance = (near + far) / 2;
    sections.push(group);
    scene.add(group);
  }

  if (course.scenicWater || course.id === 'rn-06' || course.id === 'rn-07') {
    const d = course.id === 'rn-06' || course.id === 'rn-07' ? 540 : 245;
    const shape = new T.CircleGeometry(1, 76);
    const big = course.zone === 'coast';
    const water = new T.Mesh(shape, new T.MeshStandardMaterial({ color: course.waterColor, metalness: .23, roughness: .30 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(course.path(d) + (big ? 140 : 58), course.roadY(d) - (big ? 2.8 : .8), -d);
    water.scale.set(big ? 154 : 46, big ? 525 : 149, 1);
    scene.add(water);
  }

  for (const [d, title] of [[8, 'START'], [course.length * .56, 'FEED ZONE'], [course.length - .4, 'FINISH']]) {
    const banner = makeBanner(scene, course, d, title, title === 'FEED ZONE' ? '#a3e2a6' : '#f5da57');
    banner.userData.distance = d;
    sections.push(banner);
  }

  const podium = new T.Group();
  const d = course.length - 7, x = course.width + 6.4;
  podium.position.set(course.path(d) + x, course.terrainY(d, x), -d);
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

  return { sections, turbines: allTurbines, road };
}
