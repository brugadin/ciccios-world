'use strict';
const {engine,pilot}=require('./common.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const E=engine(),w=new E.LagoonPhysics(),g=new E.LagoonAdventure(w),rig=new E.SwimmerRig(w);
const milestones=[],kinds=new Set(),behaviours=new Set();let last=0,control={},stuns=0,clearAt=0,peakBrace=0,prevPhase=0,firstMeal=null;
for(let i=0;i<120*1500&&!clearAt;i++){
  if(i%18===0)control=pilot(g.snapshot(),w.pose(),w.time);
  w.advance(1/120,g.swimInput(control),(world,dx,dz,dt)=>{g.tick(world,dx,dz,dt);rig.step(world,dx,dz,dt);});
  const skin=g.decorate(w,rig.pose(w,w.pose())).a;
  assert.ok(skin.phase>=prevPhase-.00001);prevPhase=skin.phase;peakBrace=Math.max(peakBrace,skin.braceLoad);
  if(i%30===0)for(const f of g.population)behaviours.add(f.state);
  for(const e of g.events){if(e.id<=last)continue;last=e.id;
    if(e.type==='eat'){kinds.add(e.kind);if(firstMeal===null)firstMeal=w.time;}
    if(e.type==='grow')milestones.push({stage:e.stage,time:+w.time.toFixed(2),xp:g.xp});
    if(e.type==='startle')stuns++;if(e.type==='crown')clearAt=w.time;
  }
}
const result={firstMeal,stages:milestones,clearAt,eaten:g.eaten,xp:g.xp,peakBrace,stuns,animals:[...kinds],behaviours:[...behaviours],log:w.counters.logPushes,assist:g.assist};
console.log(JSON.stringify(result));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
assert.ok(clearAt>0&&milestones.length===3);assert.ok(firstMeal<10);assert.ok(peakBrace>.35);
if(process.argv[3]){
  const store=new E.LagoonSave(()=>({setItem:(_key,value)=>fs.writeFileSync(process.argv[3],value)}));
  store.save(g,w);
}
