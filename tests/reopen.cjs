const {chromium}=require('playwright-core');
const {instrumentation,file}=require('./qa.cjs');
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
  const dir=fs.mkdtempSync(path.resolve('work/test-profile-'));
  const open=async()=>{let ctx=await chromium.launchPersistentContext(dir,{channel:'chrome',headless:true,offline:true,viewport:{width:1280,height:800},hasTouch:true});
    await ctx.addInitScript(instrumentation);let p=ctx.pages()[0]||await ctx.newPage();await p.goto(file);await p.waitForFunction(()=>qa.actors?.length);return [ctx,p];};
  let [ctx,p]=await open();
  try{
    await p.locator('[data-species=stego]').click();await p.locator('[data-colour="6"]').click();
    const spot=await p.evaluate(()=>{const r=qa.r,b=scene.getBoundingClientRect(),n=r.project([0,2,0]);return [b.x+b.width*n[0],b.y+b.height*n[1]];});
    await p.mouse.click(...spot);await p.locator('#action').click();await p.waitForTimeout(350);
    const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('ciccio.dino.world.v1')));
    assert(Object.keys(before.drafts.stego).length>0);assert.equal(before.friends.length,1);await ctx.close();
    [ctx,p]=await open();let after=await p.evaluate(()=>JSON.parse(localStorage.getItem('ciccio.dino.world.v1')));assert.deepEqual(before,after);
    await p.locator('#album').click();assert.equal(await p.locator('.gallery button').count(),1);await p.locator('.gallery button').click();
    const w0=await p.evaluate(()=>qa.cam.h),cdp=await ctx.newCDPSession(p);const [x,y]=spot;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1},{x:x+50,y,id:2}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-35,y,id:1},{x:x+80,y:y+35,id:2}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(450);
    assert((await p.evaluate(()=>qa.cam.h))<w0*.9);
    after=await p.evaluate(()=>JSON.parse(localStorage.getItem('ciccio.dino.world.v1')));assert.deepEqual(after.drafts.stego,before.drafts.stego);
    console.log('Offline browser close/reopen restored exact art and saved friend. Two-finger pinch zoom preserved the paint.');
    await p.locator('#settings').click();await p.locator('.reset-link').click();let q=await p.locator('label[for=math]').textContent();let [a,b]=q.match(/\d+/g);
    await p.locator('#math').fill(String(+a*+b));await p.locator('.dialog-button.primary').click();await p.waitForTimeout(400);
    const clean=await p.evaluate(()=>JSON.parse(localStorage.getItem('ciccio.dino.world.v1')));assert.equal(clean.friends.length,0);assert.equal(clean.species,'rex');console.log('Correct-answer reset worked in the isolated test profile.');
  }finally{await ctx.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
