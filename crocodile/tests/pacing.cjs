'use strict';
const {engine,pilot}=require('./common.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const e=engine(),w=new e.LagoonPhysics(),g=new e.LagoonAdventure(w);let last=0,aim={dx:0,dz:0},first=null,finish=null;
const stages=[];
for(let i=0;i<120*1800&&!finish;i++){
  if(i%86===0)aim=pilot(g.snapshot(),w.pose(),w.time);
  // A scripted, intermittent explorer, not a human or developmental study.
  const moving=(i%398)<222;
  const jitter=.12*Math.sin(w.time*1.26);
  const raw={dx:moving?.73*(aim.dx-jitter*aim.dz):0,dz:moving?.73*(aim.dz+jitter*aim.dx):0};
  w.advance(1/120,g.swimInput(raw),(world,x,z,dt)=>g.tick(world,x,z,dt));
  for(const event of g.events){if(event.id<=last)continue;last=event.id;
    if(event.type==='eat'&&first===null)first=w.time;
    if(event.type==='grow')stages.push({stage:event.stage,seconds:w.time});
    if(event.type==='crown')finish=w.time;
  }
}
const run={first,stages,finish,activeTime:g.activeTime,eaten:g.eaten};
console.log(JSON.stringify(run));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(run,null,2));
assert.ok(finish&&first<10);
