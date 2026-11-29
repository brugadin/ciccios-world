const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

async function main() {
  const dist = path.join(__dirname, '../dist');
  const croc = await readFile(path.join(dist, 'index.html'));
  const game = await readFile(path.join(dist, 'dino/index.html'));
  const download = await readFile(path.join(dist, 'Ciccios-Dino-World.html'));
  assert.deepEqual(download, game);
  for (const file of ['crocodile/index.html','Ciccios-Crocodile.html']) {
    assert.deepEqual(await readFile(path.join(dist, file)), croc);
  }
  const routes = new Map([
    ['/ciccios-world/', croc],
    ['/ciccios-world/crocodile/', croc],
    ['/ciccios-world/dino/', game],
    ['/ciccios-world/Ciccios-Crocodile.html', croc],
    ['/ciccios-world/Ciccios-Dino-World.html', download],
  ]);
  const server = http.createServer((req, res) => {
    const body = routes.get(req.url);
    res.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ locale: 'nl-BE' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const origin = 'http://127.0.0.1:' + server.address().port;
    await page.goto(origin + '/ciccios-world/');
    const trigger = page.locator('[data-world-menu]');
    const dialog = page.locator('#world-menu');
    const choice = world => dialog.locator('[data-destination="'+world+'"]');
    const visit = async world => {
      await trigger.click();
      assert.equal(await dialog.isVisible(), true);
      assert.equal(await dialog.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(250, 247, 235)');
      await choice(world).click();
      await page.waitForURL(origin + '/ciccios-world/' + world + '/');
    };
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
    await trigger.click();
    assert.equal(await choice('crocodile').getAttribute('aria-current'), 'page');
    assert.equal(await choice('dino').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(), false);
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
    await visit('dino');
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
    await visit('crocodile');
    await page.goBack();
    await trigger.waitFor();
    assert.match(await page.title(), /Dino World/);
    const response = await page.goto(origin + '/ciccios-world/Ciccios-Dino-World.html');
    assert.equal(response.status(), 200);
    assert.deepEqual(await response.body(), game);
    const local = await browser.newContext({ offline: true });
    const offline = await local.newPage();
    await offline.goto(pathToFileURL(path.join(dist,'Ciccios-Dino-World.html')).href);
    await offline.locator('[data-world-menu]').click();
    await offline.locator('a[data-destination=crocodile]').click();
    await offline.waitForFunction(() => window.livingCanvas?.ready());
    assert.match(offline.url(), /Ciccios-Crocodile\.html$/);
    await offline.locator('[data-world-menu]').click();
    await offline.locator('a[data-destination=dino]').click();
    assert.match(await offline.title(), /Dino World/);
    await local.close();
    assert.deepEqual(errors, []);
    console.log('Both menus, bidirectional travel, saved crocodile and dinosaur, mobile layout, browser Back and offline links passed.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
