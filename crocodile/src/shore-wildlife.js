// Visitors stay by their own patch of beach. Their reaction starts at the
// crocodile's snout, so walking up to them works with every input device.
function makeShoreAnimals(){
  return [
    {kind:'sandpiper',size:.77,x:4.91,z:-2.33},
    {kind:'tortoise',size:1.04,x:4.24,z:-3.86},
    {kind:'capybara',size:1.92,x:5.76,z:-3.56},
    {kind:'sandpiper',size:.74,x:9.55,z:-.85},
    {kind:'tortoise',size:1.19,x:13.05,z:-.25},
    {kind:'capybara',size:2.08,x:16.90,z:-2.70},
    {kind:'capybara',size:1.08,x:18.55,z:-1.67},
    {kind:'sandpiper',size:.81,x:19.67,z:1.22}
  ].map((f,i)=>({...f,hx:f.x,hz:f.z,vx:0,vz:0,fx:i%2?1:-1,phase:1.7*i,
    gait:0,flight:0,state:'wander'}));
}

function stepBeachWalker(f,dt,tx,tz,speed,obstacles){
  // Keep the entire footprint on the bank, even when a visitor shies away
  // from the player at the edge of its roaming patch.
  const right=HABITAT.bounds.right-.5*(f.size||FAUNA.sandcrab.width);
  tx=CW_LIMIT(tx,3.8,right);
  tz=CW_LIMIT(tz,shoreBack(tx)+.22,shoreEdge(tx)-.42);
  const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);
  const factor=speed/Math.max(.18,d);
  const blend=1-Math.exp(-7*dt);
  f.vx+=(dx*factor-f.vx)*blend;f.vz+=(dz*factor-f.vz)*blend;
  f.x=CW_LIMIT(f.x+f.vx*dt,3.8,right);
  f.z=CW_LIMIT(f.z+f.vz*dt,shoreBack(f.x)+.20,shoreEdge(f.x)-.36);
  for(const b of obstacles){
    const clearance=b.radius+(f.size||FAUNA.sandcrab.width)*.24,half=b.half||0;
    if(Math.abs(f.x-b.x)>half+clearance)continue;
    const co=Math.cos(b.yaw||0),si=Math.sin(b.yaw||0);
    const arm=CW_LIMIT((f.x-b.x)*co+(f.z-b.z)*si,-half,half);
    const x=b.x+arm*co,z=b.z+arm*si,dx=f.x-x,dz=f.z-z,d=Math.hypot(dx,dz);
    if(d<clearance){
      f.x=CW_LIMIT(x+(d>.001?dx/d:1)*clearance,3.8,right);
      f.z=CW_LIMIT(z+(d>.001?dz/d:0)*clearance,shoreBack(f.x)+.20,shoreEdge(f.x)-.36);
    }
  }
  if(Math.abs(f.vx)>.055)f.fx=Math.sign(f.vx);
  f.gait+=Math.hypot(f.vx,f.vz)*dt;
}

function stepShoreAnimals(game,world,dt){
  const b=world.croc,t=world.time;
  const sx=b.x+Math.cos(b.yaw)*b.length*.37,sz=b.z+Math.sin(b.yaw)*b.length*.37;
  for(const f of game.shoreAnimals){
    const dx=f.x-sx,dz=f.z-sz,d=Math.hypot(dx,dz),phase=t*.49+f.phase;
    const near=d<(.82+.21*game.build.size);
    if(f.kind==='tortoise'&&near){
      f.state='hide';f.vx=0;f.vz=0;continue;
    }
    let tx=f.hx+.29*Math.sin(phase),tz=f.hz+.18*Math.cos(phase*.79);
    let pace=f.kind==='tortoise'?.11:.32;
    if(f.kind==='sandpiper'){
      f.flight=CW_LIMIT(f.flight+(near?2.3:-1.1)*dt,0,1);
      f.state=f.flight>.02?'flutter':'peck';
    }else f.state=near?'amble':'wander';
    if(near){
      tx+=dx/Math.max(.1,d)*.78;tz+=dz/Math.max(.1,d)*.64;
      pace=f.kind==='sandpiper'?.95:.53;
    }
    stepBeachWalker(f,dt,tx,tz,pace,world.beachObstacles);
  }
}

function stepSandCrab(f,b,t,dt,obstacles){
  const phase=t*.69+f.phase,dx=f.x-b.x,dz=f.z-b.z;
  const flee=Math.hypot(dx,dz)<1.42;
  f.state=flee?'scuttle':'forage';
  const tx=f.hx+.23*Math.cos(phase)+(flee?Math.sign(dx)*.34:0);
  const tz=f.hz+.14*Math.sin(phase);
  stepBeachWalker(f,dt,tx,tz,flee?.39:.18,obstacles);
}

// Equal-sized cells preserve the animal's registration and feet between poses.
// The same card and contact point feed the WebGL batch and the Canvas painter.
function shoreAnimalCards(game,t){
  const result=[];
  function card(row,frame,f,w,lift,sway,anchor=[.90,.90,.88,.875][row]){
    const y=.017+lift,phase=f.phase;
    result.push({pos:[f.x,y,f.z],w,h:w*.75,angle:sway,flip:f.fx,phase,mode:0,alpha:1,
      tint:[1,1,1],anchor,shoreArt:true,
      rect:[(frame*192+.5)/768,(row*144+.5)/576,191/768,143/576]});
  }
  for(const f of game.population){
    if(f.kind!=='sandcrab'||f.until)continue;
    const meal=game.hunt?.f===f?game.hunt.age:0;
    if(meal>=.40)continue;
    if(game.guides!==false&&game.target===f&&!f.captured){
      card(0,3,f,.77+.045*Math.sin(t*3),0,0,.50);
    }
    const step=Math.floor(f.gait*18)%3,w=FAUNA.sandcrab.width*(1-.82*smooth(.12,.4,meal));
    card(0,step,f,w,meal*.48,.035*Math.sin(f.gait*20));
  }
  for(const f of game.shoreAnimals){
    const walking=Math.floor(f.gait*8)%4;
    if(f.kind==='sandpiper'){
      const airborne=f.flight>.02;
      const frame=airborne?2+(Math.floor(t*8)%2):walking%2;
      const lift=f.flight*(.38+.065*Math.sin(t*7+f.phase));
      card(1,frame,f,f.size,lift,airborne?.04*Math.sin(t*7):.07*Math.max(0,Math.sin(t*2.7))**5);
    }else if(f.kind==='tortoise')card(2,f.state==='hide'?3:Math.floor(f.gait*12)%3,f,f.size,0,0);
    else card(3,walking,f,f.size,.014*Math.abs(Math.sin(f.gait*12)),.015*Math.sin(f.gait*8));
  }
  return result.sort((a,b)=>a.pos[2]-b.pos[2]);
}
