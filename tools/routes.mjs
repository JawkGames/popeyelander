import { chart, levels } from '../js/levels.js';
import { flight, step, safe } from '../js/flight.js';
import assert from 'node:assert/strict';
assert.equal(levels.length, 30);
// Steer with legal inputs only. Sweep approach times to find a passage between patrols.
function attempt(n, duration, height) {
  const route = chart(n),
    f = flight(n, route),
    gate = f.rocks[4],
    mid = gate ? (gate.bottom + f.rocks[5].top) / 2 : height;
  let result;
  for (let frame = 0; frame < 2800 && !result; frame++) {
    const p = f.pad,
      u = Math.min(1, f.time / duration);
    const x = route[0] + (p.x - route[0]) * u * u * (3 - 2 * u);
    const vx = ((p.x - route[0]) * 6 * u * (1 - u)) / duration + p.vx * u * u;
    const y = gate
      ? mid +
        (height - 306) * 0.26 +
        Math.min(300, Math.max(0, (f.time - duration + 0.5) * 60))
      : mid + Math.max(-160, Math.min(270, (f.time - duration + 0.95) * 65));
    const vy = Math.min(48, Math.max(-65, (y - f.y) * 1.55));
    const ax = 2.1 * (x - f.x) + 2.35 * (vx - f.vx) - f.wind;
    const ay = Math.max(18, f.gravity + (f.vy - vy) * 3.8);
    const target = Math.max(
      -48,
      Math.min(48, (Math.atan2(ax, ay) * 180) / Math.PI),
    );
    const turn = Math.abs(target - f.a) < 0.4 ? 0 : Math.sign(target - f.a);
    result = step(f, turn, f.vy > vy);
  }
  return result === 'land';
}
let failed = [];
for (let n = 1; n <= 30; n++) {
  let found = false;
  for (let d = 3; d < 14 && !found; d += 0.25)
    for (const h of [306, 226, 375, 172, 420])
      if (attempt(n, d, h)) {
        found = true;
        break;
      }
  if (!found) failed.push(n);
}
assert.deepEqual(failed, []);
for (let i = 0; i < 4; i++) {
  const f = flight(1, chart(1));
  f.y = f.pad.y - 32;
  f.vy = i === 1 ? 120 : 10;
  f.vx = i === 2 ? 90 : 0;
  f.a = i === 3 ? 31 : 0;
  assert.equal(safe(f).every(Boolean), !i);
  assert.equal(step(f, 0, false), i ? 'crash' : 'land');
}
console.log('30 routes landed, speed and angle boundaries OK');
