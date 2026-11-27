/* Nine play chunks carry the full terrain and foliage. The wide editor adds
   a coarse coastline. The harbour keeps its original sculpture and paint IDs. */
globalThis.DinoArchipelago = (() => {
  const size = 64, islandSize = 768, chunksPerIsland = islandSize / size;
  const region = n => Math.floor((n + size / 2) / size);
  const island = n => Math.floor((n + islandSize / 2) / islandSize);
  const key = (x,z) => x + '_' + z;
  const meadowOffset=[128,64];
  const inMeadow=(x,z,m)=>Math.abs(x-m[0])<=98&&Math.abs(z-m[1])<=68;
  function chooseMeadow(protectedIds){
    const occupied=new Set(protectedIds);
    for(let i=0;;i++)for(const [dx,dz] of [[128,64],[-128,64],[128,-64],[-128,-64]]){
      const x=i*islandSize+dx;let clear=true;
      // Reserve the full oval, its shoulders and the adjacent building lot.
      // The home harbour in chunk 0_0 sits outside those footprints.
      for(let a=region(x-93);a<=region(x+93)&&clear;a++)for(let b=region(dz-51);b<=region(dz+65);b++)if(occupied.has(key(a,b))){clear=false;break;}
      if(clear)return [x,dz];
    }
  }
  const themes = [
    ['#a4d48b','#85c080','#f5cf90','#f4948e'],
    ['#b6da80','#90bd79','#ffe0a1','#a990d6'],
    ['#9dd9aa','#78bd9b','#f2d99d','#72c5e0'],
    ['#c0d388','#a2c382','#f3c69b','#f4ad58']
  ];
  function hash(x,z,salt=0) {
    let n=Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca77)^Math.imul(salt+23,0x27d4eb2d);
    n=Math.imul(n^(n>>>16),0x7feb352d);return (n^(n>>>15))>>>0;
  }
  function landmark(kind,put,accent){
    const stone='#88b8a1',light='#bce0b3',cream='#fff0be',coral='#ee9984';
    if(kind===0){ // A smiling long-neck carved from mossy stone.
      put(0,1,0,3.1,1.24,1.45,stone);put(1.08,2.11,0,.84,2.0,.77,light);
      put(1.48,3.15,0,1.44,.78,1.04,light);put(2.14,3.04,0,.52,.42,.85,'#d6e3a8');
      for(const z of [-.54,.54]){put(1.63,3.28,z,.26,.25,.055,'#365a56');put(1.69,3.35,z*1.04,.07,.07,.04,cream);}
      for(const x of [-.94,.84])for(const z of [-.46,.46])put(x,.34,z,.55,.68,.5,stone);
      put(-1.77,1.03,0,1.02,.59,.66,light);put(-2.38,.88,0,.55,.34,.39,light);
      for(const x of [-1.2,-.62,-.04,.54])put(x,1.73,0,.31,.27,.26,accent);
    }else if(kind===1){ // Stepped, walk-through rainbow.
      for(const side of [-1,1])for(let j=0;j<3;j++){
        const x=side*(2.02-j*.42),y=.60+j*.76;
        put(x,y,0,.53,1.23,.8,[coral,'#edbd65',accent][j]);
        put(x,y+.61,0,.61,.18,.88,cream);}
      put(0,2.78,0,2.79,.40,.78,'#83c5b0');put(0,3.04,0,1.62,.19,.70,'#a5d9bd');
    }else if(kind===2){ // A group of enormous storybook toadstools.
      for(const [x,z,s] of [[0,0,1],[-1.65,.6,.64],[1.46,-.42,.71]]){
        put(x,.74*s,z,.57*s,1.48*s,.57*s,cream);put(x,1.45*s,z,2.18*s,.23*s,1.85*s,'#f4cfad');
        put(x,1.66*s,z,2.0*s,.38*s,1.72*s,accent);put(x,1.96*s,z,1.31*s,.27*s,1.05*s,coral);
        put(x-.32*s,2.115*s,z+.15*s,.29*s,.06*s,.26*s,cream);put(x+.72*s,1.875*s,z,.24*s,.07*s,.31*s,cream);}
    }else{ // Tall sunflowers nodding above their leaves.
      for(const [x,z,s] of [[0,0,1.15],[-1.32,-.48,.87],[1.22,.49,.70]]){
        put(x,1.12*s,z,.18*s,2.24*s,.18*s,'#719968');put(x-.35*s,1.06*s,z,.68*s,.15*s,.32*s,'#85b779');
        put(x+.22*s,1.50*s,z,.47*s,.18*s,.26*s,'#6da67a');
        for(const [dx,dy] of [[0,.55],[.42,.34],[.57,0],[.40,-.36],[0,-.54],[-.42,-.34],[-.57,0],[-.40,.36]])
          put(x+dx*s,(2.31+dy)*s,z,.40*s,.40*s,.24*s,'#f8c85f');
        put(x,2.31*s,z+.12*s,.63*s,.61*s,.25*s,'#b78456');put(x-.13*s,2.44*s,z+.26*s,.14*s,.11*s,.04*s,cream);}
    }
  }
  function create(home,renderer,edits,envIndex,options={}) {
    const resident=new Map();
    const legacy=new Set(options.legacyRegions||[]),oldWater=new Set(options.legacyWater||[]),meadow=options.meadow||meadowOffset;
    const highlands=DinoHighlands,locked=new Set(options.terrainPatches||[]),places=highlands.sites(meadow,locked,legacy);
    let cx=null,cz=null,queue=[],horizon=[],wideView=false;
    const originalHeight=home.heightAt;
    function legacyHeight(rx,rz,lx,lz) {
      if(!rx&&!rz)return originalHeight(lx,lz);
      const h=hash(rx,rz),x=2*Math.floor(lx*.5)+1,z=2*Math.floor(lz*.5)+1;
      const shape=Math.abs(x/(20+(h%6)))**2+Math.abs(z/(19+((h>>>5)%7)))**2
        +.12*Math.sin(z*.22+(h%11))+.085*Math.cos(x*.29+((h>>>8)%13));
      if(shape>1)return -.65;
      if(shape>.76)return 0;
      if(shape>.43||Math.abs(x)<4||Math.abs(z)<4)return .30;
      return shape<.23?.99:.65;
    }
    const core=(rx,rz)=>rx%chunksPerIsland===0&&rz%chunksPerIsland===0;
    const hasOld=(rx,rz)=>core(rx,rz)||legacy.has(key(rx,rz));
    const tops=DinoWaters.heights;
    // The old 64-block unit is a streaming unit. One coast now spans many of them.
    function baseZone(x,z){
      const ix=island(x),iz=island(z),seed=hash(ix,iz),lx=4*Math.floor((x-ix*islandSize)/4)+2,lz=4*Math.floor((z-iz*islandSize)/4)+2;
      const shore=(lx/(300+seed%21))**2+(lz/(284+(seed>>>6)%22))**2+
        .029*Math.sin(lz*.036+(seed%9))+.027*Math.sin(lx*.029-lz*.014+(seed%17));
      const wx=ix*islandSize+lx,wz=iz*islandSize+lz;
      let old=2;if(!inMeadow(wx,wz,meadow)){
        if(shore>1)return 0;if(shore>.91)return 1;
        if(shore>=.57&&Math.min(Math.abs(lx),Math.abs(lz))>=13){const h=Math.sin(lx*.043+(seed%7))+Math.cos(lz*.049);old=h>1.55?4:h>.50?3:2;}}
      return highlands.terrain(wx,wz,lx,lz,shore,seed,meadow,places,locked,old);
    }
    const waters=DinoWaters.create(meadow,places,new Set([...locked,...(options.waterPatches||[])]),legacy,hash,baseZone);
    Object.assign(places,{upperLake:waters.home.upperLake,lagoon:waters.home.lagoon});
    const zone=(x,z)=>waters.at(x,z)||baseZone(x,z);
    function extendCore(rx,rz,lx,lz){
      if(!core(rx,rz))return false;
      if(!rx&&!rz&&oldWater.has(Math.round(lx)+','+Math.round(lz)))return false;
      return Math.max(Math.abs(lx),Math.abs(lz))>=27||Math.abs(lz)<=6.5||Math.abs(lx)<=4.5;
    }
    function ground(rx,rz,lx,lz){
      if(hasOld(rx,rz)){const old=legacyHeight(rx,rz,lx,lz);if(old>=0||!extendCore(rx,rz,lx,lz))return old;return 0;}
      const k=zone(rx*size+lx,rz*size+lz);return k>=DinoWaters.water?-.65:tops[k];
    }
    function heightAt(x,z){const rx=region(x),rz=region(z),lx=x-rx*size,lz=z-rz*size,land=ground(rx,rz,lx,lz);
      if(!hasOld(rx,rz)&&waters.at(x,z)){const deck=waters.jetty(x,z);if(deck!==null)return Math.max(deck,land);}
      if(land>=0)return land;
      const hub=hasOld(rx,rz);
      if(((hub||rz%chunksPerIsland===0)&&Math.abs(lz)<=1.58)||((hub||rx%chunksPerIsland===0)&&Math.abs(lx)<=1.58))
        return Math.max(.16,(waters.surface(x,z)??-.28)+.24);
      return land;}
    function generate(rx,rz) {
      const ox=rx*size,oz=rz*size,seed=hash(rx,rz),theme=themes[seed%themes.length],out=[],painted=[];
      const add=(x,y,z,w,h,d,color,group,props={})=>{
        const b={x:ox+x,y,z:oz+z,w,h,d,color,group,...props};out.push(b);return b;
      };
      const far=!!rx||!!rz,hub=hasOld(rx,rz);
      add(0,far?-.31:-.35,0,size,.06,size,'#66c9c8','water',{topOnly:true});
      if(hub&&far){
        // Run-length merge each shoreline row by elevation, including its cliff sides.
        for(let z=-26;z<26;z+=2){let begin=-26,previous=legacyHeight(rx,rz,-25,z+1);
          for(let x=-24;x<=26;x+=2){const y=x===26?-2:legacyHeight(rx,rz,x+1,z+1);
            if(y===previous)continue;
            if(previous>=0){const base=-.50,c=previous===0?theme[2]:previous>.5?theme[1]:theme[0];
              add((begin+x)/2,(previous+base)/2,z+1,x-begin,previous-base,2,c,'land',{noBottom:true});}
            begin=x;previous=y;
          }
        }
        let serial=0;
        const prop=b=>{b.isProp=true;b.original=b.color;b.id='r'+key(rx,rz)+':'+serial++;
          b.color=edits[b.id]||b.color;envIndex.set(b.id,b);painted.push(b.id);out.push(b);};
        for(let i=0;i<22;i++){
          const x=(hash(rx,rz,2*i+1)%41)-20,z=(hash(rx,rz,2*i+2)%41)-20,y=legacyHeight(rx,rz,x,z);
          if(y<0||Math.min(Math.abs(x),Math.abs(z))<3.5)continue;
          if(i%4<2)IslandArt.makePlant(i%4?'garden':'tree',ox+x,y,oz+z,'wild',hash(rx,rz,i)%100000).forEach(prop);
          else {const count=2+(i%3);for(let j=0;j<count;j++){const h=.35+j*.31;
            prop({x:ox+x+j*.42,y:y+h/2,z:oz+z+(j%2)*.32,w:.47,h,d:.49,color:j%2?theme[3]:'#fff0bc',group:'crystals'});}}
        }
        const mx=(seed&4?1:-1)*(5+(seed>>>8)%4),mz=(seed&8?1:-1)*(6+(seed>>>12)%3),my=legacyHeight(rx,rz,mx,mz);
        landmark(seed%4,(x,y,z,w,h,d,color)=>prop({x:ox+mx+x,y:my+y,z:oz+mz+z,w,h,d,color,group:'landmark'}),theme[3]);
        for(let i=0;i<8;i++){const x=(seed+i*17)%56-28,z=((seed>>>3)+i*23)%56-28;
          if(ground(rx,rz,x,z)<0&&Math.min(Math.abs(x),Math.abs(z))>3)
            add(x,-.255,z,1+(i%3)*.38,.025,.14,'#a2e0d6','glint',{topOnly:true,detail:i%2});}
      }
      if(!hub||core(rx,rz)){
        // Merge matching strips vertically too. A whole flat chunk can be one box.
        let strips=new Map();
        const wet=!hub&&waters.chunk(rx,rz),step=hub?(far?2:1):wet?2:4,offset=hub&&!far?0:step/2;
        const classify=(x,z)=>hub?(legacyHeight(rx,rz,x,z)<0&&extendCore(rx,rz,x,z)?2:0):zone(ox+x,oz+z);
        const finish=r=>{const y=tops[r.kind],h=y+.50,edge=n=>Math.abs(n)===32?n:n+offset-step/2;
          const a=edge(r.x0),b=edge(r.x1),c=edge(r.z0),d=edge(r.z1);
          const water=r.kind>=DinoWaters.water;
          const x=(a+b)/2,z=(c+d)/2;
          add(x,y-h/2,z,b-a,h,d-c,DinoWaters.grounds[r.kind],water?'freshwater':'mainland',
            {noBottom:true,topOnly:water&&r.kind<DinoWaters.water+4,sideColor:DinoWaters.walls[r.kind],
              ...(water?{motion:'waterLight',phase:((ox+x)*.205+(oz+z)*.12)%(2*Math.PI)}:{})});};
        for(let z=-32;z<32;z+=step){const next=new Map();let start=-32,prev=classify(-32+offset,z+offset);
          for(let x=-32+step;x<=32;x+=step){const k=x===32?-1:classify(x+offset,z+offset);if(k===prev)continue;
            if(prev>0){const id=start+','+x+','+prev,r=strips.get(id)||{x0:start,x1:x,z0:z,z1:z,kind:prev};
              r.z1=z+step;next.set(id,r);strips.delete(id);}start=x;prev=k;}
          strips.forEach(finish);strips=next;}
        strips.forEach(finish);
      }
      if(!hub){
        for(let i=0;i<14;i++){const x=(hash(rx,rz,2*i+70)%58)-29,z=(hash(rx,rz,2*i+71)%58)-29,wx=ox+x,wz=oz+z,y=ground(rx,rz,x,z);
          if(y<0||inMeadow(wx,wz,meadow)||Math.min(Math.abs(wx-island(wx)*islandSize),Math.abs(wz-island(wz)*islandSize))<3)continue;
          IslandArt.makePlant(i%4===0?'tree':'garden',wx,y,wz,'wild',hash(rx,rz,i)%100000).forEach((b,j)=>{
            b.isProp=true;b.original=b.color;b.id='m'+key(rx,rz)+':'+i+':'+j;b.color=edits[b.id]||b.color;envIndex.set(b.id,b);painted.push(b.id);out.push(b);});}
        if(Math.abs(ox-meadow[0])<132&&Math.abs(oz-meadow[1])<102){
          for(let i=-4;i<=4;i++){const z=meadow[1]+i*14,xa=Math.max(ox-32,meadow[0]-96),xb=Math.min(ox+32,meadow[0]+96);
            const za=Math.max(oz-32,z-3),zb=Math.min(oz+32,z+3);
            if(xb>xa&&zb>za){
              // Keep the mown stripes inside the oval and lawn. Beyond them a
              // stripe at sea level would cover low pools and winding streams.
              const x=meadow[0],lo=Math.max(xa,x-48),hi=Math.min(xb,x+48);
              if(hi>lo&&Math.abs(z-meadow[1])<=33)add((lo+hi)/2-ox,.004,(za+zb)/2-oz,hi-lo,.004,zb-za,'#a4d585','meadowGrass',{topOnly:true,noPick:true});}}
          highlands.groves.forEach(([dx,dz],i)=>{const x=meadow[0]+dx,z=meadow[1]+dz;if(region(x)!==rx||region(z)!==rz)return;
            for(let j=0;j<3;j++){if(waters.surface(x+j*.96,z+(j%2)*1.4)!==null)continue;IslandArt.makePlant(j===0?'tree':'garden',x+j*.96,heightAt(x+j*.96,z+(j%2)*1.4),z+(j%2)*1.4,'meadowGrove',i*7+j+3).forEach((b,k)=>{
              b.isProp=true;b.original=b.color;b.id='f'+i+':'+j+':'+k;b.color=edits[b.id]||b.color;envIndex.set(b.id,b);painted.push(b.id);out.push(b);});}});
        }
        highlands.decorate(rx,rz,meadow,places,locked,heightAt,hash,(b,id)=>{
          if(b.noPick){out.push(b);return;}
          b.isProp=true;b.original=b.color;b.id=id;b.color=edits[id]||b.color;
          envIndex.set(id,b);painted.push(id);out.push(b);},(x,z)=>tops[baseZone(x,z)]);
        waters.decorate(rx,rz,b=>{if(b.id){b.isProp=true;b.original=b.color;b.color=edits[b.id]||b.color;
          envIndex.set(b.id,b);painted.push(b.id);}out.push(b);});
      }
      // Cardinal boardwalks span only the channels between large islands.
      for(const horizontal of [true,false])for(let t=-31.5;t<32;t++){
        if(!hub&&(horizontal?rz:rx)%chunksPerIsland!==0)continue;
        const loc=(u,v)=>horizontal?[u,v]:[v,u], [x,z]=loc(t,0);
        if(ground(rx,rz,x,z)>=0)continue;
        const deck=heightAt(ox+x,oz+z);
        add(x,deck-.058,z,horizontal?.99:3.26,.116,horizontal?3.26:.99,
          (Math.floor(t)+32)%4?'#dfb578':'#edc68e','pier',{noBottom:true});
        if((Math.floor(t)+32)%6===0)for(const side of [-1,1]){
          const [px,pz]=loc(t,side*1.57);add(px,deck-.22,pz,.19,.93,.19,'#a87958','post');
          add(px,deck+.27,pz,.27,.11,.27,theme[3],'post');
        }
      }
      return {chunks:renderer.chunks(out,24),painted};
    }
    function release(k){const v=resident.get(k);for(const c of v.chunks)renderer.release(c.batch);
      v.painted.forEach(id=>envIndex.delete(id));resident.delete(k);}
    // A zoomed-out map sees beyond the nine play chunks. A few unadorned
    // ground strips carry the coastline to the edge of that view.
    function setHorizon(wide){for(const c of horizon)renderer.release(c.batch);horizon=[];wideView=wide;
      if(!wide)return;
      const boxes=[],colors=DinoWaters.grounds;
      for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
        if(Math.max(Math.abs(dx),Math.abs(dz))<=1)continue;
        const x0=(cx+dx)*size-32,z0=(cz+dz)*size-32;
        for(let z=z0;z<z0+size;z+=16){let begin=x0,k=zone(x0+8,z+8);
          for(let x=x0+16;x<=x0+size;x+=16){const next=x===x0+size?-1:zone(x+8,z+8);if(next===k)continue;
            if(k)boxes.push({x:(begin+x)/2,y:tops[k]-.13,z:z+8,w:x-begin,h:.12,d:16,color:colors[k],group:'distantGround',topOnly:true});
            begin=x;k=next;}
        }
      }
      horizon=renderer.chunks(boxes,size*2);
    }
    function stream(x,z,enabled,wide=false){
      if(!enabled){if(wideView){setHorizon(false);renderer.landChunks=[...resident.values()].flatMap(v=>v.chunks);}renderer.showRegions=false;return false;}
      renderer.showRegions=true;
      const nx=region(x),nz=region(z),changed=cx!==nx||cz!==nz;
      if(changed){cx=nx;cz=nz;queue=[];const keep=new Set();
        for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
          const ax=cx+dx,az=cz+dz,id=key(ax,az);keep.add(id);if(!resident.has(id))queue.push([ax,az,id]);}
        for(const id of resident.keys())if(!keep.has(id))release(id);
      }
      const horizonChanged=wide!==wideView||wide&&changed;if(horizonChanged)setHorizon(wide);
      if(queue.length){const [rx,rz,id]=queue.shift();resident.set(id,generate(rx,rz));}
      else if(!changed&&!horizonChanged)return false;
      renderer.landChunks=[...horizon,...[...resident.values()].flatMap(v=>v.chunks)];
      return changed;
    }
    return {heightAt,stream,places,waterSurface:waters.surface,waterExtent:[waters.home.point(-30,-75),waters.home.point(waters.home.delta,-66)],
      mapColor(x,z){const g=waters.at(x,z),y=heightAt(x,z);
      if(g>=DinoWaters.water)return y>=0?'#d9bc88':DinoWaters.grounds[g];
      if(y<0)return '#77c9c2';if(y===.16)return '#d9bc88';return DinoWaters.grounds[g||baseZone(x,z)]||'#b4d493';},
      near:(x,z)=>Math.abs(region(x)-(cx??0))<=1&&Math.abs(region(z)-(cz??0))<=1,
      dispose(){setHorizon(false);for(const id of resident.keys())release(id);renderer.landChunks=[];}};
  }
  function oldPlant(id,meadow){
    const m=/^m(-?\d+)_(-?\d+):(\d+):/.exec(id);
    if(m){const x=+m[1],z=+m[2],i=+m[3];return [x*64+hash(x,z,2*i+70)%58-29,z*64+hash(x,z,2*i+71)%58-29];}
    const f=/^f(\d+):(\d+):/.exec(id),p=f&&DinoHighlands.groves[+f[1]];
    return p?[meadow[0]+p[0]+f[2]*.96,meadow[1]+p[1]+(f[2]%2)*1.4]:null;
  }
  return {create,region,key,size,island,islandSize,meadowOffset,chooseMeadow,oldPlant};
})();
