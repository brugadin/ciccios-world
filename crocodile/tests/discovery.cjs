'use strict';
// An exploratory control pattern with a limited view of nearby food. It cannot
// see the rest of the animals, the passable routes, XP or the evolution stage.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {engine}=require('./common.cjs');
const e=engine();
function explore(seed){
  const w=new e.LagoonPhysics(),g=new e.LagoonAdventure(w);
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  let last=0,first=null,finish=null,activeUntil=2.0,restUntil=2.65,aim=0,home={x:-.2,z:.8},visit=0,throttle=.65;
  const stages=[];
  for(let i=0;i<120*1800&&finish===null;i++){
    const t=w.time,c=w.croc;
    if(t>=restUntil){
      activeUntil=t+1.0+random()*2.8;restUntil=activeUntil+.6+random()*2.7;
      throttle=.48+.42*random();
    }
    if(t>visit||Math.hypot(c.x-home.x,c.z-home.z)<.95){
      home={x:-5.0+10.3*random(),z:-1.95+5.95*random()};visit=t+4.5+3*random();
    }
    if(i%75===0){
      const mouthX=c.x+Math.cos(c.yaw)*c.length*.43,mouthZ=c.z+Math.sin(c.yaw)*c.length*.43;
      let nearby=null,range=1.45;
      for(const a of g.snapshot().animals){
        const distance=Math.hypot(a.x-mouthX,a.z-mouthZ);
        if(a.visible&&a.edible&&distance<range){nearby=a;range=distance;}
      }
      const target=nearby||home;
      aim=Math.round(Math.atan2(target.z-c.z,target.x-c.x)/(Math.PI/4))*(Math.PI/4);
    }
    const amount=t<activeUntil?throttle:0;
    w.advance(1/120,g.swimInput({dx:Math.cos(aim)*amount,dz:Math.sin(aim)*amount}),(world,x,z,dt)=>g.tick(world,x,z,dt));
    for(const event of g.events){
      if(event.id<=last)continue;last=event.id;
      if(first===null&&event.type==='eat')first=w.time;
      if(event.type==='grow')stages.push({stage:event.stage,seconds:w.time});
      if(event.type==='crown')finish=w.time;
    }
  }
  return{first,stages,finish,activeSeconds:g.activeTime,meals:g.eaten};
}
const runs=[91,735,1207].map(seed=>({seed,...explore(seed)}));
console.log(JSON.stringify(runs));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(runs,null,2));
assert.ok(runs.every(r=>r.first!==null&&r.stages.length===3&&r.finish!==null));
