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

// Aim within the current view, including the narrower portrait crop.
async function tapPoint(page, x, z) {
  const point = await page.evaluate(({x, z}) => {
    const view = document.querySelector('#view').getBoundingClientRect();
    const camera = livingCanvas.getMetrics().camera;
    const u = (x - camera.left) / camera.width;
    if (u <= 0 || u >= 1) throw Error('Tap destination is off screen: ' + x);
    return {x: view.left + u * view.width, y: view.top + (.5 + z * .55 / 9) * view.height};
  }, {x, z});
  await page.touchscreen.tap(point.x, point.y);
}

async function crossBeach(page, touch, east) {
  const reached = east ? () => livingCanvas.getPhysics().croc.x > 18.6 :
    () => livingCanvas.getPhysics().croc.x < 6.35;
  if (!touch) return holdUntil(page, east ? 'ArrowRight' : 'ArrowLeft', reached);
  const stick = await page.locator('#joystick').boundingBox();
  assert.ok(stick, 'touch joystick is visible');
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{
      x: stick.x + stick.width * (east ? .86 : .14), y: stick.y + stick.height * .5
    }]});
    await wait(page, reached);
  } finally {
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await cdp.detach();
  }
}

async function restOnLand(page) {
  await wait(page, () => {
    const a = livingCanvas.getAnimation();
    return a.ground > .8 && a.walkEffort < .12;
  });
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
    await restOnLand(page);
    const after = await page.evaluate(() => livingCanvas.getGame().shoreAnimals);
    assert.ok(after.some((a, i) => Math.hypot(a.x - initial.shoreAnimals[i].x,
      a.z - initial.shoreAnimals[i].z) > .04), 'shore visitors move during play');
    if (screenshots) await page.screenshot({path: path.join(screenshots, name + '-shore.png')});
    if (touch) {
      await page.setViewportSize({width: 393, height: 852});
      await wait(page, () => {
        const view = document.querySelector('#view').getBoundingClientRect();
        const camera = livingCanvas.getMetrics().camera;
        const a = livingCanvas.getAnimation();
        return a.ground > .8 && view.height > view.width && camera.width < 10 &&
          a.x > camera.left && a.x < camera.right;
      });
    }
    const near = await page.evaluate(() => livingCanvas.getMetrics().camera);
    const journey = crossBeach(page, touch, true);
    if (screenshots) {
      await Promise.all([journey, wait(page, () => livingCanvas.getPhysics().croc.x > 10)
        .then(() => page.screenshot({path: path.join(screenshots, name + '-cove.png')}))]);
    } else await journey;
    await restOnLand(page);
    const far = await page.evaluate(() => ({
      camera: livingCanvas.getMetrics().camera,
      croc: livingCanvas.getPhysics().croc,
      visitors: livingCanvas.getGame().shoreAnimals,
    }));
    assert.ok(far.camera.centerX > near.centerX + 7, 'the camera follows onto the eastern beach');
    assert.ok(far.croc.x > far.camera.left + 1 && far.croc.x < far.camera.right - 1,
      'the crocodile remains fully framed');
    assert.ok(far.visitors.some(f => f.x > 12 && f.x > far.camera.left && f.x < far.camera.right),
      'visitors inhabit the visible eastern shore');
    const lagoonRockInView = await page.locator('#prop-cues [data-prop="rock-0"]').evaluate(el => {
      const sign = el.getBoundingClientRect(), view = document.querySelector('#view').getBoundingClientRect();
      return sign.width > 0 && sign.right > view.left && sign.left < view.right;
    });
    assert.equal(lagoonRockInView, false, 'the gate-rock sign stays behind in the lagoon');
    if (screenshots) await page.screenshot({path: path.join(screenshots, name + '-east.png')});
    if (touch) {
      // Tap a distinct spot after panning. A hit test that still uses the
      // original camera would turn the crocodile back toward the lagoon.
      const target = {x: far.croc.x - 1.6, z: far.croc.z + 1.25};
      await tapPoint(page, target.x, target.z);
      await wait(page, ({x, z}) => {
        const body = livingCanvas.getPhysics().croc;
        return Math.hypot(body.x - x, body.z - z) < .48;
      }, target);
      await restOnLand(page);
    }
    const pause = page.locator('#pause');
    if (touch) await pause.tap(); else await pause.click();
    await wait(page, () => livingCanvas.getMetrics().mode === 'pause');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('crocodile-world.adventure.v1')).croc);
    assert.ok(saved.x > 15, 'paused adventure saves its eastern position');
    await page.reload();
    await wait(page, () => window.livingCanvas?.ready());
    if (touch) await start.tap(); else await start.click();
    await wait(page, ({x, z}) => {
      const a = livingCanvas.getAnimation(), camera = livingCanvas.getMetrics().camera;
      return a.ground > .8 && Math.hypot(a.x - x, a.z - z) < .25 && x > camera.left && x < camera.right;
    }, saved);
    await crossBeach(page, touch, false);
    await restOnLand(page);
    await wait(page, farX => livingCanvas.getMetrics().camera.centerX < farX - 6, far.camera.centerX);
    if (touch) await tapPoint(page, 5.9, .65);
    else await page.keyboard.down('ArrowDown');
    try { await wait(page, () => livingCanvas.getAnimation().ground < .05); }
    finally { if (!touch) await page.keyboard.up('ArrowDown'); }
    assert.equal(await backend(), touch ? 'Canvas 2D' : 'WebGL 2');
    assert.deepEqual(errors, []);
    console.log(name + ' walked to the far beach, panned, resumed at its saved position and returned to the lagoon.');
  } catch (e) {
    const status = await page.evaluate(() => window.livingCanvas && ({
      backend: livingCanvas.getMetrics().backend, camera: livingCanvas.getMetrics().camera, body: livingCanvas.getPhysics().croc,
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
  try {
    for(const touch of [false,true]){
      await scenario(browser,touch);
      await pushOnBeach(browser,touch);
    }
  }
  finally { await browser.close(); }
}

async function pushOnBeach(browser,touch){
  const context=await browser.newContext({locale:'en-GB',hasTouch:touch,isMobile:touch,offline:true,
    viewport:touch?{width:393,height:852}:{width:1280,height:720}});
  try{
    const page=await context.newPage(),id=touch?'palm-trunk':'cove-coconut';
    await page.addInitScript(({touch,earned})=>{
      if(touch){
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args);};
      }
      const key='crocodile-world.adventure.v1';
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(touch?
        {...earned,croc:{x:15.10,z:-1.95,yaw:Math.PI/2}}:
        {version:1,xp:0,eaten:0,croc:{x:7.85,z:-2.06,yaw:0}}));
    },{touch,earned});
    const start=page.locator('[data-act=start]'),activate=el=>touch?el.tap():el.click();
    await page.goto(pathToFileURL(file).href);
    await wait(page,()=>window.livingCanvas?.ready());
    await activate(start);
    await wait(page,()=>livingCanvas.getMetrics().mode==='play');
    const marker=page.locator('[data-prop="'+id+'"]');
    assert.equal(await marker.getAttribute('data-cue'),'push');
    const trunk=page.locator('[data-prop="palm-trunk"]');
    assert.equal(await trunk.getAttribute('data-cue'),touch?'push':'grow');
    assert.equal(await page.locator('[data-prop="shell-rock"]').getAttribute('data-cue'),'fixed');
    const before=await page.evaluate(id=>livingCanvas.getPhysics().beachProps.find(b=>b.id===id),id);
    if(touch)await tapPoint(page,before.x,before.z+1.50);
    else await page.keyboard.down('ArrowRight');
    try{
      await wait(page,({id,x,z})=>{
        const b=livingCanvas.getPhysics().beachProps.find(p=>p.id===id);
        return Math.hypot(b.x-x,b.z-z)>.48;
      },before);
    }finally{if(!touch)await page.keyboard.up('ArrowRight');}
    await activate(page.locator('#pause'));
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('crocodile-world.adventure.v1')).beachProps[id],id);
    await page.reload();await wait(page,()=>window.livingCanvas?.ready());
    await activate(start);
    await wait(page,({id,saved})=>{
      const b=livingCanvas.getPhysics().beachProps.find(p=>p.id===id);
      return Math.hypot(b.x-saved.x,b.z-saved.z)<.06;
    },{id,saved});
    console.log(id+' pushed with '+(touch?'portrait touch':'keyboard')+' and restored from the saved game.');
  }finally{await context.close();}
}
main().catch(e => { console.error(e); process.exitCode = 1; });
