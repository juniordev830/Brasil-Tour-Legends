import * as T from '../vendor/three.module.min.js';
import { bikes } from './physics.mjs';

const up = new T.Vector3(0, 1, 0);
const cylinder = new T.CylinderGeometry(1, 1, 1, 7);
const ball = new T.SphereGeometry(1, 9, 7);
const box = new T.BoxGeometry(1, 1, 1);
const rubber = new T.MeshStandardMaterial({ color: '#191c1d', roughness: .93 });
const carbon = new T.MeshStandardMaterial({ color: '#212d2e', metalness: .3, roughness: .63 });
const rim = new T.MeshStandardMaterial({ color: '#65777d', metalness: .57, roughness: .45 });
const chrome = new T.MeshStandardMaterial({ color: '#a3aaa7', metalness: .55, roughness: .39 });
const jerseyDark = new T.MeshStandardMaterial({ color: '#222c32' });
const shoe = new T.MeshStandardMaterial({ color: '#e1e5dc' });
const accent = new T.MeshStandardMaterial({ color: '#f0e48d' });

const vector = (x, y, z) => new T.Vector3(x, y, z);
const direction = new T.Vector3();

function mesh(parent, geometry, material, xyz, scale, cast = true) {
  const object = new T.Mesh(geometry, material);
  object.position.set(...xyz);
  object.scale.set(...scale);
  object.castShadow = cast;
  parent.add(object);
  return object;
}

function align(object, a, b, radius) {
  object.position.copy(a).lerp(b, .5);
  direction.subVectors(b, a);
  object.scale.set(radius, Math.max(.001, direction.length()), radius);
  object.quaternion.setFromUnitVectors(up, direction.normalize());
  return object;
}

function tube(group, a, b, radius, material) {
  return align(mesh(group, cylinder, material, [0, 0, 0], [1, 1, 1]), vector(...a), vector(...b), radius);
}

// Atlas models use a handful of materials. Batch the rigid pieces while keeping joints movable.
function batchRigid(group, excluded = []) {
  const byMaterial = new Map();
  for (const child of [...group.children]) {
    if (!child.isMesh || excluded.includes(child)) continue;
    child.updateMatrix();
    if (!byMaterial.has(child.material)) byMaterial.set(child.material, []);
    byMaterial.get(child.material).push(child);
  }
  for (const [material, pieces] of byMaterial) {
    if (pieces.length < 2) continue;
    const p = [], n = [];
    for (const piece of pieces) {
      const original = piece.geometry;
      const pos = original.getAttribute('position'), normal = original.getAttribute('normal');
      const normalMatrix = new T.Matrix3().getNormalMatrix(piece.matrix);
      const index = original.index;
      const v = new T.Vector3();
      for (let k = 0; k < (index?.count ?? pos.count); k++) {
        const j = index ? index.getX(k) : k;
        v.fromBufferAttribute(pos, j).applyMatrix4(piece.matrix);
        p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, j).applyNormalMatrix(normalMatrix);
        n.push(v.x, v.y, v.z);
      }
      group.remove(piece);
    }
    const combined = new T.BufferGeometry();
    combined.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    combined.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    mesh(group, combined, material, [0, 0, 0], [1, 1, 1], pieces.some(piece => piece.castShadow));
  }
}

export function makeRider(bike, color, index, detailed = true) {
  const riding = new T.Group();
  const rig = new T.Group();
  riding.add(rig);
  const equipment = bikes[bike];
  const suit = new T.MeshStandardMaterial({ color, roughness: .82 });
  const skin = new T.MeshStandardMaterial({ color: ['#a7654d', '#be8d70', '#895944', '#c5895c', '#d5a17b', '#794c37'][index % 6] });
  const helmet = mesh(rig, ball, suit, [0, 1.54, -.41], [.131, .103, .154]);
  helmet.rotation.x = -.18;
  mesh(rig, ball, skin, [0, 1.481, -.437], [.087, .109, .091]);
  mesh(rig, ball, carbon, [0, 1.495, -.509], [.088, .034, .041]);
  for (const x of [-.071, .071]) mesh(rig, box, carbon, [x, 1.52, -.49], [.019, .013, .11]).rotation.x = -.25;
  const rearZ = .54, frontZ = -.61, y = .34;
  const saddle = [0, .98, .185], hub = [0, .42, .04], stem = [0, .92, -.43];
  tube(rig, saddle, hub, .038, suit);
  tube(rig, stem, saddle, .035, suit);
  tube(rig, stem, hub, .049, suit);
  tube(rig, [0, .96, .18], [0, 1.06, .19], .023, chrome);
  mesh(rig, ball, carbon, [0, 1.055, .18], [.077, .026, .142]);
  const fork = new T.Group();
  rig.add(fork);
  const handleY = bike === 'road' ? 1 : 1.075;
  const bar = bike === 'mtb' ? .33 : .263;
  tube(rig, stem, [0, handleY, -.52], .025, carbon);
  tube(rig, [-bar, handleY, -.53], [bar, handleY, -.53], .017, carbon);
  for (const side of [-1, 1]) {
    const x = .065 * side;
    tube(rig, [x, y, rearZ], [x, ...saddle.slice(1)], .022, suit);
    tube(rig, [x, y, rearZ], [x, ...hub.slice(1)], .025, carbon);
    tube(fork, [x, y, frontZ], [x, .72, -.474], .022, carbon);
    tube(rig, [x, .69, -.48], [x, .92, -.43], .021, chrome);
    if (bike !== 'mtb') {
      tube(rig, [side * bar, handleY, -.53], [side * bar, handleY - .08, -.6], .016, carbon);
      tube(rig, [side * bar, handleY - .08, -.6], [side * bar, handleY - .13, -.505], .016, carbon);
    }
  }

  const wheels = [rearZ, frontZ].map((z, k) => {
    const wheel = new T.Group();
    wheel.position.set(0, y, z);
    (k === 1 ? fork : rig).add(wheel);
    const dimension = equipment.tire / 2;
    const shape = new T.TorusGeometry(.34 - dimension, dimension, 7, detailed ? 30 : 18);
    mesh(wheel, shape, rubber, [0, 0, 0], [1, 1, 1]).rotation.y = Math.PI / 2;
    mesh(wheel, new T.TorusGeometry(.34 - dimension * 2, .008, 5, 21), rim, [0, 0, 0], [1, 1, 1]).rotation.y = Math.PI / 2;
    const count = detailed ? 12 : 7;
    const spokes = [];
    for (let n = 0; n < count; n++) {
      const a = n / count * Math.PI * 2;
      spokes.push(n % 2 ? -.028 : .028, 0, 0, 0, Math.sin(a) * .29, Math.cos(a) * .29);
    }
    const spokesGeometry = new T.BufferGeometry();
    spokesGeometry.setAttribute('position', new T.Float32BufferAttribute(spokes, 3));
    wheel.add(new T.LineSegments(spokesGeometry, new T.LineBasicMaterial({ color: '#768689' })));
    tube(wheel, [-.083, 0, 0], [.083, 0, 0], .018, chrome);
    return wheel;
  });

  const hips = mesh(rig, ball, jerseyDark, [0, 1.124, .17], [.176, .14, .115]);
  const body = mesh(rig, ball, suit, [0, 1.31, -.098], [.191, .14, .316]);
  body.rotation.x = .55;
  mesh(rig, box, accent, [0, 1.321, .17], [.161, .074, .019]).rotation.x = .66;
  const limbs = [-1, 1].map(side => ({
    side,
    thigh: mesh(rig, cylinder, jerseyDark, [0, 0, 0], [1, 1, 1]),
    calf: mesh(rig, cylinder, skin, [0, 0, 0], [1, 1, 1]),
    foot: mesh(rig, ball, shoe, [0, 0, 0], [.063, .042, .094]),
    shoulder: mesh(rig, ball, suit, [side * .19, 1.354, -.271], [.088, .092, .093]),
    arm: mesh(rig, cylinder, skin, [0, 0, 0], [1, 1, 1]),
    forearm: mesh(rig, cylinder, skin, [0, 0, 0], [1, 1, 1]),
    glove: mesh(rig, ball, rubber, [side * (bar - .026), handleY + .014, -.531], [.047, .034, .045])
  }));
  batchRigid(fork);
  batchRigid(rig, [hips, body, ...limbs.flatMap(l => [l.thigh, l.calf, l.foot, l.arm, l.forearm])]);
  let rotation = index * 1.8;
  let pedalPhase = rotation;
  const point = new T.Vector3(), knee = new T.Vector3(), foot = new T.Vector3(), elbow = new T.Vector3();
  return {
    object: riding,
    update(athlete, dt, pitch, rough, firstPerson) {
      const motion = Math.min(1, athlete.speed / 8);
      rotation -= athlete.speed * dt / .34;
      pedalPhase += athlete.speed * dt * .78;
      for (const wheel of wheels) wheel.rotation.x = rotation;
      fork.position.y = Math.sin(rotation * 2) * equipment.suspension * rough * .38;
      hips.position.y = 1.124 + Math.sin(pedalPhase * 2) * motion * .018;
      body.position.y = 1.31 + Math.sin(pedalPhase * 2) * motion * .026;
      rig.rotation.x = pitch;
      rig.rotation.z = -Math.sin(pedalPhase) * motion * .045;
      for (const limb of limbs) {
        const side = limb.side;
        const a = pedalPhase + (side === 1 ? Math.PI : 0);
        point.set(side * .11, hips.position.y, .15);
        foot.set(side * .143, .456 + Math.sin(a) * .138, .031 + Math.cos(a) * .145);
        knee.set(side * .16, .708 + Math.sin(a + .52) * .12, -.16 + Math.cos(a) * .079);
        align(limb.thigh, point, knee, .074);
        align(limb.calf, knee, foot, .043);
        limb.foot.position.copy(foot);
        elbow.set(side * .25, 1.149 + Math.sin(a) * .017, -.322);
        align(limb.arm, limb.shoulder.position, elbow, .045);
        align(limb.forearm, elbow, limb.glove.position, .037);
      }
      riding.visible = !firstPerson;
    }
  };
}
