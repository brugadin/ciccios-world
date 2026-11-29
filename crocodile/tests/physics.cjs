/* Runs the same fixed-tick module as the browser. No DOM or dependencies. */
'use strict';
const assert=require('node:assert/strict');
const LagoonPhysics=require('../src/physics.js');
const evidence={};

function close(actual,wanted,tolerance,label){
  assert.ok(Math.abs(actual-wanted)<=tolerance,`${label}: ${actual} vs ${wanted}`);
}
function run(world,hz,seconds,input){
  let pose;
  for(let frame=0;frame<Math.round(hz*seconds);frame++)pose=world.advance(1/hz,input);
  return pose;
}
function stateVector(world){
  return [world.time,world.croc.x,world.croc.z,world.croc.yaw,world.croc.phase,
    world.log.x,world.log.z,world.log.yaw,world.log.vx,world.log.vz,world.log.omega,world.finishCount];
}

// Apply the same incoming mass, speed and heading to three contact points.
// Use the first tick to isolate contact torque from any later rock or current.
function hit(offset){
  const w=new LagoonPhysics();
  Object.assign(w.log,{x:-1.6,z:.8,yaw:Math.PI/2});
  Object.assign(w.croc,{x:-3.33,z:.8+offset,vx:2});
  w.advance(LagoonPhysics.tick,{});
  const contact=w.contacts.find(a=>a.kind==='croc-log');
  assert.ok(contact&&contact.impulse>0);
  return {forwardSpeed:w.log.vx,angularSpeed:w.log.omega,impulse:contact.impulse};
}
const center=hit(0),upper=hit(-.82),lower=hit(.82);
assert.ok(center.forwardSpeed>1);
close(center.angularSpeed,0,1e-10,'central torque');
assert.ok(upper.angularSpeed>.65&&lower.angularSpeed<-.65);
close(upper.angularSpeed,-lower.angularSpeed,1e-9,'opposing impulses');
assert.ok(center.forwardSpeed>upper.forwardSpeed);
evidence.firstImpact={center,upper,lower};

const idle=new LagoonPhysics(),idleStart={...idle.log};
run(idle,30,120,{});
for(const k of ['x','z','yaw','vx','vz','omega'])close(idle.log[k],idleStart[k],1e-9,'idle '+k);
assert.equal(idle.finishCount,0);
const entering=new LagoonPhysics();
Object.assign(entering.log,{x:2.3,z:.6,yaw:0});
run(entering,60,12,{});
assert.ok(entering.log.x>5 && entering.finishCount===1,'local current carries an aligned log through gap');
evidence.currentPass={startX:2.3,endX:entering.log.x,count:entering.finishCount};

// Normal controls only from the real starting pose. Samples align at the
// same simulation instants in all display modes (0.2 seconds and 8 seconds).
function route(hz,sign){
  const w=new LagoonPhysics();
  run(w,hz,.2,{dx:0,dz:sign});
  let first=-1,spin=0,passed=-1,passCount=0;
  for(let frame=0;frame<8*hz;frame++){
    const p=w.advance(1/hz,{dx:1,dz:0});
    if(first<0&&p.counters.logPushes>0)first=w.time;
    if(first>=0&&w.time<first+.42&&Math.abs(w.log.omega)>Math.abs(spin))spin=w.log.omega;
    if(p.finishCount>passCount){passed=w.time;passCount=p.finishCount;}
  }
  assert.equal(w.finishCount,1,'whole log passage using directional controls');
  return {state:stateVector(w),passed,spin};
}
const sixty=route(60,-1),thirty=route(30,-1),oneTwenty=route(120,-1),otherEnd=route(60,1);
for(const alternative of [thirty,oneTwenty]){
  for(let i=0;i<sixty.state.length;i++)close(sixty.state[i],alternative.state[i],1e-10,'cross-cadence field '+i);
}
assert.ok(sixty.spin>.5 && otherEnd.spin<-.45);
evidence.playableRoutes={upThenRight:sixty,downThenRight:otherEnd,identicalSimulationHz:[30,60,120]};

// Passing the same vertical line by going around either rock cannot score.
for(const z of [-2.25,4.6]){
  const w=new LagoonPhysics();
  Object.assign(w.log,{x:2.16,z,yaw:0,vx:4});
  run(w,60,3,{});
  assert.ok(w.log.x>4.9,'bypass crosses the goal line');
  assert.equal(w.finishCount,0,'outside the gap');
}
const stroked=new LagoonPhysics();
stroked.advance(LagoonPhysics.tick/2,{stroke:true});
assert.equal(stroked.croc.vx,0);
stroked.advance(LagoonPhysics.tick/2,{stroke:false});
assert.ok(stroked.croc.vx>1,'stroke retained until next fixed update');
run(stroked,60,2,{});
stroked.reset();
assert.deepEqual(stateVector(stroked),stateVector(new LagoonPhysics()),'reset restores exact initial state');

// Drive into every bank. A pinned nose and an off-axis impact should stay
// bounded while the stroke animation returns from a brace when contact ends.
const perimeter=new LagoonPhysics();
let worstOutside=0,maxBrace=0;
for(const dir of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
  for(let i=0;i<390;i++){
    const p=perimeter.advance(1/60,{dx:dir[0],dz:dir[1],stroke:i%40===0});
    maxBrace=Math.max(maxBrace,p.croc.brace);
    for(const a of [perimeter.croc,perimeter.log]){
      const radX=a.half*Math.abs(Math.cos(a.yaw))+a.radius;
      const radZ=a.half*Math.abs(Math.sin(a.yaw))+a.radius;
      const b=perimeter.bounds;
      worstOutside=Math.max(worstOutside,b.left-(a.x-radX),a.x+radX-b.right,b.back-(a.z-radZ),a.z+radZ-b.front);
    }
    assert.ok(stateVector(perimeter).every(Number.isFinite));
  }
}
assert.ok(worstOutside<.015,`bank penetration ${worstOutside}`);
assert.ok(maxBrace>.4);
run(perimeter,60,2.1,{dx:1,dz:-.5});
run(perimeter,60,.8,{});
assert.equal(perimeter.croc.contact,null,'swimmer has left the bank');
assert.ok(perimeter.croc.brace<.05,'brace decays after separation');
evidence.boundsAndRecovery={worstOutside,maxBrace,afterSeparation:perimeter.croc.brace};
console.log(JSON.stringify(evidence,null,2));
