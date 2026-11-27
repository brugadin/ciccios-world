const {chromium}=require('playwright-core');
const {instrumentation,file}=require('./qa.cjs');
const assert=require('node:assert/strict');

// Sample the actual shipping vertex shader before rasterization. This catches
// a sliding or frozen foot even if the runner's world position moves correctly.
function sampleGaits(){
  const g=qa.r.gl,program=g.createProgram(),vao=g.createVertexArray(),buffer=g.createBuffer();
  const feedback=g.createTransformFeedback();
  for(const shader of g.getAttachedShaders(qa.r.scene.p))g.attachShader(program,shader);
  g.transformFeedbackVaryings(program,['gl_Position'],g.INTERLEAVED_ATTRIBS);g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);g.bindVertexArray(vao);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,feedback);
  g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER,buffer);g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER,16,g.STREAM_READ);
  g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
  const loc=n=>g.getUniformLocation(program,n),v3=(n,...v)=>g.uniform3f(loc(n),...v);
  v3('rightV',1,0,0);v3('upV',0,1,0);v3('backV',0,0,1);
  g.uniform2f(loc('lens'),1,1);g.uniform2f(loc('turn'),1,0);g.uniform1f(loc('scaleM'),1);g.uniform1f(loc('pace'),1);
  g.vertexAttrib3f(1,0,0,0);g.enable(g.RASTERIZER_DISCARD);
  function read(motion,phase,gait,center){
    const lift=gait===1?.52*(1+Math.cos(phase*2+.85)):0;
    v3('raceMotion',gait,lift,0);v3('origin',gait===1?12*phase/(2*Math.PI):0,lift,0);
    g.uniform1f(loc('stepPhase'),phase);g.vertexAttrib3f(0,...center);g.vertexAttrib1f(4,motion);
    g.beginTransformFeedback(g.POINTS);g.drawArrays(g.POINTS,0,1);g.endTransformFeedback();
    const result=new Float32Array(4);g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER,0,result);return Array.from(result);
  }
  const foot=(side,t)=>read(side,t*2*Math.PI,1,[-2,.5,2]).slice(0,2);
  const out={left:[foot(8,.04),foot(8,.31)],right:[foot(9,.55),foot(9,.80)],
    flight:[foot(8,.44)[1],foot(9,.44)[1]],wings:[-1,1].map(v=>read(3,v*Math.PI/2,2,[-5,10,8])[1]),
    wheel:[0,Math.PI/2].map(v=>read(10,v,0,[6,2.5,5]).slice(0,2))};
  g.uniform2f(loc('bite'),0,0);out.jawRest=read(14,0,1,[10,9.5,0]).slice(0,2);
  g.uniform2f(loc('bite'),1,.57);out.jawOpen=read(14,0,1,[10,9.5,0]).slice(0,3);
  out.upperOpen=read(13,0,1,[10,10.5,0]).slice(0,3);
  g.vertexAttrib4f(5,-1,0,1,1);out.rotor=[0,Math.PI/2].map(t=>{g.uniform1f(loc('clock'),t/1.35);return read(15,0,0,[1,0,0]).slice(0,2);});
  g.disable(g.RASTERIZER_DISCARD);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,null);
  g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,null);g.bindVertexArray(null);g.deleteBuffer(buffer);
  g.deleteVertexArray(vao);g.deleteTransformFeedback(feedback);g.deleteProgram(program);return out;
}
async function main(){
  const browser=await chromium.launch({channel:process.env.DINO_BROWSER||'chrome',headless:true});
  try{
    const ctx=await browser.newContext({locale:'es-DO',viewport:{width:1376,height:976},hasTouch:true,offline:true}),page=await ctx.newPage();
    const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
    await page.addInitScript(instrumentation);
    await page.addInitScript(()=>{if(!sessionStorage.getItem('old-save')){
      localStorage.setItem('ciccio.dino.world.v1',JSON.stringify({version:1,drafts:{rex:{3:'#9c87ce'}},
        blocks:{'1,0.5,3':'#f8d15c','64,0.8,0':'#efa477'},courses:{'1_0':{start:[64,0],flags:[[59,3],[63,-5]]}},settings:{muted:true}}));
      sessionStorage.setItem('old-save','yes');}});
    const tap=s=>page.locator(s).tap(),wait=n=>page.waitForTimeout(n);
    const saved=()=>page.evaluate(()=>DinoWorldData.load());
    const ready=()=>page.waitForFunction(()=>window.qa?.actors?.length>0);
    const finished=()=>page.locator('#finish-banner').waitFor({state:'visible',timeout:85000});
    const regionCount=()=>page.evaluate(()=>qa.r.landChunks.reduce((n,ch)=>n+ch.boxes.filter(b=>b.group==='water'&&b.w===64).length,0));
    async function ground(offset=[0,0]){
      return page.evaluate(([ox,oz])=>{const r=qa.r,rect=scene.getBoundingClientRect(),fx=qa.cam.target[0]+ox,fz=qa.cam.target[2]+oz;
        for(let radius=0;radius<5;radius++)for(let x=-radius;x<=radius;x++)for(let z=-radius;z<=radius;z++){
          if(Math.max(Math.abs(x),Math.abs(z))!==radius)continue;
          const [u,v]=r.project([Math.round(fx+x),.35,Math.round(fz+z)]),px=rect.x+u*rect.width,py=rect.y+v*rect.height;
          if(document.elementFromPoint(px,py)!==scene)continue;
          const h=r.pickWorld(r.ray(u,v),b=>!['cloud','puff','foam','glint'].includes(b.group));
          if(h&&!h.box.isProp&&!h.box.built&&!h.box.plant&&h.normal[1]===1&&h.point[1]>=-.01)return [px,py];
        }throw Error('No reachable ground target');},offset);
    }
    async function touchGround(offset){const p=await ground(offset);await page.touchscreen.tap(...p);await wait(330);}
    await page.goto(file);await ready();
    assert.equal((await saved()).drafts.rex[3],'#9c87ce');
    const migrated=await saved();assert.equal(migrated.blocks['64,0.8,0'],'#efa477');
    assert(migrated.legacyRegions.includes('1_0'));assert.deepEqual(migrated.courses['1_0'].start,[64,0]);
    assert.deepEqual(migrated.meadow,[-128,64],'starter stays on the home island clear of an older eastern build');
    const preserved=await page.evaluate(s=>DinoArchipelago.create(IslandArt.create(),{},s.env,new Map(),s).heightAt(64,0),migrated);
    assert.equal(preserved,.30);
    const gait=await page.evaluate(sampleGaits);
    for(const pair of [gait.left,gait.right])assert(Math.hypot(pair[1][0]-pair[0][0],pair[1][1]-pair[0][1])<.002);
    assert(gait.flight.every(y=>y>.9));assert(gait.wings[1]-gait.wings[0]>3);
    assert(Math.abs(gait.wheel[0][0]-6)<.01&&Math.abs(gait.wheel[1][1]-1.5)<.01);
    assert(gait.jawRest[1]-gait.jawOpen[1]>3);assert(gait.upperOpen[1]-gait.jawOpen[1]>4);
    assert(-115*gait.jawOpen[2]>2,'sideways turn in model voxels, converted from clip-space depth');
    assert(Math.abs(gait.rotor[0][0]-1)<.001&&Math.abs(gait.rotor[1][1]-1)<.001);
    console.log('PASS GPU foot contacts, airborne stride, wings, rotating wheel, hinged jaw, head turn and spinning pinwheel');
    await tap('[data-species=dragon]');await tap('[data-colour="7"]');await tap('[data-tool=bucket]');
    const spot=await page.evaluate(()=>{const r=qa.r,b=scene.getBoundingClientRect();for(let v=.38;v<.62;v+=.02)for(let u=.42;u<.64;u+=.02){
      if(r.pickDino(r.ray(u,v),qa.actors[0]))return [b.x+b.width*u,b.y+b.height*v];}throw Error('Dragon pick');});
    await page.touchscreen.tap(...spot);await wait(320);const paint=(await saved()).drafts.dragon;assert(Object.keys(paint).length>1);
    await tap('#action');assert(await page.locator('#race-flag').isHidden());
    assert.deepEqual(await page.locator('#modes button').evaluateAll(a=>a.map(b=>b.dataset.mode)),['paint','build','explore','race']);
    await tap('button[data-mode=race]');await wait(300);
    assert.equal(await page.evaluate(()=>qa.actors[0].kind),'dragon');
    const paintInRace=await page.evaluate(()=>{const d=qa.actors.find(a=>a.kind==='dragon'),i=Object.keys(DinoWorldData.load().drafts.dragon)[0];return Array.from(d.pal.bytes.slice(i*4,i*4+3));});
    assert.deepEqual(paintInRace,[156,135,206]);
    await tap('[data-species=rex]');await tap('#action');await wait(420);
    assert.deepEqual(await page.evaluate(()=>qa.actors.map(a=>a.kind)),['rex','dragon','kart','trike']);
    await page.waitForFunction(()=>qa.actors[0].jaw>.65&&qa.actors[0].headTurn<-.2,null,{timeout:5500});
    await tap('#steer-r');await wait(300);
    const lane=await page.evaluate(()=>{const a=qa.actors[0],t=DinoRace.make(DinoWorldData.load().courses.starter),p=t.at(a.phase*12*a.scale/(2*Math.PI));
      return -(a.x-p.x)*Math.sin(p.yaw)+(a.z-p.z)*Math.cos(p.yaw);});assert(lane>.25,'touch steering moved the Rex across its lane');
    await tap('#action');await wait(80);const still=await page.evaluate(()=>qa.actors[0].pos.slice());await wait(250);
    assert.deepEqual(await page.evaluate(()=>qa.actors[0].pos),still);await tap('#action');
    await page.screenshot({path:'work/racing.png'});await tap('[data-species=stego]');await wait(90);
    assert.deepEqual(await page.evaluate(()=>qa.actors.map(a=>a.kind)),['kart','stego','rex','dragon']);
    await wait(900);await page.screenshot({path:'work/kart-racing.png'});
    await page.evaluate(()=>{const banner=document.querySelector('#finish-banner');const observer=new MutationObserver(()=>{
      if(banner.hidden)return;const course=DinoWorldData.load().courses.starter,p=DinoRace.make(course).at(0);
      qa.gridAtFinish=qa.actors.filter(a=>a.kind!=='kart').map(a=>(a.x-p.x)*Math.cos(p.yaw)+(a.z-p.z)*Math.sin(p.yaw));
      observer.disconnect();});observer.observe(banner,{attributes:true,attributeFilter:['hidden']});});
    await finished();assert.match(await page.locator('#finish-banner').innerText(),/Ganaste, Ciccio/);
    const finish=await page.evaluate(()=>qa.gridAtFinish);assert(Math.abs(finish[0])<.08&&finish.slice(1).every(d=>d< -2),'Ciccio crosses before both computer racers');
    await tap('#action');await page.locator('#finish-banner').waitFor({state:'hidden'});await tap('button[data-mode=explore]');
    console.log('PASS Painted dragon, proximity chomp, kart selection, touch steering, pause, player-first finish and replay',finish);
    await tap('[data-shelf=islands]');await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='balloon'&&a.x>290&&a.x<600));
    const balloonView=await page.evaluate(()=>{const a=qa.actors.find(a=>a.kind==='balloon');return qa.r.project([a.x,a.pos[1]+1.5,a.z]);});
    assert(balloonView.every(v=>v>.25&&v<.75),'balloon stays in view halfway across the broad channel');
    await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='kid'&&a.x>760)&&qa.actors.every(a=>a.kind!=='balloon'),null,{timeout:16000});
    await wait(320);assert.equal(await regionCount(),9);
    await tap('button[data-mode=build]');await wait(250);await touchGround([0,2]);let state=await saved();
    const remote=Object.keys(state.blocks).find(k=>+k.split(',')[0]>700);assert(remote);assert.equal(state.blocks[remote],'#9c87ce');
    await tap('[data-tool=paint]');await tap('[data-colour="6"]');
    const prop=await page.evaluate(()=>{const r=qa.r,rect=scene.getBoundingClientRect();
      for(const ch of r.landChunks)for(const b of ch.boxes){if(!b.id?.startsWith('r12_0:'))continue;
        const [u,v]=r.project([b.x,b.y,b.z]),x=rect.x+u*rect.width,y=rect.y+v*rect.height;
        if(document.elementFromPoint(x,y)!==scene)continue;const hit=r.pickWorld(r.ray(u,v));
        if(hit?.box.id?.startsWith('r12_0:'))return {x,y,id:hit.box.id};}throw Error('No visible island prop');});
    await page.touchscreen.tap(prop.x,prop.y);await wait(330);assert.equal((await saved()).env[prop.id],'#63a9de');
    await tap('#race-flag');await touchGround([-4,0]);await touchGround([0,-4]);await touchGround([4,1]);state=await saved();
    const id=state.lastCourse,course=state.courses[id];assert.match(id,/^t\d+$/);assert.equal(course.flags.length,2);
    await tap('#undo');await wait(330);assert.equal((await saved()).courses[id].flags.length,1);
    await tap('#redo');await wait(330);assert.deepEqual((await saved()).courses[id],course);
    await tap('[data-tool=remove]');const pennant=await page.evaluate(id=>{const r=qa.r,rect=scene.getBoundingClientRect();
      for(const b of r.trackChunks.flatMap(c=>c.boxes)){if(b.course!==id||b.marker!==1)continue;const [u,v]=r.project([b.x,b.y,b.z]);
        const x=rect.x+u*rect.width,y=rect.y+v*rect.height;if(document.elementFromPoint(x,y)===scene&&r.pickWorld(r.ray(u,v),null,id)?.box.marker===1)return [x,y];}
      throw Error('First course flag is out of reach');},id);
    await page.touchscreen.tap(...pennant);await wait(330);assert.deepEqual((await saved()).courses[id].flags,[course.flags[1]]);
    await tap('#undo');await wait(330);assert.deepEqual((await saved()).courses[id],course);
    await tap('#action');await wait(330);assert((await page.evaluate(()=>qa.actors[0].x))>700);await finished();await tap('button[data-mode=explore]');
    await page.screenshot({path:'work/islands.png'});
    await tap('[data-shelf=islands]');await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='kid'&&a.x>1528)&&qa.actors.every(a=>a.kind!=='balloon'),null,{timeout:16000});
    await tap('[data-shelf=islands]');await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='kid'&&a.x>2296)&&qa.actors.every(a=>a.kind!=='balloon'),null,{timeout:16000});
    assert.equal(await regionCount(),9);assert(await page.evaluate(()=>!qa.r.extraChunks.some(c=>c.boxes.some(b=>b.built&&+b.built.split(',')[0]>700))));
    await tap('[data-shelf=islandNorth]');await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='kid'&&a.z< -760)&&qa.actors.every(a=>a.kind!=='balloon'),null,{timeout:16000});
    await tap('#home2');await tap('button[data-mode=explore]');await wait(180);assert(Math.abs(await page.evaluate(()=>qa.actors.at(-1).x))<8);
    await page.reload();await ready();await tap('button[data-mode=explore]');await tap('[data-shelf=camp]');
    await page.waitForFunction(()=>qa.actors.some(a=>a.kind==='kid'&&a.x>700)&&qa.actors.every(a=>a.kind!=='balloon'),null,{timeout:16000});
    // The workshop can teleport immediately. Wait for its first streamed draw.
    await page.waitForFunction(k=>qa.r.extraChunks.some(c=>c.boxes.some(b=>b.built===k)),remote,{timeout:5000});
    await page.waitForFunction(id=>qa.r.landChunks.some(ch=>ch.boxes.some(b=>b.id===id&&b.color==='#63a9de')),prop.id,{timeout:5000});
    state=await saved();assert.equal(state.blocks[remote],'#9c87ce');assert.deepEqual(state.courses[id],course);assert.deepEqual(state.drafts.dragon,paint);
    await tap('button[data-mode=race]');await wait(200);assert((await page.evaluate(()=>qa.actors[0].x))>700);
    console.log('PASS Built and raced a custom course beyond the former border, evicted its terrain, returned home and restored it after reload');
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log('PASS Four balloon destinations, legacy save migration and offline play with no browser errors.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
