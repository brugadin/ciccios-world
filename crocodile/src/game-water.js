function foliageSegment(a){
  const tip=swimmerPoint(a,1.46,0,a.tailLag,a.headLead,a.swim),tail=swimmerPoint(a,-1.42,0,a.tailLag,a.headLead,a.swim);
  return [...film([tail[0],a.y+.09,tail[1]]),...film([tip[0],a.y+.27,tip[1]])];
}
function gameWater(ink,pose,t,detail){
  const game=pose.adventure;if(!game)return;
  const mint=[.73,1,.77],amber=[1,.78,.27],cream=[1,.94,.65];
  if(pose.heavy){
    const log=pose.heavy;ring(ink,log.x,log.z,log.length*.53,log.radius*1.24,t,.82,.31,.017,mint,2.8);
  }
  const near=game.target;
  if(near&&!near.captured&&!near.until&&game.guides!==false){
    const r=FAUNA[near.kind].width*.50;
    for(const side of [-1,1])ink.stroke(12,.023,amber,.77,k=>{
      const b=side*(.34+.34*Math.sin(t*2.2))+(side<0?Math.PI:0)+k*1.12;
      return [near.x+(r+.14)*Math.cos(b),.06,near.z+(r+.14)*Math.sin(b),taper(k),1];
    });
  }
  if(game.build.stage===3&&!game.crowned&&game.guides!==false){
    const star=game.population.find(f=>f.kind==='sunfin');
    const dx=star.x-pose.a.x,dz=star.z-pose.a.z,dist=Math.hypot(dx,dz);
    if(dist>2.05)for(let i=0;i<3;i++){
      const u=((t*.41+i/3)%1),k=(.85+1.85*u)/dist;
      ink.dot(pose.a.x+dx*k,.13+.045*Math.sin(u*Math.PI),pose.a.z+dz*k,.032,.018,.031,amber,.68*Math.sin(u*Math.PI));
    }
  }
  const strongest=game.population.find(f=>f.state==='guard'&&!f.captured&&!f.until&&Math.hypot(f.x-pose.a.x,f.z-pose.a.z)<2.0);
  if(strongest&&game.guides!==false){
    // One quiet double chevron means this neighbour currently pushes back.
    for(let i=0;i<2;i++)ink.stroke(6,.031,[1,.65,.40],.81,k=>[strongest.x+(k-.5)*.22,.23+.09*i+.08*(1-Math.abs(2*k-1)),strongest.z,taper(k),1]);
  }
  for(const e of game.effects){
    const u=(t-e.start)/e.life;if(u<0||u>1)continue;
    const count=game.quietFX?3:e.type==='meal'?6:detail===0?9:16;
    const wide=e.type==='meal'?.5:e.type==='dizzy'?.45:1.5;
    for(let i=0;i<count;i++){
      const angle=e.seed+i*2.39996,r=(.12+u*.87)*wide;
      const y=.07+(e.type==='dizzy'?.38:Math.sin(u*Math.PI)*(.21+(i%4)*.09));
      const size=.022+(1-u)*.039;
      ink.dot(e.x+r*Math.cos(angle),y,e.z+r*Math.sin(angle),size,size*.46,size*1.25,i%3?amber:cream,(1-u)*.95);
    }
    if(e.type!=='dizzy')ring(ink,e.x,e.z,(.2+u*.8)*wide,(.21+u*.77)*wide,t,e.seed,(1-u)*.65,.019,mint,4.8);
  }
}
function gameCards(game,t,underwater,surfaceCast,air,finish){
  for(const f of game.population){
    if(f.until>0)continue;
    const s=FAUNA[f.kind],meal=game.hunt?.f===f?game.hunt.age:0;
    if(meal>=.40)continue;
    const shrink=meal?1-.82*smooth(.12,.40,meal):1;
    const wave=finish===0?Math.floor(t*14)/14:t;
    const hop=s.kind==='hop'&&f.state==='flee'?Math.pow(Math.max(0,Math.sin(t*5+f.phase)),2)*.19:0;
    const leap=f.kind==='sunfin'&&game.sunLeap>1.0?.58*Math.sin(Math.PI*(1.9-game.sunLeap)/.9):0;
    const y=s.water+(s.kind==='dart'?.055:.013)*Math.sin(wave*2.3+f.phase)+hop+leap-f.hide*.055+meal*.47;
    const emergence=f.visitor?smooth(0,.38,t-f.emerged):1;
    const w=s.width*shrink*(.55+.45*emergence);
    // Move the drawing continuously between the 30 Hz behaviour ticks.
    const x=f.x+(f.captured?0:f.vx*game.aiClock),z=f.z+(f.captured?0:f.vz*game.aiClock);
    const underwaterFish=y<0;
    const card={key:s.art,pos:[x,y,z],w,h:w/(ART_LAYOUT.ratios[s.art]||1.7),
      angle:.09*Math.sin(wave*1.7+f.phase)-.16*f.vz*f.fx,flip:f.fx*s.face,anchor:.50,alpha:(1-f.hide*.32)*emergence,
      tint:underwaterFish?[1.13,1.04,.96]:[1.04,1.02,.96],phase:f.phase,
      mode:s.kind==='dart'?5:s.kind==='guard'?4:s.kind==='hop'?3:1};
    (s.kind==='dart'?air:underwaterFish?underwater:surfaceCast).push(card);
  }
}
