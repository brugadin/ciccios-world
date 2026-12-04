/* Read the solved body after each physics tick. The visible pose can yield
   at a joint without feeding a visual correction back into the collision. */
const PADDLE_KEYS=[
  // Phase, forward reach, lateral sweep, lift.
  [0,-.035,-.032,.012], [.20,.110,.025,.067], [.37,.125,.086,.022],
  [.70,-.129,.113,-.072], [.87,-.087,-.003,-.030], [1,-.035,-.032,.012]
];
const PADDLE_PHASES=[0,.51,.50,.02];
const RIPPLE_LIFE=2.15;
const limitAngle=(value,max)=>Math.max(-max,Math.min(max,value));
const blendTo=(start,end,t)=>start+(end-start)*t;
const follow=(start,end,dt,seconds)=>blendTo(start,end,-Math.expm1(-dt/seconds));

function samplePaddles(phase,effort,brace,side){
  const positions=new Float32Array(12);
  for(let limb=0;limb<4;limb++){
    const p=(phase/(2*Math.PI)+PADDLE_PHASES[limb])%1;
    let key=1;
    while(PADDLE_KEYS[key][0]<p)key++;
    const from=PADDLE_KEYS[key-1],to=PADDLE_KEYS[key];
    const u=(p-from[0])/(to[0]-from[0]),weight=u*u*(3-2*u);
    const sign=limb%2?-1:1,front=limb<2;
    const load=Math.min(1,brace*(1+.62*sign*side))*(front?1:.72);
    const amp=.18+.82*effort;
    const freeX=blendTo(from[1],to[1],weight)*amp;
    const freeZ=blendTo(from[2],to[2],weight)*amp;
    const freeY=blendTo(from[3],to[3],weight)*amp;
    positions[3*limb]=blendTo(freeX,front?.145:-.095,load);
    positions[3*limb+1]=blendTo(freeY,front?.048:-.025,load);
    positions[3*limb+2]=sign*blendTo(freeZ,front?.105:.065,load);
  }
  return positions;
}

// The toes stay low through the long support stroke, then clear the ground
// on the shorter return. Opposite front and rear feet support the torso together.
function blendWalk(feet,phase,effort,ground,bob){
  for(let leg=0;leg<4;leg++){
    const sign=leg%2?-1:1;
    const cycle=(phase/(2*Math.PI)+(leg===1||leg===2?.5:0))%1;
    const stance=.60, swing=Math.max(0,(cycle-stance)/(1-stance));
    const reach=cycle<stance?1-2*cycle/stance:-Math.cos(Math.PI*swing);
    const lift=Math.sin(Math.PI*swing);
    const i=leg*3;
    feet[i]=blendTo(feet[i],.28*reach*effort,ground);
    feet[i+1]=blendTo(feet[i+1],-.185-bob+.235*lift*effort,ground);
    feet[i+2]=blendTo(feet[i+2],sign*(.020+.057*lift*effort),ground);
  }
}

// Positions along the bent swimmer are also used as water emitters. A mark
// stores this result at emission and subsequently travels with the local water.
function swimmerPoint(body,x,z,lag,lead,effort){
  const ramp=(v)=>{const k=Math.max(0,Math.min(1,v));return k*k*(3-2*k);};
  const tail=1-ramp((x+1.51)/1.25),head=ramp((x-.26)/.36);
  const bend=tail*(lag+.14*effort*Math.sin(body.phase+3.6*x))+head*lead;
  const size=body.size??(body.length?body.length/3.05:1);
  const pivot=x<0?-.26:.33,globalAngle=body.yaw+bend;
  return [
    body.x+size*(pivot*Math.cos(body.yaw)+(x-pivot)*Math.cos(globalAngle)-z*Math.sin(globalAngle)),
    body.z+size*(pivot*Math.sin(body.yaw)+(x-pivot)*Math.sin(globalAngle)+z*Math.cos(globalAngle))
  ];
}

class SwimmerRig {
  constructor(world){this.reset(world);}
  reset(world){
    this.current={tailYaw:world.croc.yaw,headLead:0,load:0,side:0,walkPhase:0,walkEffort:0};
    this.previous={...this.current};
    this.marks=[];this.trail=[];
    this.nextMark=world.time;this.nextSample=world.time;this.markId=0;
  }
  step(world,dx,dz,dt){
    const body=world.croc,last=this.current;
    const co=Math.cos(body.yaw),si=Math.sin(body.yaw);
    const aiming=Math.hypot(dx,dz)>.015;
    // Signed angle in torso space stays continuous at the ±pi world heading seam.
    let aim=aiming?Math.atan2(dz*co-dx*si,dx*co+dz*si):0;
    // A directly astern target has two equally short paths. Follow the side
    // the solver has actually committed to when the angle is ambiguous.
    if(Math.abs(aim)>Math.PI-.035&&Math.abs(body.omega)>.3)aim=Math.sign(body.omega)*Math.abs(aim);
    let hit=null;
    for(const contact of world.contacts){
      if(contact.kind.startsWith('croc-')&&(!hit||contact.impulse>hit.impulse))hit=contact;
    }
    let demand=0,side=last.side;
    if(hit){
      const pushing=Math.max(0,dx*hit.nx+dz*hit.nz);
      demand=Math.min(1,.10+.58*pushing+.74*hit.impulse);
      const lateral=(-(hit.x-body.x)*si+(hit.z-body.z)*co)/body.radius;
      side=limitAngle(.7*lateral+.3*(-hit.nx*si+hit.nz*co),1);
    }
    // The solver retains an impulse envelope briefly after separation, so a
    // one-tick collision remains visible at both 60 and 30 display frames/s.
    const loadTarget=Math.max(demand,body.brace*.85);
    const load=follow(last.load,loadTarget,dt,loadTarget>last.load?.042:.14);
    const contactSide=follow(last.side,side,dt,.070);
    const headTarget=limitAngle(aim*.62,.31)*(1-.88*load)-.055*contactSide*load;
    const tail=follow(last.tailYaw,body.yaw,dt,.32);
    const ground=world.growth?shoreAmount(body.x,body.z):0;
    const stepSpeed=Math.hypot(body.vx,body.vz)/(body.length/3.05)+.37*Math.abs(body.omega);
    this.previous=last;
    this.current={
      tailYaw:body.yaw+limitAngle(tail-body.yaw,.57),
      headLead:follow(last.headLead,headTarget,dt,.076),load,side:contactSide,
      walkPhase:last.walkPhase+2*Math.PI*stepSpeed*ground*dt/.92,
      walkEffort:follow(last.walkEffort,Math.min(1,stepSpeed/.70)*ground,dt,.09)
    };
    this.updateWake(world);
  }
  updateWake(world){
    const body=world.croc,t=world.time,joints=this.current;
    const water=world.currentAt(body.x,body.z);
    const speed=Math.hypot(body.vx-water.x,body.vz-water.z);
    const lag=joints.tailYaw-body.yaw;
    if(t>=this.nextSample){
      const [x,z]=swimmerPoint(body,-1.68,0,lag,joints.headLead,body.swim);
      if(!world.growth||shoreAmount(x,z)<.85)this.trail.push({t,x,z,flow:world.currentAt(x,z)});
      this.nextSample=t+.05;
    }
    while(this.trail.length&&t-this.trail[0].t>.74)this.trail.shift();
    if(t>=this.nextMark&&(speed>.16||Math.abs(body.omega)>.26||body.stroke>.1)){
      const id=this.markId++,side=id%2?-1:1,stern=id%4<2;
      const [x,z]=swimmerPoint(body,stern?-1.12:.22,side*(stern?.16:.33),lag,joints.headLead,body.swim);
      const yaw=body.yaw+(stern?lag:joints.headLead*.45);
      const wet=world.growth?1-shoreAmount(x,z):1;
      if(wet>.05)this.marks.push({id,side,born:t,x,z,yaw,flow:world.currentAt(x,z),
        strength:wet*Math.min(.9,.29+.23*speed+.10*Math.abs(body.omega))});
      this.nextMark=t+Math.max(.125,.245-.04*speed);
    }
    while(this.marks.length&&t-this.marks[0].born>RIPPLE_LIFE)this.marks.shift();
  }
  pose(world,physical){
    const a=physical.croc,last=this.previous,next=this.current;
    const tick=world.time-world.previousTime;
    const u=tick>0?Math.min(1,world.accum/tick):1;
    const lag=blendTo(last.tailYaw,next.tailYaw,u)-a.yaw;
    const lead=blendTo(last.headLead,next.headLead,u);
    const load=blendTo(last.load,next.load,u),side=blendTo(last.side,next.side,u);
    const effort=Math.min(1,Math.max(a.swim,a.stroke));
    const speed=Math.hypot(a.vx-a.current.x,a.vz-a.current.z);
    const bow=swimmerPoint(a,1.48,0,lag,lead,effort);
    let stern=swimmerPoint(a,-1.68,0,lag,lead,effort);
    const first=this.trail[0];
    if(first){
      const age=Math.max(0,physical.time-first.t);
      stern=[first.x+age*first.flow.x,first.z+age*first.flow.z];
    }
    const k=Math.max(0,Math.min(1,(speed-.12)/1.60));
    const ground=world.growth?shoreAmount(a.x,a.z):0;
    const walkPhase=blendTo(last.walkPhase,next.walkPhase,u);
    const walkEffort=blendTo(last.walkEffort,next.walkEffort,u);
    const bob=.020*(1-Math.cos(walkPhase*2))*walkEffort;
    const feet=samplePaddles(a.phase,effort,load,side);
    if(ground>0)blendWalk(feet,walkPhase,walkEffort,ground,bob);
    const swimY=-.075+.012*Math.sin(a.phase)-.012*load;
    const skin={
      x:a.x,y:blendTo(swimY,(.17+bob)*a.length/3.05,ground),z:a.z,yaw:a.yaw,
      phase:a.phase,swim:effort*(1-ground),effort,w:a.length,h:1.06,ground,walkPhase,walkEffort,
      headLead:lead+.028*Math.sin(walkPhase)*walkEffort*ground,
      tailLag:lag+.083*Math.sin(walkPhase-.7)*walkEffort*ground,braceLoad:load,braceSide:side,
      headPitch:-.132*load+.026*Math.cos(walkPhase*2)*walkEffort*ground,paddles:feet
    };
    return {...physical,a:skin,ripples:this.marks,wake:{
      speed,k:k*k*(3-2*k)*(1-ground),bow,mid:swimmerPoint(a,-.52,0,lag,lead,effort),stern
    }};
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports={SwimmerRig,samplePaddles};
