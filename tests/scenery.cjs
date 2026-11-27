const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {instrumentation,file}=require('./qa.cjs');

async function main(){
  const browser=await chromium.launch({channel:process.env.DINO_BROWSER||'chrome',headless:true});
  try{
    const page=await browser.newPage({locale:'es-DO',viewport:{width:1100,height:820},offline:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(instrumentation);
    await page.goto(file);const tap=s=>page.locator(s).tap();await tap('button[data-mode=explore]');
    const places=await page.evaluate(()=>{const s=DinoWorldData.load();return DinoArchipelago.create(IslandArt.create(),{},s.env,new Map(),s).places;});
    async function visit(stop,group,shortcut=false){
      if(shortcut)await tap('[data-shelf='+stop+']');else{await tap('#island-map');await tap('[data-stop='+stop+']');await page.locator('#dialog').waitFor({state:'hidden'});}
      await page.waitForFunction(({p,group})=>{
        const a=qa.actors.find(a=>a.kind==='kid');if(!a||qa.actors.some(a=>a.kind==='balloon'))return false;
        return Math.hypot(a.x-p[0],a.z-p[1])<11&&qa.r.landChunks.some(c=>c.boxes.some(b=>b.group===group));
      },{p:places[stop],group},{timeout:15500});
    }
    async function openWater(){return page.evaluate(()=>{
      const r=qa.r,rect=scene.getBoundingClientRect();
      for(let j=0;j<18;j++)for(let i=0;i<22;i++){
        const u=.23+.025*i,v=.16+.027*j,x=rect.x+u*rect.width,y=rect.y+v*rect.height;
        if(document.elementFromPoint(x,y)!==scene)continue;
        const h=r.pickWorld(r.ray(u,v),b=>!['glint','foam','puff','cloud'].includes(b.group));
        if(h?.box.group==='freshwater'&&h.normal[1]>.9&&Math.abs(h.point[0]-h.box.x)<h.box.w/2-.55
          &&Math.abs(h.point[2]-h.box.z)<h.box.d/2-.55)return [x,y,h.point[1]];
      }throw Error('No reachable open water on the screen');
    });}
    await visit('lagoon','ducks',true);
    const shore=await page.evaluate(()=>{const a=qa.actors.find(a=>a.kind==='kid');return [a.x,a.z];});
    const wet=await openWater();await page.touchscreen.tap(wet[0],wet[1]);await page.waitForFunction(()=>qa.parts.some(p=>p.ripple&&p.life>0));
    assert.deepEqual(await page.evaluate(()=>{const a=qa.actors.find(a=>a.kind==='kid');return [a.x,a.z];}),shore);
    await visit('upperLake','freshwater');await tap('button[data-mode=build]');await tap('[data-tool=block]');
    const high=await openWater();assert(high[2]>5);await page.touchscreen.tap(high[0],high[1]);
    await page.waitForFunction(y=>Object.keys(DinoWorldData.load().blocks).some(k=>Math.abs(+k.split(',')[1]-.5-y)<.04),high[2]);
    await tap('#undo');await page.waitForFunction(()=>Object.keys(DinoWorldData.load().blocks).length===0);
    await tap('button[data-mode=explore]');
    await visit('spring','spring');
    assert(await page.evaluate(()=>qa.r.landChunks.some(c=>c.boxes.some(b=>b.motion==='cascade'))));
    await visit('pinwheels','pinwheel');
    assert(await page.evaluate(()=>qa.r.landChunks.some(c=>c.boxes.some(b=>b.motion==='butterfly'))));
    await tap('button[data-mode=build]');await tap('[data-tool=paint]');await tap('[data-colour="7"]');
    const blade=await page.evaluate(()=>{const r=qa.r,rect=scene.getBoundingClientRect();
      for(const b of r.landChunks.flatMap(c=>c.boxes)){if(b.motion!=='pinwheel')continue;
        const [px,py]=b.pivot,angle=r.time*1.35+b.phase,c=Math.cos(angle),s=Math.sin(angle),dx=b.x-px,dy=b.y-py;
        const [u,v]=r.project([px+c*dx-s*dy,py+s*dx+c*dy,b.z]);
        const x=rect.x+u*rect.width,y=rect.y+v*rect.height;if(document.elementFromPoint(x,y)!==scene)continue;
        if(r.pickWorld(r.ray(u,v))?.box.id===b.id)return [x,y];
      }throw Error('No painted blade in the visible rotor');});
    await page.touchscreen.tap(...blade);await page.waitForFunction(()=>Object.entries(DinoWorldData.load().env).some(([id,c])=>/^w\d+p/.test(id)&&c==='#9c87ce'));
    await tap('button[data-mode=race]');await tap('#erase-piece');await tap('[data-shelf=clearTrack]');
    await tap('button[data-mode=explore]');await tap('#island-map');
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>document.querySelector('.island-chart canvas')?.height===488);
    assert.equal(await page.locator('[data-stop=field]').getAttribute('aria-label'),'Pradera');
    const boxes=await page.locator('[data-stop]').evaluateAll(p=>{
      const map=document.querySelector('.island-chart').getBoundingClientRect();
      return p.map(b=>{const r=b.getBoundingClientRect();return [r.x-map.x,r.y-map.y,r.width,r.height,map.width,map.height];});});
    for(const [i,[x,y,w,h,mw,mh]] of boxes.entries()){
      assert(x>=0&&y>=0&&w>=44&&h>=44&&x+w<=mw&&y+h<=mh);
      for(const [xx,yy] of boxes.slice(i+1))assert(Math.abs(x-xx)>=w||Math.abs(y-yy)>=h,'map touch targets overlap');
    }
    await tap('[data-stop=field]');await page.locator('#dialog').waitFor({state:'hidden'});
    await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>DinoWorldData.load().courses.starter),undefined);
    assert.deepEqual(errors,[]);console.log('PASS lake visits, duck habitat, touch ripples, building above the upland lake, animated falls and butterflies, painting a rotating blade and the cleared oval on a portrait map');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
