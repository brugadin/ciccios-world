/* Sculpt the mainland in four-block terraces. The racing ribbon and the
   construction lawn share the same clearance rules as the planting pass. */
globalThis.DinoHighlands=(()=>{
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const groves=[[-74,-42],[-47,-48],[-16,-48],[22,-49],[61,-45],[89,-25],[89,22],[68,46],[37,49],[-39,47],[-76,38],[-38,14],[12,12],[52,-13],[-63,-5]];
  const patch=n=>Math.floor(n/16),key=(x,z)=>x+'_'+z;
  const grounds=['','#f2d69c','#a9d887','#92c781','#82ba7c','#a0cf80','#95c783','#87bf85','#82b987','#7bb185','#72a786','#74a68c','#84ae94','#96b6a2','#a5bfaa','#b4c9b5','#c5d1c0'];
  const heights=[-.65,0,0,.42,.86,...grounds.slice(5).map((_,i)=>(i+1)*.72)];
  const walls=['','#e2bb82','#a2be79','#a4b47d','#99ae83','#b2b27e','#a9ad7c','#a8a77e','#9da684','#98a185','#939f88','#9aa69a','#a2aaa0','#acb4a8','#b5baac','#bac3b8','#c3cbc0'];

  function clearance(x,z,m){
    const dx=Math.abs(x-m[0]),dz=z-m[1];
    const lane=Math.abs(Math.hypot(Math.max(0,dx-54),dz)-32)-8.5;
    const lawn=Math.max(dx-24,Math.abs(dz-53)-14);
    return Math.min(lane,lawn);
  }
  const adjacentPatches=new WeakMap();
  function patchDistance(x,z,locked){
    if(!locked.size)return Infinity;
    const i=patch(x),j=patch(z),id=key(i,j);if(locked.has(id))return 0;
    let cache=adjacentPatches.get(locked);if(!cache){cache=new Map();adjacentPatches.set(locked,cache);}
    let nearby=cache.get(id);if(!nearby){nearby=[];
      for(let a=i-4;a<=i+4;a++)for(let b=j-4;b<=j+4;b++)if(locked.has(key(a,b)))nearby.push([a,b]);
      if(cache.size>=144)cache.delete(cache.keys().next().value);cache.set(id,nearby);}
    let distance=Infinity;for(const [a,b] of nearby){
      const dx=Math.max(a*16-x,0,x-(a+1)*16),dz=Math.max(b*16-z,0,z-(b+1)*16);
      distance=Math.min(distance,Math.hypot(dx,dz));}
    return distance;
  }
  function sites(m,locked,legacy){
    function available(x,z,r){
      for(let i=patch(x-r);i<=patch(x+r);i++)for(let j=patch(z-r);j<=patch(z+r);j++)if(locked.has(key(i,j)))return false;
      for(let i=Math.floor((x-r+32)/64);i<=Math.floor((x+r+32)/64);i++)
        for(let j=Math.floor((z-r+32)/64);j<=Math.floor((z+r+32)/64);j++)if(legacy.has(key(i,j))||i%12===0&&j%12===0)return false;
      return true;
    }
    function choose(offsets,r){for(const [dx,dz] of offsets){const x=m[0]+dx,z=m[1]+dz;
      if(available(x,z,r))return [x,z];}return null;}
    return {spring:choose([[-32,-60],[24,-60],[-64,-64],[68,-64],[-36,-84],[36,-84],[-72,-88],[76,-88]],17),
      pinwheels:choose([[32,14],[-32,14],[48,-12],[-48,-12],[48,54],[-48,54],[76,56],[-76,56]],9)};
  }
  function terrain(x,z,lx,lz,shore,seed,meadow,places,locked,old){
    if(old<=1)return old;
    const held=patchDistance(x,z,locked);if(held===0)return old;
    let hill=3.35+2.55*Math.sin(lx*.025+seed%9)+2.15*Math.cos(lz*.032+seed%13)
      +1.85*Math.sin((lx+lz)*.021+seed%7)+1.05*Math.cos((lx-lz)*.037);
    // A stream runs down the south face of one walkable, stepped hillside.
    if(places.spring){const dx=x-places.spring[0]-2,dz=z-places.spring[1];
      const blend=clamp(1-Math.max(0,Math.abs(dx)-6,Math.abs(dz)-16)/23,0,1);
      hill+=(clamp((14-dz)*.18,0,5.76)-hill)*blend;}
    const limit=Math.min(Math.max(0,clearance(x,z,meadow))*.18,Math.max(0,Math.max(Math.abs(lx),Math.abs(lz))-31)*.18,
      Math.max(0,.92-shore)*31,heights[old]+held*.16);
    const level=clamp(Math.round(Math.min(hill,limit)/.72),0,grounds.length-5);
    return level?4+level:2;
  }
  function decorate(rx,rz,m,places,locked,ground,hash,emit,springFloor=ground){
    const ox=rx*64,oz=rz*64,inside=(x,z)=>Math.floor((x+32)/64)===rx&&Math.floor((z+32)/64)===rz;
    const near=(p,r)=>p&&Math.abs(ox-p[0])<=32+r&&Math.abs(oz-p[1])<=32+r;
    const clear=(x,z,r)=>{const y=ground(x,z);return y>=0&&y!==.16&&clearance(x,z,m)>r&&patchDistance(x,z,locked)>r
      &&(!places.spring||Math.abs(x-places.spring[0]-2)>6+r||Math.abs(z-places.spring[1])>14+r)
      &&(!places.pinwheels||Math.hypot(x-places.pinwheels[0],z-places.pinwheels[1])>3+r);};
    function plant(kind,x,z,scale,seed,id){
      if(!inside(x,z)||!clear(x,z,2.2*scale))return;
      IslandArt.wildPlant(kind,x,ground(x,z),z,scale,seed).forEach((b,i)=>emit(b,id+':'+i));
    }
    // Large crowns form distinct groves with open paths between clusters.
    for(let i=0;i<4;i++){
      const s=hash(rx,rz,810+i),x=ox+(s%49)-24,z=oz+((s>>>8)%49)-24;
      const wet=Math.sin(x*.031)+Math.cos(z*.037),kind=wet>.38?'canopy':wet<-.6?'fern':'blossom';
      for(let j=0;j<5;j++){
        const v=hash(rx,rz,850+i*5+j),px=x+(v%11)-5,pz=z+((v>>>6)%11)-5;
        const scale=j<3?1.24+((v>>>16)%90)/100:.8+((v>>>16)%50)/100;
        plant(j<3?kind:j===3?'shrubs':'stones',px,pz,scale,v,'v'+key(rx,rz)+':'+i+':'+j);
      }
    }
    // The taller planting beside the oval is visible at children's eye level.
    if(near(m,100))groves.forEach(([dx,dz],i)=>{
      for(let j=0;j<3;j++){const x=m[0]+dx+[3.5,-2.8,5.2][j],z=m[1]+dz+[2.5,-2,5][j];
        plant(j===2?'shrubs':['canopy','blossom','fern'][(i+j)%3],x,z,j===2?1.0:1.58+(i%3)*.2,49+i*7+j,'g'+i+':'+j);}
    });
    if(near(m,86)){
      const clusters=[[3,20],[-21,19],[40,19],[-48,19],[-39,-18],[12,-19],[52,-18],[72,9],[-70,4]];
      clusters.forEach(([dx,dz],i)=>{const x=m[0]+dx,z=m[1]+dz;
        plant(i%3===0?'blossom':i%3===1?'canopy':'fern',x,z,1.45,i+23,'i'+i+'a');
        plant('shrubs',x+1.9,z+(dz>0?1:-1),.82,i+19,'i'+i+'b');});
    }
    function put(x,y,z,w,h,d,color,group,id,extra={}){
      if(inside(x,z))emit({x,y,z,w,h,d,color,group,...extra},id);
    }
    function borderPlant(kind,x,z,scale,id){
      if(!inside(x,z)||ground(x,z)<0||clearance(x,z,m)<2.3*scale||patchDistance(x,z,locked)<2.3*scale)return;
      IslandArt.wildPlant(kind,x,ground(x,z),z,scale,id).forEach((b,j)=>emit(b,'h'+id+':'+j));
    }
    function butterfly(x,z,j){
      const y=ground(x,z)+1.25+j%2*.3,pivot=[x,y,z],wing=['#f3aa65','#b99adb','#79cbd2'][j%3];
      for(const side of [-1,0,1])put(x+side*.19,y,z,side?.32:.08,side?.09:.12,side?.34:.32,side?wing:'#645e54','butterfly','',
        {motion:'butterfly',pivot,phase:j*1.73,wing:side,sweep:1.05,noPick:true});
    }
    if(near(places.spring,20)){
      const [sx,sz]=places.spring,x=sx+2;
      for(let j=0;j<6;j++){
        const z=sz-12+j*4,y=springFloor(x,z+2)+.065,lower=springFloor(x,z+4.04)+.065,id='s'+j;
        put(x,y,z+2,2.64,.075,4,'#55cbd2','spring',id+'a',{topOnly:true});
        put(x-.73,y+.044,z+2,.28,.018,2.4,'#b7efe0','spring',id+'b',{topOnly:true,motion:'water'});
        if(y>lower+.10){const drop=y-lower;put(x,(y+lower)/2,z+4.05,2.64,drop+.06,.16,'#57c1d0','spring',id+'c');
          for(let k=0;k<3;k++)put(x+(k-1)*.72,lower+drop*.52,z+4.15,.19,drop*.36,.06,'#def7e6','spring',id+'d'+k,{motion:'cascade'});
          put(x,lower+.045,z+4.30,2.76,.10,.62,'#baeee0','spring',id+'e');}
        for(const side of [-1,1]){if((j+side+2)%4===0)continue;
          const bx=x+side*(1.93+(j%2)*.42),bz=z+(side<0?.65:2.3),by=springFloor(bx,bz),s=.72+(j%3)*.19;
          put(bx,by+.24*s,bz,1.12*s,.48*s,1.47*s,'#91aba0','spring',id+'r'+side);
          put(bx-.09,by+.51*s,bz-.08,.80*s,.15*s,.96*s,'#afcf98','spring',id+'m'+side);}
      }
      const z=sz+14,y=springFloor(x,z);
      put(x,y+.07,z,3.9,.12,3.65,'#6cd4ce','spring','sPool',{topOnly:true});
      for(let j=0;j<3;j++)put(x-.9+j*.82,y+.15,z+.5+(j%2)*.6,.52,.07,.42,'#82bd78','spring','sLily'+j);
      put(x-.9,y+.25,z+.5,.23,.14,.22,'#f5a5ad','spring','sBloom');
      for(const [j,kind,dx,dz,s] of [[0,'fern',-4,-8,1.18],[1,'canopy',-7,-11,1.32],[2,'fern',4,-3,1.05],
        [3,'shrubs',-3,5,1.22],[4,'fern',-5,9,.94],[5,'shrubs',3,12,1.22],[6,'blossom',8,-10,1.21]])
        borderPlant(kind,x+dx,sz+dz,s,200+j);
      butterfly(x-3,sz+10,4);
    }
    if(near(places.pinwheels,12)){
      const [sx,sz]=places.pinwheels;
      for(const [j,dx,dz,s] of [[0,0,0,1.08],[1,-5,2,.64],[2,4,-4,.77]]){
        const x=sx+dx,z=sz+dz,y=ground(x,z),hy=y+4.25*s,pivot=[x,hy,z+.30*s],id='w'+j;
        put(x,y+.18*s,z,1.1*s,.36*s,1.1*s,'#deb779','pinwheel',id+'a');
        put(x,y+2.16*s,z,.26*s,4.05*s,.28*s,'#ae815e','pinwheel',id+'b');
        put(x,hy,pivot[2],.46*s,.46*s,.38*s,'#ffdb79','pinwheel',id+'c');
        const colors=['#ff9184','#f4c553','#70c5bd','#bb9bd4'];
        for(let k=0;k<4;k++){const ux=[1,0,-1,0][k],uy=[0,1,0,-1][k];
          for(let n=0;n<2;n++){const reach=n?1.34:.58,side=n?.38:.12;
            put(x+(ux*reach-uy*side)*s,hy+(uy*reach+ux*side)*s,pivot[2],(ux?.94:n?.78:.44)*s,(uy?.94:n?.78:.44)*s,.16*s,
              colors[k],'pinwheel',id+'p'+k+n,{motion:'pinwheel',pivot,phase:j*1.13,sweep:2.18*s});}}
      }
      for(const [j,dx,dz] of [[0,-2,1.5],[1,2.5,-1],[2,-4,-2],[3,3,2.1]])borderPlant('shrubs',sx+dx,sz+dz,1.07,230+j);
      borderPlant('blossom',sx-7,sz-4,1.22,238);
      butterfly(sx-2,sz+2,0);butterfly(sx+2.8,sz-.7,1);
    }
  }
  return {groves,grounds,heights,walls,clearance,sites,terrain,decorate,patch};
})();
