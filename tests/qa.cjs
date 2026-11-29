const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const file=pathToFileURL(path.resolve(__dirname,'../dist/dino/index.html')).href;
fs.mkdirSync('work',{recursive:true});
function instrumentation(){
  let g;const qa=window.qa={frames:[],count:false,start:performance.now(),counts:{textures:0,buffers:0,vao:0}};
  const proto=WebGL2RenderingContext.prototype;
  for(const [add,del,type] of [['createTexture','deleteTexture','textures'],['createBuffer','deleteBuffer','buffers'],['createVertexArray','deleteVertexArray','vao']]){
    const create=proto[add],remove=proto[del];proto[add]=function(...args){qa.counts[type]++;return create.apply(this,args)};proto[del]=function(v){if(v)qa.counts[type]--;return remove.call(this,v)};
  }
  Object.defineProperty(window,'DinoGL',{configurable:true,get:()=>g,set(v){g=v;
    const original=v.Renderer.prototype.draw;v.Renderer.prototype.draw=function(cam,actors,particles,bud,t){
      original.apply(this,arguments);const now=performance.now();if(!qa.first)qa.first=now;
      if(qa.count&&qa.previous)qa.frames.push([now-qa.previous,this.info.calls,this.info.triangles,Math.round(this.canvas.width),Math.round(this.canvas.height)]);
      qa.previous=now;qa.r=this;qa.actors=actors;qa.cam=cam;qa.parts=particles;qa.budget=bud;
    };
  }});
}
async function main(){
 const browser=await chromium.launch({channel:process.env.DINO_BROWSER||'chrome',headless:true});
 const ctx=await browser.newContext({locale:'es-DO',viewport:{width:1376,height:966},deviceScaleFactor:1,hasTouch:true,offline:true});
 const page=await ctx.newPage();page.setDefaultTimeout(6000);const cdp=await ctx.newCDPSession(page),errors=[],network=[];
 await page.addInitScript(instrumentation);page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 const wait=n=>page.waitForTimeout(n),click=sel=>page.locator(sel).first().click(),saved=async()=>{await wait(285);return page.evaluate(()=>JSON.parse(localStorage.getItem('ciccio.dino.world.v1')))};
 const marks=[],mark=(test,data=true)=>{marks.push({test,data});console.log('PASS',test,typeof data==='object'?JSON.stringify(data):data)};
 try{
 await page.goto(file);await page.waitForFunction(()=>window.qa?.actors?.length>0);
 const meta=await page.evaluate(()=>{const g=qa.r.gl,k=g.getExtension('WEBGL_debug_renderer_info');return {renderer:g.getParameter(k.UNMASKED_RENDERER_WEBGL),userAgent:navigator.userAgent,canvas:[scene.width,scene.height],firstFrameMs:Math.round(qa.first-qa.start),locals:document.documentElement.lang,species:document.querySelectorAll('.dino-card').length,preset:qa.budget.tier};});
 assert.equal(meta.species,7);assert.equal(meta.preset,2);assert.equal(meta.locals,'es');mark('Offline first launch',meta);
 async function line(){return page.evaluate(()=>{const r=qa.r,a=qa.actors[0],box=scene.getBoundingClientRect();let best=[];
   for(let j=0;j<35;j++){const ny=.24+.015*j,run=[];for(let i=0;i<76;i++){const nx=.21+.008*i,x=box.x+box.width*nx,y=box.y+box.height*ny;
     if(document.elementFromPoint(x,y)!==scene)continue;const h=r.pickDino(r.ray(nx,ny),a);if(h&&(!run.length||h.index!==run[run.length-1].id))run.push({x,y,id:h.index,part:a.model.cells[h.index].part});}
     if(run.length>best.length)best=run;}
   return best;});}
 async function hitWhere(kind,id){
   return page.evaluate(({kind,id})=>{const r=qa.r,rect=scene.getBoundingClientRect(),a=qa.actors.find(x=>x.id===id);
    const origin=a?r.project([a.x,a.pos[1]+a.model.bounds.max[1]*a.scale*.5,a.z]):[.5,.52];
    for(let step=0;step<36;step++)for(let dx=-step;dx<=step;dx++)for(let dy=-step;dy<=step;dy++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==step)continue;const nx=origin[0]+dx*.011,ny=origin[1]+dy*.011;
      if(nx<.06||nx>.94||ny<.1||ny>.85)continue;const x=rect.x+nx*rect.width,y=rect.y+ny*rect.height;if(document.elementFromPoint(x,y)!==scene)continue;
      const ray=r.ray(nx,ny),h=r.pickWorld(ray,b=>!['cloud','glint','puff','foam'].includes(b.group));if(!h)continue;const b=h.box;
      if(kind==='actor'){const d=a&&r.pickDino(ray,a);if(d&&d.t<h.t+.12)return {x,y};}
      if(kind==='ground'&&!b.built&&!b.isProp&&!b.plant&&b.topOnly&&h.point[1]>=-.01&&h.normal[1]>.5)return {x,y,at:h.point};
      if(kind==='built'&&b.built)return {x,y,key:b.built};
      if(kind==='prop'&&b.isProp&&b.id)return {x,y,key:b.id};
      if(kind==='egg'&&b.egg!==undefined)return {x,y,key:b.egg};
    }return null;},{kind,id});}
 const at=async p=>{assert(p,'reachable screen point');await page.mouse.click(p.x,p.y);};
 const drag=async(a,b)=>{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:15});await page.mouse.up();};
 let cells=await line();assert(cells.length>=6);let m=cells[Math.floor(cells.length*.5)];
 await click('[data-colour="5"]');await at(m);let st=await saved();assert.equal(st.drafts.rex[m.id],'#48bfad');mark('Single-voxel brush and palette');
 await click('#undo');st=await saved();assert.equal(Object.keys(st.drafts.rex).length,0);
 await click('#redo');st=await saved();assert.equal(st.drafts.rex[m.id],'#48bfad');mark('Undo and redo');
 await click('[data-tool=eraser]');await at(m);st=await saved();assert.equal(st.drafts.rex[m.id],undefined);mark('Eraser');
 await click('[data-tool=bucket]');await click('[data-colour="7"]');m=cells.find(v=>v.part==='body')||cells.find(v=>v.part==='head');assert(m);await at(m);
 st=await saved();const filled=Object.keys(st.drafts.rex).length,partCount=await page.evaluate(k=>DinoArt.get('rex').cells.filter(c=>c.part===k).length,m.part);assert.equal(filled,partCount);assert(filled>5);mark('Whole-part bucket, face details preserved',filled);
 await click('#undo');await click('[data-tool=rainbow]');const a=cells[1],b=cells[cells.length-2];
 await drag(a,b);st=await saved();assert(new Set(Object.values(st.drafts.rex)).size>=4);mark('Continuous mouse rainbow',Object.keys(st.drafts.rex).length);
 await click('#undo');await click('[data-tool=brush]');await click('[data-colour="8"]');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1}]});
 for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/12,y:a.y+(b.y-a.y)*i/12,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});st=await saved();
 assert(Object.keys(st.drafts.rex).length>=5);assert.deepEqual([...new Set(Object.values(st.drafts.rex))],['#e994b0']);const painted={...st.drafts.rex};mark('Continuous touch drag',Object.keys(painted).length);
 let angle=await page.evaluate(()=>qa.cam.a);await click('#turn-r');await wait(450);assert(Math.abs(await page.evaluate(()=>qa.cam.a)-angle)>.4);
 await click('#turn-mode');angle=await page.evaluate(()=>qa.cam.a);await drag({x:800,y:460},{x:640,y:510});await wait(340);assert(Math.abs(await page.evaluate(()=>qa.cam.a)-angle)>.7);await click('#turn-mode');
 await click('#home');await wait(300);mark('Orbit arrows and drag rotation');
 for(const k of ['trike','stego','brachio','anky','ptera','dragon','rex']){await click('[data-species='+k+']');await page.waitForFunction(s=>qa.actors[0].kind===s,k);}
 mark('Six dinosaurs and the paintable dragon');
 await page.reload();await page.waitForFunction(()=>qa.actors?.length);st=await saved();assert.deepEqual(st.drafts.rex,painted);
 await click('#action');await wait(370);st=await saved();assert.equal(st.friends.length,1);assert.deepEqual(st.friends[0].paint,painted);let friend=st.friends[0].id;mark('Local restore and bring to life',friend);
 const animate=await page.evaluate(id=>{const a=qa.actors.find(v=>v.id===id);return [a.phase,a.x,a.z]},friend);await wait(2450);
 const after=await page.evaluate(id=>{const a=qa.actors.find(v=>v.id===id);return [a.phase,a.x,a.z]},friend);assert(after[0]>animate[0]);assert(Math.hypot(after[1]-animate[1],after[2]-animate[2])>.1);mark('Roaming animation',after);
 for(const [tool,label] of [['hand','¡Qué cosquillas!'],['food','¡Qué rico!'],['ride','¡A pasear!']]){
   await click('[data-tool='+tool+']');await at(await hitWhere('actor',friend));await page.waitForFunction(s=>document.getElementById('hint').textContent===s,label,{timeout:6500});}
 assert.equal(await page.locator('#action-text').textContent(),'Bajar');await click('#action');await click('[data-tool=follow]');await at(await hitWhere('actor',friend));await wait(100);
 assert.equal(await page.locator('#hint').textContent(),'¡Vamos juntos!');mark('Pet, feed, ride, dismount, follow');
 await click('#album');assert.equal(await page.locator('.gallery button').count(),1);await click('.gallery button');await wait(140);assert.equal(await page.locator('#stage').getAttribute('data-mode'),'paint');mark('Saved friend reopens in painter');
 await click('[data-species=brachio]');await click('#action');await wait(320);st=await saved();assert.equal(st.friends.length,2);mark('Multiple separately saved friends');
 await click('button[data-mode=build]');await wait(370);let ground=await hitWhere('ground');await at(ground);st=await saved();assert.equal(Object.keys(st.blocks).length,1);
 await click('[data-tool=remove]');await at(await hitWhere('built'));st=await saved();assert.equal(Object.keys(st.blocks).length,0);
 await click('#undo');st=await saved();assert.equal(Object.keys(st.blocks).length,1);await click('#redo');st=await saved();assert.equal(Object.keys(st.blocks).length,0);mark('Place/remove blocks and world undo/redo');
 await click('[data-tool=tree]');await at(await hitWhere('ground'));st=await saved();assert.equal(Object.keys(st.plants).length,1);
 await click('[data-shelf=garden]');await at(await hitWhere('ground'));st=await saved();assert.equal(Object.keys(st.plants).length,2);mark('Plant a palm and a flower garden');
 await click('[data-tool=paint]');await click('[data-colour="6"]');await at(await hitWhere('prop'));st=await saved();assert(Object.keys(st.env).length);mark('Paint scenery');
 for(const k of ['house','castle','bridge','shelter']){await click('[data-shelf='+k+']');await at(await hitWhere('ground'));st=await saved();assert(Object.keys(st.blocks).length>5);await click('#undo');await wait(100);}
 mark('Four build templates');
 await click('#full');await wait(300);assert(await page.evaluate(()=>!!document.fullscreenElement));await click('#full');mark('Enter and exit fullscreen');
 await click('#settings');await click('[data-preset=beautiful]');await click('#form-overlay');await click('#close');await wait(450);assert(await page.locator('#stats').isVisible());assert((await page.locator('#stats').textContent()).includes('Beautiful'.toLowerCase()));
 await click('#settings');await page.locator('#form-language').selectOption('nl');assert.equal(await page.locator('html').getAttribute('lang'),'nl');await page.locator('#form-language').selectOption('pl');await page.locator('#form-language').selectOption('en');await page.locator('#form-language').selectOption('es');
 await click('[data-preset=eco]');await click('#close');mark('Graphics presets, hidden performance overlay, four languages');
 await page.reload();await page.waitForFunction(()=>qa.actors?.length);st=await saved();assert.equal(st.friends.length,2);assert(Object.keys(st.env).length>0);assert.equal(Object.keys(st.plants).length,2);mark('World and friends persist after reload');
 await click('button[data-mode=explore]');await wait(150);await click('[data-shelf=beach]');await wait(220);await click('#action');await page.waitForFunction(()=>document.getElementById('hint').textContent==='¡Mira! Toca el huevo.',null,{timeout:14500});
 let egg=await hitWhere('egg');assert(egg);await at(egg);await wait(350);st=await saved();assert(st.friends.some(f=>f.baby));mark('Tap-to-move discovery and hatching',st.hatched);
 await click('#settings');await click('.reset-link');assert(await page.locator('.dialog-button.primary').isDisabled());await page.locator('#math').fill('0');assert(await page.locator('.dialog-button.primary').isDisabled());
 await click('.dialog-button:not(.primary)');await click('#close');assert.equal((await saved()).friends.length,3);mark('Protected reset rejects wrong answers and cancels safely');
 await page.setViewportSize({width:390,height:844});await click('#home');await wait(250);assert(await page.locator('.swatch').first().isVisible());const size=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);assert.equal(size[0],size[1]);mark('Portrait layout');
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);mark('No runtime network requests or JS errors');
 fs.writeFileSync('work/qa-results.json',JSON.stringify({meta,marks,errors,network},null,2));
 }catch(e){console.error('FAIL',e.stack);console.error('PAGE ERRORS',errors);await page.screenshot({path:'work/qa-failure.png'});console.error(await page.locator('#hint').textContent());process.exitCode=1}finally{await browser.close();}
}
module.exports={instrumentation,file};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
