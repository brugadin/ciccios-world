/* Each size unlocks a new neighbourhood of the same lagoon. Units are metres
   in the existing orthographic camera. Proportions are evaluated continuously. */
const EVOLUTION = [
  {id:'baby', xp:0, size:.74, thrust:.88, mass:1.60, reach:.54, agility:1.18, food:'minnow'},
  {id:'young',xp:55,size:.91, thrust:1.04,mass:2.75,reach:.63,agility:1.08,food:'stripe'},
  {id:'mighty',xp:185,size:1.10,thrust:1.21,mass:4.6,reach:.71,agility:.99,food:'crab'},
  {id:'king',xp:430,size:1.26,thrust:1.40,mass:7.6,reach:.83,agility:.94,food:'sunfin'}
];
const FAUNA = {
  minnow:{art:'minnowPaint',tier:0,width:.72,speed:.58,dodge:.64,value:2,kind:'school',water:-.11,face:1},
  tadpole:{art:'tadpole',tier:0,width:.48,speed:.37,dodge:.42,value:2,kind:'hide',water:-.08,face:1},
  skimmer:{art:'dragonfly',tier:0,width:.57,speed:.63,dodge:.83,value:3,kind:'dart',water:.16,face:1},
  stripe:{art:'leaper',tier:1,width:.96,speed:.82,dodge:1.03,value:4,kind:'school',water:-.10,face:1},
  froglet:{art:'froglet',tier:1,width:.62,speed:.48,dodge:.90,value:4,kind:'hop',water:.08,face:1},
  shrimp:{art:'shrimp',tier:1,width:.72,speed:.65,dodge:.84,value:4,kind:'hide',water:-.08,face:1},
  crab:{art:'crab',tier:2,width:.77,speed:.43,dodge:.62,value:6,kind:'guard',water:.04,face:1},
  coral:{art:'coral',tier:2,width:1.16,speed:.97,dodge:1.15,value:7,kind:'school',water:-.10,face:1},
  sunfin:{art:'sunfin',tier:3,width:1.58,speed:1.03,dodge:1.25,value:11,kind:'royal',water:.02,face:1},
  sandcrab:{art:'crab',tier:0,width:.60,value:3,kind:'scuttle'}
};
const NURSERY = [
  ['minnow',-1.92,.91],['minnow',-2.15,1.85],['tadpole',-3.9,2.85],['tadpole',-4.85,-.7],
  ['skimmer',-3.4,-1.55],['minnow',.62,3.2],['minnow',1.45,3.72],['tadpole',1.65,-1.22],
  ['skimmer',4.7,-1.37],['stripe',1.42,-.83],['stripe',2.26,-1.55],['froglet',4.38,-1.85],['froglet',-4.65,-1.55],
  ['shrimp',-2.32,3.35],['shrimp',2.35,2.64],['crab',4.70,2.06],['coral',.86,3.78],
  ['coral',5.32,.70],['crab',-4.78,2.18],['sunfin',4.95,-.22]
];
// The water around the far gate rock must leave space for an adult's turning circle.
const HABITAT = {id:'sunfall',bounds:{left:-6.25,right:21.5,back:-3.25,front:4.95},
  ledges:[{x:-2.58,z:-3.84,radius:1.32},{x:-5.75,z:4.8,radius:1.10},{x:5.87,z:5.15,radius:1.06}],
  assist:{min:.08,max:.88}};
// Leave a continuous lane of firm sand behind the shell beds and driftwood.
const BEACH_ROCKS = [
  {id:'shell-rock',x:11.75,z:.65,radius:.85},
  {id:'grove-rock',x:20.55,z:-.28,radius:.94}
];
const BEACH_PROPS = [
  {id:'cove-coconut',kind:'coconut',x:9.55,z:-2.06,yaw:0,radius:.26,length:.52,mass:.43,minStage:0},
  {id:'palm-trunk',kind:'trunk',x:15.10,z:.63,yaw:-.32,radius:.40,length:3.26,mass:5.6,minStage:2},
  {id:'grove-coconut',kind:'coconut',x:18.28,z:.08,yaw:0,radius:.31,length:.62,mass:.64,minStage:0}
];
const SAND_DRIFTS=[
  {x:10.12,z:-1.55,rx:2.05,rz:1.16},
  {x:16.68,z:-2.03,rx:2.40,rz:1.27}
];
function looseSand(x,z){
  for(const d of SAND_DRIFTS){
    if(Math.abs(x-d.x)>=d.rx)continue;
    const r=((x-d.x)/d.rx)**2+((z-d.z)/d.rz)**2;
    if(r<1)return beachEase(1-r);
  }
  return 0;
}
const CW_LIMIT=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const CW_LERP=(a,b,f)=>a+(b-a)*f;
// Water is on the positive-Z side of the crescent. Metres in this same
// profile drive the painting, feet, traction and floating log contacts.
function beachEase(t){
  t=CW_LIMIT(t,0,1);
  return t*t*(3-2*t);
}
function shoreEdge(x){
  const reach=beachEase((x-1.85)/3.18);
  const original=-5.15+reach*(3.47+.14*Math.sin(x*2.35)+.10*Math.sin(x*4.1))
    -.48*beachEase((x-6.15)/1.8);
  if(x<=6.65)return original;
  // Two broad spits enclose a shallow cove. The blend keeps the entrance
  // tangent to the lagoon shore that returning players already know.
  const outer=2.57+.76*Math.cos((x-10.2)*.73)+.16*Math.sin((x-7)*1.6);
  return CW_LERP(original,outer,beachEase((x-6.65)/4.2));
}
function shoreAmount(x,z){
  return x<=1.85?0:beachEase((shoreEdge(x)-z+.19)/.56);
}
function shoreBack(x){
  return HABITAT.bounds.back-1.29*beachEase((x-2.0)/1.7)-.32*beachEase((x-6.65)/3.5);
}
function shoreFront(x){
  // Leave enough open water below the sand for a full-grown body to turn.
  return HABITAT.bounds.front+1.50*beachEase((x-6.65)/3.5);
}
function stageFor(xp){let i=0;while(i<3&&xp>=EVOLUTION[i+1].xp)i++;return i;}
function buildFor(xp){
  const i=stageFor(xp),s=EVOLUTION[i],n=EVOLUTION[Math.min(3,i+1)];
  const u=i===3?0:CW_LIMIT((xp-s.xp)/(n.xp-s.xp),0,1);
  const fields={stage:i,age:(i+u)/3,progress:i===3?1:u};
  for(const k of ['size','thrust','mass','reach','agility'])fields[k]=CW_LERP(s[k],n[k],u);
  return fields;
}
if(typeof module!=='undefined'&&module.exports)module.exports={EVOLUTION,FAUNA,NURSERY,HABITAT,buildFor,stageFor};
