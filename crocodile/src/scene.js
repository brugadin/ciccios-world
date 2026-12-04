/* A 16 x 9 camera gate looks across world X/Z. Y is physical height. */
const FILM = Object.freeze({width:16,height:9,sine:.55,cosine:Math.sqrt(1-.55*.55),bankTop:.012,bankHeight:.263});
const TAU = Math.PI*2;
const sat = x=>Math.max(0,Math.min(1,x));
const mix = (a,b,f)=>a+(b-a)*f;
const smooth = (a,b,x)=>{const f=sat((x-a)/(b-a));return f*f*(3-2*f);};
function surface(u,v) { return [(u-.5)*16,0,(v-.5)*9/FILM.sine]; }
function film(p){return [.5+p[0]/16,.5+(p[2]*FILM.sine-p[1]*FILM.cosine)/9];}
function nearShore(u) {
  const x=sat(u)*255,i=Math.floor(x);
  return FILM.bankTop+FILM.bankHeight*mix(ART_LAYOUT.shore[i],ART_LAYOUT.shore[Math.min(255,i+1)],x-i);
}
function bedDepth(x,z){
  const u=.5+x/16,v=.5+z*FILM.sine/9;
  return .26+.52*smooth(.05,.29,v)+.28*Math.sin(x*.57+z*.35)+.13*Math.cos(z*.81-x*.28);
}
function grid(cols,rows,bed) {
  const vertices=[], indices=[];
  // Two adjacent camera-widths share the same water. Preserve the old
  // vertex spacing and include a small guard beyond the eastern shore.
  cols*=2;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,,z]=surface(-.025+2.06*i/cols,-.19+1.32*j/rows);
    vertices.push(x,bed?-Math.max(.16,bedDepth(x,z)):0,z);
    const k=j*(cols+1)+i;
    if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
  }
  return {vertices,indices};
}
function randSource(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

function makeScene(){
  // Positions use the waterline footprint. Height is drawn in the camera plane.
  const stones=[
    {u:.339,v:.293,w:.198,h:.139,flip:-1,pigment:[1.04,1.035,.91]},
    {u:.939,v:.284,w:.210,h:.120,flip:1,pigment:[1.03,1.01,.98],key:'outcrop'},
    {u:.780,v:1.087,w:.285,h:.215,flip:-1,pigment:[1.02,.99,.91]}
  ];
  const pads=[
    {key:'pad',u:.169,v:.368,w:.122,h:.052,flip:-1},
    {key:'pad',u:.179,v:.322,w:.078,h:.034},
    {key:'lotus',u:.218,v:.327,w:.064,h:.065},
    {key:'lotus',u:.265,v:.370,w:.071,h:.066},
    {key:'lotus',u:.474,v:.260,w:.063,h:.053,flip:-1},
    {key:'pad',u:.521,v:.287,w:.081,h:.032},
    {key:'pad',u:.072,v:.380,w:.088,h:.040},
    {key:'pad',u:.970,v:.455,w:.095,h:.040},
    {key:'frog',u:.856,v:.448,w:.097,h:.094},
    {key:'pad',u:1.174,v:.731,w:.083,h:.040,flip:-1},
    {key:'lotus',u:1.19,v:.724,w:.058,h:.048},
    {key:'pad',u:1.42,v:.664,w:.090,h:.043},
    {key:'lotus',u:1.446,v:.680,w:.066,h:.059,flip:-1},
    {key:'pad',u:1.759,v:.771,w:.102,h:.049}
  ];
  const rng=randSource(230407);
  const school=[];
  for(const [u,v,n,phase,near] of [[.723,.726,5,0,1],[.370,.818,3,3.43,0],[.652,.361,3,1.80,0]]){
    for(let i=0;i<n;i++)school.push({u:u+(i%3-1)*.044+(rng()-.5)*.028,v:v+Math.floor(i/3)*.055+(rng()-.5)*.056,
      phase:phase+i*.28,size:(near?.057:.032)*(.84+.31*rng()),near,key:near?'coral':(i%2?'schoolBlue':'schoolGold')});
  }
  const coralSites=[[.655,.674],[.716,.646],[.797,.704],[.700,.766],[.758,.776]];
  coralSites.forEach(([u,v],i)=>{school[i].u=u;school[i].v=v;});
  return {bed:grid(52,37,true),water:grid(46,30,false),stones,pads,school};
}
const WATERFALL={u:.603,v:.247};

/* Shared poses feed reflections, wet contact, the regular renderer and the fallback. */
function characters(scene,t,extent,pose){
  const a=pose.a,underwater=[],surfaceCast=[],air=[];
  const crop=extent[0]/16;
  function sideU(u){return .5+(u-.5)*mix(.64,1,smooth(.69,1,crop));}
  function sprite(key,pos,w,h,angle,mode,phase,extra={}){
    return {key,pos,w:w*16,h:h*9,angle,mode,phase,flip:1,alpha:1,tint:[1,1,1],...extra};
  }
  // The old outcrop hosts the crab in the original swimming scene. Keep
  // the traversable right bank and the feet of its residents in view.
  const stones=scene.stones.filter(s=>!pose.adventure||s.key!=='outcrop').map(s=>{
    const u=sideU(s.u), p=surface(u,s.v);
    return {...s,u,pos:p,worldW:s.w*16,worldH:s.h*9};
  });
  if(!pose.adventure)scene.school.forEach((s,i)=>{
    const dx=.032*Math.sin(.45*t+s.phase)+.012*Math.cos(.19*t+s.phase);
    const p=surface(s.u+dx,s.v+.010*Math.cos(.67*t+s.phase));p[1]=-.39+.052*Math.sin(t*1.2+i);
    // A nearby moving body scatters the shoal away from its actual position.
    const separationX=p[0]-a.x,separationZ=p[2]-a.z,dist=Math.hypot(separationX,separationZ);
    const flee=(1-smooth(.40,2.25,dist))*(.27+.56*pose.wake.k)/Math.max(.10,dist);
    p[0]+=separationX*flee;p[2]+=separationZ*flee;
    const f=s.near?-1:1, angle=(s.near?.13:-.04)+.073*Math.sin(1.6*t+s.phase);
    underwater.push(sprite(s.key,p,s.size,s.size*.82,angle,1,s.phase,{flip:f,tint:s.near?[1.13,.99,.82]:[.80,1,.91],alpha:s.near?.94:.78}));
  });
  const pads=scene.pads.map((s,i)=>{
    const u=sideU(s.u), v=s.v+.0014*Math.sin(1.13*t+i), p=surface(u,v);
    p[1]=.009+.010*Math.sin(t*1.57+i);
    const key=pose.adventure&&s.key==='frog'?'pad':s.key;
    const card=sprite(key,p,s.w,key==='pad'&&s.key==='frog'?s.h*.44:s.h,.017*Math.sin(t*.78+i),s.key==='frog'?3:2,i,
      {flip:s.flip||1,anchor:.89,tint:s.key==='pad'?[1.30,1.18,.86]:[1,1,1]});
    surfaceCast.push(card);return {u,v,w:s.w,h:s.h,card};
  });
  if(pose.adventure){
    gameCards(pose.adventure,t,underwater,surfaceCast,air,pose.detail??2);
    return {a,stones,pads,underwater,surfaceCast,air,landCast:shoreAnimalCards(pose.adventure,t)};
  }
  const rock=stones[1],crab=surface(rock.u-.023,rock.v-.015);
  crab[1]=rock.h*9/FILM.cosine*.76;
  surfaceCast.push(sprite('crab',crab,.078,.075,.019*Math.sin(t*.8),4,1,{anchor:.88}));
  for(const [u,v,w,phase] of [[.872,.242,.049,0],[.128,.418,.025,3.8]]){
    const p=surface(sideU(u)+.020*Math.sin(.93*t+phase),v+.015*Math.cos(1.13*t+phase));
    p[1]=.20+.085*Math.sin(1.84*t+phase);
    air.push(sprite('dragonfly',p,w,w*1.58,.20*Math.sin(t*1.2+phase),5,phase,{tint:[.93,1,1]}));
  }
  return {a,stones,pads,underwater,surfaceCast,air,landCast:[]};
}
