const assert = require('node:assert/strict');
require('../game/island.js');
require('../game/dinosaurs.js');
require('../game/highlands.js');
require('../game/waterways.js');
require('../game/archipelago.js');
require('../game/race.js');
require('../game/words.js');
require('../game/world.js');

const home = IslandArt.create();
const renderer = {chunks: boxes => [{boxes}], release() {}};
const atlas = DinoArchipelago.create(home, renderer, {}, new Map());

// Count one connected land mass. Wooden piers across the sea do not count.
function measure(heightAt, extent) {
  const width = extent * 2 + 1, count = width * width;
  const dry = new Uint8Array(count), queue = new Int32Array(count);
  for (let z = -extent; z <= extent; z++) for (let x = -extent; x <= extent; x++) {
    const h = heightAt(x, z);
    if (h >= 0 && h !== .16) dry[(z + extent) * width + x + extent] = 1;
  }
  let read = 0, write = 0, xmin = extent, xmax = -extent, zmin = extent, zmax = -extent;
  function visit(i) { if (dry[i] === 1) { dry[i] = 2; queue[write++] = i; } }
  visit((extent + 3) * width + extent + 2);
  while (read < write) {
    const i = queue[read++], x = i % width - extent, z = Math.floor(i / width) - extent;
    xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
    zmin = Math.min(zmin, z); zmax = Math.max(zmax, z);
    assert(Math.abs(x) < extent && Math.abs(z) < extent, 'island fits inside measurement');
    visit(i - 1); visit(i + 1); visit(i - width); visit(i + width);
  }
  return {width: xmax-xmin+1, depth: zmax-zmin+1, landBlocks: write};
}
const before = measure(home.heightAt, 32), after = measure(atlas.heightAt, 382);
for (const key of ['width','depth','landBlocks']) assert(after[key] >= before[key] * 10);

const course = DinoRace.starterAt(DinoArchipelago.meadowOffset), track = DinoRace.make(course);
assert(track.length >= 39.241 * 10);
for (let d = 0; d < track.length; d += .25) for (const lane of [-4,-2,0,2,4]) {
  const p = track.at(d, lane);
  assert.equal(atlas.heightAt(p.x, p.z), 0, 'starter road is level across its full width');
}
for (const origin of [[0,0],[-768,0],[-7680,12288],[64000000-256,-32000256]]) {
  const size = DinoArchipelago.islandSize, ox = Math.round(origin[0]/size)*size, oz = Math.round(origin[1]/size)*size;
  for (const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    for (let i = 0; i <= size; i++) assert(atlas.heightAt(ox+dx*i,oz+dz*i) >= 0);
    const start = [ox+dx*(size/2-12),oz+dz*(size/2-12)], end = [start[0]+24*dx,start[1]+24*dz];
    assert.deepEqual(DinoWorldData.path(start,end,atlas.heightAt).at(-1), end);
  }
}
console.log('PASS connected home island, level starter circuit and crossings', JSON.stringify({before,after,lapBlocks:+track.length.toFixed(2)}));

let dry=0,raised=0,peak=0;
for(let z=-270;z<=270;z+=4)for(let x=-290;x<=290;x+=4){
  const y=atlas.heightAt(x,z);if(y<0)continue;dry++;if(y>=.7)raised++;peak=Math.max(peak,y);
}
assert(raised/dry>.65);assert(peak>=8);
const [mx,mz]=DinoArchipelago.meadowOffset;
for(let x=-22;x<=22;x++)for(let z=41;z<=65;z++)assert.equal(atlas.heightAt(mx+x,mz+z),0);
for(let i=0;i<9;i++)atlas.stream(mx,mz,true);
const props=renderer.landChunks.flatMap(c=>c.boxes).filter(b=>b.isProp);
assert(['canopy','blossom','fern','shrubs','stones','spring','pinwheel'].every(k=>props.some(b=>b.group===k)));
for(const b of props){const x=b.pivot?b.pivot[0]:b.x,z=b.z;
  const distance=Math.abs(Math.hypot(Math.max(Math.abs(x-mx)-54,0),z-mz)-32);
  assert(distance>4.5+(b.sweep||Math.hypot(b.w,b.d)/2),'generated scenery encroaches on the track: '+b.id);}
const [sx,sz]=atlas.places.spring;
const falls=Array.from({length:7},(_,i)=>atlas.waterSurface(sx+2,sz-10+4*i));
for(let i=1;i<falls.length;i++)assert(Math.abs(falls[i-1]-falls[i]-.72)<.001);
assert(props.some(b=>b.motion==='cascade'));assert(props.some(b=>b.motion==='pinwheel'));

// Reopen a pre-hills world, including an empty starter lot and a custom
// course. Heights underneath the house, painted floor, and whole old course
// must survive both migration and a second launch.
let stored=JSON.stringify({version:1,landVersion:2,meadow:[128,64],blocks:{'-98,0.5,84':'#f2cd87'},
  tiles:{'-112,82':'#81bb99'},courses:{t8:{start:[-98,72],flags:[[-86,106],[-48,72]],wide:true}}});
global.localStorage={getItem:()=>stored,setItem:(_,value)=>{stored=value;}};
const migrated=DinoWorldData.load();assert.equal(migrated.landVersion,4);assert.equal(migrated.courses.starter,undefined);
assert(migrated.terrainPatches.length>0);const kept=DinoArchipelago.create(IslandArt.create(),renderer,{},new Map(),migrated);
assert.equal(kept.heightAt(-98,84),0);assert.equal(kept.heightAt(-112,82),0);
const oldCourse=DinoRace.make(migrated.courses.t8);
for(let d=0;d<oldCourse.length;d+=.5){const p=oldCourse.at(d);assert.equal(kept.heightAt(p.x,p.z),0);}
DinoWorldData.write(migrated);assert.deepEqual(DinoWorldData.load().terrainPatches,migrated.terrainPatches);
console.log('PASS terraced terrain, clear building lawn and whole race corridor, varied vegetation, moving landmarks and preserved v2 foundations',JSON.stringify({raisedPercent:Math.round(100*raised/dry),peak,waterfallDrop:falls[0]-falls.at(-1)}));

// Proximity uses world positions on both sides of the Rex, also on tight
// custom courses where two parallel stretches can be close together.
for(const side of [-1,1]){
  const rex={body:{x:0,z:0,yaw:0,ground:0},bite:{time:-1,wait:0}},pal={body:{x:0,z:8*side,ground:0}},team=[rex,pal];
  for(let i=0;i<180;i++)assert.equal(DinoRace.chomp(rex,team,1/60,false),false);
  assert.equal(rex.body.jaw||0,0);pal.body.z=1.8*side;let peakJaw=0,maxTurn=0,snaps=0;
  for(let i=0;i<120;i++){if(DinoRace.chomp(rex,team,1/60,false))snaps++;peakJaw=Math.max(peakJaw,rex.body.jaw||0);maxTurn=Math.max(maxTurn,(rex.body.headTurn||0)*side);}
  assert(peakJaw>.95&&maxTurn>.5);assert.equal(snaps,1);assert.equal(rex.body.jaw,0);assert.equal(pal.body.z,1.8*side);
}
assert(DinoRace.speeds.slice(1).every(speed=>speed<DinoRace.speeds[0]&&speed>DinoRace.speeds[0]*.96));
console.log('PASS close-only playful chomps, both turn directions, cooldown and gentle race pace');

// Flood along the actual two-block surface, only horizontally or downhill.
// Reach both the duck lagoon and an ocean cell beyond the island coast.
function followRiver(start){
  const todo=[start],seen=new Set([start.join(',')]);let sea=false;
  for(let i=0;i<todo.length;i++){
    const [x,z]=todo[i],y=atlas.waterSurface(x,z);assert(y!==null);
    for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
      const xx=x+dx,zz=z+dz,id=xx+','+zz;if(seen.has(id))continue;
      const next=atlas.waterSurface(xx,zz);
      if(next===null){if(y<0&&atlas.heightAt(xx,zz)<0&&Math.abs(xx)>260)sea=true;continue;}
      if(next<=y){seen.add(id);todo.push([xx,zz]);}
    }
  }
  return {sea,seen};
}
const head=[sx+2-6+1,sz-55],watercourse=followRiver(head),lagoon=atlas.places.lagoon;
assert(watercourse.sea);assert(watercourse.seen.has((lagoon[0]|1)+','+((lagoon[1]-19)|1)));
assert(watercourse.seen.size>900);assert(atlas.heightAt(...head)<0);
for(const stop of ['upperLake','lagoon'])assert(atlas.heightAt(...atlas.places[stop])>=0,'dry lakeshore landing');
for(const [x,z] of [head,[lagoon[0],lagoon[1]-19]])assert(atlas.mapColor(x,z).startsWith('#4'),'deep water appears on the map');
for(let i=0;i<9;i++)atlas.stream(...lagoon,true);
const wetland=renderer.landChunks.flatMap(c=>c.boxes);
for(const k of ['freshwater','riverFoam','ducks','reeds','lily','willow','jetty'])assert(wetland.some(b=>b.group===k),k+' is resident');
for(const stop of ['upperLake','lagoon']){
  const [x,z]=atlas.places[stop];assert(atlas.waterSurface(x,z)!==null);
  const planks=wetland.filter(b=>b.group==='jetty'&&b.w>2&&Math.abs(x-b.x)<.01&&Math.abs(z-b.z)<.01);
  if(stop==='lagoon')assert(planks.some(b=>Math.abs(b.y+b.h/2-atlas.heightAt(x,z))<.001));
  const path=DinoWorldData.path([x,z+7],[x,z],atlas.heightAt);assert.deepEqual(path.at(-1),[x,z]);
}
const shade=atlas.mapColor(...head);
for(const [x,z] of [[768*3,-768],[0,768*2],[64000,-32000],head])for(let i=0;i<9;i++)atlas.stream(x,z,true);
assert.equal(atlas.mapColor(...head),shade);
// A house and a painted tile on the v3 hills retain their original elevations.
stored=JSON.stringify({version:1,landVersion:3,terrainPatches:[],meadow:[128,64],courses:{},blocks:{'90,4.1,-46':'#ff8f68'},tiles:{'104,-52':'#bfe6c4'}});
const hills=DinoWorldData.load();assert.equal(hills.landVersion,4);assert.deepEqual(hills.terrainPatches,[]);
const protectedAtlas=DinoArchipelago.create(IslandArt.create(),renderer,{},new Map(),hills);
for(const [x,z,old] of [[90,-46,3.6],[104,-52,2.16]]){
  assert.equal(protectedAtlas.waterSurface(x,z),null);assert(Math.abs(protectedAtlas.heightAt(x,z)-old)<.001);
}
assert.notDeepEqual(protectedAtlas.places.lagoon,lagoon);
DinoWorldData.write(hills);const reopened=DinoWorldData.load();assert.deepEqual(reopened.waterPatches,hills.waterPatches);
assert.deepEqual(DinoArchipelago.create(IslandArt.create(),renderer,{},new Map(),reopened).places,protectedAtlas.places);
console.log('PASS connected upland lake, falls, river, lagoon and sea, dry landings, wetland habitats and stable v3 creations',watercourse.seen.size,'connected water cells');
