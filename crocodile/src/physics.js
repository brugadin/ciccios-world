/* Two buoyant rigid bodies share the horizontal water plane. A positive yaw
   rotates +X toward +Z. The fixed tick is independent of the drawing profile. */
class LagoonPhysics {
  static tick = 1 / 120;
  static heavyStage = 2;
  static pushCue(body,stage) {
    if (!body.mass) return 'fixed';
    const needed=body.minStage??(body.lodged?LagoonPhysics.heavyStage:0);
    return stage<needed?'grow':'push';
  }
  constructor() {
    this.rocks = [
      {x:3.68,z:-.95,radius:.83},
      {x:3.68,z:2.40,radius:.93}
    ];
    this.bounds = {left:-7,right:7,back:-2.8,front:6};
    this.reset();
  }
  static body(x,z,yaw,length,radius,mass) {
    return {x,z,yaw,length,radius,mass,half:length*.5-radius,
      invMass:1/mass, invI:12/(mass*(length*length+4*radius*radius)),
      vx:0,vz:0,omega:0};
  }
  initBeach(saved) {
    this.beachProps=BEACH_PROPS.map(site=>{
      const b=LagoonPhysics.body(site.x,site.z,site.yaw,site.length,site.radius,site.mass);
      Object.assign(b,{id:site.id,kind:site.kind,minStage:site.minStage,roll:0},saved?.[site.id]);
      return b;
    });
    this.beachObstacles=[...BEACH_ROCKS,...this.beachProps];
    this.prevBeach=this.beachProps.map(b=>({...b}));
  }
  reset() {
    this.croc=LagoonPhysics.body(-3.1,.75,0,3.05,.315,2.5);
    Object.assign(this.croc,{phase:0,swim:0,brace:0,turn:0,stroke:0,contact:null});
    this.log=LagoonPhysics.body(-.28,.78,1.48,2.66,.22,1.60);
    this.gap={x:3.68,z:.675,width:1.59,passed:false};
    this.contacts=[]; this.counters={logPushes:0,rockHits:0,bankHits:0};
    this.lastContactTime={}; this.finishCount=0; this.gateEntered=false;
    this.gateValid=true; this.gateArmed=true; this.time=0; this.accum=0;
    this.pendingStroke=false;this.strokeHeld=false;this.nextStroke=0;this.lastBrace=-1;
    this.prevCroc={...this.croc}; this.prevLog={...this.log};this.previousTime=0;
  }
  currentAt(x,z,land=this.growth?shoreAmount(x,z):0) {
    // A still practice pool feeds a current through the two pillars. The
    // cross-stream gradient gives the two log ends different water velocities.
    const enter=Math.max(0,Math.min(1,(x-.12)/2.8));
    const center=.675+.36*Math.sin((x-3.68)*.8);
    // Past the gate the current spreads into the shallows; wood comes to
    // rest near the lagoon unless the crocodile pushes it farther along.
    const openWater=this.growth?1-beachEase((x-5.8)/2.2):1;
    const stream=(1-land)*openWater*enter*enter*(3-2*enter)*Math.exp(-.46*(z-center)**2);
    return {x:.92*stream,z:stream*(.12*Math.cos((x-3.68)*.80)-.31*(z-center))};
  }
  advance(deltaSeconds,input={},afterStep) {
    const stroke=!!input.stroke;
    if(stroke&&!this.strokeHeld)this.pendingStroke=true;
    this.strokeHeld=stroke;
    this.accum+=Number.isFinite(deltaSeconds)?Math.max(0,Math.min(.15,deltaSeconds)):0;
    const rawX=Number.isFinite(input.dx)?input.dx:0,rawZ=Number.isFinite(input.dz)?input.dz:0;
    const length=Math.max(1,Math.hypot(rawX,rawZ));
    const dx=rawX/length,dz=rawZ/length;
    while(this.accum+1e-10>=LagoonPhysics.tick) {
      Object.assign(this.prevCroc,this.croc); Object.assign(this.prevLog,this.log);
      if(this.heavy)Object.assign(this.prevHeavy,this.heavy);
      if(this.beachProps)for(let i=0;i<this.beachProps.length;i++)Object.assign(this.prevBeach[i],this.beachProps[i]);
      this.previousTime=this.time;this.step(dx,dz,LagoonPhysics.tick);
      if(afterStep)afterStep(this,dx,dz,LagoonPhysics.tick);
      this.accum=Math.max(0,this.accum-LagoonPhysics.tick);
    }
    return this.pose();
  }
  pose() {
    const t=this.accum/LagoonPhysics.tick;
    const interpolate=(before,now,fields)=>{
      const out={...now};
      for(const field of fields)out[field]=before[field]+(now[field]-before[field])*t;
      out.current=this.currentAt(out.x,out.z);return out;
    };
    const fields=['x','z','yaw','vx','vz','omega'];
    return {time:this.previousTime+(this.time-this.previousTime)*t,
      croc:interpolate(this.prevCroc,this.croc,[...fields,'phase','swim','brace','turn','stroke']),
      log:interpolate(this.prevLog,this.log,fields),...(this.heavy?{heavy:interpolate(this.prevHeavy,this.heavy,fields)}:{}),rocks:this.rocks,
      ...(this.beachProps?{beachRocks:BEACH_ROCKS,beachProps:this.beachProps.map((b,i)=>interpolate(this.prevBeach[i],b,[...fields,'roll']))}:{}),
      gap:{...this.gap,current:this.currentAt(this.gap.x,this.gap.z)},
      contacts:this.contacts.slice(),counters:{...this.counters},finishCount:this.finishCount};
  }
  drive(dx,dz,dt) {
    const a=this.croc,land=this.growth?shoreAmount(a.x,a.z):0;
    const water=this.currentAt(a.x,a.z,land);
    const strength=Math.hypot(dx,dz),co=Math.cos(a.yaw),si=Math.sin(a.yaw);
    let error=0;
    if(strength>.015) {
      const target=Math.atan2(dz,dx);
      error=Math.atan2(Math.sin(target-a.yaw),Math.cos(target-a.yaw));
    }
    const turnLimit=3.35*(this.growth?.agility??1);
    const desiredOmega=Math.max(-turnLimit,Math.min(turnLimit,error*4.4));
    a.omega+=(desiredOmega-a.omega)*(1-Math.exp(-5.3*dt));
    const throttle=strength*(.15+.85*Math.max(0,Math.cos(error)));
    const relativeFwd=(a.vx-water.x)*co+(a.vz-water.z)*si;
    const relativeSide=-(a.vx-water.x)*si+(a.vz-water.z)*co;
    const sand=land>0?looseSand(a.x,a.z)*land:0;
    const forceFwd=6.6*throttle*(this.growth?.thrust??1)-relativeFwd*(1.48+1.24*land+.82*sand+.19*Math.abs(relativeFwd));
    const forceSide=-(3.55+3.9*land)*relativeSide;
    a.vx+=(co*forceFwd-si*forceSide)*dt; a.vz+=(si*forceFwd+co*forceSide)*dt;
    if(this.growth&&strength>.12){
      // Scull sideways or back away while turning in a narrow channel.
      const scull=(1-Math.cos(error))*.95;
      a.vx+=dx*scull*dt;a.vz+=dz*scull*dt;
      const barrier=a.contact;
      this.blocked=barrier&&barrier.kind!=='croc-log'&&Math.hypot(a.vx,a.vz)<.45?(this.blocked||0)+dt:0;
      if(this.blocked>.42){
        const nx=barrier.nx,nz=barrier.nz;
        const tangent=-dx*nz+dz*nx;
        const sign=Math.abs(tangent)>.12?Math.sign(tangent):Math.sign(-nz*(-a.x)+nx*(.65-a.z))||1;
        a.vx+=(-nx*2.55-nz*sign*3.45)*dt;a.vz+=(-nz*2.55+nx*sign*3.45)*dt;
      }
    }
    if(this.pendingStroke&&this.time>=this.nextStroke) {
      const kick=(1.10-.45*land)*(this.growth?.thrust??1);a.vx+=co*kick;a.vz+=si*kick;a.stroke=1;this.nextStroke=this.time+.53;
    }
    this.pendingStroke=false;
    a.stroke*=Math.exp(-4.6*dt);a.brace*=Math.exp(-3.4*dt);
    if(this.time-this.lastBrace>.28)a.contact=null;
    a.swim+=(Math.max(strength,.85*a.stroke)-a.swim)*(1-Math.exp(-7*dt));
    a.turn=Math.max(-1,Math.min(1,a.omega/3.35));
    a.phase+=(.77+4.1*a.swim+.44*Math.abs(relativeFwd))*(this.growth?1.13-.25*this.growth.age:1)*dt;
  }
  configure(growth){
    if(this.beachProps&&growth.stage!==this.growth?.stage){
      for(const b of this.beachProps){
        const movable=LagoonPhysics.pushCue(b,growth.stage)==='push';
        b.invMass=movable?1/b.mass:0;
        b.invI=movable?12/(b.mass*(b.length*b.length+4*b.radius*b.radius)):0;
      }
    }
    this.growth=growth;
    const a=this.croc;
    a.length=3.05*growth.size;a.radius=.315*growth.size*(.88+.26*growth.age);
    a.half=a.length*.5-a.radius;a.mass=growth.mass;a.invMass=1/a.mass;
    a.invI=12/(a.mass*(a.length*a.length+4*a.radius*a.radius));
  }
  drift(dt,b=this.log) {
    const co=Math.cos(b.yaw),si=Math.sin(b.yaw);
    let ax=0,az=0,torque=0;
    for(const arm of [-b.half*.79,b.half*.79]){
      const rx=co*arm,rz=si*arm;
      const water=this.currentAt(b.x+rx,b.z+rz);
      const vx=water.x-(b.vx-b.omega*rz),vz=water.z-(b.vz+b.omega*rx);
      const along=(vx*co+vz*si)*.76,across=(-vx*si+vz*co)*1.26;
      const fx=(along*co-across*si)*.5,fz=(along*si+across*co)*.5;
      ax+=fx;az+=fz;torque+=b.mass*(rx*fz-rz*fx);
    }
    b.vx+=ax*dt;b.vz+=az*dt;
    b.omega+=(torque*b.invI-.29*b.omega)*dt;
  }
  static closest(a,b) {
    // Closest pair of points on two finite spines. Computing the midpoint of
    // a parallel overlap avoids arbitrary torque from one arbitrarily chosen tip.
    const ux=Math.cos(a.yaw),uz=Math.sin(a.yaw);
    const vx=Math.cos(b.yaw),vz=Math.sin(b.yaw);
    const dot=ux*vx+uz*vz,rx=b.x-a.x,rz=b.z-a.z;
    const u=rx*ux+rz*uz,v=rx*vx+rz*vz;
    const clamp=(s,half)=>Math.max(-half,Math.min(half,s));
    let s;
    if(1-dot*dot<1e-8) {
      const lo=Math.max(-a.half,u-b.half),hi=Math.min(a.half,u+b.half);
      s=lo<=hi?(lo+hi)*.5:clamp(u,a.half);
    } else s=clamp((u-dot*v)/(1-dot*dot),a.half);
    const t=clamp(s*dot-v,b.half);s=clamp(u+t*dot,a.half);
    return [a.x+s*ux,a.z+s*uz,b.x+t*vx,b.z+t*vz];
  }
  note(kind,x,z,nx,nz,impulse) {
    const seen=this.contacts.find(c=>c.kind===kind&&Math.abs(c.x-x)+Math.abs(c.z-z)<.18);
    if(seen){seen.impulse+=impulse;return;}
    const hit={kind,x,z,nx,nz,impulse};this.contacts.push(hit);
    if(kind.startsWith('croc-')){
      this.croc.brace=Math.max(this.croc.brace,Math.min(1,.11+impulse*.78));
      this.croc.contact=hit;this.lastBrace=this.time;
    }
    if(impulse>.035 && this.time-(this.lastContactTime[kind]??-10)>.27){
      const field=kind==='croc-log'?'logPushes':kind==='croc-heavy'?'heavyPushes':kind.endsWith('rock')?'rockHits':kind.endsWith('bank')?'bankHits':null;
      if(field)this.counters[field]++;
    }
    this.lastContactTime[kind]=this.time;
  }
  resolve(a,b,nx,nz,x,z,depth,kind) {
    const ax=x-a.x,az=z-a.z,bx=b?x-b.x:0,bz=b?z-b.z:0;
    const normalA=ax*nz-az*nx,normalB=bx*nz-bz*nx;
    const invB=b?b.invMass:0,invIB=b?b.invI:0;
    const effective=a.invMass+invB+a.invI*normalA*normalA+invIB*normalB*normalB;
    const correction=Math.max(0,Math.min(.14,depth-.00045))*.75/effective;
    a.x-=nx*correction*a.invMass;a.z-=nz*correction*a.invMass;
    a.yaw-=normalA*correction*a.invI;
    if(b){b.x+=nx*correction*invB;b.z+=nz*correction*invB;b.yaw+=normalB*correction*invIB;}
    const vx=(b?b.vx-b.omega*bz:0)-(a.vx-a.omega*az);
    const vz=(b?b.vz+b.omega*bx:0)-(a.vz+a.omega*ax);
    const inward=vx*nx+vz*nz;
    const impulse=Math.max(0,-inward*(inward<-.8?1.06:1)/effective);
    if(impulse>0){
      const tangentA=ax*nx+az*nz,tangentB=bx*nx+bz*nz;
      const tangentMass=a.invMass+invB+a.invI*tangentA*tangentA+invIB*tangentB*tangentB;
      const slip=-vx*nz+vz*nx;
      const friction=Math.max(-.18*impulse,Math.min(.18*impulse,-slip/tangentMass));
      const jx=nx*impulse-nz*friction,jz=nz*impulse+nx*friction;
      a.vx-=jx*a.invMass;a.vz-=jz*a.invMass;a.omega-=(ax*jz-az*jx)*a.invI;
      if(b){b.vx+=jx*invB;b.vz+=jz*invB;b.omega+=(bx*jz-bz*jx)*invIB;}
    }
    this.note(kind,x,z,nx,nz,impulse);
  }
  rounded(a,b,ax,az,bx,bz,radius,kind){
    const dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),depth=a.radius+radius-d;
    if(depth<=0)return;
    // In coincident starts use the line between body centres as a safe normal.
    const nx0=d>1e-8?dx:bx-a.x,nz0=d>1e-8?dz:bz-a.z;
    const norm=Math.hypot(nx0,nz0);const nx=norm>1e-8?nx0/norm:1,nz=norm>1e-8?nz0/norm:0;
    this.resolve(a,b,nx,nz,ax+nx*(a.radius-.5*depth),az+nz*(a.radius-.5*depth),depth,kind);
  }
  scenery(a,name){
    let co=Math.cos(a.yaw),si=Math.sin(a.yaw);
    for(const r of (this.solidScenery||this.rocks)){
      if(Math.abs(r.x-a.x)>a.half+r.radius+a.radius)continue;
      const s=Math.max(-a.half,Math.min(a.half,(r.x-a.x)*co+(r.z-a.z)*si));
      this.rounded(a,null,a.x+s*co,a.z+s*si,r.x,r.z,r.radius,name+'-rock');
    }
    const bounds=this.bounds;
    for(const arm of [-a.half,a.half]){
      co=Math.cos(a.yaw);si=Math.sin(a.yaw);
      const x=a.x+arm*co,z=a.z+arm*si,r=a.radius;
      if(x-r<bounds.left)this.resolve(a,null,-1,0,x-r,z,bounds.left-x+r,name+'-bank');
      if(x+r>bounds.right)this.resolve(a,null,1,0,x+r,z,x+r-bounds.right,name+'-bank');
      let back=bounds.back;
      if(this.growth&&x>1.85){
        // The crocodile climbs the bank. Floating wood stops at wet sand.
        back=name==='croc'||name==='beach'?shoreBack(x):Math.max(back,shoreEdge(x));
      }
      if(z-r<back)this.resolve(a,null,0,-1,x,z-r,back-z+r,name+'-bank');
      const front=this.growth?shoreFront(x):bounds.front;
      if(z+r>front)this.resolve(a,null,0,1,x,z+r,z+r-front,name+'-bank');
    }
  }
  gateSlice(){
    // Intersect the capsule's two end discs and its straight sides with the
    // gate plane. A bypass outside either rock never qualifies as a passage.
    const b=this.log,g=this.gap,co=Math.cos(b.yaw),si=Math.sin(b.yaw),r=b.radius;
    const x1=b.x-b.half*co,z1=b.z-b.half*si,x2=b.x+b.half*co,z2=b.z+b.half*si;
    let low=Infinity,high=-Infinity;
    for(const [x,z] of [[x1,z1],[x2,z2]]){
      const dx=g.x-x;
      if(Math.abs(dx)<=r){
        const dz=Math.sqrt(Math.max(0,r*r-dx*dx));low=Math.min(low,z-dz);high=Math.max(high,z+dz);
      }
    }
    for(const sign of [-1,1]){
      const x=x1-sign*r*si,z=z1+sign*r*co;
      if(Math.abs(x2-x1)<1e-12)continue;
      const t=(g.x-x)/(x2-x1);
      if(t>=0&&t<=1){const h=z+t*(z2-z1);low=Math.min(low,h);high=Math.max(high,h);}
    }
    return [low,high];
  }
  moveBeachProps(dt){
    for(const b of this.beachProps){
      if(!b.invMass)continue;
      const land=shoreAmount(b.x,b.z);
      if(land<1)this.drift(dt,b);
      const drag=Math.exp(-dt*land*(b.kind==='coconut'?2.1:4.8));
      b.vx*=drag;b.vz*=drag;b.omega*=drag;
      b.x+=b.vx*dt;b.z+=b.vz*dt;b.yaw+=b.omega*dt;
      if(b.kind==='coconut'){
        const direction=Math.abs(b.vx)>=Math.abs(b.vz)?b.vx:b.vz;
        b.roll+=Math.sign(direction)*Math.hypot(b.vx,b.vz)*dt/b.radius;
      }
    }
  }
  beachContact(a,b,kind){
    const reach=(a.length+b.length)*.5;
    if((!a.invMass&&!b.invMass)||Math.abs(a.x-b.x)>reach||Math.abs(a.z-b.z)>reach)return;
    this.rounded(a,b,...LagoonPhysics.closest(a,b),b.radius,kind);
  }
  passage(){
    const b=this.log,g=this.gap,reach=b.half*Math.abs(Math.cos(b.yaw))+b.radius;
    if(b.x+reach<=g.x){
      this.gateArmed=true;this.gateEntered=false;this.gateValid=true;return;
    }
    if(!this.gateArmed)return;
    if(b.x-reach>=g.x){
      if(this.gateEntered&&this.gateValid){g.passed=true;this.finishCount++;}
      this.gateArmed=false;this.gateEntered=false;return;
    }
    this.gateEntered=true;
    const [low,high]=this.gateSlice(),slop=.013;
    if(low<g.z-g.width*.5-slop||high>g.z+g.width*.5+slop)this.gateValid=false;
  }
  step(dx,dz,dt){
    this.time+=dt;this.contacts=[];
    this.drive(dx,dz,dt);this.drift(dt);
    for(const b of [this.croc,this.log]){
      b.x+=b.vx*dt;b.z+=b.vz*dt;b.yaw+=b.omega*dt;
    }
    if(this.heavy&&!this.heavy.lodged){
      const b=this.heavy;this.drift(dt,b);b.x+=b.vx*dt;b.z+=b.vz*dt;b.yaw+=b.omega*dt;
    }
    if(this.beachProps)this.moveBeachProps(dt);
    for(let i=0;i<4;i++){
      const p=LagoonPhysics.closest(this.croc,this.log);
      this.rounded(this.croc,this.log,...p,this.log.radius,'croc-log');
      this.scenery(this.croc,'croc');this.scenery(this.log,'log');
      if(this.heavy){
        const b=this.heavy,q=LagoonPhysics.closest(this.croc,b);
        const depth=this.croc.radius+b.radius-Math.hypot(q[2]-q[0],q[3]-q[1]);
        if(b.lodged&&depth>0&&LagoonPhysics.pushCue(b,this.growth.stage)==='push'&&Math.hypot(dx,dz)>.35){
          b.lodged=false;b.invMass=1/b.mass;b.invI=12/(b.mass*(b.length*b.length+4*b.radius*b.radius));
        }
        this.rounded(this.croc,b,...q,b.radius,'croc-heavy');
        const pair=LagoonPhysics.closest(this.log,b);this.rounded(this.log,b,...pair,b.radius,'log-heavy');
        if(!b.lodged)this.scenery(b,'heavy');
      }
      if(this.beachProps)for(let j=0;j<this.beachProps.length;j++){
        const b=this.beachProps[j];
        this.beachContact(this.croc,b,'croc-beach');
        this.beachContact(this.log,b,'log-beach');
        if(this.heavy)this.beachContact(this.heavy,b,'heavy-beach');
        for(let k=0;k<j;k++)this.beachContact(this.beachProps[k],b,'beach-beach');
        if(b.invMass)this.scenery(b,'beach');
      }
    }
    this.passage();
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports=LagoonPhysics;
