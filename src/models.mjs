import * as T from '../vendor/three.module.min.js';
import { bikes } from './physics.mjs';
import { clamp } from './math.mjs';
import { pedalPosition } from './rider-pose.mjs';

const up = new T.Vector3(0, 1, 0);
const cylinder = new T.CylinderGeometry(.74, 1, 1, 7);
const spoke = new T.CylinderGeometry(1, 1, 1, 4);
const sphere = new T.SphereGeometry(1, 10, 7);
const compactSphere = new T.SphereGeometry(1, 7, 5);
const cube = new T.BoxGeometry(1, 1, 1);
const reducedGeometry = new Map([
  [cylinder, new T.CylinderGeometry(.74, 1, 1, 5)],
  [sphere, compactSphere],
  [compactSphere, new T.SphereGeometry(1, 6, 4)]
]);
const rubber = '#151b20', carbon = '#212c30', alloy = '#8d9c9e', bib = '#20262d', white = '#d1d9d7';
const skinTones = ['#a97157', '#b88768', '#8c5643', '#b27855', '#ca9577', '#754a39'];
const bodyMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 });

function vector(values) {
  return new T.Vector3(...values);
}

// Rigid components share a skin and one material. Each vertex follows its component's bone.
class RiderMesh {
  constructor(detailed) {
    this.detailed = detailed;
    this.bones = [];
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.weights = [];
    this.joints = [];
    this.indices = [];
    this.root = this.bone();
    this.transform = new T.Object3D();
    this.normalMatrix = new T.Matrix3();
    this.tmp = new T.Vector3();
  }

  bone(parent) {
    const bone = new T.Bone();
    bone.userData.index = this.bones.length;
    this.bones.push(bone);
    parent?.add(bone);
    return bone;
  }

  add(joint, geometry, color, at, scale, tilt = 0) {
    this.transform.rotation.set(tilt, 0, 0);
    this.transform.quaternion.setFromEuler(this.transform.rotation);
    return this.append(joint, geometry, color, at, scale);
  }

  append(joint, geometry, hex, at, scale) {
    this.transform.position.set(...at);
    this.transform.scale.set(...scale);
    this.transform.updateMatrix();
    const normalMatrix = this.normalMatrix.getNormalMatrix(this.transform.matrix);
    geometry = this.detailed ? geometry : reducedGeometry.get(geometry) ?? geometry;
    const positions = geometry.attributes.position, normals = geometry.attributes.normal;
    const offset = this.positions.length / 3;
    const { r, g, b } = new T.Color(hex);
    const idx = joint.userData.index;
    for (let i = 0; i < positions.count; i++) {
      this.tmp.fromBufferAttribute(positions, i).applyMatrix4(this.transform.matrix);
      this.positions.push(this.tmp.x, this.tmp.y, this.tmp.z);
      this.tmp.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
      this.normals.push(this.tmp.x, this.tmp.y, this.tmp.z);
      this.colors.push(r, g, b);
      this.weights.push(1, 0, 0, 0);
      this.joints.push(idx, 0, 0, 0);
    }
    const index = geometry.index;
    for (let i = 0; i < (index?.count ?? positions.count); i++) this.indices.push(offset + (index ? index.getX(i) : i));
  }

  tube(joint, a, b, radius, color, geometry = cylinder) {
    const from = vector(a), to = vector(b);
    const direction = to.clone().sub(from);
    const length = direction.length();
    const position = from.lerp(to, .5).toArray();
    this.transform.quaternion.setFromUnitVectors(up, direction.normalize());
    this.append(joint, geometry, color, position, [radius, length, radius]);
  }

  build() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4));
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4));
    geometry.setIndex(this.indices);
    const mesh = new T.SkinnedMesh(geometry, bodyMaterial);
    mesh.add(this.root);
    mesh.bind(new T.Skeleton(this.bones));
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}

function makeWheel(model, parent, tyre, detailed) {
  const wheel = model.bone(parent);
  const spokes = detailed ? 12 : 6;
  const radius = .34, wall = tyre / 2;
  // The torus is built around X, which also serves as the hub rotation axis.
  const tread = new T.TorusGeometry(radius - wall, wall, detailed ? 7 : 5, detailed ? 27 : 15);
  const hoop = new T.TorusGeometry(radius - wall * 1.9, .011, 4, detailed ? 24 : 15);
  tread.rotateY(Math.PI / 2);
  hoop.rotateY(Math.PI / 2);
  model.add(wheel, tread, rubber, [0, 0, 0], [1, 1, 1]);
  model.add(wheel, hoop, carbon, [0, 0, 0], [1, 1, 1]);
  for (let n = 0; n < spokes; n++) {
    const angle = n / spokes * Math.PI * 2, rim = radius - wall * 2;
    model.tube(wheel, [n % 2 ? -.035 : .035, 0, 0], [0, Math.sin(angle) * rim, Math.cos(angle) * rim], .0038, alloy, spoke);
  }
  model.tube(wheel, [-.061, 0, 0], [.061, 0, 0], .022, alloy);
  return wheel;
}

function makeLimb(model, side, primary, skin, grip) {
  const root = model.root;
  const upperLeg = model.bone(root), shin = model.bone(root), shoe = model.bone(root);
  const upperArm = model.bone(root), forearm = model.bone(root), glove = model.bone(root);
  const pedal = model.bone(root);
  model.add(upperLeg, cylinder, bib, [0, .026, 0], [.068, .37, .070]);
  model.add(upperLeg, compactSphere, skin, [0, .207, 0], [.052, .061, .052]);
  model.add(shin, cylinder, skin, [0, -.049, 0], [.047, .30, .049]);
  model.add(shin, cylinder, white, [0, .13, 0], [.038, .13, .038]);
  model.add(shoe, compactSphere, carbon, [0, .018, -.031], [.056, .040, .115]);
  model.add(shoe, cube, white, [0, -.004, -.032], [.096, .024, .17]);
  model.add(pedal, cube, alloy, [0, -.030, 0], [.092, .024, .088]);
  model.add(upperArm, cylinder, primary, [0, -.071, 0], [.054, .143, .054]);
  model.add(upperArm, cylinder, skin, [0, .073, 0], [.040, .153, .037]);
  model.add(upperArm, compactSphere, skin, [0, .149, 0], [.037, .039, .035]);
  model.add(forearm, cylinder, skin, [0, 0, 0], [.032, .277, .035]);
  model.add(glove, compactSphere, carbon, [0, .005, 0], [.044, .035, .055]);
  return { side, upperLeg, shin, shoe, upperArm, forearm, glove, pedal, grip };
}

function pointLink(bone, a, b, nominal, scratch) {
  scratch.subVectors(b, a);
  const length = scratch.length();
  bone.position.copy(a).lerp(b, .5);
  bone.scale.y = length / nominal;
  bone.quaternion.setFromUnitVectors(up, scratch.normalize());
}

// The middle joint is the intersection of two limb-length spheres, toward a bend pole.
function bend(a, b, first, second, pole, out, axis, offset) {
  axis.subVectors(b, a);
  const span = Math.max(axis.length(), .001);
  axis.multiplyScalar(1 / span);
  const d = clamp(span, Math.abs(first - second) + .001, first + second - .001);
  const center = (first * first + d * d - second * second) / (2 * d);
  offset.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
  out.copy(a).addScaledVector(axis, center * span / d).addScaledVector(offset, Math.sqrt(Math.max(0, first * first - center * center)));
  return out;
}

export function makeRider(bike, primary, index, detailed = true) {
  const model = new RiderMesh(detailed);
  const root = model.root, equipment = bikes[bike];
  const skin = skinTones[index % skinTones.length];
  const suitTrim = new T.Color(primary).multiplyScalar(.48);
  const rear = [0, .34, .57], front = [0, .34, -.60];
  const hub = [0, .423, .041], seat = [0, 1.025, .19], steering = [0, .96, -.43];
  const topTube = [0, .94, .14];
  model.tube(root, steering, topTube, .032, primary);
  model.tube(root, hub, topTube, .035, primary);
  model.tube(root, hub, [0, .77, -.48], bike === 'mtb' ? .046 : .037, primary);
  model.tube(root, topTube, seat, .020, alloy);
  model.add(root, compactSphere, carbon, [0, 1.022, .195], [.072, .028, .143]);
  model.tube(root, [-.078, hub[1], hub[2]], [.078, hub[1], hub[2]], .068, carbon);

  const fork = model.bone(root);
  const local = point => point.map((value, i) => value - steering[i]);
  const barWidth = bike === 'mtb' ? .31 : .23;
  const barHeight = bike === 'road' ? 1.008 : 1.07;
  const barZ = bike === 'mtb' ? -.56 : -.59;
  model.tube(fork, [0, 0, 0], local([0, barHeight, barZ]), .022, carbon);
  model.tube(fork, local([-barWidth, barHeight, barZ]), local([barWidth, barHeight, barZ]), .015, carbon);
  for (const side of [-1, 1]) {
    const x = side * .068;
    model.tube(root, [x, rear[1], rear[2]], [0, topTube[1], topTube[2]], .018, suitTrim);
    model.tube(root, [x, rear[1], rear[2]], [x, hub[1], hub[2]], .021, carbon);
    model.tube(fork, local([x, front[1], front[2]]), local([x, .70, -.535]), .023, carbon);
    model.tube(fork, local([x, .68, -.535]), local([x, .91, -.454]), .017, alloy);
    if (bike !== 'mtb') {
      model.tube(fork, local([side * barWidth, barHeight, barZ]), local([side * barWidth, barHeight - .09, barZ - .04]), .016, carbon);
      model.tube(fork, local([side * barWidth, barHeight - .09, barZ - .04]), local([side * barWidth, barHeight - .145, barZ + .085]), .016, carbon);
    }
  }

  const rearWheel = makeWheel(model, root, equipment.tire, detailed);
  const frontWheel = makeWheel(model, fork, equipment.tire, detailed);
  const crank = model.bone(root);
  for (const side of [-1, 1]) {
    model.tube(crank, [side * .105, 0, 0], [side * .145, 0, side * -.142], .013, alloy);
  }

  const torso = model.bone(root), head = model.bone(torso);
  model.add(torso, sphere, bib, [0, .015, .036], [.158, .12, .146]);
  model.add(torso, sphere, primary, [0, .16, -.108], [.193, .133, .249], .69);
  model.add(torso, sphere, suitTrim, [0, .208, -.018], [.168, .095, .184], .69);
  model.add(torso, cube, primary, [0, .115, .111], [.238, .047, .017], .45);
  model.add(torso, cube, white, [0, .146, .104], [.107, .043, .018], .51);
  model.add(head, sphere, skin, [0, -.030, -.022], [.089, .105, .106]);
  model.add(head, compactSphere, skin, [0, -.058, -.119], [.027, .030, .031]);
  model.add(head, sphere, primary, [0, .036, -.003], [.121, .085, .141], -.17);
  model.add(head, compactSphere, carbon, [0, -.003, -.106], [.095, .041, .040]);
  model.add(head, cube, carbon, [0, .039, -.118], [.163, .021, .055], .08);
  if (detailed) {
    for (const x of [-.060, 0, .060]) model.add(head, compactSphere, carbon, [x, .113 - Math.abs(x) * .38, -.030], [.013, .011, .060], -.14);
    model.add(torso, cube, suitTrim, [0, .143, .117], [.17, .025, .020], .45);
  }

  const limbs = [-1, 1].map(side => makeLimb(model, side, primary, skin, local([side * (barWidth - .024), barHeight, barZ])));
  const object = model.build();
  const hip = new T.Vector3(), ankle = new T.Vector3(), knee = new T.Vector3(), shoulder = new T.Vector3();
  const hand = new T.Vector3(), elbow = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  const kneePole = new T.Vector3(0, .04, -1), elbowPole = new T.Vector3(.25, -1, .23);
  const hubPoint = vector(hub), steeringPoint = vector(steering), frontPoint = vector(local(front));

  return {
    object,
    update(athlete, pitch, roughness, firstPerson, lean) {
      const effort = athlete.effort ?? 0;
      const braking = athlete.braking ?? 0;
      const angle = athlete.crankAngle ?? index;
      const drive = Math.sin(angle) * effort;
      const bob = Math.cos(angle * 2) * effort * .014;
      const compression = Math.sin(athlete.distance * 8.1) * equipment.suspension * roughness * Math.min(1, athlete.speed / 6) * .32;
      root.rotation.set(pitch, 0, lean + drive * .026);
      fork.position.copy(steeringPoint);
      fork.position.y += compression;
      fork.rotation.y = clamp(-(athlete.sideSpeed ?? 0) * .054 - lean * .25, -.27, .27);
      rearWheel.position.set(...rear);
      rearWheel.rotation.x = -athlete.distance / .34;
      frontWheel.position.copy(frontPoint);
      frontWheel.rotation.x = rearWheel.rotation.x;
      crank.position.copy(hubPoint);
      crank.rotation.x = angle;

      torso.position.set(drive * .027, 1.124 + bob + effort * .028, .154 + braking * .058 - effort * .059);
      torso.rotation.set(-effort * .19 + braking * .12, drive * .04, drive * .026);
      head.position.set(0, .322, -.393);
      head.rotation.set(effort * .15 - braking * .09, -fork.rotation.y * .28, -lean * .22);
      const torsoRotation = torso.quaternion;
      for (const limb of limbs) {
        const { side } = limb;
        // The crank arms and pedals are transformed from exactly the same two phases.
        limb.pedal.position.set(...pedalPosition(angle, side)).add(hubPoint);
        limb.shoe.position.copy(limb.pedal.position);
        limb.shoe.rotation.x = Math.cos(angle + (side > 0 ? Math.PI : 0)) * effort * .12;
        hip.set(side * .105, -.023, .013).applyQuaternion(torsoRotation).add(torso.position);
        ankle.copy(limb.pedal.position);
        ankle.y += .028;
        ankle.z += .035;
        bend(hip, ankle, .409, .382, kneePole, knee, a, b);
        pointLink(limb.upperLeg, hip, knee, .409, a);
        pointLink(limb.shin, knee, ankle, .382, a);

        limb.glove.position.set(...limb.grip).applyQuaternion(fork.quaternion).add(fork.position);
        limb.glove.quaternion.copy(fork.quaternion);
        shoulder.set(side * .164, .222, -.225).applyQuaternion(torsoRotation).add(torso.position);
        hand.copy(limb.glove.position);
        elbowPole.x = side * .44;
        bend(shoulder, hand, .264, .268, elbowPole, elbow, a, b);
        pointLink(limb.upperArm, shoulder, elbow, .287, a);
        pointLink(limb.forearm, elbow, hand, .277, a);
      }
      object.visible = !firstPerson;
    }
  };
}
