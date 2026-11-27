/* A lane is an offset from one sampled, closed ribbon. Distance along the
   ribbon drives both movement and the runner's foot cycle. */
globalThis.DinoRace = (() => {
  const maxFlags=48,maxReach=640,maxLength=5600;
  const accents=['#ed8577','#ffcb60','#70bfad','#a998d5'];
  const speeds=[6.95,6.83,6.77];
  function chomp(rex,team,dt,reduced){
    const a=rex.body,b=rex.bite;
    if(b.time<0){b.wait-=dt;if(b.wait>0)return false;
      let closest=null,best=3.55*3.55;
      for(const r of team){if(r===rex)continue;const dx=r.body.x-a.x,dz=r.body.z-a.z,dy=r.body.ground-a.ground,d=dx*dx+dz*dz+dy*dy;
        const front=dx*Math.cos(a.yaw)+dz*Math.sin(a.yaw);
        if(d<best&&front> -2.55){closest=r.body;best=d;}}
      if(!closest)return false;
      const angle=Math.atan2(closest.z-a.z,closest.x-a.x)-a.yaw;
      b.turn=Math.max(-.72,Math.min(.72,Math.atan2(Math.sin(angle),Math.cos(angle))));b.time=0;
    }
    const prev=b.time;b.time+=dt;const t=b.time;
    const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
    a.headTurn=b.turn*ease(t/.25)*(1-ease((t-.63)/.32))*(reduced?.40:1);
    a.jaw=ease((t-.07)/.31)*(1-ease((t-.44)/.15))*(reduced?.56:1);
    if(t>=.95){a.jaw=a.headTurn=0;b.time=-1;b.wait=2.55;}
    return prev<.55&&t>=.55;
  }
  function starterAt([cx,cz]){
    const flags=[],point=(x,z)=>[Math.round(cx+x),Math.round(cz+z)];
    for(const sign of [1,-1]){flags.push(point(sign*54,sign*32));
      for(let i=1;i<=6;i++){const a=i*Math.PI/6;flags.push(point(sign*(54+32*Math.sin(a)),sign*32*Math.cos(a)));}}
    return {start:point(0,32),flags,wide:true};
  }
  const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const nodesOf=c=>c.start?[c.start,...c.flags]:c.flags;
  function perimeter(c){const p=nodesOf(c);return p.reduce((s,a,i)=>s+len(a,p[(i+1)%p.length]),0);}
  function bounds(c){const p=nodesOf(c),x=p.map(a=>a[0]),z=p.map(a=>a[1]);return [Math.min(...x)-8,Math.max(...x)+8,Math.min(...z)-8,Math.max(...z)+8];}
  function make(course) {
    if(!course?.start||course.flags.length<2)return null;
    const nodes=nodesOf(course),n=nodes.length;
    const rounded=nodes.map((p,i)=>{const prev=nodes[(i+n-1)%n],next=nodes[(i+1)%n];
      const reach=Math.min(course.wide?20:2.2,len(p,prev)*.40,len(p,next)*.40);
      return {p,in:lerp(p,prev,reach/Math.max(.01,len(p,prev))),out:lerp(p,next,reach/Math.max(.01,len(p,next)))};});
    const half=c=>lerp(lerp(c.in,c.p,.5),lerp(c.p,c.out,.5),.5),points=[half(rounded[0])],lengths=[0];
    function push(p){const gap=len(p,points.at(-1));if(gap>.00001){lengths.push(lengths.at(-1)+gap);points.push(p);}}
    function curve(c,start,end){for(let k=1;k<=5;k++){const t=start+(end-start)*k/5;push(lerp(lerp(c.in,c.p,t),lerp(c.p,c.out,t),t));}}
    for(let i=0;i<n;i++){const a=rounded[i],b=rounded[(i+1)%n];curve(a,i===0?.5:0,1);
      push(b.in);}
    curve(rounded[0],0,.5);
    const length=lengths.at(-1);
    function at(distance,lane=0){let d=((distance%length)+length)%length,lo=0,hi=lengths.length-1;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(lengths[mid]<=d)lo=mid;else hi=mid;}
      const a=points[lo],b=points[hi],span=lengths[hi]-lengths[lo],t=(d-lengths[lo])/span;
      const dx=(b[0]-a[0])/span,dz=(b[1]-a[1])/span;
      return {x:a[0]+(b[0]-a[0])*t-dz*lane,z:a[1]+(b[1]-a[1])*t+dx*lane,yaw:Math.atan2(dz,dx)};}
    // Clip each centerline segment before sampling. A distant flag never makes
    // a nearby chunk rasterize the rest of a long course.
    function sample(step,clip,callback){
      for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];let lo=0,hi=1;
        for(let axis=0;axis<2&&lo<=hi;axis++){const delta=b[axis]-a[axis],min=clip[axis*2]-5,max=clip[axis*2+1]+5;
          if(Math.abs(delta)<.00001){if(a[axis]<min||a[axis]>max)hi=-1;continue;}
          const t0=(min-a[axis])/delta,t1=(max-a[axis])/delta;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));}
        if(lo>hi)continue;const start=lengths[i-1],span=lengths[i]-start;
        for(let j=Math.ceil((start+lo*span)/step);j*step<lengths[i]&&j*step<=start+hi*span;j++)callback(j*step);}
    }
    return {length,at,sample};
  }
  function scenery(course,track,height,rx,rz,cuts) {
    const boxes=[],road=new Map(),x0=rx*64-32,z0=rz*64-32,clip=[x0,x0+64,z0,z0+64];
    const inside=(x,z)=>x>=x0&&x<x0+64&&z>=z0&&z<z0+64;
    const box=(x,y,z,w,h,d,color,group='raceTrim')=>{if(inside(x,z)&&!(group==='stripe'&&cuts?.has(Math.round(x)+','+Math.round(z))))boxes.push({x,y,z,w,h,d,color,group,noBottom:true,noPick:group!=='raceRoad'});};
    const width=course.wide?3.95:1.64;
    if(track){
      const samples=Math.ceil(width/.60);
      track.sample(.46,clip,d=>{const p=track.at(d),nx=-Math.sin(p.yaw),nz=Math.cos(p.yaw);
        for(let i=-samples;i<=samples;i++){const off=width*i/samples,x=Math.round(p.x+nx*off),z=Math.round(p.z+nz*off);
          if(!inside(x,z))continue;const id=x+','+z,inner=Math.abs(i)<samples;
          if(!cuts?.has(id)&&(!road.has(id)||inner))road.set(id,{x,z,inner});}});
      // Merge consecutive road tiles of equal height and material into strips.
      const rows=[...road.values()].sort((a,b)=>a.z-b.z||a.x-b.x);let run=null;
      function flush(){if(!run)return;box((run.from+run.to)/2,run.y-.012,run.z,run.to-run.from+1,.12,1,run.c,'raceRoad');}
      for(const {x,z,inner} of rows){const land=height(x,z),y=land<0?.19:land,c=inner?'#e4bd89':'#efd598';
        if(run&&z===run.z&&x===run.to+1&&y===run.y&&c===run.c)run.to=x;
        else{flush();run={from:x,to:x,y,z,c};}}
      flush();
    }
    if(course.start){
    const at=track?track.at(0):{x:course.start[0],z:course.start[1],yaw:0};
    const nx=-Math.sin(at.yaw),nz=Math.cos(at.yaw),base=Math.max(.23,height(at.x,at.z));
    const archFrom=boxes.length,span=width+.55,slats=course.wide?8:4;
    for(const s of [-1,1]){const x=at.x+s*nx*span,z=at.z+s*nz*span,y=Math.max(.19,height(x,z));
      box(x,y+.15,z,.52,.3,.52,'#efae60');box(x,(base+3.48+y)/2,z,.27,base+3.48-y,.27,'#67b4ab');
      box(x,base+3.55,z,.46,.28,.46,'#ffce68');}
    const stride=span/(slats+.45);
    for(let i=-slats;i<=slats;i++)for(let j=0;j<2;j++)box(at.x+nx*i*stride,base+3.02+j*.30,at.z+nz*i*stride,
      Math.abs(nx)*stride+.18,.30,Math.abs(nz)*stride+.18,(i+j)%2?'#426460':'#fff3cb');
    for(let i=archFrom;i<boxes.length;i++)boxes[i].marker=0;
    }
    if(track){
      const stripeY=(x,z)=>{const y=height(x,z);return (y<0?.19:y)+.064;};
      const checkers=Math.floor(width/.46);
      for(let i=-checkers;i<=checkers;i++)for(let j=0;j<2;j++){const p=track.at((j-.5)*.36,i*.46);
        box(p.x,stripeY(p.x,p.z),p.z,.42,.018,.42,(i+j)%2?'#57716b':'#fff1c8','stripe');}
      track.sample(course.wide?5:3.05,clip,d=>{if(d<2||d>track.length-2)return;const p=track.at(d);
        box(p.x,stripeY(p.x,p.z),p.z,.24+Math.abs(Math.cos(p.yaw))*.49,.025,.24+Math.abs(Math.sin(p.yaw))*.49,'#fff0bf','stripe');});
    }
    course.flags.forEach(([x,z],i)=>{let fx=x,fz=z;
      if(track){const prev=i?course.flags[i-1]:course.start,next=course.flags[i+1]||course.start;
        const dx=next[0]-prev[0],dz=next[1]-prev[1],n=Math.hypot(dx,dz)||1;fx-=dz/n*(width+.50);fz+=dx/n*(width+.50);}
      const y=Math.max(.19,height(fx,fz)),from=boxes.length,s=course.wide?1.55:1;box(fx,y+.67*s,fz,.15*s,1.34*s,.15*s,'#967651');
      box(fx+.24*s,y+1.19*s,fz,.51*s,.32*s,.12*s,accents[i%4]);box(fx+.54*s,y+1.23*s,fz,.18*s,.18*s,.12*s,accents[i%4]);
      for(let j=from;j<boxes.length;j++)boxes[j].marker=i+1;});
    return boxes;
  }
  return {starterAt,nodesOf,perimeter,bounds,maxFlags,maxReach,maxLength,accents,speeds,chomp,make,scenery};
})();
