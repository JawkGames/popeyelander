const { chromium } = require('playwright');
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const name = path.resolve(
    root,
    '.' + (req.url === '/' ? '/index.html' : req.url),
  );
  if (!name.startsWith(root + path.sep) || !fs.existsSync(name)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    'Content-Type',
    {
      '.js': 'text/javascript',
      '.html': 'text/html',
      '.woff2': 'font/woff2',
      '.ogg': 'audio/ogg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    }[path.extname(name)] || 'application/octet-stream',
  );
  res.write(fs.readFileSync(name));
  // State probe injected by test server only.
  if (req.url === '/js/main.js')
    res.write(`
 window.probe=()=>({mode,n,lives,score,continued,double,angle:f?.a,fuel:f?.fuel,holds:holds.size,web,buttons:buttons.length});
 window.scenario=(id,level)=>{n=level;begin(true);if(id==='view')return;
 f.x=id==='land'?f.pad.x:340;f.y=id==='land'?f.pad.y-32:610;f.vy=20;mode='fly';tick(.02);delay=0;tick(.02)};
 `);
  res.end();
});
async function smoke() {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (!r.ok()) errors.push(r.url());
    });
    const open = async () => {
      await page.goto('http://127.0.0.1:' + server.address().port);
      await page.waitForSelector('#load', { state: 'detached', timeout: 5000 });
    };
    const check = async (mode) =>
      page.waitForFunction(
        (m) => window.probe().mode === m && window.probe().buttons > 0,
        mode,
        { timeout: 2500 },
      );
    const tap = async (x, y) => page.touchscreen.tap(x, y);
    await open();
    await check('menu');
    for (let i = 1; i <= 3; i++) {
      await tap(85, 52);
      assert.equal(
        await page.evaluate(() => localStorage.getItem('lander.sound')),
        String(i % 3),
      );
    }
    await tap(900, 598);
    await check('languages');
    await tap(518, 554);
    assert.equal(
      await page.evaluate(() => document.documentElement.dir),
      'rtl',
    );
    await tap(900, 530);
    await check('ready');
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: 270, y: 610, id: 1 },
        { x: 1120, y: 600, id: 2 },
      ],
    });
    await page.waitForFunction(
      () => probe().holds === 2 && probe().angle > 0 && probe().fuel < 100,
      null,
      { timeout: 3000 },
    );
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await page.keyboard.press('p');
    await check('pause');
    await page.keyboard.press('p');
    await check('fly');
    for (let i = 0; i < 3; i++) await page.evaluate(() => scenario('crash', 1));
    await check('over');
    await tap(640, 378);
    await check('ready');
    assert.equal(await page.evaluate(() => probe().lives), 1);
    await page.evaluate(() => scenario('crash', 1));
    await check('over');
    assert.equal(await page.evaluate(() => probe().buttons), 2);
    await tap(640, 465);
    await check('ready');
    await page.evaluate(() => scenario('land', 5));
    await check('won');
    const before = await page.evaluate(() => probe().score);
    await tap(640, 378);
    await page.waitForFunction(() => probe().double);
    assert.equal(await page.evaluate(() => probe().score), before + 1000);
    await tap(640, 465);
    await check('ready');
    assert.equal(await page.evaluate(() => probe().n), 6);
    await page.evaluate(() => scenario('land', 30));
    await check('won');
    await tap(640, 465);
    await check('ready');
    assert.equal(await page.evaluate(() => probe().n), 31);
    await page.addInitScript(() => {
      window.Capacitor = { isNativePlatform: () => true };
    });
    await open();
    await tap(900, 530);
    await check('ready');
    await page.keyboard.press('w');
    assert.equal(await page.evaluate(() => probe().mode), 'ready');
    assert.equal(await page.evaluate(() => probe().buttons), 5);
    await page.evaluate(() => window.landerBack());
    await check('pause');
    assert.deepEqual(errors, []);
    console.log(
      'Browser, RTL, sound, multi-touch, pause, rewards, endless and native UI OK',
    );
  } finally {
    await browser.close();
  }
}
smoke()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
