const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function main() {
  const dist = path.join(__dirname, '../dist');
  const game = await readFile(path.join(dist, 'index.html'));
  const download = await readFile(path.join(dist, 'Ciccios-Dino-World.html'));
  assert.deepEqual(download, game);
  const routes = new Map([
    ['/ciccios-world/', game],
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
    const response = await page.request.get(origin + '/ciccios-world/Ciccios-Dino-World.html');
    assert.equal(response.status(), 200);
    assert.deepEqual(await response.body(), game);
    assert.deepEqual(errors, []);
    console.log('Pages entry, browser language, graphics defaults, saved preferences, album and offline copy passed.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
