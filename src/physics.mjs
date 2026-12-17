import { clamp, mix, randomFrom } from './course.mjs';
import { advanceCrank } from './rider-pose.mjs';

export const bikes = {
  mtb: { power: 1.02, grip: 1.18, drag: .017, tire: .080, suspension: .080 },
  gravel: { power: 1.08, grip: 1.02, drag: .015, tire: .058, suspension: .043 },
  road: { power: 1.15, grip: .84, drag: .012, tire: .040, suspension: .018 }
};
export const riders = {
  allround: { name: 'Luana Cruz', stamina: 1, climb: 1 },
  climber: { name: 'Davi Serpa', stamina: .96, climb: 1.17 },
  endurance: { name: 'Maya Reis', stamina: 1.19, climb: .98 }
};
export const teams = {
  potiguar: { name: 'Vento Potiguar', color: '#e5ed46', hydration: .85, draft: .84 },
  serra: { name: 'Serra Livre', color: '#58d688', hydration: 1, draft: .78 },
  brasa: { name: 'Brasa Atlética', color: '#e77b50', hydration: .96, draft: .82 }
};
export const rivals = [
  { name: 'Iara Nunes', color: '#5de9cc' }, { name: 'Caio Sales', color: '#f5f4ed' },
  { name: 'Nina Valença', color: '#eb7352' }, { name: 'Ravi Torres', color: '#89a8f7' },
  { name: 'Eva Lima', color: '#feb64b' }
];

export function createRace(course, config) {
  const random = randomFrom(course.seed);
  const cyclist = (index) => ({
    distance: index ? 7 + (6 - index) * 1.75 : 0,
    lateral: index ? (index % 3 - 1) * 1.55 : .05,
    speed: 0, sideSpeed: 0, effort: 0, braking: 0, crankAngle: index * 1.8, hydration: 100, energy: 100, fatigue: 0, wear: 0,
    falls: 0, repair: 0, bottles: 2, gels: 2, finish: null, preference: random()
  });
  return {
    course, config, random, elapsed: 0, athletes: [cyclist(0), ...rivals.map((_, i) => cyclist(i + 1))],
    paused: false, notice: '', noticeTime: 0, rain: false, heat: false, wind: 0,
    service: false, frameClock: 0, frames: [], playerFinish: null
  };
}

function notify(race, id) {
  race.notice = id;
  race.noticeTime = 2.8;
}

export function canSupply(race, kind) {
  const player = race.athletes[0];
  if (race.paused || player.finish !== null) return false;
  if (kind === 'drink') return player.bottles > 0 && player.hydration < 98;
  return kind === 'eat' && player.gels > 0 && player.energy < 98;
}

export function supply(race, kind) {
  if (!canSupply(race, kind)) return false;
  const player = race.athletes[0];
  if (kind === 'drink') {
    player.bottles -= 1;
    player.hydration = Math.min(100, player.hydration + 27);
  } else {
    player.gels -= 1;
    player.energy = Math.min(100, player.energy + 23);
  }
  notify(race, kind);
  return true;
}

export function tick(race, input, dt) {
  if (race.paused || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, .08);
  const { course, config, athletes } = race;
  const player = athletes[0];
  const team = teams[config.team];
  const playerActive = player.finish === null;
  if (!playerActive && athletes.every(a => a.finish !== null)) return;
  race.elapsed += dt;
  race.noticeTime = Math.max(0, race.noticeTime - dt);
  const progress = player.distance / course.length;
  race.rain = course.stormReady && progress > .28 && progress < .69;
  race.heat = course.zone === 'drylands' || course.zone === 'dunes';
  race.wind = Math.sin(race.elapsed / 19 + course.seed % 32) * (course.zone === 'wind' ? 4.8 : 1.9);
  if (!race.service && progress > .53 && progress < .60 && Math.abs(player.lateral) < 1.6) {
    race.service = true;
    player.bottles = Math.min(2, player.bottles + 1);
    player.gels = Math.min(2, player.gels + 1);
    notify(race, 'service');
  }

  athletes.forEach((a, i) => {
    if (a.finish !== null) return;
    const gear = i ? bikes.mtb : bikes[config.bike];
    const rider = i ? riders.allround : riders[config.rider];
    const incline = course.grade(a.distance);
    const offRoad = Math.abs(a.lateral) > course.width - .22;
    const sprint = i ? a.distance > course.length * (.69 + a.preference * .21) : !!input.boost;
    const pedal = i > 0 || input.pedal || sprint;
    const drafting = athletes.some((other, j) => j !== i && other.distance > a.distance && other.distance - a.distance < 9 && Math.abs(other.lateral - a.lateral) < 1.35);
    const wetGrip = race.rain ? .75 : 1;
    const customGrip = i || config.tires === 'balanced' ? 1 : config.tires === 'grip' ? 1.12 : .91;
    const grip = gear.grip * wetGrip * customGrip * (offRoad ? .64 : 1);
    const sideForce = course.curvature(a.distance) * a.speed ** 2 * .23;
    const rivalLane = Math.sin(a.distance / 85 + i * .95 + a.preference) * 2.8;
    const steer = i ? clamp((rivalLane - a.lateral) * 1.15, -1, 1) : (Number(!!input.right) - Number(!!input.left));
    a.sideSpeed = mix(a.sideSpeed, steer * (1.5 + a.speed * .24) * grip - sideForce, dt * 4.5);
    a.lateral = clamp(a.lateral + a.sideSpeed * dt, -course.width - 3.5, course.width + 3.5);

    const activeRepair = a.repair > 0;
    a.repair = Math.max(0, a.repair - dt);
    const motor = pedal && !activeRepair ? (sprint && a.energy > 9 ? 5.1 : 3.1) * gear.power : 0;
    a.effort = motor ? (sprint && a.energy > 9 ? 1 : .56) : 0;
    const conditioning = clamp(.72 + a.energy * .0028 - a.fatigue * .0025 - (100 - a.hydration) * .0019, .35, 1);
    const boost = i ? .84 + a.preference * .18 : 1;
    const drag = gear.drag * (drafting ? i ? .81 : team.draft : 1) * Math.max(0, a.speed + race.wind * .32) ** 2;
    const brake = !i && input.brake ? 7 : 0;
    a.braking = brake / 7;
    const resistance = (offRoad ? .85 : .18) + (race.rain ? .23 : .035) +
      (course.surface === 'asphalt' ? .02 : config.tires === 'grip' && !i ? .37 : .29);
    const delta = motor * conditioning * boost - drag - incline * 7 / (incline > 0 ? rider.climb : 1) - brake - resistance;
    a.speed = clamp(a.speed + delta * dt, 0, 22);
    if (activeRepair) a.speed = Math.max(0, a.speed - 4.6 * dt);
    a.distance += a.speed * dt;
    a.crankAngle = advanceCrank(a.crankAngle, a.speed, a.effort, dt);
    if (a.distance >= course.length) {
      const remainder = (a.distance - course.length) / Math.max(a.speed, .01);
      a.distance = course.length;
      a.finish = race.elapsed - remainder;
      a.effort = 0;
      if (!i) race.playerFinish = a.finish;
    }
    const strain = pedal ? (sprint ? .95 : .22) * (1 + Math.max(0, incline) * 3) : -.36;
    a.energy = clamp(a.energy - dt * strain / rider.stamina * (drafting ? .83 : 1), 0, 100);
    a.fatigue = clamp(a.fatigue + dt * (pedal ? sprint ? .46 : .10 : -.30), 0, 100);
    a.hydration = clamp(a.hydration - dt * (race.heat ? .29 : .14) * (i ? 1 : team.hydration) * (sprint ? 1.35 : 1), 0, 100);
    a.wear = clamp(a.wear + a.speed * dt * (offRoad ? .101 : .012) * (race.rain ? 1.2 : 1), 0, 100);

    if (i && a.hydration < 65) a.hydration += 25;
    if (i && a.energy < 35) a.energy += 18;
    if (!i && !activeRepair && offRoad && (Math.abs(sideForce) > 1.15 || Math.abs(a.lateral) > course.width + 2) && a.speed > 10) {
      a.falls += 1;
      a.repair = 2.1;
      a.speed *= .22;
      a.lateral = Math.sign(a.lateral) * 2.1;
      notify(race, 'fall');
    } else if (!i && !activeRepair && offRoad && a.wear >= 33 && a.speed > 8) {
      a.wear = 9;
      a.repair = 4;
      notify(race, 'puncture');
    }
  });

  if (playerActive || race.frames.length && race.elapsed < race.playerFinish + 2) {
    race.frameClock += dt;
    // Always show the crossing, even if the last cyclist finishes between samples.
    const justFinished = playerActive && race.playerFinish !== null;
    if ((justFinished || race.frameClock >= .10) && race.frames.length < 24000) {
      race.frameClock %= .10;
      race.frames.push({ t: race.elapsed, rain: race.rain, athletes: athletes.map(({ distance, lateral, speed, sideSpeed, effort, braking, crankAngle }) =>
        ({ distance, lateral, speed, sideSpeed, effort, braking, crankAngle })) });
    }
  }
}

export const ranking = (race) => race.athletes.map((_, i) => i).sort((i, j) => {
  const a = race.athletes[i], b = race.athletes[j];
  return (a.finish ?? Infinity) - (b.finish ?? Infinity) || b.distance - a.distance || i - j;
});
