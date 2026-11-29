'use strict';
const {launch}=require('./browser-common.cjs'),pilot=require('./stick-route.cjs'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [file,out,kind='adventure',length='180']=process.argv.slice(2),soak=kind==='soak',performanceRun=['performance','peak','soak'].includes(kind);
async function run(){
  const b=await launch(file,out,{pad:true,lab:kind==='peak',meter:performanceRun,scale:performanceRun?0:5,viewport:{width:1280,height:720}});
  const p=b.page,seconds=Number(length),captures=[],milestones=[],samples=[],checks=[];
  let intervals=null,hardware=null,completed=false,lastStage=-1,lastCount=0,firstMeal=null,heapBefore=null,heapAfter=null;
  const verify=(name,ok)=>{checks.push({name,passed:!!ok});assert.ok(ok,name);};
  const shot=async label=>{await b.shot(label);captures.push(label);};
  try{
    await p.waitForTimeout(550);const cdp=await b.context.newCDPSession(p);
    await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.collectGarbage');heapBefore=await cdp.send('Runtime.getHeapUsage');
    const padStart=async ()=>{await p.evaluate(()=>{__pad.buttons[0].pressed=true;});await p.waitForFunction(()=>livingCanvas.getMetrics().mode==='play');
      await p.evaluate(()=>{__pad.buttons[0].pressed=false;});};
    await padStart();
    if(kind==='peak')await p.evaluate(()=>livingCanvas.lab.stage(3));
    hardware=await p.evaluate(()=>{const g=document.getElementById('world').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');
      return{adapter:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):null,ua:navigator.userAgent};});
    await p.evaluate(steering=>{
      const go=Function('return ('+steering+')')();let next=0,pulseAt=3;
      window.__adventureDriver={last:null,frames:[],armed:false,arrived:[],count:0,states:{},bites:0,boosts:0,firstBite:null,lastCount:0,stages:[],maxAnimals:0,maxMarks:0,maxEffects:0};
      const a=window.__adventureDriver;
      let sampleAt=0;
      function drive(stamp){
        if(stamp<sampleAt){requestAnimationFrame(drive);return;}sampleAt=stamp+65;
        const m=livingCanvas.getMetrics(),g=livingCanvas.getGame(),s=livingCanvas.getPhysics();
        a.states[g.behaviour]=(a.states[g.behaviour]||0)+1;
        if(!a.stages.includes(g.stage))a.stages.push(g.stage);
        if(g.eaten>a.lastCount){a.lastCount=g.eaten;a.bites++;if(a.firstBite===null)a.firstBite=s.time;}
        a.maxAnimals=Math.max(a.maxAnimals,m.animals);a.maxEffects=Math.max(a.maxEffects,m.activeParticles);a.maxMarks=Math.max(a.maxMarks,m.ripples);
        if(m.mode==='play'&&s.time>=next){
          const v=go(g,s,s.time);__pad.axes[0]=v.dx;__pad.axes[1]=v.dz;next=s.time+.15;
        }
        if(window.__boosts&&m.mode==='play'){
          __pad.buttons[7].pressed=s.time>=pulseAt&&s.time<pulseAt+.19;
          if(s.time>=pulseAt+.19){pulseAt=s.time+4.85;a.boosts++;}
        }
        if(m.mode==='win'){__pad.axes[0]=__pad.axes[1]=0;}
        requestAnimationFrame(drive);
      }
      requestAnimationFrame(drive);
    },pilot.toString());
    if(performanceRun){
      await p.waitForTimeout(2500);await p.evaluate(()=>{window.__boosts=true;window.__collectDraws=true;__adventureDriver.armed=true;});
    }
    const began=Date.now(),stopAt=performanceRun?seconds:Math.max(245,seconds);
    const collectedFrames=[],heapSamples=[];
    let nextHeapAt=30;
    while((Date.now()-began)/1000<stopAt){
      if(soak){
        collectedFrames.push(...await p.evaluate(()=>window.__drawStamps.splice(0)));
        const elapsed=(Date.now()-began)/1000;
        if(elapsed>=nextHeapAt){
          await cdp.send('HeapProfiler.collectGarbage');
          const usage=await cdp.send('Runtime.getHeapUsage');
          heapSamples.push({elapsed,usedBytes:usage.usedSize,backingBytes:usage.backingStorageSize});
          nextHeapAt=nextHeapAt===30?120:nextHeapAt+120;
        }
      }
      const data=await p.evaluate(()=>{const g=livingCanvas.getGame(),m=livingCanvas.getMetrics(),w=livingCanvas.getPhysics();return{
        t:w.time,stage:g.stage,mode:m.mode,xp:g.xp,eaten:g.eaten,crowned:g.crowned,contacts:w.counters,
        profile:m.profile,width:m.width,height:m.height,gpu:m.gpuMs,triangles:m.triangles,draws:m.calls,
        animals:m.animals,tex:m.textureMiB,physicsMs:m.physicsMs,assist:m.assist,swimmer:{x:w.croc.x,z:w.croc.z,yaw:w.croc.yaw},heap:performance.memory?.usedJSHeapSize??null};});
      samples.push(data);
      if(samples.length%75===0)console.log(JSON.stringify({kind,simulationSeconds:Math.round(data.t),stage:data.stage,eaten:data.eaten,xp:data.xp}));
      if(data.eaten>lastCount&&firstMeal===null)firstMeal=data.t;lastCount=data.eaten;
      if(data.stage!==lastStage){milestones.push(data);lastStage=data.stage;
        if(!performanceRun&&data.stage>=1)await shot(['','Young-in-Play','Mighty-in-Play','King-in-Play'][data.stage]);}
      if(data.mode==='win'&&!completed){completed=true;if(!performanceRun){await shot('Coronation');await padStart();await p.waitForTimeout(350);await shot('Free-Swim');break;}else await padStart();}
      await p.waitForTimeout(performanceRun?900:170);
    }
    const meter=await p.evaluate(()=>{const a=__adventureDriver;a.armed=false;window.__collectDraws=false;return{frames:window.__drawStamps||[],states:a.states,boosts:a.boosts,first:a.firstBite,
      stages:a.stages,maxAnimals:a.maxAnimals,maxMarks:a.maxMarks,maxEffects:a.maxEffects};});
    if(performanceRun){
      const v=soak?collectedFrames.concat(meter.frames):meter.frames,dt=v.slice(1).map((n,i)=>n-v[i]).sort((a,b)=>a-b);const dur=(v.at(-1)-v[0])/1000;
      if(soak){
        const early=v.filter(stamp=>stamp<=v[0]+180000),ed=early.slice(1).map((n,i)=>n-early[i]).sort((a,b)=>a-b);
        const span=(early.at(-1)-early[0])/1000,valid=samples.filter(s=>s.t<=samples[0].t+180&&Number.isFinite(s.gpu)).map(s=>s.gpu).sort((a,b)=>a-b);
        records.firstThreeMinutes={seconds:span,frames:ed.length,fps:ed.length/span,mean:span*1000/ed.length,p95:ed[Math.ceil(.95*ed.length)-1],p99:ed[Math.ceil(.99*ed.length)-1],medianGpu:valid.length?valid[Math.floor(valid.length/2)]:null};
      }
      const gpus=samples.map(s=>s.gpu).filter(Number.isFinite).sort((a,b)=>a-b);
      intervals={seconds:dur,frames:dt.length,fps:dt.length/dur,mean:1000*dur/dt.length,p95:dt[Math.ceil(.95*dt.length)-1],p99:dt[Math.ceil(.99*dt.length)-1],medianGpu:gpus.length?gpus[Math.floor(gpus.length/2)]:null};
      verify('Measured populated rendering for requested interval',dur>seconds-1.5&&samples[0].animals>12);
      verify('Steering, boosts and automatic captures were active',meter.boosts>3&&samples.at(-1).eaten>=5);
      if(soak){
        const windows=[];
        for(let start=0;start<dur;start+=60){
          const chunk=v.filter(stamp=>stamp>=v[0]+1000*start&&stamp<v[0]+1000*(start+60));
          if(chunk.length<3)continue;
          const deltas=chunk.slice(1).map((stamp,i)=>stamp-chunk[i]).sort((a,b)=>a-b);
          windows.push({at:start,seconds:(chunk.at(-1)-chunk[0])/1000,fps:1000*(chunk.length-1)/(chunk.at(-1)-chunk[0]),p95:deltas[Math.ceil(.95*deltas.length)-1]});
        }
        records.minuteWindows=windows;records.heapSamples=heapSamples;
        records.meter={...meter,frames:undefined};await cdp.send('HeapProfiler.collectGarbage');heapAfter=await cdp.send('Runtime.getHeapUsage');
        verify('Populated game stayed responsive and continued free swimming after coronation',completed&&samples.at(-1).mode==='play'&&samples.at(-1).crowned);
      }
    }else{
      verify('Clean save; all four stages reached using the standard stick',meter.stages.length===4&&completed);
      verify('Celebration dismissed using A and free swimming continued',(await b.stats()).mode==='play');
      await p.reload();await p.waitForFunction(()=>window.livingCanvas?.ready());verify('Finished adventure persists after reopen',await p.evaluate(()=>livingCanvas.getGame().crowned));
    }
    delete meter.frames;records.meter=meter;
    await cdp.send('HeapProfiler.collectGarbage');heapAfter=await cdp.send('Runtime.getHeapUsage');
    verify('No external requests or script errors',b.errors.length===0&&b.external.length===0);
  }catch(e){records.error=String(e);await b.shot('Error-'+kind).catch(()=>{});throw e;}
  finally{
    const result={kind,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),method:performanceRun?'Real frame cadence, standard-layout virtual controller, continuous pursuit plus RT':'Five-times RAF simulation clock, normal controller-only progression from a blank isolated profile',checks,hardware,intervals,milestones,heapBefore,heapAfter,firstMeal,completed,samples,captures,records,errors:b.errors,external:b.external};
    fs.writeFileSync(path.join(b.out,kind+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({kind,error:records.error,t:samples.at(-1)?.t,stage:lastStage,checks,intervals,completed}));await b.close();
  }
}
const records={};run().catch(e=>{console.error(e.message);process.exitCode=1;});
