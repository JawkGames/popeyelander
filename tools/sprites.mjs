import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
const blank = (width, height) =>
  sharp({ create: { width, height, channels: 4, background: '#00000000' } });
const sprites = {},
  frames = {},
  cells = [];
async function cut(file, name, x, y, w, h, scale) {
  const [left, top, width, height] = [x, y, w, h].map((v) =>
    Math.round(v * scale),
  );
  const buf = await sharp('assets/src/' + file + '.png')
    .extract({ left, top, width, height })
    .png()
    .toBuffer();
  const image = await sharp(buf).trim({ threshold: 20 }).png().toBuffer();
  sprites[name] = image;
  if (name === 'portrait' || name === 'logo' || name === 'cover') return;
  const { data, info } = await sharp(image)
    .resize(245, 245, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  const a = (cells.length % 5) * 256 + 4,
    b = Math.floor(cells.length / 5) * 256 + 4;
  frames[name] = [a, b, info.width, info.height];
  cells.push({ input: data, left: a, top: b });
}
for (const row of [
  ['logo', 0, 0, 315, 187],
  ['portrait', 330, 0, 269, 190],
  ['cover', 0, 191, 300, 208],
  ['boat', 301, 193, 298, 206],
])
  await cut('hero', ...row, 2.56);
const keys =
  'rock roof cloud island pier buoy light ship gull drone fuel spinach flame boom wave star'.split(
    ' ',
  );
for (const [i, k] of keys.entries()) {
  let x = (i % 4) * 120,
    y = Math.floor(i / 4) * 120;
  if (i === 5) y = 189;
  if (i === 7) y = 176;
  await cut(
    'world',
    k,
    x,
    y,
    119,
    Math.floor(i / 4) * 120 + 119 - y,
    1254 / 480,
  );
}
await blank(1280, 1024)
  .composite(cells)
  .webp({ quality: 92 })
  .toFile('assets/atlas.webp');
await writeFile(
  'js/frames.js',
  'export const frames=' + JSON.stringify(frames, null, 2) + ';\n',
);
await sharp(sprites.portrait)
  .resize(512, 512, { fit: 'contain', background: '#00000000' })
  .png()
  .toFile('assets/icon.png');
const sky = Buffer.from(
  `<svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#237aca"/><stop offset=".5" stop-color="#6fdbef"/><stop offset=".81" stop-color="#ffe0a2"/><stop offset=".812" stop-color="#1cbed4"/><stop offset="1" stop-color="#075788"/></linearGradient></defs><rect width="1280" height="720" fill="url(#a)"/><circle cx="947" cy="403" r="151" fill="#fff5bb"/></svg>`,
);
const layers = [];
async function put(key, left, top, width, height) {
  layers.push({
    left,
    top,
    input: await sharp(sprites[key])
      .resize(width, height, { fit: 'fill' })
      .png()
      .toBuffer(),
  });
}
await put('cloud', -95, 73, 425, 245);
await put('cloud', 835, 2, 523, 315);
await put('island', -90, 398, 676, 200);
await put('island', 764, 420, 606, 180);
await put('rock', -114, 325, 342, 384);
for (let i = 0; i < 6; i++)
  await put('wave', i * 245 - 40, 578 + (i % 2) * 17, 270, 165);
await put('logo', 565, 66, 668, 348);
await put('cover', 26, 122, 558, 372);
await sharp(sky)
  .composite(layers)
  .webp({ quality: 93 })
  .toFile('assets/cover.webp');
