/* Each island drains from an upland lake, over a staircase of falls, into a
   tidal lagoon and the sea. The map, walking and meshing use the same cells. */
globalThis.DinoWaters=(()=>{
  const bank=20,water=40,cell=2,margin=15;
  const grounds=DinoHighlands.grounds.slice(),walls=DinoHighlands.walls.slice(),heights=DinoHighlands.heights.slice();
  const stageY=s=>s===0?-.255:(s-1)*.72+.065;
  const waterColours=['#4599b0','#55b4bf','#83d2c5','#58c3c6'];
  for(let s=0;s<=9;s++){
    grounds[bank+s]=s===0?'#d5c88e':'#aec99a';walls[bank+s]='#b8ae83';heights[bank+s]=Math.max(.06,stageY(s)+.19);
    for(let t=0;t<4;t++){const k=water+s*4+t;grounds[k]=waterColours[t];walls[k]='#59bfc6';heights[k]=stageY(s);}
  }
  // Coordinates follow the spillway. Mirroring a whole valley keeps both its
  // lakes, its bends and its outlet connected on neighbouring islands.
  function layout(x,z,sx,sz,delta,seed){
    const point=(u,v)=>[x+sx*u,z+sz*v],shapes=[];
    function lake(u,v,a,b){shapes.push({u,v,a,b,lake:true,minU:u-a,minV:v-b,maxU:u+a,maxV:v+b});}
    function river(points){
      for(let i=1;i<points.length;i++){
        const [u,v,r]=points[i-1],[u2,v2,r2]=points[i],du=u2-u,dv=v2-v,radius=Math.max(r,r2);
        shapes.push({u,v,r,r2,du,dv,inv:1/(du*du+dv*dv),minU:Math.min(u,u2)-radius,minV:Math.min(v,v2)-radius,
          maxU:Math.max(u,u2)+radius,maxV:Math.max(v,v2)+radius});
      }
    }
    lake(-6,-55,18,13);lake(-15,-50,12,11);lake(2,-48,12,9);
    const bend=(seed%9)-4,mid=82+bend;
    lake(mid,-34,23,16);lake(mid+14,-38,13,12);lake(mid-12,-26,14,10);
    river([[-4,-47,3.8],[2,-36,3.4],[0,-27,3.6],[0,-18,4.2],[0,11,4.2],[1,14,4.1],
      [12,13,3.2],[24,8,3.5],[32,-2,3.6],[47,-10+bend,4],[58,-24,4.3],[mid,-33,6]]);
    const reach=Math.max(60,delta-mid);
    river([[mid+4,-35,6],[mid+.16*reach,-37,5],[mid+.29*reach,-30+bend,5.3],[mid+.42*reach,-33,5.5],
      [mid+.55*reach,-50,6],[mid+.69*reach,-61+bend,6.5],[mid+.82*reach,-54,7],[delta,-66,8.5]]);
    const local=(wx,wz)=>[(wx-x)*sx,(wz-z)*sz];
    const docks=[{u:-8,v:-41,y:stageY(9)+.32},{u:mid,v:-17,y:.23}];
    return {point,local,x,z,sx,sz,shapes,mid,delta,docks,
      upperLake:point(-8,-43),lagoon:point(mid,-19)};
  }
  function distance(f,u,v){
    if(f.lake)return (Math.hypot((u-f.u)/f.a,(v-f.v)/f.b)-1)*Math.min(f.a,f.b);
    const t=Math.max(0,Math.min(1,((u-f.u)*f.du+(v-f.v)*f.dv)*f.inv));
    return Math.hypot(u-f.u-t*f.du,v-f.v-t*f.dv)-f.r-(f.r2-f.r)*t;
  }
  function create(meadow,places,locked,legacy,hash,baseZone){
    const cache=new Map(),plans=new Map(),reservations=new Map();
    const island=n=>Math.floor((n+384)/768),reg=n=>Math.floor((n+32)/64),key=(a,b)=>a+'_'+b;
    const nearHome=(a,b)=>a===island(meadow[0])&&b===island(meadow[1]);
    function reserve(x,z,r){const id=key(island(x),island(z));if(!reservations.has(id))reservations.set(id,[]);reservations.get(id).push([x,z,r]);}
    for(const id of locked){const [i,j]=id.split('_').map(Number);reserve(i*16+8,j*16+8,12);}
    for(const id of legacy){const [i,j]=id.split('_').map(Number);reserve(i*64,j*64,45);}
    function plan(ix,iz){
      const id=key(ix,iz);if(plans.has(id))return plans.get(id);
      const ox=ix*768,oz=iz*768,seed=hash(ix,iz),sign=seed&1?1:-1,vert=seed&2?1:-1,choice=[];
      if(nearHome(ix,iz)&&places.spring){const [x,z]=places.spring;choice.push([x+2,z,x>=ox?1:-1,1]);}
      for(const [dx,dz] of [[sign,vert],[-sign,vert],[sign,-vert],[-sign,-vert]])
        choice.push([ox+dx*(88+seed%25),oz+dz*(68+(seed>>>4)%23),dx,dz]);
      let best,bestScore=Infinity;
      for(const [x,z,sx,sz] of choice){
        const p=layout(x,z,sx,sz,345-Math.abs(x-ox),seed);let score=0;
        for(const [wx,wz,r] of reservations.get(id)||[]){
          const [u,v]=p.local(wx,wz);
          if(p.shapes.some(f=>u>=f.minU-r&&u<=f.maxU+r&&v>=f.minV-r&&v<=f.maxV+r&&distance(f,u,v)<r+2))score++;
        }
        if(nearHome(ix,iz))for(const f of p.shapes){
          const [wx,wz]=p.point(f.u+(f.du||0)*.5,f.v+(f.dv||0)*.5);
          if(DinoHighlands.clearance(wx,wz,meadow)<(f.lake?f.b:f.r))score+=4;
        }
        if(score<bestScore){best=p;bestScore=score;}if(!score)break;
      }
      if(plans.size>=12)plans.delete(plans.keys().next().value);plans.set(id,best);return best;
    }
    function makeChunk(rx,rz){
      const ox=rx*64,oz=rz*64,ix=island(ox),iz=island(oz);
      if(rx%12===0&&rz%12===0||legacy.has(key(rx,rz)))return null;
      const p=plan(ix,iz),[uc,vc]=p.local(ox,oz),edge=32+margin;
      const shapes=p.shapes.filter(f=>f.minU<=uc+edge&&f.maxU>=uc-edge&&f.minV<=vc+edge&&f.maxV>=vc-edge);
      if(!shapes.length)return null;
      const cells=new Uint8Array(32*32),home=nearHome(ix,iz);
      for(let j=0;j<32;j++)for(let i=0;i<32;i++){
        const x=ox-31+cell*i,z=oz-31+cell*j,u=(x-p.x)*p.sx,v=(z-p.z)*p.sz;
        let dist=margin,basin=false;
        for(const f of shapes){
          if(u<f.minU-margin||u>f.maxU+margin||v<f.minV-margin||v>f.maxV+margin)continue;
          const d=distance(f,u,v);if(d<dist){dist=d;basin=!!f.lake;}
        }
        if(dist>=margin||home&&DinoHighlands.clearance(x,z,meadow)<2||locked.size&&locked.has(key(Math.floor(x/16),Math.floor(z/16))))continue;
        const old=baseZone(x,z);
        if(!old)continue;
        const stage=v< -24&&u<33?9:u>15?0:Math.max(1,Math.min(9,1+Math.floor((16-v)/4)));
        let kind;
        if(dist<=0)kind=water+4*stage+(dist> -1.9?2:!basin?3:dist> -5.8?1:0);
        else if(dist<2.6)kind=bank+stage;
        else{
          const t=(dist-2.6)/(margin-2.6),blend=t*t*(3-2*t),y=heights[bank+stage]*(1-blend)+heights[old]*blend;
          const level=Math.min(12,Math.round(y/.72));kind=level?4+level:2;
        }
        cells[j*32+i]=kind;
      }
      return cells.some(k=>k!==0)?cells:null;
    }
    // Queries during walking, ray interactions and map drawing usually stay in
    // the same chunk. Only nearby rasters are retained during an extended trip.
    let lastX=NaN,lastZ=NaN,last=null;
    function chunk(rx,rz){
      if(rx===lastX&&rz===lastZ)return last;
      const id=key(rx,rz);if(!cache.has(id)){if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(id,makeChunk(rx,rz));}
      lastX=rx;lastZ=rz;last=cache.get(id);return last;
    }
    function at(x,z){const rx=reg(x),rz=reg(z),a=chunk(rx,rz);
      return a?a[Math.floor((z-rz*64+32)/2)*32+Math.floor((x-rx*64+32)/2)]:0;}
    function surface(x,z){const k=at(x,z);return k>=water?heights[k]:null;}
    function jetty(x,z){
      const p=plan(island(x),island(z)),u=(x-p.x)*p.sx,v=(z-p.z)*p.sz;
      for(const dock of p.docks)if(Math.abs(u-dock.u)<=1.38&&Math.abs(v-dock.v)<=4.5
        &&!locked.has(key(Math.floor(x/16),Math.floor(z/16))))return dock.y;
      return null;
    }
    function decorate(rx,rz,emit){
      const raster=chunk(rx,rz);if(!raster)return;
      const ox=rx*64,oz=rz*64,p=plan(island(ox),island(oz));
      let feature='',part=0;
      function box(x,y,z,w,h,d,color,group,extra={}){
        const pick=group==='reeds'||group==='lily'||group==='willow'||group==='riverStone'||group==='jetty';
        emit({x,y,z,w,h,d,color,group,noPick:!pick,...(pick?{id:feature+':'+part++}:{}),...extra});
      }
      const root=(x,z)=>reg(x)===rx&&reg(z)===rz;
      for(let j=0;j<32;j++)for(let i=0;i<32;i++){
        const k=raster[j*32+i];if(k<water)continue;
        const x=ox-31+2*i,z=oz-31+2*j,y=heights[k],n=hash(x,z,459),tone=(k-water)%4;
        // Open water has longer glints. Reed beds and lilies favour the shallows.
        feature='a'+x+'_'+z;part=0;
        if(n%13===0){
          box(x,y+.038,z,tone<2?1.7:.82,.025,.13,'#a2dcd8','glint',{topOnly:true,motion:'current',phase:n%31});
          if(tone<2)box(x+.48,y+.04,z+.30,.75,.02,.09,'#91d0ce','glint',{topOnly:true,motion:'current',phase:n%31});
        }
        if(tone===2&&n%7<2){
          if(n&16){for(let a=0;a<3;a++){
            const dx=(a-1)*.28,dz=(a%2)*.32,h=.63+(n>>>(a*3)&7)*.13;
            box(x+dx,y+h/2,z+dz,.095,h,.12,'#689260','reeds',{motion:'leaf'});
            if(a!==1)box(x+dx,y+h-.13,z+dz,.17,.34,.17,'#996844','reeds',{motion:'leaf'});
            box(x+dx-.15,y+h*.35,z+dz,.33,.12,.14,'#96bc72','reeds',{motion:'leaf'});
          }}else{
            box(x,y+.048,z,.83,.055,.64,'#73b994','lily',{topOnly:true});
            box(x+.53,y+.047,z+.31,.48,.05,.41,'#95c89b','lily',{topOnly:true});
            if(n%3===0){box(x-.12,y+.11,z,.28,.16,.25,'#f5b4bc','lily');box(x-.12,y+.22,z,.13,.065,.13,'#ffe5a1','lily');}
          }
        }
        if(k<water+4)continue;
        const next=surface(x,z+2*p.sz);
        if(next===null||y-next<.25)continue;
        const lip=z+p.sz,fall=y-next;
        box(x,y+.035,lip-.09*p.sz,2,.07,.30,'#c2f1e4','riverFoam',{topOnly:true});
        box(x,next+.075,lip+.32*p.sz,2.04,.09,.68,'#a5e5dc','riverFoam',{topOnly:true});
        box(x+.24,(y+next)/2,lip+.048*p.sz,.20,fall*.52,.065,'#dcf8ee','riverFoam',{motion:'cascade'});
      }
      function duck(u,v,s,baby,phase){
        const [x,z]=p.point(u,v);if(!root(x,z))return;const y=surface(x,z);
        if(y===null||surface(x+1.2,z)===null||surface(x-1.2,z)===null)return;
        const body=baby?'#f3c457':'#c79e79',head=baby?'#ffe084':'#478f79',f=p.sx;
        const piece=(dx,dy,dz,w,h,d,c)=>box(x+dx*s*f,y+dy*s,z+dz*s,w*s,h*s,d*s,c,'ducks',{motion:'duck',phase});
        piece(0,.26,0,1.16,.49,.68,body);piece(-.62,.36,0,.35,.24,.45,body);piece(.34,.62,0,.53,.57,.50,head);
        piece(.69,.53,0,.30,.14,.36,'#eca553');piece(.30,.44,0,.48,.10,.52,baby?body:'#e4ddb3');
        for(const side of [-1,1]){piece(.46,.70,.255*side,.09,.10,.045,'#364c47');piece(-.10,.32,.34*side,.65,.22,.10,baby?'#e9b450':'#887764');}
        piece(-.85,.049,.35,.48,.025,.07,'#aeddd3');piece(-.85,.049,-.35,.48,.025,.07,'#aeddd3');
      }
      duck(p.mid-2,-21.7,1.08,false,.1);duck(p.mid-3.8,-22.2,.69,true,1.1);duck(p.mid-5,-23.1,.57,true,1.8);
      duck(-7,-45,.82,false,3.1);duck(-9,-45.8,.54,true,4.2);
      for(const dock of p.docks)for(let i=-4;i<=4;i++){
        const [x,z]=p.point(dock.u,dock.v+i);if(!root(x,z)||jetty(x,z)===null)continue;
        feature='l'+x+'_'+z;part=0;
        box(x,dock.y-.075,z,2.76,.15,.97,i%3?'#d0a06d':'#dfb47d','jetty');
        if(i===-4||i===1)for(const side of [-1,1]){
          box(x+side*1.20,dock.y-.09,z,.21,1.16,.23,'#946d50','jetty');
          box(x+side*1.20,dock.y+.50,z,.28,.09,.28,'#82bfad','jetty');
        }
      }
      // A few leaning willows frame the banks. Their longer leaf clusters
      // hang at the water's edge and use the existing foliage animation.
      for(const [u,v,s] of [[p.mid-13,-52,1.25],[p.mid+8,-54,1.32],[p.mid+23,-23,.91],
        [p.mid-22,-14,.92],[-19,-69,1.13],[10,-65,1.05],[-24,-39,.84],[53,-14,.87]]){
        const [x,z]=p.point(u,v);if(!root(x,z)||surface(x,z)!==null||DinoHighlands.clearance(x,z,meadow)<5
          ||locked.has(key(Math.floor(x/16),Math.floor(z/16)))||Math.min(Math.abs(x-island(x)*768),Math.abs(z-island(z)*768))<3)continue;
        const k=at(x,z)||baseZone(x,z);if(!k)continue;const y=heights[k];feature='j'+x+'_'+z;part=0;
        const leaf=(dx,dy,dz,w,h,d,c)=>box(x+dx*s,y+dy*s,z+dz*s,w*s,h*s,d*s,c,'willow',{motion:'leaf'});
        box(x,y+1.36*s,z,.53*s,2.72*s,.56*s,'#926e52','willow');
        box(x-.34*s,y+2.68*s,z,1.13*s,.40*s,.45*s,'#977958','willow');
        leaf(-.20,3.54,0,3.58,1.35,2.76,'#70af85');leaf(-.42,4.21,-.14,2.46,.67,1.99,'#8fc390');
        for(const [dx,dz,h] of [[-1.61,-.6,1.60],[-1.34,.93,1.14],[1.36,.56,1.53],[.49,-1.20,1.09],[.40,1.28,.95]])
          leaf(dx,2.94-h*.33,dz,.53,h,.57,'#79b889');
        box(x+1.82*s,y+.24*s,z+.8*s,.93*s,.48*s,.70*s,'#9eaa9d','riverStone');
      }
    }
    const home=plan(island(meadow[0]),island(meadow[1]));
    return {at,surface,jetty,chunk,decorate,home};
  }
  return {create,grounds,walls,heights,water,bank};
})();
