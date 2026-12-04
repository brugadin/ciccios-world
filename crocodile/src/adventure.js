class LagoonAdventure {
  constructor(world,saved=null){
    this.xp=saved?.xp||0;this.eaten=saved?.eaten||0;this.crowned=!!saved?.crowned;
    this.activeTime=saved?.activeTime||0;this.seed=saved?.fishSeed||46031;this.discovered=new Set(saved?.discovered||[]);
    this.build=buildFor(this.xp);this.assist=.44;this.hungerTime=0;this.streak=0;
    this.health=1;this.stun=0;this.cooldown=0;this.manual=0;this.moveWindow=0;this.hunt=null;
    this.jaw=.14;this.throat=0;this.look=0;this.lookTarget=0;this.react=0;this.recovering=0;
    this.target=null;this.aiClock=0;this.events=[];this.effects=[];this.serial=0;this.lastPhysicsTouch=-2;this.royalTime=0;
    this.sunVisits=saved?.sunVisits===1?1:0;this.sunLeap=0;
    this.population=NURSERY.map(([kind,x,z],id)=>({kind,id,x,z,hx:x,hz:z,vx:0,vz:0,fx:1,timer:0,
      phase:this.random()*6.283,state:'wander',hide:0,until:0,captured:false,displayX:x,displayZ:z}));
    this.visitor={...this.population[0],id:this.population.length,visitor:true,until:Infinity};
    this.population.push(this.visitor);this.lastInvitation=-20;
    this.shoreAnimals=makeShoreAnimals();
    for(const [x,z,phase] of [[4.13,-3.14,.8],[5.91,-2.33,2.4],[9.78,.17,4.2],
      [12.42,1.05,3.1],[16.22,-.76,1.6],[19.65,2.1,5.1]]){
      this.population.push({...this.population[0],id:this.population.length,kind:'sandcrab',x,z,hx:x,hz:z,phase,gait:0});
    }
    world.bounds={...HABITAT.bounds};
    world.initBeach(saved?.beachProps);
    world.solidScenery=world.rocks.concat(HABITAT.ledges,BEACH_ROCKS);
    world.configure(this.build);
    // Leave room for a growing crocodile to turn between the trunk and gate stones.
    world.heavy=LagoonPhysics.body(-1.85,3.05,-.08,3.14,.36,5.1);
    world.counters.heavyPushes=0;
    for(const k of ['croc','log'])if(saved?.[k])Object.assign(world[k],saved[k]);
    world.heavy.lodged=!(saved?.loose&&this.build.stage>=LagoonPhysics.heavyStage);
    if(!world.heavy.lodged&&saved.heavy)Object.assign(world.heavy,saved.heavy);
    if(world.heavy.lodged){world.heavy.invMass=0;world.heavy.invI=0;}
    world.prevHeavy={...world.heavy};
    if(this.build.stage===3)this.inviteSunfin();
    world.prevCroc={...world.croc};world.prevLog={...world.log};
  }
  inviteSunfin(){
    const f=this.population.find(p=>p.kind==='sunfin');
    f.hx=-.84;f.hz=2.96;this.royalTime=0;
  }
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  note(type,details={}){
    const e={id:++this.serial,type,...details};this.events.push(e);
    if(this.events.length>24)this.events.shift();
  }
  effect(type,x,z,life=1){
    if(this.effects.length>=18)this.effects.shift();
    this.effects.push({type,x,z,start:this.time,life,seed:this.random()*6.283});
  }
  requestBite(){this.manual=.34;}
  isEdible(f){return FAUNA[f.kind].tier<=this.build.stage;}
  invitePrey(w){
    const f=this.visitor,a=w.croc,co=Math.cos(a.yaw),si=Math.sin(a.yaw);
    const wait=this.build.stage===0?5.8:9.4;
    if(shoreAmount(a.x,a.z)>.4)return;
    if(f.captured||w.time-this.lastInvitation<wait||this.moveWindow<=0||this.hungerTime<wait-.95*this.assist)return;
    if(!f.until&&w.time-f.emerged<5)return;
    const snout=a.length*.432;
    let best=null;
    for(const lateral of [.28,-.28,.62,-.62,0]){
      const x=CW_LIMIT(a.x+co*(snout+.38)-si*lateral,w.bounds.left+.18,w.bounds.right-.18);
      const z=CW_LIMIT(a.z+si*(snout+.38)+co*lateral,w.bounds.back+.18,shoreFront(x)-.18);
      if(z<shoreEdge(x)+.22)continue;
      let dist=Math.min(...w.solidScenery.map(r=>Math.hypot(x-r.x,z-r.z)-r.radius));
      for(const log of [w.log,w.heavy]){
        const lx=Math.cos(log.yaw),lz=Math.sin(log.yaw),h=CW_LIMIT((x-log.x)*lx+(z-log.z)*lz,-log.half,log.half);
        dist=Math.min(dist,Math.hypot(x-log.x-h*lx,z-log.z-h*lz)-log.radius);
      }
      if(!best||dist>best.dist)best={x,z,dist};
    }
    if(!best||best.dist<.03)return;
    const kind=['minnow','stripe','coral','coral'][this.build.stage];
    Object.assign(f,{kind,x:best.x,z:best.z,hx:best.x,hz:best.z,vx:0,vz:0,fx:co>=0?-1:1,until:0,
      emerged:w.time,state:'surface',hide:0,timer:0});
    this.lastInvitation=w.time;this.effect('rise',f.x,f.z,.65);
  }
  swimInput(cmd){
    const damp=this.stun>0?.36:1;
    return {dx:cmd.dx*damp,dz:cmd.dz*damp,stroke:cmd.stroke&&this.stun<=0};
  }
  moveAnimals(w,dt){
    const body=w.croc,t=w.time,skill=1.32-this.assist*.65;
    stepShoreAnimals(this,w,dt);
    for(const f of this.population){
      if(f.captured)continue;
      if(f.visitor){
        if(!f.until&&t-f.emerged>7){f.until=Infinity;f.state='away';}
        continue;
      }
      if(f.until>0){
        if(t<f.until)continue;
        f.until=0;f.x=f.hx+(this.random()-.5)*.48;f.z=f.hz+(this.random()-.5)*.43;f.state='wander';
      }
      if(f.kind==='sandcrab'){
        stepSandCrab(f,body,t,dt,w.beachObstacles);continue;
      }
      const s=FAUNA[f.kind],dx=f.x-body.x,dz=f.z-body.z,dist=Math.max(.04,Math.hypot(dx,dz));
      const cruise=t*(s.kind==='royal'?.29:.36)+f.phase;
      let tx=f.hx+Math.cos(cruise)*(s.kind==='royal'?1.07:.69),tz=f.hz+Math.sin(cruise*.87)*.62;
      let speed=s.speed*.75,state='wander';
      if(s.kind==='school'){
        state='school';tx=f.hx+Math.sin(.42*t+(s.tier+1)*.9)*.91;
        tz=f.hz+Math.cos(.46*t+s.tier)*.46;
      }
      if(s.kind==='dart'){tx+=.25*Math.sin(t*1.38+f.phase);tz+=.23*Math.cos(t*1.19+f.phase);}
      const safe=this.isEdible(f),alert=dist<1.53+this.build.size*.46&&this.moveWindow>0;
      if(alert&&safe){
        state=s.kind==='hide'?'hide':'flee';
        speed=s.speed*s.dodge*skill*(s.kind==='hop'?1.48:.91);
        // Small prey tire if chased; an approaching child can always close the gap.
        f.timer=Math.min(4,f.timer+dt);speed*=1-.44*Math.min(1,f.timer/2.3);
        const weave=.35*Math.sin(2.2*t+f.phase)*(1-.6*this.assist);
        tx=f.x+dx/dist-weave*dz/dist;tz=f.z+dz/dist+weave*dx/dist;
      }else if(!safe&&dist<1.65&&(s.kind==='guard'||s.kind==='royal')){
        state='guard';speed=s.speed*.3;tx=f.hx;tz=f.hz;
      }else{
        f.timer=Math.max(0,f.timer-dt);
        if((s.kind==='hop'||s.kind==='hide'||s.kind==='guard')&&Math.sin(t*.73+f.phase)>.05){speed*=.12;state='rest';}
      }
      if(s.kind==='royal'&&this.build.stage===3&&!this.crowned){
        // Cross the open channel before the final chase. Along the outer bank
        // a broad adult cannot turn between an escaping fish and the shore.
        const searching=this.royalTime>22;
        tx=searching?CW_LIMIT(body.x+Math.cos(body.yaw)*1.6,-5.4,5.65):f.hx+1.53*Math.cos(t*.34);
        tz=searching?CW_LIMIT(body.z+Math.sin(body.yaw)*1.6,-1.95,4.2):f.hz+.68*Math.sin(t*.41);
        if((f.x-3.68)*(tx-3.68)<0&&Math.abs(f.z-.60)>.37){tx=f.x;tz=.64;}
        if(this.sunLeap>0){tx=f.hx;tz=f.hz;}
        speed=s.speed*(this.sunLeap>0?1.85:dist<1.6?.70:1.18);state=dist<1.6?'flee':'wander';
      }else if(s.tier===0&&this.hungerTime>16&&f.id===0){
        tx=CW_LIMIT(body.x+Math.cos(body.yaw)*(this.build.size*1.5+.15),-5.2,5.4);
        tz=CW_LIMIT(body.z+Math.sin(body.yaw)*(this.build.size*1.5+.15),-1.85,4.0);
        speed=.88;state='wander';
      }
      f.state=state;
      f.hide+=((state==='hide'?.53:0)-f.hide)*(1-Math.exp(-2.5*dt));
      // Keep edible animals in reachable open water, including near both gate rocks.
      tx=CW_LIMIT(tx,-5.53,5.66);tz=CW_LIMIT(tz,-1.97,4.30);
      for(const r of w.solidScenery){
        const rx=tx-r.x,rz=tz-r.z,d=Math.hypot(rx,rz),clear=r.radius+.33;
        if(d<clear){tx=r.x+(d>.001?rx/d:1)*clear;tz=r.z+(d>.001?rz/d:0)*clear;}
      }
      const dirX=tx-f.x,dirZ=tz-f.z,length=Math.max(.16,Math.hypot(dirX,dirZ));
      const blend=1-Math.exp(-3.2*dt);f.vx+=(speed*dirX/length-f.vx)*blend;f.vz+=(speed*dirZ/length-f.vz)*blend;
      f.x+=f.vx*dt;f.z+=f.vz*dt;
      for(const r of w.solidScenery){
        const rx=f.x-r.x,rz=f.z-r.z,d=Math.hypot(rx,rz),rad=r.radius+.13;
        if(d<rad&&d>.0001){f.x=r.x+rx/d*rad;f.z=r.z+rz/d*rad;}
      }
      // Shoals, startled frogs and the golden sunfin stay on the water side
      // of the painted tide line, including during their scripted approaches.
      f.z=Math.max(f.z,shoreEdge(f.x)+.23);
      if(Math.abs(f.vx)>.09)f.fx=Math.sign(f.vx);
    }
  }
  award(f,w){
    const prev=this.build.stage,s=FAUNA[f.kind];
    const amount=s.value+(this.discovered.has(f.kind)?0:2);this.discovered.add(f.kind);
    this.eaten++;this.xp=Math.min(1000000,this.xp+amount);this.build=buildFor(this.xp);
    const b=w.croc;this.effect('meal',b.x+Math.cos(b.yaw)*this.build.size*1.28,b.z+Math.sin(b.yaw)*this.build.size*1.28,.91);
    this.note('eat',{kind:f.kind,amount});
    if(this.build.stage>prev){
      if(this.build.stage===3)this.inviteSunfin();
      this.effect('grow',b.x,b.z,2.35);this.note('grow',{stage:this.build.stage});
    }
    if(f.kind==='sunfin'&&this.build.stage===3&&!this.crowned){this.crowned=true;this.effect('crown',b.x,b.z,3.2);this.note('crown');}
    this.streak=CW_LIMIT(this.streak+(this.hungerTime<8?1:-.4),0,7);this.hungerTime=0;
    f.captured=false;f.until=f.visitor?Infinity:w.time+6+this.random()*8;f.state='away';
  }
  tick(w,dx,dz,dt){
    this.time=w.time;
    const body=w.croc,s=this.build,co=Math.cos(body.yaw),si=Math.sin(body.yaw),moving=Math.hypot(dx,dz)>.08;
    if(w.growth!==s){
      const next={...s},u=1-Math.exp(-dt*4);
      for(const k of ['size','mass','reach','agility','age','thrust'])next[k]=CW_LERP(w.growth[k],s[k],u);
      w.configure(Math.abs(next.size-s.size)<.00008?s:next);
    }
    this.moveWindow=moving?1.05:Math.max(0,this.moveWindow-dt);
    if(moving){this.activeTime+=dt;this.hungerTime+=dt;if(s.stage===3&&!this.crowned)this.royalTime+=dt;}
    this.manual=Math.max(0,this.manual-dt);this.cooldown=Math.max(0,this.cooldown-dt);
    this.sunLeap=Math.max(0,this.sunLeap-dt);
    this.stun=Math.max(0,this.stun-dt);this.recovering=Math.max(0,this.recovering-dt);
    this.health=Math.min(1,this.health+dt*.10);
    this.assist+= (CW_LIMIT(.29+this.hungerTime/40-.041*this.streak,HABITAT.assist.min,HABITAT.assist.max)-this.assist)*(1-Math.exp(-dt*.45));
    const hit=w.contacts.find(c=>c.kind==='croc-log'&&c.impulse>.14);
    if(hit&&w.time-this.lastPhysicsTouch>.7){this.note('bump');this.lastPhysicsTouch=w.time;}
    const interrupted=w.contacts.some(c=>c.kind.startsWith('croc-')&&c.impulse>.55);
    if(interrupted&&this.hunt&&!this.hunt.paid&&this.hunt.age<.30){
      const missed=this.hunt;missed.f.captured=false;missed.f.x=missed.x;missed.f.z=missed.z;
      this.intended=missed.f;this.hunt=null;this.recovering=.57;this.note('interrupted');
    }
    if(w.heavy&&!w.heavy.lodged&&!this.heavySeen){this.heavySeen=true;this.effect('grow',w.heavy.x,w.heavy.z,1.1);this.note('freed');}
    this.aiClock+=dt;
    if(this.aiClock>=1/30-1e-7){this.invitePrey(w);this.moveAnimals(w,this.aiClock);this.aiClock=0;}
    const mouthX=body.x+co*1.3*s.size,mouthZ=body.z+si*1.3*s.size;
    let nearest=null,priority=Infinity,mouthDistance=Infinity,within=null,closest=Infinity;
    const onBeach=shoreAmount(body.x,body.z)>.65;
    for(const f of this.population){
      if(f.until>0||f.captured||(f.visitor&&w.time-f.emerged<.28))continue;
      const mx=f.x-mouthX,mz=f.z-mouthZ,d=Math.hypot(mx,mz);
      if(onBeach&&f.kind!=='sandcrab'&&d>s.reach+.55)continue;
      if(this.isEdible(f)){
        if(d<closest&&!(f.kind==='sunfin'&&this.sunLeap>0)){closest=d;within=f;}
        const facing=(f.x-body.x)*co+(f.z-body.z)*si;
        const score=d+(facing<0?1.18:0)+(s.stage===3&&!this.crowned&&f.kind!=='sunfin'?2.4:0)-(this.intended===f&&d<2?.28:0);
        if(score<priority){priority=score;nearest=f;mouthDistance=d;}
      }else if((f.state==='guard'||f.kind==='crab')&&d<.50-.18*this.assist&&this.cooldown===0&&this.moveWindow>0&&!this.hunt){
        const sep=Math.max(.1,Math.hypot(body.x-f.x,body.z-f.z));
        body.vx+=(body.x-f.x)/sep*(.88-.32*this.assist);body.vz+=(body.z-f.z)/sep*(.88-.32*this.assist);
        this.health=Math.max(.64,this.health-.22);this.stun=.40;this.recovering=1.24;this.cooldown=3.5+2*this.assist;
        this.effect('dizzy',body.x,body.z,1);this.note('startle');this.streak=Math.max(0,this.streak-1);
      }
    }
    this.target=nearest;
    const desired=nearest&&mouthDistance<2.7?CW_LIMIT(Math.atan2((nearest.z-body.z)*co-(nearest.x-body.x)*si,(nearest.x-body.x)*co+(nearest.z-body.z)*si),-.42,.42):0;
    this.look+=(desired-this.look)*(1-Math.exp(-5*dt));
    const range=s.reach+.39*this.assist+(this.manual>0?.18:0);
    if(!this.hunt&&this.stun===0&&this.recovering<.27&&within&&(this.moveWindow>0||this.manual>0)&&closest<range){
      const bite=nearest?.kind==='sunfin'&&mouthDistance<range&&this.sunLeap===0?nearest:within;
      if(bite.kind==='sunfin'&&!this.crowned&&this.sunVisits===0){
        this.sunVisits=1;this.sunLeap=1.9;
        bite.hx=CW_LIMIT(bite.x+(bite.x>0?-2.9:2.9),-4.1,2.1);bite.hz=CW_LIMIT(bite.z+(bite.z>1?-1.4:1.4),-.7,3.5);
        this.effect('grow',bite.x,bite.z,1.4);this.note('leap');
      }else{
        this.hunt={f:bite,age:0,x:bite.x,z:bite.z,paid:false};bite.captured=true;this.intended=null;this.manual=0;
      }
    }
    let jawTarget=nearest&&mouthDistance<1.9?-.035:.16,throat=0;
    if(this.hunt){
      const h=this.hunt;h.age+=dt;
      const u=CW_LIMIT(h.age/.38,0,1);h.f.x=CW_LERP(h.x,mouthX,u*u);h.f.z=CW_LERP(h.z,mouthZ,u*u);
      jawTarget=h.age<.22?-.25:h.age<.49?.377:.18;
      throat=Math.max(0,1-Math.abs(h.age-.56)/.22);
      if(h.age>=.40&&!h.paid){this.award(h.f,w);h.paid=true;}
      if(h.age>=.80)this.hunt=null;
    }else if(this.manual>0)jawTarget=this.manual>.18?-.16:.34;
    this.jaw+=(jawTarget-this.jaw)*(1-Math.exp(-dt*18));this.throat+=(throat-this.throat)*(1-Math.exp(-dt*13));
    this.react+=((this.stun>0?1:0)-this.react)*(1-Math.exp(-dt*8));
    while(this.effects.length&&w.time-this.effects[0].start>3.3)this.effects.shift();
  }
  decorate(w,p){
    const a=p.a,g=w.growth;
    a.size=g.size;a.age=g.age;a.w=3.05*g.size;a.jaw=this.jaw;a.throat=this.throat;
    a.headLead+=this.look*(1-.85*a.braceLoad)*.69;
    a.headPitch+=.049*Math.sin(w.time*20)*this.react+.041*(this.hunt?Math.sin(this.hunt.age*6):0);
    a.tailLag+=.095*Math.sin(w.time*18)*this.react;
    a.blink=Math.max(0,1-Math.abs((w.time+1.08)%5.37-.15)/.14)*.90;
    a.y+=.007*Math.sin(w.time*2.4)+.012*this.throat;
    a.swim*=.87+.23*g.age;
    return Object.assign(p,{adventure:this});
  }
  behaviour(){return this.stun>0?'startled':this.recovering>0?'recovering':this.hunt?(this.hunt.age<.4?'bite':'swallow'):this.moveWindow>0?'hunt':'float';}
  snapshot(){return {xp:this.xp,eaten:this.eaten,stage:this.build.stage,crowned:this.crowned,health:this.health,assist:this.assist,
    activeTime:this.activeTime,sunVisits:this.sunVisits,discovered:[...this.discovered],behaviour:this.behaviour(),jaw:this.jaw,throat:this.throat,target:this.target?.id??null,
    shoreAnimals:this.shoreAnimals.map(({kind,size,x,z,state})=>({kind,size,x,z,state})),
    animals:this.population.map(f=>({id:f.id,kind:f.kind,x:f.x,z:f.z,edible:this.isEdible(f),visible:!f.until,state:f.state})),events:this.events.slice(-12)};}
}
if(typeof module!=='undefined'&&module.exports)module.exports=LagoonAdventure;
