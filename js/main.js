import { C, AD_CONFIG } from './config.js';
import { platform } from './platform.js';
import { audio } from './audio.js';
import { ads } from './ads.js';
import { read, save } from './save.js';
import { select, current, LANGUAGES, t } from './i18n.js';
import { chart } from './levels.js';
import { flight, step, safe } from './flight.js';
import { frames } from './frames.js';

platform.applyBodyClass();
const web = !platform.isNativeApp();
const { sin, cos, abs, min, max, round } = Math;
const gold = '#ffcf54',
  navy = '#092940',
  mint = '#70ffc2',
  red = '#ff796a';
let mode = 'menu',
  n,
  route,
  f,
  lives,
  continued,
  score,
  bonus,
  double,
  best = +read('best', 0);
let ctx,
  atlas,
  cover,
  backdrop,
  delay = 0,
  acc = 0,
  busy = false,
  message = 0,
  clock = 0,
  slow = 0,
  low = false;
const keys = new Set(),
  holds = new Map(),
  buttons = [];
const sparks = Array.from({ length: 26 }, () => ({ life: 0 }));
function change(next) {
  mode = next;
  keys.clear();
  holds.clear();
  buttons.length = 0;
  acc = 0;
  audio.engine(false);
  message = 0;
}
function restart() {
  score = 0;
  lives = C.lives;
  continued = false;
  n = 1;
  begin(true);
}
function begin(newChart) {
  if (newChart) route = chart(n);
  f = flight(n, route);
  double = false;
  delay = 0;
  for (const s of sparks) s.life = 0;
  scenery();
  change('ready');
}
function award(value) {
  score += value;
  if (score > best) {
    best = score;
    save('best', score);
  }
}
async function offer(life) {
  busy = true;
  try {
    const earned = await (life
      ? ads.showRewarded()
      : ads.showRewardedInterstitial());
    if (!earned) {
      message = clock + 2;
      return;
    }
    if (life) {
      continued = true;
      lives = 1;
      begin(false);
    } else {
      double = true;
      award(bonus);
      audio.play('pickup');
    }
  } finally {
    busy = false;
  }
}
async function advance() {
  busy = true;
  try {
    if (n % AD_CONFIG.every === 0) await ads.maybeInterstitial();
    n++;
    begin(true);
  } finally {
    busy = false;
  }
}
function pause() {
  if (mode === 'fly' || mode === 'ready') {
    f.before = mode;
    change('pause');
  } else if (mode === 'pause') change(f.before);
}
window.landerBack = () => {
  if (busy) return true;
  if (mode === 'menu') return false;
  if (mode === 'fly' || mode === 'ready') pause();
  else if (mode !== 'crash' && mode !== 'land') change('menu');
  return true;
};
async function fullscreen() {
  try {
    if (document.fullscreenElement) {
      screen.orientation?.unlock?.();
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
      await screen.orientation?.lock?.('landscape');
    }
  } catch {}
}
function bind(canvas) {
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (busy) return;
    audio.init();
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 1280) / r.width,
      y = ((e.clientY - r.top) * 720) / r.height;
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (abs(b.x - x) > b.w / 2 || abs(b.y - y) > b.h / 2) continue;
      canvas.setPointerCapture(e.pointerId);
      if (typeof b.fn === 'string') {
        holds.set(e.pointerId, b.fn);
        if (mode === 'ready') mode = 'fly';
      } else {
        audio.play('click');
        b.fn();
      }
      break;
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, (e) => holds.delete(e.pointerId));
  if (web) {
    window.addEventListener('keydown', (e) => {
      if (busy || e.repeat) return;
      audio.init();
      if (e.code === 'KeyP') pause();
      if (e.code === 'KeyO') fullscreen();
      if (
        [
          'ArrowUp',
          'ArrowLeft',
          'ArrowRight',
          'KeyA',
          'KeyD',
          'Space',
          'KeyW',
        ].includes(e.code)
      ) {
        e.preventDefault();
        keys.add(e.code);
        if (mode === 'ready') mode = 'fly';
      }
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
  }
  const suspend = () => {
    if (mode === 'fly' || mode === 'ready') pause();
    keys.clear();
    holds.clear();
    audio.ctx?.suspend();
  };
  window.addEventListener('blur', suspend);
  window.addEventListener('focus', () => {
    if (!busy) audio.ctx?.resume();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
    else if (!busy) audio.ctx?.resume();
  });
}
function pressed(id) {
  for (const key of holds.values()) if (key === id) return true;
  return id === 'up'
    ? keys.has('ArrowUp') || keys.has('Space') || keys.has('KeyW')
    : id === 'left'
      ? keys.has('ArrowLeft') || keys.has('KeyA')
      : keys.has('ArrowRight') || keys.has('KeyD');
}
function tick(dt) {
  clock += dt;
  if (mode === 'crash' || mode === 'land') {
    delay -= dt;
    if (delay <= 0) {
      if (mode === 'land') change('won');
      else if (lives) begin(false);
      else change('over');
    }
    return;
  }
  if (mode !== 'fly') return;
  acc += dt;
  const turn = Number(pressed('right')) - Number(pressed('left')),
    burn = pressed('up');
  while (acc >= C.step) {
    acc -= C.step;
    const result = step(f, turn, burn);
    if (f.pickup) {
      audio.play(f.pickup === 'fuel' ? 'pop' : 'pickup');
      burst(f.x, f.y, mint);
      f.pickup = null;
    }
    if (f.fuel < 20 && (!f.warn || f.time > f.warn)) {
      audio.play('die');
      f.warn = f.time + 3;
    }
    if (result) {
      change(result);
      delay = 1;
      if (result === 'land') {
        bonus = Math.floor(f.fuel * 10);
        award(n * 100 * f.pad.m + bonus);
        audio.play('clear');
        burst(f.x, f.y, gold);
      } else {
        lives--;
        audio.play('crash');
        navigator.vibrate?.(95);
        burst(f.x, f.y, '#ff8c41');
      }
      break;
    }
  }
  audio.engine(mode === 'fly' && f.on);
}
function burst(x, y, color) {
  for (const s of sparks) {
    s.x = x;
    s.y = y;
    s.color = color;
    s.life = 0.4 + Math.random() * 0.5;
    s.dx = Math.random() * 380 - 190;
    s.dy = -Math.random() * 235;
  }
}
function rect(x, y, w, h, fill, r = 0, stroke = null, line = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}
function label(
  str,
  x,
  y,
  size,
  color = 'white',
  width = 1250,
  outline = 0,
  dir = current().rtl ? 'rtl' : 'ltr',
) {
  ctx.font = size + 'px Lilita, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = dir;
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = navy;
    ctx.lineWidth = outline;
    ctx.strokeText(str, x, y, width);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y, width);
}
function sprite(id, x, y, w, h) {
  const a = frames[id];
  h ??= (w * a[3]) / a[2];
  ctx.drawImage(atlas, ...a, x - w / 2, y - h / 2, w, h);
}
function button(x, y, w, h, text, fn, primary = false, size = 30) {
  const down = typeof fn === 'string' && pressed(fn),
    r = min(24, h / 2),
    top = y - h / 2 + (down ? 5 : 0);
  rect(x - w / 2, y - h / 2 + 6, w, h, navy, r, navy, 4);
  rect(
    x - w / 2,
    top,
    w,
    h,
    down ? mint : primary ? '#ffb735' : '#115473',
    r,
    primary ? '#ffed97' : '#8adcea',
    3,
  );
  rect(x - w / 2 + 10, top + 4, w - 20, h * 0.34, '#ffffff17', r);
  label(text, x, top + h / 2, size, primary || down ? navy : 'white', w - 20);
  buttons.push({ x, y, w, h, fn });
}
function utilities() {
  button(
    85,
    52,
    76,
    56,
    ['♫', '♪×', '×'][audio.mode],
    () => audio.cycle(),
    false,
    32,
  );
  if (web) button(1190, 123, 72, 54, '⛶', fullscreen, false, 36);
}
function menu() {
  ctx.drawImage(cover, 0, 0);
  rect(644, 434, 508, 204, '#082a42ef', 32, '#b2ebed', 3);
  label(t(8) + '   ' + best, 898, 471, 30, gold, 450);
  button(898, 529, 405, 67, '▶︎   ' + t(0), restart, true, 40);
  button(
    898,
    598,
    405,
    44,
    current().name + '   ▾',
    () => change('languages'),
    false,
    25,
  );
  utilities();
  label('v' + C.surum, 88, 681, 23, 'white', 130, 5);
  if (mode === 'languages') {
    buttons.length = 0;
    rect(0, 0, 1280, 720, '#021b35bd');
    rect(120, 70, 1040, 580, navy, 34, '#8ddcea', 4);
    label(t(10), 640, 135, 46, gold);
    button(1095, 128, 65, 56, '×', () => change('menu'));
    LANGUAGES.forEach((l, i) =>
      button(
        274 + (current().rtl ? 3 - (i % 4) : i % 4) * 244,
        239 + Math.floor(i / 4) * 105,
        222,
        75,
        l.name,
        () => {
          select(l.code);
          change('menu');
        },
        l === current(),
        28,
      ),
    );
  }
}
function scenery() {
  const old = ctx;
  backdrop ??= document.createElement('canvas');
  backdrop.width = 1280;
  backdrop.height = 720;
  ctx = backdrop.getContext('2d');
  const storm = f.weather.includes('S'),
    dusk = n % 3 === 2;
  const g = ctx.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, storm ? '#20324f' : dusk ? '#5b559f' : '#1e82cc');
  g.addColorStop(1, storm ? '#a1bdcc' : dusk ? '#ffbc76' : '#fff1bd');
  rect(0, 0, 1280, 720, g);
  if (!storm) rect(875, 211, 158, 158, '#fffac7', 79);
  ctx.globalAlpha = storm ? 0.32 : 0.74;
  for (let i = 0; i < 5; i++)
    sprite('cloud', i * 335, 160 + ((n * 42 + i * 115) % 206), 360, 172);
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < 3; i++) sprite('island', i * 561, 539, 645, 182);
  ctx.globalAlpha = 1;
  for (const r of f.rocks)
    sprite(
      r.top ? 'rock' : 'roof',
      r.x,
      (r.top + r.bottom) / 2,
      r.w,
      r.bottom - r.top,
    );
  ctx = old;
}
function world(dt) {
  const p = f.pad,
    time = f.time,
    x = f.x,
    y = f.y;
  const zoom = 1 + 0.57 * min(1, max(0, (y - 252) / 220));
  ctx.save();
  ctx.translate(
    -max(0, min(1280 * (zoom - 1), x * zoom - 640)),
    -max(0, min(720 * (zoom - 1), y * zoom - 374)),
  );
  ctx.scale(zoom, zoom);
  ctx.drawImage(backdrop, 0, 0);
  const h = 650 - p.y;
  sprite(['pier', 'buoy', 'light', 'ship'][p.type], p.x, p.y + h / 2, p.w, h);
  rect(p.x - p.w / 2, p.y, p.w, 10, mint, 5, navy, 3);
  label('×' + p.m, p.x, p.y + 31, 31, gold, 100, 6);
  rect(0, 641, 1280, 100, '#087da7');
  for (let i = 0; i < 10; i++)
    sprite(
      'wave',
      i * 160 + sin(time) * 12,
      673 + sin(i * 4 + time * 2) * 5,
      168,
      102,
    );
  for (const a of f.items)
    if (!a.used) sprite(a.id, a.x, a.y + sin(time * 3) * 4, 37, 44);
  for (const a of f.hazards)
    if (a.x)
      sprite(
        a.id,
        a.x,
        a.y,
        50,
        a.id === 'gull' ? 32 + sin(time * 12) * 6 : 49,
      );
  if (mode === 'crash' || mode === 'over') {
    if (delay > 0) sprite('boom', x, y, 120 + 120 * (1 - delay));
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((f.a * Math.PI) / 180);
    if (mode === 'fly' && f.on)
      for (const dx of [-23, 20]) {
        const len = (f.power ? 54 : 35) + sin(clock * 55) * 6;
        sprite('flame', dx, 26 + len / 2, 22, len);
      }
    sprite('boat', 0, 0, 105, 65);
    ctx.restore();
  }
  if (!low)
    for (const s of sparks)
      if (s.life > 0) {
        if (mode !== 'pause') {
          s.life -= dt;
          s.x += s.dx * dt;
          s.dy += 410 * dt;
          s.y += s.dy * dt;
        }
        rect(s.x, s.y, 6, 6, s.color, 3);
      }
  ctx.restore();
  // Keep a bearing to an off-screen platform during close approach.
  const px = p.x * zoom - max(0, min(1280 * (zoom - 1), x * zoom - 640));
  if (px < 55 || px > 1225)
    label(
      px < 55 ? '◀ ×' + p.m : '×' + p.m + ' ▶',
      px < 55 ? 85 : 1195,
      355,
      33,
      gold,
      140,
      5,
      'ltr',
    );
  if (f.weather.includes('S') && !low) {
    ctx.strokeStyle = '#dffbff80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 85; i++) {
      const u = (i * 331 + time * 130) % 1310,
        v = (i * 193 + time * 490) % 755;
      ctx.moveTo(u, v);
      ctx.lineTo(u + 6, v + 20);
    }
    ctx.stroke();
    if (time % 6 > 5.76) {
      rect(0, 0, 1280, 720, '#e1f5ff31');
      ctx.beginPath();
      ctx.moveTo(975, 0);
      ctx.lineTo(866, 183);
      ctx.lineTo(924, 154);
      ctx.lineTo(796, 327);
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }
}
function hud() {
  const p = f.pad,
    ok = safe(f);
  rect(137, 15, 1091, 72, '#06283eef', 22, '#8adcea', 2);
  label((n > 30 ? '∞ ' : t(1) + ' ') + n, 210, 36, 23, gold, 130);
  label('♥ '.repeat(lives), 210, 66, 24, red);
  label(t(9) + ' ' + Math.ceil(f.fuel) + '%', 365, 38, 22, 'white', 155);
  rect(286, 56, 158, 14, '#011c32', 7);
  rect(286, 56, 1.58 * f.fuel, 14, f.fuel < 20 ? red : mint, 7);
  const vx = f.vx - p.vx,
    vy = f.vy - p.vy;
  const readings = [
    (vx < 0 ? '← ' : '→ ') + abs(round(vx)),
    (vy < 0 ? '↑ ' : '↓ ') + abs(round(vy)),
    round(f.a) + '°',
  ];
  readings.forEach((s, i) => {
    label(s, 512 + i * 110, 40, 29, ok[i] ? mint : red, 102, 0, 'ltr');
    label('±' + f.limits[i], 512 + i * 110, 68, 17, '#bddde9');
  });
  label('↕ ' + max(0, round(p.y - f.y - 32)), 845, 37, 24, 'white', 105);
  label(
    (f.wind < 0 ? '⇠ ' : '⇢ ') + abs(round(f.wind)),
    845,
    66,
    23,
    gold,
    110,
    0,
    'ltr',
  );
  label(t(14) + '  ' + score, 1057, 37, 26, 'white', 290);
  label(t(8) + '  ' + best, 1057, 66, 22, gold, 290);
  utilities();
  button(86, 127, 74, 56, '', pause);
  for (const x of [74, 91]) rect(x, 114, 8, 27, 'white', 2);
  if (f.power > 0) {
    sprite('spinach', 510, 122, 30);
    label('×1.33   ' + f.power.toFixed(1) + 's', 640, 122, 26, mint, 210, 5);
  }
  if (mode === 'fly' || mode === 'ready') {
    button(118, 610, 132, 118, '↶', 'left', false, 75);
    button(270, 610, 132, 118, '↷', 'right', false, 75);
    button(1120, 595, 210, 141, '▲  ' + t(18), 'up', true, 36);
    if (mode === 'ready') {
      rect(351, 562, 638, 108, '#052741ee', 24);
      label(
        n <= 3 ? t(15) : t(1) + ' ' + n + '    ×' + p.m,
        670,
        595,
        26,
        'white',
        600,
      );
      label(
        web
          ? 'A / D    ← →      W / ↑ / SPACE      P ||      O ⛶'
          : '↶    ↷      ▲',
        670,
        637,
        23,
        gold,
        585,
        0,
        'ltr',
      );
    }
  }
  if (mode === 'land' || mode === 'crash')
    label(t(mode === 'land' ? 7 : 17), 640, 250, 68, gold, 700, 9);
}
function modal() {
  const win = mode === 'won',
    pauseMenu = mode === 'pause';
  buttons.length = 0;
  rect(0, 0, 1280, 720, '#02162c99');
  rect(319, 92, 642, 536, '#092940fa', 34, '#8adcea', 4);
  label(t(pauseMenu ? 2 : win ? 7 : 5), 640, 161, 52, gold, 570);
  label(
    t(1) + ' ' + n + '      ' + t(14) + '  ' + score,
    640,
    230,
    32,
    'white',
    555,
  );
  label(
    win
      ? '×' + f.pad.m + '     ' + t(9) + '  +' + bonus * (double ? 2 : 1)
      : t(8) + '  ' + best,
    640,
    278,
    28,
    mint,
    540,
  );
  if (message > clock) label(t(16), 640, 323, 24, red, 520);
  if (!pauseMenu && (win ? n % 5 === 0 && !double : !continued))
    button(
      640,
      378,
      520,
      62,
      (web ? '★ ' : '▶︎ ') + t(win ? 13 : 6),
      () => offer(!win),
      false,
      30,
    );
  button(
    640,
    465,
    520,
    67,
    t(pauseMenu ? 3 : win ? 12 : 11),
    pauseMenu ? pause : win ? advance : restart,
    true,
    36,
  );
  button(640, 553, 520, 59, t(4), () => change('menu'));
  if (busy) {
    rect(0, 0, 1280, 720, '#071b32aa');
    label('…', 640, 360, 72);
  }
}
class Harbour extends Phaser.Scene {
  preload() {
    const color = document.querySelector('#color');

    this.load.on(
      'progress',
      (v) => (color.style.clipPath = 'inset(0 ' + (100 - v * 100) + '% 0 0)'),
    );
    this.load.image('cover', 'assets/cover.webp');
    this.load.image('atlas', 'assets/atlas.webp');
  }
  create() {
    const screen = this.textures.createCanvas('screen', 1280, 720);
    ctx = screen.getContext();
    this.add.image(640, 360, 'screen');
    atlas = this.textures.get('atlas').getSourceImage();
    cover = this.textures.get('cover').getSourceImage();
    bind(this.game.canvas);
    ads.init(audio);
    menu();
    const color = document.querySelector('#color');
    color.style.clipPath = 'inset(0 0% 0 0)';
    setTimeout(() => document.querySelector('#load').remove(), 430);
  }
  update(time, delta) {
    const dt = min(0.08, delta / 1000);
    if (!low && mode === 'fly') {
      slow = max(0, slow + (delta > 1000 / C.lowFPS ? 1 : -0.5));
      if (slow > 60) low = true;
    }
    tick(dt);
    buttons.length = 0;
    if (mode === 'menu' || mode === 'languages') menu();
    else {
      world(dt);
      hud();
      if (['won', 'pause', 'over'].includes(mode)) modal();
    }
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  width: C.width,
  height: C.height,
  scene: Harbour,
  backgroundColor: '#1c6286',
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false },
  fps: { target: C.fps, limit: C.fps },
  banner: false,
});
