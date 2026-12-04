'use strict';
const {engine}=require('./common.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const e=engine(),evidence={};
function fixture(xp=0){
  const w=new e.LagoonPhysics(),g=new e.LagoonAdventure(w,{xp}),r=new e.SwimmerRig(w);
  function step(x=0,z=0,stroke=false){const p=w.advance(1/120,g.swimInput({dx:x,dz:z,stroke}),(s,x,z,dt)=>{g.tick(s,x,z,dt);r.step(s,x,z,dt);});return g.decorate(w,r.pose(w,p));}
  return {w,g,r,step};
}
function clearPool(g){for(const f of g.population)f.until=Infinity;}
{
  const {w,g,step}=fixture();
  for(const [kind,reaction] of [['sandpiper','flutter'],['tortoise','hide'],['capybara','amble']]){
    const f=g.shoreAnimals.find(f=>f.kind===kind);
    Object.assign(w.croc,{x:f.x-w.croc.length*.37,z:f.z,yaw:0});
    for(let i=0;i<5;i++)g.moveAnimals(w,1/30);
    assert.equal(f.state,reaction);
  }
  const crab=g.population.find(f=>f.kind==='sandcrab');
  Object.assign(w.croc,{x:crab.x-w.croc.length*.42,z:crab.z,yaw:0});
  w.prevCroc={...w.croc};
  for(let i=0;i<85;i++)step(1,0);
  assert.ok(g.discovered.has('sandcrab')&&g.xp>=e.FAUNA.sandcrab.value,'Baby can catch a crab on the sand');
  assert.equal(g.health,1,'Approaching shore visitors is safe');
}
{
  const {w,g,step}=fixture();clearPool(g);const ph=[];
  w.croc.x=-2.4;w.croc.z=.4;w.prevCroc={...w.croc};
  let max=0,start=w.croc.yaw;
  for(const a of [-Math.PI/2,-Math.PI,-3*Math.PI/2,-2*Math.PI,-5*Math.PI/2]){
    for(let i=0;i<430&&Math.abs(w.croc.yaw-a)>.12;i++){const before=w.croc.yaw;const pose=step(Math.cos(a),Math.sin(a));max=Math.max(max,Math.abs(w.croc.yaw-before));ph.push(pose.a.phase);}
  }
  evidence.turn={degrees:(w.croc.yaw-start)*180/Math.PI,maxTickRadians:max};
  assert.ok(Math.abs(evidence.turn.degrees)>360&&max<.13);assert.ok(ph.every((p,i)=>!i||p>=ph[i-1]));
}
function testHeavy(xp){
  const {w,g,step}=fixture(xp);clearPool(g);const b=w.heavy;
  const stage=g.build.stage;
  assert.equal(e.LagoonPhysics.pushCue(w.log,stage),'push');
  assert.ok(w.rocks.every(rock=>e.LagoonPhysics.pushCue(rock,stage)==='fixed'));
  assert.equal(e.LagoonPhysics.pushCue(b,stage),stage>=2?'push':'grow');
  assert.ok(b.length>w.log.length&&b.radius>w.log.radius,'The heavy trunk looks larger before contact');
  const x=b.x,z=b.z,a=w.croc;const travel=a.length*.5+b.radius+.27;
  a.x=x;a.z=z-travel;a.yaw=Math.PI/2;w.prevCroc={...a};
  for(let i=0;i<210;i++)step(0,1);
  return {lodged:b.lodged,distance:Math.hypot(b.x-x,b.z-z),mass:b.mass,playerMass:a.mass,contact:w.counters.heavyPushes};
}
evidence.heavy=e.EVOLUTION.map(stage=>testHeavy(stage.xp));
assert.ok(evidence.heavy.slice(0,2).every(test=>test.distance===0&&test.lodged));
assert.ok(evidence.heavy.slice(2).every(test=>test.distance>.15&&!test.lodged));
{
  const key='crocodile-world.adventure.v1',mem=new Map();
  const storage=new e.LagoonSave(()=>({getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}));
  function push(xp,id,seconds){
    const w=new e.LagoonPhysics(),g=new e.LagoonAdventure(w,{xp});
    const b=w.beachObstacles.find(o=>o.id===id),x=b.x,z=b.z;
    const gap=w.croc.length/2+b.radius+.18;
    // Approach the side. The body, the play sign and the optional save use
    // the same obstacle through a real fixed-step contact.
    Object.assign(w.croc,{x,z:z-gap,yaw:Math.PI/2});
    for(let i=0;i<seconds*120;i++)w.advance(1/120,{dx:0,dz:1});
    return {w,g,b,moved:Math.hypot(b.x-x,b.z-z),cue:e.LagoonPhysics.pushCue(b,g.build.stage)};
  }
  for(const s of e.EVOLUTION){
    const trunk=push(s.xp,'palm-trunk',2.5),rock=push(s.xp,'shell-rock',2);
    const strong=s.xp>=e.EVOLUTION[2].xp;
    assert.equal(trunk.cue,strong?'push':'grow');
    assert.ok(strong?trunk.moved>.30:trunk.moved===0);
    assert.equal(rock.cue,'fixed');assert.equal(rock.moved,0);
    assert.ok(rock.w.croc.z<rock.b.z-rock.b.radius,'the fixed boulder stops the body');
  }
  const {w,g,b,moved,cue}=push(0,'cove-coconut',3);
  assert.equal(cue,'push');assert.ok(moved>1&&Math.abs(b.roll)>1,'a baby rolls a coconut');
  storage.save(g,w);
  const resumed=new e.LagoonPhysics();new e.LagoonAdventure(resumed,storage.progress());
  const restored=resumed.beachProps.find(prop=>prop.id===b.id);
  assert.deepEqual([restored.x,restored.z,restored.roll],[b.x,b.z,b.roll%(Math.PI*2)]);
  const bad=JSON.parse(mem.get(key));bad.beachProps[b.id].x=-999;
  bad.beachProps['palm-trunk']={x:10,z:-1,yaw:3};
  mem.set(key,JSON.stringify(bad));
  const fresh=new e.LagoonPhysics();new e.LagoonAdventure(fresh,storage.progress());
  assert.equal(fresh.beachProps.find(p=>p.id===b.id).x,9.55);
  assert.equal(fresh.beachProps.find(p=>p.id==='palm-trunk').x,15.10);
  function acceleration(x,z){
    const w=new e.LagoonPhysics();new e.LagoonAdventure(w);
    Object.assign(w.croc,{x,z,yaw:0,vx:1.6});
    w.drive(1,0,1/120);return w.croc.vx;
  }
  assert.ok(acceleration(16.68,-2.03)<acceleration(16.68,-3.9),'rippled sand resists a stride more than firm sand');
}
{
  const heavy={x:.66,z:3.63,yaw:-.31};
  for(const loose of [false,true]){
    const w=new e.LagoonPhysics();
    new e.LagoonAdventure(w,{xp:e.EVOLUTION[2].xp,loose,heavy});
    assert.equal(w.heavy.lodged,!loose);
    if(loose)assert.deepEqual([w.heavy.x,w.heavy.z,w.heavy.yaw],[heavy.x,heavy.z,heavy.yaw]);
    else assert.ok(w.heavy.x+w.heavy.length/2<w.rocks[1].x-w.rocks[1].radius-w.croc.length*.5);
  }
}
{
  // Two older body sizes reached this recess in extended steering tests.
  // A single cardinal stick direction must be sufficient to leave it.
  const exits=[];
  const nearlyKing=e.EVOLUTION[2].xp+.812*(e.EVOLUTION[3].xp-e.EVOLUTION[2].xp);
  for(const xp of [Math.round(nearlyKing),e.EVOLUTION[3].xp+11])for(const [x,z,yaw] of [[4.8,-2.08,0],[4.45,-2.46,-.08],[4.82,-2.57,.13]]){
    for(const [dx,dz] of [[-1,0],[0,1]]){
      const w=new e.LagoonPhysics();
      const g=new e.LagoonAdventure(w,{xp,croc:{x,z,yaw},log:{x:6.18,z:.8,yaw:1.57}});
      for(let i=0;i<720;i++)w.advance(1/120,g.swimInput({dx,dz}),(body,ix,iz,dt)=>g.tick(body,ix,iz,dt));
      const distance=Math.hypot(w.croc.x-x,w.croc.z-z);
      assert.ok(distance>3,'The adult swimmer can leave the far gate using one stick direction');
      exits.push({xp,start:[x,z,yaw],stick:[dx,dz],meters:distance});
    }
  }
  evidence.backBank=exits;
}
{
  // An adult can follow the old bank into the far cove, stop there, and
  // resume the return trip through the normal version-one save reader.
  const saved=require('./results/earned-save.json');
  const memory=new Map([['crocodile-world.adventure.v1',JSON.stringify(saved)]]);
  const storage=new e.LagoonSave(()=>({getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}));
  const old=storage.progress();
  assert.deepEqual([old.croc.x,old.croc.z],[saved.croc.x,saved.croc.z]);
  const w=new e.LagoonPhysics(),g=new e.LagoonAdventure(w,old);
  const steerTo=(world,game,x,z)=>{
    for(let i=0;i<120*20;i++){
      const dx=x-world.croc.x,dz=z-world.croc.z,distance=Math.hypot(dx,dz);
      if(distance<.35)return;
      world.advance(1/120,game.swimInput({dx:dx/distance,dz:dz/distance}),
        (sim,ix,iz,dt)=>game.tick(sim,ix,iz,dt));
    }
    assert.fail('Crocodile could not steer to ('+x+', '+z+')');
  };
  steerTo(w,g,1,-1.45);
  steerTo(w,g,4.95,-3.4);
  steerTo(w,g,19,-2.8);
  const restoredX=w.croc.x,restoredZ=w.croc.z;
  assert.ok(g.shoreAnimals.some(f=>f.x>18)&&g.population.some(f=>f.kind==='sandcrab'&&f.x>18));
  storage.save(g,w);
  const resumed=new e.LagoonPhysics(),continued=new e.LagoonAdventure(resumed,storage.progress());
  assert.deepEqual([resumed.croc.x,resumed.croc.z],[restoredX,restoredZ]);
  assert.equal(continued.crowned,true);
  steerTo(resumed,continued,18.6,4.35);
  steerTo(resumed,continued,18.5,-2.8);
  steerTo(resumed,continued,5.3,-3);
  evidence.farBeach={savedX:restoredX,savedZ:restoredZ,returnedX:resumed.croc.x};
}
{
  const {w,g,step}=fixture(52);clearPool(g);const f=g.population.find(f=>f.kind==='crab');
  Object.assign(f,{until:0,x:w.croc.x+w.croc.length*.425,z:w.croc.z,hx:w.croc.x+1.1,hz:w.croc.z,state:'guard'});
  const xp=g.xp;let lowest=1,stunned=false;
  for(let i=0;i<800;i++){step(i<9?1:0,0);lowest=Math.min(lowest,g.health);stunned||=g.stun>0;}
  assert.ok(stunned&&lowest<1&&g.health===1&&g.xp===xp&&g.stun===0);
  evidence.recovery={lowestHealth:lowest,endHealth:g.health,retainedXP:g.xp};
}
{
  const {w,g,step}=fixture();clearPool(g);const b=w.croc;
  const f=g.population[0];Object.assign(f,{until:0,x:b.x+1.0,z:b.z,hx:b.x+1.0,hz:b.z});
  step(1,0);assert.ok(g.hunt);
  // Move the existing log for this isolated impact fixture. Its normal impulse
  // is still resolved by the production contact solver.
  const wood=w.log;wood.x=b.x+b.length*.5+wood.radius-.015;wood.z=b.z;wood.yaw=Math.PI/2;
  wood.vx=-2.0;
  let interrupted=false,maxBrace=0,recovery=false,prev=0;
  for(let i=0;i<260;i++){const sk=step(i<130?1:0,0).a;maxBrace=Math.max(maxBrace,sk.braceLoad);assert.ok(sk.phase>=prev);prev=sk.phase;
    interrupted||=g.events.some(v=>v.type==='interrupted');recovery||=g.behaviour()==='recovering';}
  evidence.interruption={interrupted,recovery,maxBrace,currentState:g.behaviour(),eaten:g.eaten};
  assert.ok(interrupted&&recovery&&maxBrace>.28&&g.eaten>=1);
}
{
  const {w,g,step}=fixture();
  for(let i=0;i<120*90;i++)step();
  assert.equal(g.xp,0);assert.equal(g.hungerTime,0);assert.equal(g.health,1);
  const start=g.assist;clearPool(g);
  let peakAssist=start;
  for(let i=0;i<120*16;i++){step(-.8,0);peakAssist=Math.max(peakAssist,g.assist);}
  const staged=g.population.some(f=>f.visitor&&Number.isFinite(f.emerged));
  assert.ok(staged&&peakAssist>start+.035&&peakAssist<=.88);
  const pts=[];for(const s of [-1,1])pts.push([w.croc.x+s*w.croc.half*Math.cos(w.croc.yaw),w.croc.z+s*w.croc.half*Math.sin(w.croc.yaw)]);
  for(const [x,z] of pts)assert.ok(x>=w.bounds.left+w.croc.radius-.025&&x<=w.bounds.right-w.croc.radius+.025&&z>=w.bounds.back+w.croc.radius-.025&&z<=w.bounds.front-w.croc.radius+.025);
  evidence.assistance={idleSeconds:90,idleXP:0,start,peak:peakAssist,end:g.assist,visit:staged,bankHits:w.counters.bankHits};
}
{
  const mem=new Map(),store=new e.LagoonSave(()=>({getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}));
  mem.set('crocodile-world.adventure.v1','{oops');assert.equal(store.progress(),null);
  mem.set('crocodile-world.adventure.v1',JSON.stringify({version:99,xp:44,eaten:18}));assert.equal(store.progress(),null);
  const earned=e.EVOLUTION[3].xp+9;
  const {w,g}=fixture(earned);g.sunVisits=1;g.eaten=82;g.crowned=true;store.save(g,w);
  const load=store.progress();assert.ok(load.crowned&&load.sunVisits===1&&load.eaten===82&&load.xp===earned);
  assert.equal(e.gameLanguage('auto',['fr-FR','pl-PL']),'pl');assert.equal(e.gameLanguage('es',['nl-NL']),'es');
  evidence.storage={invalidFiles:2,restored:load.xp};
}
console.log(JSON.stringify(evidence));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(evidence,null,2));
