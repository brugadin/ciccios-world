const {chromium}=require('playwright-core');
const {instrumentation,file}=require('./qa.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:1376,height:976},deviceScaleFactor:1,offline:true});
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);await page.addInitScript(instrumentation);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(file);await page.waitForFunction(()=>window.qa?.actors?.length>0);
    const wait=ms=>page.waitForTimeout(ms),click=sel=>page.locator(sel).first().click(),size=()=>page.evaluate(()=>[scene.width,scene.height]);
    // Fix the actual GL viewport. DOM controls and the normal rendering path stay in use.
    await page.addStyleTag({content:'#stage{width:1284px;height:724px;align-self:center;justify-self:center}'});
    await wait(800);assert.deepEqual(await size(),[1280,720]);
    const pct=(a,q)=>a[Math.min(a.length-1,Math.floor(q*(a.length-1)))];
    const stats=(frames)=>{const tm=frames.map(f=>f[0]).sort((a,b)=>a-b),total=tm.reduce((a,b)=>a+b,0);
      return {frames:tm.length,seconds:+(total/1000).toFixed(1),avgFps:+(1000*tm.length/total).toFixed(2),medianMs:+pct(tm,.5).toFixed(2),p95Ms:+pct(tm,.95).toFixed(2),p99Ms:+pct(tm,.99).toFixed(2),slowestMs:+tm[tm.length-1].toFixed(1),under34ms:+(100*tm.filter(n=>n<34).length/tm.length).toFixed(2),calls:[Math.min(...frames.map(f=>f[1])),Math.max(...frames.map(f=>f[1]))],triangles:[Math.min(...frames.map(f=>f[2])),Math.max(...frames.map(f=>f[2]))],resolutions:[...new Set(frames.map(f=>f[3]+'x'+f[4]))]};};
    const results={},begin=()=>page.evaluate(()=>{qa.frames.length=0;qa.previous=0;qa.count=true}),end=async k=>{let f=await page.evaluate(()=>{qa.count=false;return qa.frames.splice(0)});results[k]=stats(f);console.log(k,JSON.stringify(results[k]))};
    results.gpu=await page.evaluate(()=>{const gl=qa.r.gl,ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)});
    await click('[data-tool=rainbow]');await wait(1300);const c=await page.locator('#scene').boundingBox();await begin();
    for(let i=0;i<22;i++){const x=c.x+c.width*.35,y=c.y+c.height*(.47+.14*Math.sin(i));await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+c.width*.20,y+8,{steps:8});await page.mouse.up();await wait(390);}
    await end('painting');
    await click('button[data-mode=build]');await wait(900);await begin();
    for(let i=0;i<22;i++){await page.mouse.click(c.x+c.width*(.37+.012*i),c.y+c.height*(.55+.08*Math.sin(i)));if(i%4===3)await click('#undo');await wait(460);}
    await end('building');
    for(const k of ['rex','brachio','stego','ptera']){await click('#home');await click('[data-species='+k+']');await click('#action');}
    await wait(1000);await begin();await page.keyboard.down('d');await wait(2300);await page.keyboard.up('d');
    for(let i=0;i<6;i++){await page.mouse.click(c.x+c.width*(i%2?.42:.56),c.y+c.height*.62);await wait(1550);}
    await end('exploring');
    await click('#home');await wait(600);const base=await size();await page.evaluate(()=>{const stop=performance.now()+3300;const work=()=>{const end=performance.now()+32;while(performance.now()<end){}if(performance.now()<stop)requestAnimationFrame(work);};requestAnimationFrame(work);});
    await wait(3600);const low=await size();assert(low[0]<base[0],'adaptive downscale');await page.waitForFunction(w=>scene.width>w,low[0],{timeout:18000});const higher=await size();
    results.adaptive={before:base,underInducedLoad:low,afterRecovery:higher};console.log('adaptive',JSON.stringify(results.adaptive));
    await click('#settings');await click('[data-preset=eco]');await click('#close');
    const cycle=()=>page.evaluate(async()=>{const push=s=>document.querySelector(s).click(),pause=()=>new Promise(r=>requestAnimationFrame(r));
      for(const k of DinoArt.names){push('#home');push('[data-species='+k+']');await pause();push('button[data-mode=build]');await pause();push('button[data-mode=explore]');await pause();}push('#home');await pause();});
    await cycle();await cycle();
    const sample=async()=>{await wait(340);await cdp.send('HeapProfiler.collectGarbage');const h=await cdp.send('Runtime.getHeapUsage');return {jsHeapMiB:+(h.usedSize/1048576).toFixed(2),resources:await page.evaluate(()=>({...qa.counts}))};};
    results.memory={afterWarmup:await sample()};for(let i=0;i<14;i++)await cycle();results.memory.after252ModeChanges=await sample();
    console.log('memory',JSON.stringify(results.memory));assert.deepEqual(results.memory.afterWarmup.resources,results.memory.after252ModeChanges.resources);assert(results.memory.after252ModeChanges.jsHeapMiB<results.memory.afterWarmup.jsHeapMiB+3);
    await click('button[data-mode=explore]');await wait(700);await begin();
    for(let i=0;i<10;i++){await page.keyboard.down(i%2?'a':'d');await wait(1100);await page.keyboard.up(i%2?'a':'d');await wait(4800);}
    await end('oneMinuteRoaming');results.errors=errors;assert.deepEqual(errors,[]);fs.writeFileSync('work/performance.json',JSON.stringify(results,null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
