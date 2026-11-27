const {chromium}=require('playwright-core');
const {instrumentation,file}=require('./qa.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const preset=process.env.DINO_PRESET||'eco';
  assert(['eco','balanced','beautiful'].includes(preset),'DINO_PRESET must be eco, balanced or beautiful');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:1376,height:976},deviceScaleFactor:1,offline:true});
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);await page.addInitScript(instrumentation);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(file);await page.waitForFunction(()=>window.qa?.actors?.length>0);
    const wait=ms=>page.waitForTimeout(ms),click=sel=>page.locator(sel).first().click(),size=()=>page.evaluate(()=>[scene.width,scene.height]);
    const applyPreset=async()=>{await click('#settings');await click('[data-preset='+preset+']');await click('#close');};
    await applyPreset();
    // Fix the actual GL viewport. DOM controls and the normal rendering path stay in use.
    await page.addStyleTag({content:'#stage{width:1284px;height:724px;align-self:center;justify-self:center}'});
    await wait(800);assert.deepEqual(await size(),[1280,720]);
    const pct=(a,q)=>a[Math.min(a.length-1,Math.floor(q*(a.length-1)))];
    const stats=(frames)=>{const tm=frames.map(f=>f[0]).sort((a,b)=>a-b),total=tm.reduce((a,b)=>a+b,0);
      return {frames:tm.length,seconds:+(total/1000).toFixed(1),avgFps:+(1000*tm.length/total).toFixed(2),medianMs:+pct(tm,.5).toFixed(2),p95Ms:+pct(tm,.95).toFixed(2),p99Ms:+pct(tm,.99).toFixed(2),slowestMs:+tm[tm.length-1].toFixed(1),under34ms:+(100*tm.filter(n=>n<34).length/tm.length).toFixed(2),calls:[Math.min(...frames.map(f=>f[1])),Math.max(...frames.map(f=>f[1]))],triangles:[Math.min(...frames.map(f=>f[2])),Math.max(...frames.map(f=>f[2]))],resolutions:[...new Set(frames.map(f=>f[3]+'x'+f[4]))]};};
    const results={preset},begin=()=>page.evaluate(()=>{qa.frames.length=0;qa.previous=0;qa.count=true}),end=async k=>{let f=await page.evaluate(()=>{qa.count=false;return qa.frames.splice(0)});results[k]=stats(f);console.log(k,JSON.stringify(results[k]))};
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
    await click('[data-species=rex]');await click('button[data-mode=race]');await wait(700);await begin();await click('#action');
    await wait(2300);await click('#steer-r');await wait(2400);await click('#steer-l');await wait(2500);
    await page.locator('#finish-banner').waitFor({state:'visible',timeout:85000});
    await end('meadowRace');await click('button[data-mode=explore]');
    const places=await page.evaluate(()=>{const s=DinoWorldData.load();return DinoArchipelago.create(IslandArt.create(),{},s.env,new Map(),s).places;});
    for(const stop of ['spring','pinwheels','upperLake','lagoon']){await click('#island-map');await click('[data-stop='+stop+']');
      await page.locator('#dialog').waitFor({state:'hidden'});
      await page.waitForFunction(p=>{const a=qa.actors.find(a=>a.kind==='kid');if(!a||qa.actors.some(a=>a.kind==='balloon'))return false;
        return Math.hypot(a.x-p[0],a.z-p[1])<11;},places[stop],{timeout:15000});
      await wait(500);await begin();await wait(5100);await end(stop);}
    await begin();
    for(let i=0;i<3;i++){await click('[data-shelf=islands]');await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='balloon'));
      await page.waitForFunction(()=>qa.actors.every(a=>a.kind!=='balloon'),null,{timeout:16000});}
    await end('streamingThreeIslands');
    await click('#home');await wait(600);const base=await size();
    // Stop the artificial load on the first actual downscale. A fixed duration
    // can straddle another governor window while the benchmark samples it.
    const low=await page.evaluate(width=>new Promise((resolve,reject)=>{
      const deadline=performance.now()+8500;
      function loadFrame(){
        if(scene.width<width){resolve([scene.width,scene.height]);return;}
        if(performance.now()>deadline){reject(new Error('No adaptive downscale under sustained load'));return;}
        const until=performance.now()+36;while(performance.now()<until){}
        requestAnimationFrame(loadFrame);
      }
      requestAnimationFrame(loadFrame);
    }),base[0]);
    assert(low[0]<base[0],'adaptive downscale');
    await page.waitForFunction(w=>scene.width>w,low[0],{polling:150,timeout:22000});const higher=await size();
    results.adaptive={before:base,underInducedLoad:low,afterRecovery:higher};console.log('adaptive',JSON.stringify(results.adaptive));
    await applyPreset();
    const cycle=()=>page.evaluate(async()=>{const push=s=>document.querySelector(s).click(),pause=()=>new Promise(r=>requestAnimationFrame(r));
      for(const k of DinoArt.names){push('#home');push('[data-species='+k+']');await pause();push('button[data-mode=build]');await pause();push('button[data-mode=explore]');await pause();}push('#home');await pause();});
    await cycle();await cycle();
    const sample=async()=>{await wait(340);await cdp.send('HeapProfiler.collectGarbage');const h=await cdp.send('Runtime.getHeapUsage');return {jsHeapMiB:+(h.usedSize/1048576).toFixed(2),resources:await page.evaluate(()=>({...qa.counts}))};};
    const settleHome=async()=>{await click('#home');await click('button[data-mode=explore]');await wait(450);await click('#home');};
    await settleHome();
    results.memory={afterWarmup:await sample()};for(let i=0;i<14;i++)await cycle();await settleHome();results.memory.after294ModeChanges=await sample();
    console.log('memory',JSON.stringify(results.memory));assert.deepEqual(results.memory.afterWarmup.resources,results.memory.after294ModeChanges.resources);assert(results.memory.after294ModeChanges.jsHeapMiB<results.memory.afterWarmup.jsHeapMiB+3);
    await click('button[data-mode=explore]');const raceCycle=()=>page.evaluate(async()=>{const push=s=>document.querySelector(s).click(),pause=()=>new Promise(r=>requestAnimationFrame(r));
      push('button[data-mode=race]');for(const k of DinoArt.names){push('[data-species='+k+']');await pause();}push('button[data-mode=explore]');await pause();});
    await raceCycle();await raceCycle();const raceWarm=await sample();for(let i=0;i<8;i++)await raceCycle();
    const raceCool=await sample();results.raceMemory={before:raceWarm,after56Swaps:raceCool};
    assert.deepEqual(raceWarm.resources,raceCool.resources);assert(raceCool.jsHeapMiB<raceWarm.jsHeapMiB+3);
    await click('button[data-mode=explore]');await wait(700);await begin();
    for(let i=0;i<10;i++){await page.keyboard.down(i%2?'a':'d');await wait(1100);await page.keyboard.up(i%2?'a':'d');await wait(4800);}
    await end('oneMinuteRoaming');results.errors=errors;assert.deepEqual(errors,[]);fs.writeFileSync('work/performance.json',JSON.stringify(results,null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
