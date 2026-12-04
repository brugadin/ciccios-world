'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.LIVING_CANVAS_PLAYWRIGHT || 'playwright-core');
const earned = require('./results/earned-save.json');

const file = path.resolve(process.argv[2] || path.join(__dirname, '../../dist/crocodile/index.html'));
const screenshots = process.argv[3];
const wait = (page, predicate, arg) => page.waitForFunction(predicate, arg, { timeout: 30000 });

async function holdUntil(page, key, predicate) {
  await page.keyboard.down(key);
  try { await wait(page, predicate); }
  finally { await page.keyboard.up(key); }
}

// Use the visible film and its fixed camera to tap the same spot a player sees.
async function tapPoint(page, x, z) {
  const film = await page.locator('#film').boundingBox();
  await page.touchscreen.tap(film.x + (.5 + x / 16) * film.width,
    film.y + (.5 + z * .55 / 9) * film.height);
}

async function checkProps(page, heavyCue) {
  for (const [prop, expected] of [['light-log', 'push'], ['heavy-log', heavyCue], ['rock-0', 'fixed']]) {
    const marker = page.locator('#prop-cues [data-prop="' + prop + '"]');
    assert.equal(await marker.getAttribute('data-cue'), expected, prop);
    assert.ok(await marker.isVisible(), prop + ' cue is visible during play');
  }
}

async function scenario(browser, touch) {
  const name = touch ? 'touch-canvas' : 'keyboard-webgl';
  const context = await browser.newContext({
    locale: 'en-GB', viewport: touch ? {width: 915, height: 412} : {width: 1280, height: 720},
    hasTouch: touch, isMobile: touch, offline: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (touch) await page.addInitScript(saved => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
    const key = 'crocodile-world.adventure.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(saved));
  }, earned);
  try {
    await page.goto(pathToFileURL(file).href);
    await wait(page, () => window.livingCanvas?.ready());
    const backend = () => page.evaluate(() => livingCanvas.getMetrics().backend);
    assert.equal(await backend(), touch ? 'Canvas 2D' : 'WebGL 2');
    const start = page.locator('[data-act=start]');
    if (touch) await start.tap(); else await start.click();
    await wait(page, () => livingCanvas.getMetrics().mode === 'play');
    const initial = await page.evaluate(() => livingCanvas.getGame());
    assert.equal(initial.stage, touch ? 3 : 0);
    if (touch) {
      assert.equal(initial.xp, earned.xp);
      assert.equal(initial.crowned, earned.crowned);
      assert.deepEqual(initial.discovered.slice().sort(), earned.discovered.slice().sort());
    }
    assert.ok(await page.evaluate(() => livingCanvas.getAnimation().ground < .05));
    await checkProps(page, touch ? 'push' : 'grow');
    const kinds = initial.shoreAnimals.map(a => a.kind);
    for (const kind of ['sandpiper', 'tortoise', 'capybara']) assert.ok(kinds.includes(kind), kind);
    const size = kind => initial.shoreAnimals.find(a => a.kind === kind).size;
    assert.ok(size('sandpiper') < size('capybara'), 'small birds and large mammals have different sizes');
    assert.ok(initial.animals.some(f => f.kind === 'sandcrab' && f.edible), 'new crabs participate in the hunt');

    // Sample the rendered pose across the crossing. A state flag alone cannot
    // establish that the feet move: inspect all four feet during a real stride.
    await page.evaluate(() => {
      window.strides = [];
      function record() {
        const a = livingCanvas.getAnimation();
        if (a.ground > .8 && a.walkEffort > .2 && strides.length < 120) {
          strides.push({phase: a.walkPhase, feet: Array.from(a.paddles)});
        }
        if (strides.length < 120) requestAnimationFrame(record);
      }
      requestAnimationFrame(record);
    });
    if (touch) {
      await tapPoint(page, 1, -2.55);
      await wait(page, () => livingCanvas.getPhysics().croc.z < -1.45);
      await tapPoint(page, 4.95, -3.72);
      await wait(page, () => livingCanvas.getAnimation().ground > .85);
    } else {
      await holdUntil(page, 'ArrowRight', () => livingCanvas.getPhysics().croc.x > .65);
      await holdUntil(page, 'ArrowUp', () => livingCanvas.getPhysics().croc.z < -1.85);
      await holdUntil(page, 'ArrowRight', () => livingCanvas.getAnimation().ground > .85
        && window.strides.length > 1 && strides.at(-1).phase - strides[0].phase > 4);
    }
    await wait(page, () => window.strides.length > 1 && strides.at(-1).phase - strides[0].phase > 4);
    const samples = await page.evaluate(() => window.strides);
    for (let foot = 0; foot < 4; foot++) {
      const ys = samples.map(s => s.feet[foot * 3 + 1]);
      assert.ok(Math.max(...ys) - Math.min(...ys) > .003, 'leg ' + foot + ' rises and falls on land');
    }
    await wait(page, () => {
      const a = livingCanvas.getAnimation();
      return a.ground > .8 && a.walkEffort < .12;
    });
    const after = await page.evaluate(() => livingCanvas.getGame().shoreAnimals);
    assert.ok(after.some((a, i) => Math.hypot(a.x - initial.shoreAnimals[i].x,
      a.z - initial.shoreAnimals[i].z) > .04), 'shore visitors move during play');
    if (screenshots) await page.screenshot({path: path.join(screenshots, name + '-shore.png')});
    if (touch) {
      await page.setViewportSize({width: 393, height: 852});
      await wait(page, () => {
        const view = document.querySelector('#view').getBoundingClientRect();
        const film = document.querySelector('#film').getBoundingClientRect();
        const a = livingCanvas.getAnimation();
        const centre = film.left + film.width * (.5 + a.x / 16);
        return a.ground > .8 && film.width > view.width && centre > view.left && centre < view.right;
      });
      if (screenshots) await page.screenshot({path: path.join(screenshots, 'portrait-shore.png')});
      await page.setViewportSize({width: 915, height: 412});
    }
    const pause = page.locator('#pause');
    if (touch) await pause.tap(); else await pause.click();
    await wait(page, () => livingCanvas.getMetrics().mode === 'pause');
    await page.reload();
    await wait(page, () => window.livingCanvas?.ready());
    if (touch) await start.tap(); else await start.click();
    await wait(page, () => livingCanvas.getAnimation().ground > .8);
    if (touch) await tapPoint(page, 5.7, .55);
    else await page.keyboard.down('ArrowDown');
    try { await wait(page, () => livingCanvas.getAnimation().ground < .05); }
    finally { if (!touch) await page.keyboard.up('ArrowDown'); }
    assert.equal(await backend(), touch ? 'Canvas 2D' : 'WebGL 2');
    assert.deepEqual(errors, []);
    console.log(name + ' crossed the shore, walked, rested, resumed on land and swam back.');
  } catch (e) {
    const status = await page.evaluate(() => window.livingCanvas && ({
      backend: livingCanvas.getMetrics().backend, body: livingCanvas.getPhysics().croc,
      animation: livingCanvas.getAnimation(), samples: window.strides?.length,
    })).catch(() => null);
    console.error(name, status, errors);
    throw e;
  } finally { await context.close(); }
}

async function main() {
  if (screenshots) await fs.mkdir(screenshots, {recursive: true});
  const browser = await chromium.launch({channel: 'chrome', executablePath: process.env.LIVING_CANVAS_BROWSER,
    args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--disable-breakpad', '--disable-crash-reporter']});
  try { await scenario(browser, false); await scenario(browser, true); }
  finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
