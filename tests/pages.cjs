const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

async function chooseCrocodileWithController(page) {
  await page.evaluate(() => {
    const pad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    window.testPad = pad;
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    window.dispatchEvent(new Event('gamepadconnected'));
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.evaluate(() => { testPad.buttons[15].pressed = true; });
  await page.waitForFunction(() => document.activeElement?.dataset.destination === 'crocodile');
  await page.evaluate(() => { testPad.buttons[15].pressed = false; testPad.axes[0] = -.9; });
  await page.waitForFunction(() => document.activeElement?.dataset.destination === 'dino');
  await page.evaluate(() => { testPad.axes[0] = .9; });
  await page.waitForFunction(() => document.activeElement?.dataset.destination === 'crocodile');
  await page.evaluate(() => {
    testPad.axes[0] = 0; testPad.buttons[0].pressed = true;
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.evaluate(() => { testPad.buttons[0].pressed = false; });
}

async function checkGardenTouch(page) {
  const canvas = page.locator('#garden');
  const tools = page.locator('#touch-tools button');
  const menu = page.locator('#options-button');
  const next = page.locator('#next-bed');
  const tapBed = async index => {
    const box = await canvas.boundingBox();
    // In portrait, each active bed is centred unless the camera reaches an edge.
    const width = 620 * box.width / box.height;
    const bedX = 228 + index * 273;
    const left = Math.max(0, Math.min(1000 - width, bedX - width / 2));
    await page.touchscreen.tap(box.x + (bedX - left) * box.height / 620,
      box.y + [344, 385, 340][index] * box.height / 620);
  };
  for (const [width, height] of [[320,568], [393,750], [844,390], [360,740]]) {
    await page.setViewportSize({width, height});
    const box = await canvas.boundingBox();
    assert.ok(box.width * box.height > width * height * .65, 'Mobile garden fills the viewport');
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1));
    for (const button of await tools.all()) {
      const bounds = await button.boundingBox();
      assert.ok(bounds.width >= 44 && bounds.height >= 44 && bounds.y + bounds.height <= height);
    }
  }
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(n => document.querySelector('#bed-number').textContent === n+' / 3', i + 1);
    await tapBed(i);
    await page.waitForFunction(n => Nursery.beds[n].rubbish === (n === 2 ? 1 : 0), i);
    if (i < 2) await next.tap();
  }
  await tapBed(2);
  await page.waitForFunction(() => Nursery.beds[2].rubbish === 0);
  await tools.nth(1).tap();
  assert.equal(await tools.nth(1).getAttribute('aria-pressed'), 'true');
  await tapBed(2);
  await page.waitForFunction(() => Nursery.beds[2].planted);
  await menu.tap();
  assert.ok(await page.locator('#garden-options').isVisible());
}

async function main() {
  const dist = path.join(__dirname, '../dist');
  const chooser = await readFile(path.join(dist, 'index.html'));
  const croc = await readFile(path.join(dist, 'crocodile/index.html'));
  const game = await readFile(path.join(dist, 'dino/index.html'));
  const flowers = await readFile(path.join(dist, 'flowers/index.html'));
  assert.deepEqual(await readFile(path.join(dist, 'Ciccio-and-Ada-Flower-Garden.html')), flowers);
  const download = await readFile(path.join(dist, 'Ciccios-Dino-World.html'));
  assert.deepEqual(download, game);
  assert.deepEqual(await readFile(path.join(dist, 'Ciccios-Crocodile.html')), croc);
  const routes = new Map([
    ['/', chooser],
    ['/crocodile/', croc],
    ['/dino/', game],
    ['/flowers/', flowers],
    ['/Ciccios-Crocodile.html', croc],
    ['/Ciccios-Dino-World.html', download],
  ]);
  const server = http.createServer((req, res) => {
    const body = routes.get(req.url.replace(/^\/ciccios-world(?=\/)/, ''));
    res.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ locale: 'nl-BE', hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const hub = origin + '/ciccios-world/';
    await page.goto(hub);
    const trigger = page.locator('[data-world-menu]');
    const choice = world => page.locator('.postcard[data-destination="'+world+'"]');
    const visit = async world => {
      await trigger.click();
      await page.waitForURL(hub);
      await choice(world).click();
      await page.waitForURL(hub + world + '/');
    };
    assert.equal(await page.title(), "Ciccio's Worlds");
    assert.equal(await page.locator('h1').textContent(), 'Kies je wereld');
    assert.equal(await page.locator('canvas, iframe').count(), 0);
    assert.equal(await page.locator('.cover').evaluateAll(images => images.length === 3 && images.every(i => i.complete && i.naturalWidth > 0)), true);
    await page.keyboard.press('Tab');
    assert.equal(await choice('dino').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('ArrowRight');
    assert.equal(await choice('crocodile').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Enter');
    await page.waitForURL(hub + 'crocodile/');
    await page.waitForFunction(() => window.livingCanvas?.ready());
    assert.equal(await page.locator('#panel h1').textContent(), "Ciccio's Crocodile");
    await page.locator('[data-act=start]').click();
    await page.keyboard.down('ArrowRight');
    try {
      await page.waitForFunction(() => livingCanvas.getGame().eaten > 0, null, { timeout: 20000 });
    } finally { await page.keyboard.up('ArrowRight'); }
    await page.locator('#pause').click();
    await visit('dino');
    assert.equal(await page.locator('html').getAttribute('lang'), 'nl');
    assert.equal(await page.locator('#speech-text').textContent(), await page.evaluate(() => DinoWords.text('nl', 'greet')));
    assert.equal(await page.locator('button[data-mode=paint]').getAttribute('aria-label'), 'Verven');
    const matches = await page.evaluate(() => [
      { languages: ['fr-FR', 'en-GB', 'pl-PL'], language: 'fr-FR' },
      { languages: ['PL-pl', 'en-US'] },
      { languages: ['es-MX', 'nl-NL'] },
      { language: 'nl-NL' },
      { languages: ['de-DE', 'it-IT'], language: 'de-DE' },
      undefined,
    ].map(browser => DinoWords.preferredLanguage(browser)));
    assert.deepEqual(matches, ['en', 'pl', 'es', 'nl', 'es', 'es']);
    await page.locator('#settings').click();
    assert.equal(await page.locator('#form-language').inputValue(), 'nl');
    assert.equal(await page.locator('[data-preset=beautiful]').getAttribute('aria-pressed'), 'true');
    await page.locator('#form-language').selectOption('pl');
    await page.locator('[data-preset=eco]').click();
    await page.locator('#close').click();
    await page.locator('[data-species=stego]').click();
    await page.locator('#action').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('ciccio.dino.world.v1'))?.friends.length > 0);
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'), 'pl');
    assert.equal(await page.locator('#speech-text').textContent(), await page.evaluate(() => DinoWords.text('pl', 'greet')));
    await page.locator('#settings').click();
    assert.equal(await page.locator('[data-preset=eco]').getAttribute('aria-pressed'), 'true');
    await page.locator('#close').click();
    await page.locator('#album').click();
    assert.equal(await page.locator('.gallery button').count(), 1);
    const restored = await page.evaluate(() => {
      const saved = DinoWorldData.load();
      return [{ lang: 'pl' }, { lang: 'unknown', preset: 'balanced' }, { preset: 'unknown' }].map(settings => {
        DinoWorldData.write({ ...saved, settings });
        const world = DinoWorldData.load();
        return [world.settings.lang, world.settings.preset, world.friends.length];
      });
    });
    assert.deepEqual(restored, [['pl', 'beautiful', 1], ['nl', 'balanced', 1], ['nl', 'beautiful', 1]]);
    await page.locator('#close').click();
    await visit('crocodile');
    await page.waitForFunction(() => window.livingCanvas?.ready());
    assert.ok(await page.evaluate(() => livingCanvas.getGame().eaten >= 1));
    await page.setViewportSize({ width: 360, height: 740 });
    await trigger.tap();
    await page.waitForURL(hub);
    for (const viewport of [{width:320,height:568}, {width:640,height:360}, {width:360,height:740}]) {
      await page.setViewportSize(viewport);
      for (const world of ['dino','crocodile','flowers']) {
        const box = await choice(world).boundingBox();
        assert.ok(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= viewport.width &&
          box.y >= 0 && box.y + box.height <= viewport.height, world+' card at '+viewport.width+'px');
      }
    }
    await choice('flowers').tap();
    await page.waitForURL(hub + 'flowers/');
    await page.waitForSelector('#garden[data-level="1"][data-started="true"]');
    await checkGardenTouch(page);
    assert.match(await page.locator('#quest-title').textContent(), /Niveau 1 · Ada’s bloembedden/);
    assert.match(await page.locator('#level').textContent(), /Niveau 2 · Waterval/);
    await page.locator('#level').tap();
    await page.waitForSelector('#garden[data-level="2"]');
    assert.match(await page.locator('#level').textContent(), /Niveau 1 · Ada’s bloembedden/);
    await page.keyboard.press('2');
    await page.waitForSelector('#garden[data-level="1"]');
    const debris = await page.evaluate(() => {
      // One growing plant drives the gust, and two other beds already have litter.
      Nursery.beds[1].rubbish = 1; Nursery.beds[2].rubbish = 2;
      Object.assign(Nursery.beds[0], {stage: .4799, planted: true, wet: true, light: true, rubbish: 0});
      Nursery.tick(.02, [], () => {});
      return Nursery.beds.map(bed => bed.rubbish);
    });
    assert.deepEqual(debris, [1, 2, 3]);
    await page.locator('#options-button').tap();
    await page.locator('#level').tap();
    await page.waitForSelector('#garden[data-level="2"]');
    await page.reload();
    await page.waitForSelector('#garden[data-level="1"][data-started="true"]');
    assert.deepEqual(await page.evaluate(() => Nursery.beds.map(bed => bed.rubbish)), debris);
    const secondGust = await page.evaluate(() => {
      Object.assign(Nursery.beds[0], {stage: 1});
      Object.assign(Nursery.beds[1], {stage: .3799, planted: true, wet: true, light: true, rubbish: 0});
      Nursery.tick(.02, [], () => {});
      return Nursery.beds.map(bed => bed.rubbish);
    });
    assert.deepEqual(secondGust, [2, 1, 4]);
    await trigger.tap();
    await page.waitForURL(hub);
    await choice('dino').tap();
    await page.waitForURL(hub + 'dino/');
    assert.equal(await page.evaluate(() => DinoWorldData.load().friends.length), 1);
    const bounds = await trigger.boundingBox();
    assert.ok(bounds.width >= 40 && bounds.x >= 0 && bounds.x + bounds.width <= 360);
    const home = page.locator('#home');
    assert.equal(await home.isVisible(), true);
    await home.click();
    for (const width of [320,350,360,361,375,393,711,720,768]) {
      await page.setViewportSize({width,height:740});
      for (const id of ['#home','[data-world-menu]','#modes','.utilities']) {
        const box = await page.locator(id).boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= width, id+' at '+width+'px');
      }
    }
    await trigger.click();
    await page.waitForURL(hub);
    await chooseCrocodileWithController(page);
    await page.waitForURL(hub + 'crocodile/');
    await page.goBack();
    await choice('dino').waitFor();
    assert.equal(page.url(), hub);
    await page.goBack();
    await trigger.waitFor();
    assert.match(await page.title(), /Dino World/);
    const response = await page.goto(origin + '/ciccios-world/Ciccios-Dino-World.html');
    assert.equal(response.status(), 200);
    assert.deepEqual(await response.body(), game);
    await trigger.click();
    await page.waitForURL(hub);
    await page.goto(origin + '/');
    await choice('dino').click();
    await page.waitForURL(origin + '/dino/');
    await trigger.click();
    await page.waitForURL(origin + '/');
    const local = await browser.newContext({ offline: true });
    const offline = await local.newPage();
    const localHome = pathToFileURL(path.join(dist, 'index.html')).href;
    await offline.goto(localHome);
    await offline.locator('a[data-destination=crocodile]').click();
    await offline.waitForFunction(() => window.livingCanvas?.ready());
    await offline.locator('[data-world-menu]').click();
    await offline.waitForURL(localHome);
    await offline.goto(pathToFileURL(path.join(dist,'Ciccios-Dino-World.html')).href);
    await offline.locator('[data-world-menu]').click();
    const dialog = offline.locator('#world-menu');
    assert.equal(await dialog.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(250, 247, 235)');
    assert.equal(await dialog.locator('[data-destination=dino]').getAttribute('aria-current'), 'page');
    assert.equal(await dialog.locator('a[href]').first().evaluate(el => el === document.activeElement), true);
    await offline.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(), false);
    assert.equal(await offline.locator('[data-world-menu]').evaluate(el => el === document.activeElement), true);
    await offline.locator('[data-world-menu]').click();
    await offline.keyboard.press('ArrowDown');
    await offline.keyboard.press('Enter');
    await offline.waitForURL(/Ciccio-and-Ada-Flower-Garden\.html$/);
    await offline.waitForSelector('#garden[data-level="1"][data-started="true"]');
    await offline.locator('[data-world-menu]').click();
    await offline.locator('a[data-destination=crocodile]').click();
    await offline.waitForFunction(() => window.livingCanvas?.ready());
    assert.match(offline.url(), /Ciccios-Crocodile\.html$/);
    await offline.locator('[data-world-menu]').click();
    await offline.locator('a[data-destination=dino]').click();
    assert.match(await offline.title(), /Dino World/);
    await local.close();
    assert.deepEqual(errors, []);
    console.log('World chooser, keyboard, touch, simulated Xbox, saved progress, browser Back and offline links passed.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
