const {chromium} = require('playwright-core');
const {instrumentation, file} = require('./qa.cjs');
const assert = require('node:assert/strict');

async function main() {
  const browser = await chromium.launch({channel:process.env.DINO_BROWSER || 'chrome', headless:true});
  try {
    const page = await browser.newPage({locale:'es-DO', viewport:{width:1376,height:976}, hasTouch:true, offline:true});
    await page.addInitScript(instrumentation);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const tap = s => page.locator(s).tap(), wait = ms => page.waitForTimeout(ms);
    const data = async () => {await wait(270); return page.evaluate(()=>DinoWorldData.load());};
    const load = () => page.waitForFunction(()=>window.qa?.actors?.length>0);
    async function marker(index) {
      return page.evaluate(i=>{
        const r=qa.r, rect=scene.getBoundingClientRect();
        for(const b of r.trackChunks.flatMap(c=>c.boxes)) {
          if(b.course!=='starter'||b.marker!==i)continue;
          const [u,v]=r.project([b.x,b.y,b.z]);
          const x=Math.round(rect.x+u*rect.width),y=Math.round(rect.y+v*rect.height);
          if(document.elementFromPoint(x,y)!==scene)continue;
          const hit=r.pickWorld(r.ray((x-rect.x)/rect.width,(y-rect.y)/rect.height),null,true);
          if(hit?.box.course==='starter'&&hit.box.marker===i)return [x,y];
        }
        throw Error('Starter marker outside touch view: '+i);
      },index);
    }
    async function surface(wx,wz,kind) {
      return page.evaluate(([wx,wz,kind])=>{
        const r=qa.r,rect=scene.getBoundingClientRect();
        for(let d=0;d<=4;d++)for(let dx=-d;dx<=d;dx++)for(let dz=-d;dz<=d;dz++){
          if(Math.max(Math.abs(dx),Math.abs(dz))!==d)continue;
          const [u,v]=r.project([wx+dx,.045,wz+dz]);
          const x=Math.round(rect.x+u*rect.width),y=Math.round(rect.y+v*rect.height);
          if(document.elementFromPoint(x,y)!==scene)continue;
          const hit=r.pickWorld(r.ray((x-rect.x)/rect.width,(y-rect.y)/rect.height),null,true);
          if(!hit||hit.normal[1]!==1||hit.box.marker!==undefined||hit.box.isProp)continue;
          if(kind==='road'&&hit.box.group!=='raceRoad')continue;
          return {screen:[x,y],world:[Math.round(hit.point[0]),Math.round(hit.point[2])]};
        }
        throw Error('No '+kind+' near '+wx+','+wz+' from '+qa.cam.target.join(','));
      },[wx,wz,kind]);
    }
    await page.goto(file);await load();
    assert.equal(await page.locator('#modes [aria-pressed=true]').getAttribute('data-mode'),'paint');
    await tap('button[data-mode=build]');await tap('#meadow');await wait(250);
    assert.deepEqual(await page.evaluate(()=>[qa.cam.target[0],qa.cam.target[2]]),[128,117]);
    await tap('button[data-mode=race]');await wait(130);
    const start = await page.evaluate(()=>qa.actors[0].pos.slice());await wait(250);
    assert.deepEqual(await page.evaluate(()=>qa.actors[0].pos),start);
    assert.equal(await page.locator('#modes [aria-pressed=true]').getAttribute('data-mode'),'race');
    assert.match(await page.locator('#action').innerText(),/correr/i);
    const original = (await data()).courses.starter;
    await tap('#erase-piece');
    assert.equal(await page.locator('[data-tool=remove]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('[data-piece]').count(),15);
    // Use a card to visit a flag, then remove the actual 3D pennant by touch.
    await tap('[data-tool=flag]');await tap('[data-piece="1"]');await tap('[data-tool=remove]');await wait(180);
    await page.touchscreen.tap(...await marker(1));
    assert.deepEqual((await data()).courses.starter.flags,original.flags.slice(1));
    await tap('#undo');assert.deepEqual((await data()).courses.starter,original);
    await tap('#redo');assert.equal((await data()).courses.starter.flags.length,13);
    await tap('#undo');await tap('[data-piece="0"]');
    let course = (await data()).courses.starter;
    assert.equal(course.start,null);assert.deepEqual(course.flags,original.flags);
    assert(await page.locator('#action').isDisabled());
    assert(await page.evaluate(()=>!qa.r.trackChunks.some(ch=>ch.boxes.some(b=>b.group==='raceRoad'))));
    await tap('#undo');assert.deepEqual((await data()).courses.starter,original);
    // Removing a road square leaves a visible hole and survives a file reopen.
    await tap('[data-tool=flag]');await tap('[data-piece="0"]');await tap('[data-tool=remove]');await wait(150);
    const tile=await surface(original.start[0]+7,original.start[1],'road');
    await page.touchscreen.tap(...tile.screen);
    assert((await data()).courses.starter.cuts.includes(tile.world.join(',')));
    await page.reload();await load();await tap('button[data-mode=race]');await wait(250);
    assert((await data()).courses.starter.cuts.includes(tile.world.join(',')));
    assert(await page.evaluate(([x,z])=>!qa.r.trackChunks.some(ch=>ch.boxes.some(b=>b.group==='raceRoad'&&b.z===z&&Math.abs(x-b.x)<b.w/2)),tile.world));
    // Build's ordinary eraser can remove the default arch too.
    await tap('button[data-mode=build]');await tap('[data-tool=remove]');await wait(200);
    await page.touchscreen.tap(...await marker(0));
    assert.equal((await data()).courses.starter.start,null);
    await tap('#undo');assert.deepEqual((await data()).courses.starter.start,original.start);
    await tap('button[data-mode=race]');await tap('#erase-piece');await tap('[data-shelf=clearTrack]');
    assert.equal((await data()).courses.starter,undefined);
    await tap('#undo');assert((await data()).courses.starter);await tap('#redo');
    assert.equal((await data()).courses.starter,undefined);
    await page.reload();await load();await tap('button[data-mode=race]');
    assert.equal(await page.locator('[data-piece]').count(),0);assert(await page.locator('#action').isDisabled());
    await tap('[data-shelf=restoreTrack]');assert.deepEqual((await data()).courses.starter,original);
    console.log('PASS Direct Race tab, level build meadow, default 3D flag/arch/road deletion, undo, redo, whole-track deletion, persistence and restore');

    // A child can place flags across several stream chunks via actual gestures.
    await tap('[data-shelf=newTrack]');await wait(150);
    const center=await page.evaluate(()=>[qa.cam.target[0],qa.cam.target[2]]);
    const arch=await surface(center[0],center[1],'ground');await page.touchscreen.tap(...arch.screen);await wait(150);
    async function extend(distance, zOffset) {
      const [x,z]=await page.evaluate(()=>[qa.cam.target[0],qa.cam.target[2]]);
      const area=await page.locator('#scene').boundingBox();
      await page.mouse.move(area.x+area.width*.55,area.y+area.height*.5);await page.mouse.wheel(0,1400);
      await wait(650);const target=await surface(x+distance,z+zOffset,'ground');
      await page.touchscreen.tap(...target.screen);await wait(250);
    }
    await extend(55,0);await tap('[data-piece="1"]');await wait(180);await extend(55,7);
    await tap('[data-piece="2"]');await wait(220);await extend(31,20);
    const custom=await data(),id=custom.lastCourse,c=custom.courses[id];
    assert.equal(c.flags.length,3);assert(Math.hypot(c.flags[2][0]-c.start[0],c.flags[2][1]-c.start[1])>128);
    await tap('[data-piece="3"]');await wait(250);
    assert(await page.evaluate(({id,c})=>qa.r.trackChunks.some(ch=>ch.boxes.some(b=>b.course===id&&b.group==='raceRoad'&&Math.abs(b.x-c.flags[2][0])<10)),{id,c}));
    await page.reload();await load();await tap('button[data-mode=race]');await wait(200);
    assert.deepEqual((await data()).courses[id],c);await tap('[data-shelf=myTrack]');await tap('[data-course="'+id+'"]');
    assert.equal((await data()).lastCourse,id);
    console.log('PASS Built and reopened a custom circuit extending more than 128 blocks, including road beyond the start chunk');

    await page.setViewportSize({width:390,height:844});await wait(250);
    await tap('[data-shelf=starter]');await tap('#erase-piece');await wait(300);
    const view=await page.evaluate(()=>{const s=DinoWorldData.load(),points=DinoRace.nodesOf(s.courses.starter);
      return points.map(([x,z])=>qa.r.project([x,0,z]));});
    assert(view.every(([u,v])=>u>.005&&u<.995&&v>.005&&v<.995),'entire oval fits the portrait overview');
    assert(await page.locator('#modes button[data-mode=race]').isVisible());
    assert(await page.locator('#modes button[data-mode=explore]').isVisible());
    await tap('[data-piece="14"]');assert.equal((await data()).courses.starter.flags.length,13);
    console.log('PASS Portrait course overview and touch removal of the last default flag');
    async function replaceOval() {
      await tap('[data-shelf=clearTrack]');await tap('[data-shelf=restoreTrack]');
      await tap('[data-shelf=starter]');await tap('#erase-piece');await wait(200);
    }
    await replaceOval();
    const resources=await page.evaluate(()=>({...qa.counts}));
    for(let i=0;i<6;i++)await replaceOval();
    assert.deepEqual(await page.evaluate(()=>({...qa.counts})),resources);
    assert.deepEqual(errors,[]);console.log('PASS Stable live GPU resources after repeatedly deleting, rebuilding and reopening the starter oval');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
