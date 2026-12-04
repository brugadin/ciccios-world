'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function engine(){
  const box=vm.createContext({console});
  for(const s of ['game-data','physics','scene','swimmer','shore-wildlife','adventure','save','strings','performance'])
    vm.runInContext(fs.readFileSync(path.join(root,'src',s+'.js'),'utf8'),box,{filename:s+'.js'});
  return vm.runInContext('({LagoonPhysics,LagoonAdventure,SwimmerRig,LagoonSave,EVOLUTION,FAUNA,buildFor,stageFor,gameLanguage,FrameDirector})',box);
}
// A controller test player only knows the observed positions and its stick.
// Sample headings clear of the two real gate stones. No position writes.
function pilot(game,physics,time){
  const a=physics.croc,stage=game.stage,tipX=a.x+Math.cos(a.yaw)*a.length*.42,tipZ=a.z+Math.sin(a.yaw)*a.length*.42;
  const targets=game.animals.filter(f=>f.visible&&f.edible&&f.state!=='away');
  const weight={minnow:2,tadpole:2,skimmer:3,stripe:4,froglet:4,shrimp:4,crab:6,coral:7,sunfin:11,sandcrab:3};
  function cost(f){return Math.hypot(f.x-tipX,f.z-tipZ)-.25*weight[f.kind]-(stage===3&&f.kind==='sunfin'?100:0);}
  targets.sort((x,y)=>cost(x)-cost(y));let target=targets[0]||{x:-2,z:.3};
  let best=-Infinity,winner=0;
  let aim=Math.atan2(target.z-a.z,target.x-a.x);
  const memory=pilot.memory||(pilot.memory={x:a.x,z:a.z,t:time,until:0,heading:0});
  if(time-memory.t>2.4){
    if(Math.hypot(a.x-memory.x,a.z-memory.z)<.38){
      memory.heading=Math.atan2(.78-a.z,-.45-a.x);memory.until=time+2.2;
    }
    memory.t=time;memory.x=a.x;memory.z=a.z;
  }
  if(time<memory.until)aim=memory.heading;
  const rocks=physics.rocks.slice();
  for(const b of [physics.heavy,physics.log]){
    if(!b)continue;
    for(const f of [-.68,0,.68])rocks.push({x:b.x+f*b.half*Math.cos(b.yaw),z:b.z+f*b.half*Math.sin(b.yaw),radius:b.radius+.12});
  }
  for(let i=-10;i<=10;i++){
    const y=aim+i*Math.PI/10,dx=Math.cos(y),dz=Math.sin(y);
    let clearance=2;
    for(const r of rocks){
      const arm=Math.max(0,Math.min(1.50,(r.x-a.x)*dx+(r.z-a.z)*dz));
      clearance=Math.min(clearance,Math.hypot(a.x+arm*dx-r.x,a.z+arm*dz-r.z)-r.radius-a.radius*.74);
    }
    let score=2*Math.cos(y-aim)+.13*Math.cos(y-a.yaw)+Math.min(0,clearance-.12)*8;
    if(score>best){best=score;winner=y;}
  }
  return {dx:Math.cos(winner),dz:Math.sin(winner)};
}
module.exports={engine,pilot};
