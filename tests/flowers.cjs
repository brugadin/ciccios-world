const assert = require('node:assert/strict');

// Synthetic standard Gamepad API devices, as used by the chooser tests. Keep a gap
// between indices to exercise browsers that retain empty gamepad slots.
function installPads() {
  const makePad = index => ({
    id: 'Xbox Wireless Controller', index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  });
  window.testPads = [makePad(0), null, makePad(2), null];
  Object.defineProperty(navigator, 'getGamepads', {
    value: () => testPads.map(pad => pad?.connected ? pad : null),
  });
}

async function pressPad(page, index, button) {
  await page.evaluate(async ([i, b]) => {
    const key = testPads[i].buttons[b];
    const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    key.pressed = true;
    key.value = 1;
    await tick();
    key.pressed = false;
    key.value = 0;
    await tick();
  }, [index, button]);
}

async function readPlayers(page) {
  return page.locator('#garden').evaluate(canvas => JSON.parse(canvas.dataset.players));
}

async function checkControllers(page) {
  await pressPad(page, 0, 0);
  await page.waitForFunction(() => document.querySelector('#garden').dataset.started === 'true');
  await pressPad(page, 2, 0);
  await page.waitForFunction(() => garden.dataset.players && JSON.parse(garden.dataset.players).every(p => p.role === 'controller'));
  const initial = await readPlayers(page);
  assert.deepEqual(initial.map(p => p.kind), ['bee', 'butterfly']);
  assert.deepEqual(initial.map(p => p.pad), [1, 2]);
  await page.evaluate(() => { testPads[0].axes[0] = 1; testPads[2].axes[1] = -1; });
  await page.waitForFunction(([bee, butterfly]) => {
    const players = JSON.parse(garden.dataset.players);
    return players[0].x > bee.x + 25 && players[1].y < butterfly.y - 25;
  }, initial);
  await page.evaluate(() => { testPads[0].axes[0] = 0; testPads[2].axes[1] = 0; });
  const moved = await readPlayers(page);
  assert.ok(Math.abs(moved[0].y - initial[0].y) < 10, 'first pad steers only the bee');
  assert.ok(Math.abs(moved[1].x - initial[1].x) < 10, 'second pad steers only the butterfly');

  await pressPad(page, 2, 9); // Menu on either controller pauses both.
  await page.waitForFunction(() => garden.dataset.paused === 'true');
  await pressPad(page, 2, 9);
  await page.waitForFunction(() => garden.dataset.paused === 'false');
  await page.evaluate(() => { testPads[0].connected = false; });
  await page.waitForFunction(() => JSON.parse(garden.dataset.players)[0].role === 'helper');
  assert.equal((await readPlayers(page))[1].pad, 2);
  await page.evaluate(() => { testPads[0].connected = true; });
  await pressPad(page, 0, 0);
  await page.waitForFunction(() => JSON.parse(garden.dataset.players)[0].role === 'controller');
  assert.deepEqual((await readPlayers(page)).map(p => p.pad), [1, 2]);

  await page.evaluate(()=>{testPads[2].axes[0]=1;});
  await page.waitForFunction(()=>JSON.parse(garden.dataset.views).length===2,null,{timeout:15000});
  await page.evaluate(()=>{testPads[2].axes[0]=0;});
  const framed=await page.evaluate(()=>{
    const views=JSON.parse(garden.dataset.views), players=JSON.parse(garden.dataset.players);
    return views.every(v=>players[v.seat].x>=v.origin && players[v.seat].x<=v.origin+v.width);
  });
  assert.ok(framed,'each child stays visible while playing in different places');
  await page.evaluate(()=>{testPads[2].axes[0]=-1;});
  await page.waitForFunction(()=>JSON.parse(garden.dataset.views).length===1,null,{timeout:10000});
  await page.evaluate(()=>{testPads[2].axes[0]=0;});
}

async function tapGarden(page, x, y) {
  const rect = await page.locator('#garden').boundingBox();
  const scale = Math.min(rect.width / 1000, rect.height / 620);
  await page.touchscreen.tap(
    rect.x + rect.width / 2 + (x - 500) * scale,
    rect.y + rect.height / 2 + (y - 310) * scale,
  );
}

async function checkFlowerGarden(browser, url) {
  require('./nursery.cjs').checkNursery();
  const context = await browser.newContext({ locale: 'en-GB', hasTouch: true });
  await context.addInitScript(() => {
    window.spoken=[];
    window.addEventListener('garden:speaking',e=>window.spoken.push(e.detail));
    window.addEventListener('garden:hud', e => { window.gardenHud = e.detail; });
  });
  const errors = [];
  context.on('page', page => page.on('pageerror', err => errors.push(err.message)));
  try {
    const pads = await context.newPage();
    await pads.addInitScript(installPads);
    await pads.goto(url);
    await checkControllers(pads);
    await pressPad(pads,0,5);
    await pads.waitForFunction(()=>garden.dataset.level==='2');
    await pressPad(pads,2,2);
    await pressPad(pads,0,5);
    await pads.waitForFunction(()=>garden.dataset.level==='1');
    await pads.close();

    const solo = await context.newPage();
    await solo.goto(url);
    // Each language actually decodes and plays its embedded audio in a fresh browser.
    for(const lang of ['en','pl','es','nl']) {
      await solo.locator('#language').selectOption(lang);
      await solo.locator('#listen').tap();
      await solo.waitForFunction(lang=>spoken.some(e=>e.language===lang && e.key==='ready'),lang);
    }
    await solo.reload();
    assert.equal(await solo.locator('html').getAttribute('lang'),'nl');
    await solo.locator('#language').selectOption('en');
    await solo.locator('#start').tap();
    const buds = [[290, 335], [595, 320], [800, 395]];
    for (const [i, bud] of buds.entries()) {
      await tapGarden(solo, ...bud);
      await solo.waitForFunction(count => Number(garden.dataset.bloomed) === count, i + 1, { timeout: 15000 });
    }
    assert.equal(await solo.evaluate(() => gardenHud.giant), true);
    assert.ok((await readPlayers(solo)).some(p => p.role === 'helper'), 'solo helper pollinates alongside the player');
    await tapGarden(solo, 515, 190);
    await solo.waitForFunction(() => garden.dataset.together === 'true', null, { timeout: 10000 });
    await solo.locator('#trail').tap();
    await solo.waitForFunction(() => gardenHud.phase === 'preview');
    const sequence = await solo.evaluate(() => [...gardenHud.trail]);
    assert.ok(sequence.length >= 3, 'trail has multiple steps');
    await solo.waitForFunction(() => gardenHud.phase === 'seek', null, { timeout: 15000 });
    const heard=await solo.evaluate(()=>spoken.filter(s=>['circle','diamond','star'].includes(s.key)).map(s=>s.key));
    assert.deepEqual(heard.slice(-sequence.length),sequence,'shape recordings play in the puzzle order');
    const stations = { circle: [250, 425], diamond: [505, 480], star: [680, 535] };
    const wrong = Object.keys(stations).find(shape => shape !== sequence[0]);
    await tapGarden(solo, ...stations[wrong]);
    await solo.waitForFunction(() => gardenHud.phase === 'preview' && gardenHud.giant);
    await solo.waitForFunction(() => gardenHud.phase === 'seek');
    for (const [i, symbol] of sequence.entries()) {
      assert.ok(stations[symbol], 'all trail markers are recognizable');
      const [x, y] = stations[symbol];
      await tapGarden(solo, x, y);
      await solo.waitForFunction(step => gardenHud.trailStep >= step || gardenHud.secret, i + 1, { timeout: 15000 });
    }
    await solo.waitForFunction(() => gardenHud.secret && gardenHud.giant);
    await solo.reload();
    await solo.waitForFunction(() => gardenHud?.giant && gardenHud?.secret);

    await solo.locator('#start').click();
    const before = await readPlayers(solo);
    await solo.keyboard.down('ArrowLeft');
    try {
      await solo.waitForFunction(initial => JSON.parse(garden.dataset.players).some((p, i) =>
        p.role === 'keyboard' && p.x < initial[i].x - 20), before);
    } finally { await solo.keyboard.up('ArrowLeft'); }
    // Use the ordinary on-screen travel arrows and world-space landings.
    for(const [x,y,index] of [[1270,385,0],[1585,454,1],[2180,360,2],[2490,425,3]]) {
      let view=await solo.evaluate(()=>JSON.parse(garden.dataset.views)[0]);
      if(index===0 || index===2) {
        await tapGarden(solo,974,310);
        await solo.waitForFunction(x=>Math.abs(JSON.parse(garden.dataset.players)[0].x-x)<4,x,{timeout:15000});
      }
      // World-space destinations are translated through the currently panned camera.
      view=await solo.evaluate(()=>JSON.parse(garden.dataset.views)[0]);
      if(x>view.origin+view.width-35) {
        await solo.keyboard.down('ArrowRight');
        await solo.waitForFunction(x=>JSON.parse(garden.dataset.players)[0].x>=x-80,x,{timeout:6000});
        await solo.keyboard.up('ArrowRight');
        view=await solo.evaluate(()=>JSON.parse(garden.dataset.views)[0]);
      }
      await tapGarden(solo,x-view.origin,y);
      await solo.waitForFunction(i=>gardenHud.wild[i],index,{timeout:12000});
      const colors=await solo.evaluate(()=>{
        const sample=document.createElement('canvas'); sample.width=32;sample.height=16;
        const ctx=sample.getContext('2d');
        ctx.drawImage(garden,garden.width*.38,garden.height*.12,garden.width*.55,garden.height*.57,0,0,32,16);
        const data=ctx.getImageData(0,0,32,16).data, palette=new Set();
        for(let i=0;i<data.length;i+=4)palette.add((data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4));
        return palette.size;
      });
      assert.ok(colors>40,'the painted landscape fills the newly visited area');
    }
    await solo.reload();
    await solo.waitForFunction(()=>gardenHud?.wild.every(Boolean));
    assert.deepEqual(errors, []);
    console.log('Flower Garden passed two independent Xbox inputs, rejoin, touch, keyboard, solo play, flower progression and the hidden orchid, four recorded languages, split cameras and the two new gardens.');
  } finally { await context.close(); }
}

module.exports = { checkFlowerGarden };
