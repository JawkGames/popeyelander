import { C } from './config.js';
const { abs, sin, cos, min, max } = Math;
export function flight(n, route) {
  const [x, b, y, w, type, wind, birds, gate, weather] = route;
  const rocks = [];
  for (let i = 0; i < 4; i++) {
    const h = 120 + ((n * 57 + i * 93) % 210);
    rocks.push({
      x: i < 2 ? 45 + i * 120 : 1235 - (i - 2) * 120,
      top: 660 - h,
      bottom: 665,
      w: 146,
    });
  }
  if (gate) {
    const mid = 312 + 28 * sin(n),
      space = 118 - min(26, n);
    rocks.push(
      { x: gate, top: 0, bottom: mid - space, w: 128 },
      { x: gate, top: mid + space, bottom: 665, w: 128 },
    );
  }
  const items = [
    { x: x + (b - x) * 0.32, y: 245, id: n % 2 ? 'fuel' : 'spinach' },
    { x: b, y: y - 99, id: n % 2 ? 'spinach' : 'fuel' },
  ];
  const hazards = [];
  if (birds)
    for (let i = 0; i < (n >= 12 ? 4 : 3); i++)
      hazards.push({ x: 0, y: 0, id: i === 3 ? 'drone' : 'gull' });
  const easy = n <= 3;
  return {
    n,
    x,
    y: 150,
    vx: 0,
    vy: 0,
    a: 0,
    time: 0,
    fuel: 100,
    power: 0,
    base: wind,
    wind,
    weather,
    rocks,
    items,
    hazards,
    birds,
    pad: {
      x: b,
      y,
      b,
      h: y,
      w,
      type,
      vx: 0,
      vy: 0,
      m: w >= 220 ? 2 : w >= 160 ? 3 : 5,
    },
    gravity: easy ? 35 + n * 6 : min(97, 60 + n * 1.2),
    limits: easy ? [72, 108, 25] : n < 11 ? [54, 78, 17] : [46, 64, 13],
  };
}
export function safe(f) {
  return [
    Math.abs(f.vx - f.pad.vx) <= f.limits[0],
    Math.abs(f.vy - f.pad.vy) <= f.limits[1],
    Math.abs(f.a) <= f.limits[2],
  ];
}
export function step(f, turn, burn) {
  const dt = C.step,
    p = f.pad,
    t = (f.time += dt);
  if (p.type === 3) {
    p.x = p.b + 48 * sin(t * 0.68);
    p.y = p.h + 10 * sin(t * 1.3);
    p.vx = 32.64 * cos(t * 0.68);
    p.vy = 13 * cos(t * 1.3);
  }
  f.wind =
    f.base +
    (f.weather.includes('G') ? sin(t * 1.7) * 11 + sin(t * 0.63) * 7 : 0);
  f.power = max(0, f.power - dt);
  f.a = max(-68, min(68, f.a + turn * dt * C.turn));
  const angle = (f.a * Math.PI) / 180;
  f.on = burn && f.fuel > 0;
  const accel = f.on ? C.thrust * (f.power ? 1.33 : 1) : 0;
  if (f.on) f.fuel = max(0, f.fuel - dt * (f.power ? 3 : 8.5));
  f.vx += (sin(angle) * accel + f.wind) * dt;
  f.vy += (f.gravity - cos(angle) * accel) * dt;
  const old = f.y + 32;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y < 110) {
    f.y = 110;
    f.vy = max(0, f.vy);
  }
  if (f.x < 34 || f.x > 1246 || f.y + 32 >= 626 + 5 * sin(f.x * 0.026 + t * 2))
    return 'crash';
  for (const r of f.rocks) {
    const u = (f.y - r.top) / (r.bottom - r.top);
    const width = r.w * (0.23 + 0.24 * (r.top ? u : 1 - u));
    if (f.y + 25 > r.top && f.y - 22 < r.bottom && abs(f.x - r.x) < width + 26)
      return 'crash';
  }
  for (let i = 0; i < f.hazards.length; i++) {
    const h = f.hazards[i];
    h.x =
      i === 3
        ? 640 + 340 * sin(t * 0.51)
        : ((t * 114 + i * 66 + f.n * 144) % 1480) - 100;
    h.y = f.birds + (i === 3 ? -70 : 16 * sin(t * 3 + i * 2));
    if ((h.x - f.x) ** 2 + (h.y - f.y) ** 2 < 43 ** 2) return 'crash';
  }
  for (const item of f.items)
    if (!item.used && (f.x - item.x) ** 2 + (f.y - item.y) ** 2 < 50 ** 2) {
      item.used = true;
      f.pickup = item.id;
      f.fuel = min(100, f.fuel + (item.id === 'fuel' ? 38 : 24));
      if (item.id === 'spinach') f.power = 4;
    }
  if (f.y + 32 >= p.y && abs(f.x - p.x) < p.w / 2 + 30) {
    if (
      old <= p.y + 1 &&
      abs(f.x - p.x) <= p.w / 2 - 26 &&
      safe(f).every(Boolean)
    ) {
      f.y = p.y - 32;
      return 'land';
    }
    return 'crash';
  }
}
