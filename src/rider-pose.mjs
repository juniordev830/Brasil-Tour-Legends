import { clamp } from './math.mjs';

// The freewheel allows the tyres to keep spinning while the pedals hold their phase.
export function advanceCrank(angle, speed, effort, dt) {
  if (effort <= 0) return angle;
  const turnsPerSecond = .59 + clamp(speed, 0, 19) * .044 + effort * .31;
  return angle + turnsPerSecond * Math.PI * 2 * dt;
}

export function pedalPosition(angle, side) {
  const phase = angle + (side > 0 ? Math.PI : 0);
  return [side * .145, -Math.sin(phase) * .142, Math.cos(phase) * .142];
}
