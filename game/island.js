/* The island uses a small height field. Equal neighbouring tiles share a
   single top face, and cliffs are emitted only along exposed height changes. */
(() => {
  'use strict';

  const S = 0.507, C = 0.862;
  const seaY = -0.28;
  const limits = {minX: -24, maxX: 24, minZ: -23, maxZ: 20};
  const tau = Math.PI * 2;
  const volcanoU = 7.45, volcanoV = -14.0;
  const stage = (u, v) => [C*u + S*v, -S*u + C*v];
  const uv = (x, z) => [C*x - S*z, S*x + C*z];
  const ell = (u,v,cu,cv,ru,rv) => Math.hypot((u-cu)/ru, (v-cv)/rv);
  const makeBox = (x,y,z,w,h,d,color,group,detail=0,motion='') => {
    const box = {x,y,z,w,h,d,color,group};
    if (detail) box.detail = detail;
    if (motion) box.motion = motion;
    return box;
  };

  function hash(x,z,seed=0) {
    let a = Math.imul((x|0) ^ (seed|0), 0x9e3779b1) ^ Math.imul(z|0,0x85ebca6b);
    a ^= a >>> 16; a = Math.imul(a,0x7feb352d); a ^= a >>> 15;
    return (a>>>0) / 4294967296;
  }

  // The lagoon and its two low banks are carved out of one connected island.
  function profile(x,z) {
    const [u,v] = uv(x,z);
    const coast = Math.min(
      ell(u,v, 0,-0.4, 9.7,6.9), ell(u,v, -11.2,-5.2, 7.3,8.4),
      ell(u,v, -3.4,-13.7, 14.5,5.6), ell(u,v, 8,-12.1, 7.2,6.7),
      ell(u,v, 12,-2.2, 4.8,7.7), ell(u,v, 12,5.2, 3.5,4),
      ell(u,v, -10.4,4.2, 4.9,7.6), ell(u,v, -9.4,10.8, 3.8,4.9)
    ) + 0.032*Math.sin(x*0.81+z*0.37) + 0.028*Math.sin(z*0.95-x*0.22);
    const lagoon = ell(u,v,-0.45,-8.15,8.55,2.92) + 0.055*Math.sin(x*0.9-z*0.36);
    const alongRiver = v >= -8.3 && v <= 3.9;
    const riverDist = Math.abs(u - (7.93 + 0.9*Math.sin((v+4.8)*0.51)));
    const river = alongRiver && riverDist < (v>1 ? 1.14 : 0.85);
    const pool = x>=-11 && x<=-8 && z>=-6 && z<=-4;
    const falls = x>=-12 && x<=-7 && z>=-11 && z<=-7;
    if (!falls && (coast>1 || lagoon<1 || river || pool)) return {top:-0.65, zone:'sea'};

    if (falls) return {top:2.16,zone:'falls'};
    const cone = Math.hypot((u-volcanoU)/4.85,(v-volcanoV)/4.05);
    const runnel = v>volcanoV && Math.abs(u-volcanoU+.34*(v-volcanoV))<.54;
    if (cone < 0.24) return {top:3.14,zone:'lava'};
    if (cone < 0.41) return {top:3.48,zone:runnel?'lava':'rim'};
    if (cone < 0.57) return {top:2.85,zone:runnel?'runnel':'terra'};
    if (cone < 0.74) return {top:2.29,zone:runnel?'runnel':'terraLow'};
    if (cone < 0.90) return {top:1.66,zone:'moss'};
    if (cone < 1.08) return {top:1.02,zone:'moss'};
    if (x >= 4 && x <= 10 && z >= -13 && z <= -8) return {top:0.52,zone:'cave'};
    const hill = Math.min(ell(u,v,-11.1,-11.2,6.2,5.7),ell(u,v,-10.4,10.8,2.9,3.55));
    if (hill<0.45) return {top:1.49,zone:'high'};
    if (hill<0.72) return {top:1.02,zone:'high'};
    if (hill<1.02) return {top:0.52,zone:'high'};
    const farRidge = ell(u,v,0.4,-17.2,10,2.65);
    if (farRidge<0.74) return {top:0.96,zone:'high'};
    if (farRidge<1.06) return {top:0.48,zone:'high'};
    if (Math.hypot(u,v)<5.6) return {top:0,zone:'meadow'};
    return {top:0,zone:'grass'};
  }

  const topPaint = {
    meadow:['#b2d984','#a6d17d','#b8dd89'],
    grass:['#a8d580','#a0ce79','#b4d987'],
    high:['#88c27b','#7dbb78','#9dce82'],
    falls:['#8bc684','#7dbb7c','#97cc85'],
    cave:['#96c282','#8ebe80','#a0ca83'],
    moss:['#84bda0','#88bba2','#96c4a6'],
    rim:['#d48e82','#d79785','#e7a88e'],
    terra:['#ce988d','#c38e87','#dda397'],
    terraLow:['#bca59f','#b89b96','#c7ada4'],
    runnel:['#f8a775','#ffac75','#ffb981'],
    lava:['#ffac70','#ffad71','#ffd18b'],
    sand:['#f3d99c','#eed091','#f8dda5'],
    sandHigh:['#d9d69b','#d4cf92','#dfdba0']
  };
  function groundShade(x,z,zone) {
    const n = hash(Math.floor((x+7)/4),Math.floor((z-1)/4),6);
    return topPaint[zone][n<0.17?1:n>0.76?2:0];
  }
  function cliff(zone, height) {
    if (zone==='rim') return '#b77e79';
    if (zone==='terra') return '#b18484';
    if (zone==='terraLow') return '#a59294';
    if (zone==='runnel') return '#e69474';
    if (zone==='lava') return '#dd8969';
    if (zone==='falls') return '#8b9b94';
    if (zone==='moss') return '#8eaba1';
    return height>1?'#93a58b':'#acac81';
  }

  function palm(out,x,y,z,g,s,variant) {
    const dx = variant%2 ? -1 : 1;
    const dz = variant%3 ? 1 : -1;
    const add = (cx,cy,cz,w,h,d,c,detail=0,motion='') => out.push(
      makeBox(x+cx*s,y+cy*s,z+cz*s,w*s,h*s,d*s,c,g,detail,motion));
    add(0,.18,0,.70,.36,.65,'#ad9670');
    add(0,.85,0,.48,1.14,.49,'#be976b');
    add(.1*dx,1.57,0,.46,.47,.47,'#d7b17a');
    add(.17*dx,2.03,.06*dz,.43,.64,.43,'#c99f70');
    add(.26*dx,2.55,.10*dz,.42,.57,.43,'#e1ba80');
    const hx=.30*dx, hz=.13*dz;
    add(hx,2.96,hz,.66,.36,.60,'#6ca258');
    const leaf = variant%3 ? ['#469c72','#4ca77a','#68bb81','#74c586']
                            : ['#3e9573','#48a57d','#65b783','#80ca8a'];
    // Stair-stepped fronds form four long and four short fans around the crown.
    for (let k=0;k<4;k++){
      const ax=[1,0,-1,0][k], az=[0,1,0,-1][k];
      add(hx+ax*.49,3.23,hz+az*.49,ax?1.08:.52,.23,az?1.08:.52,leaf[(k+1)%4]);
      add(hx+ax*1.06,3.05,hz+az*1.06,ax?.75:.51,.24,az?.75:.51,leaf[(k+2)%4]);
      add(hx+ax*1.44,2.87,hz+az*1.44,ax?.47:.38,.22,az?.47:.38,leaf[k],0,'leaf');
      add(hx+ax*1.65,2.66,hz+az*1.65,ax?.27:.23,.28,az?.27:.23,leaf[k],1,'leaf');
    }
    for(let k=0;k<4;k++){
      const ax=k%2?1:-1, az=k<2?-1:1;
      add(hx+ax*.47,3.13,hz+az*.49,.61,.24,.62,leaf[k]);
      add(hx+ax*.81,2.96,hz+az*.82,.49,.25,.49,leaf[(k+2)%4],k%2===0?1:0,'leaf');
    }
    add(hx,3.38,hz,.62,.24,.55,'#82c879');
    add(hx+.31,2.89,hz+.23,.34,.38,.32,'#c78b50');
    add(hx-.19,2.74,hz+.27,.29,.30,.30,'#df9c59',2);
  }

  function canopyTree(out,x,y,z,g,s,t) {
    const add=(a,b,c,w,h,d,k,extra=0)=>out.push(makeBox(
      x+a*s,y+b*s,z+c*s,w*s,h*s,d*s,k,g,extra));
    const colors = t%2 ? ['#599f79','#6db584','#8bc789','#a3d38f']
                        : ['#509b77','#66ad7b','#7bbd81','#93cc85'];
    add(0,.79,0,.40,1.58,.43,'#ac9065');
    add(.37,1.29,0,.63,.29,.29,'#b69a6f');
    add(-.26,1.49,-.12,.49,.29,.27,'#b69a6f');
    add(0,1.75,0,1.67,.68,1.48,colors[0]);
    add(-.32,2.13,-.12,1.3,.66,1.2,colors[2]);
    add(.54,1.97,.13,1.0,.56,1.01,colors[1]);
    add(-.49,2.48,-.12,.74,.25,.83,colors[3]);
    add(.25,2.28,.20,.64,.27,.75,colors[2],1);
  }
  function garden(out,x,y,z,g,s,variant) {
    const blossom=[['#ff9a86','#ffe491'],['#ffcf68','#fff1ad'],['#c8a2d0','#fff0a2'],
                   ['#f9b4bf','#ffedaf'],['#fff0b4','#edac5d']][variant%5];
    const add=(a,b,c,w,h,d,k)=>out.push(makeBox(x+a*s,y+b*s,z+c*s,w*s,h*s,d*s,k,g));
    add(0,.22,0,.12,.44,.12,'#679868');
    add(-.11,.16,0,.23,.11,.13,'#7ab778');
    add(.09,.25,.01,.19,.12,.11,'#69a76f');
    add(0,.47,0,.42,.11,.19,blossom[0]);
    add(0,.47,0,.19,.11,.43,blossom[0]);
    add(0,.55,0,.16,.12,.16,blossom[1]);
  }
  function banana(out,x,y,z,g,s,t){
    const add=(a,b,c,w,h,d,k)=>out.push(makeBox(x+a*s,y+b*s,z+c*s,w*s,h*s,d*s,k,g));
    add(0,.21,0,.19,.41,.20,'#7da569');
    const col=['#6fb981','#5da779','#84c58b','#62af80'];
    for (let k=0;k<4;k++) {
      const ax=[1,0,-1,0][k],az=[0,1,0,-1][k],h=.38+.12*((t+k)%3);
      add(ax*.2,h,az*.2,ax?.47:.24,.24,az?.47:.24,col[k]);
      add(ax*.39,h+.14,az*.39,ax?.29:.19,.20,az?.29:.19,col[k]);
    }
  }
  function stones(out,x,y,z,g,s,t) {
    const palette = t%3 ? ['#90a7a1','#a4b9ac','#bacbb5'] : ['#a5a2ac','#b8b0b2','#c9c2b9'];
    out.push(makeBox(x,y+.19*s,z,.92*s,.38*s,.73*s,palette[0],g));
    out.push(makeBox(x-.11*s,y+.45*s,z-.02*s,.59*s,.19*s,.53*s,palette[1],g));
    out.push(makeBox(x+.53*s,y+.10*s,z+.21*s,.37*s,.20*s,.34*s,palette[2],g));
  }

  function makePlant(type,x,y,z,group,seed=1) {
    const out=[], t=Math.abs(Math.trunc(seed)) || 1;
    if (type==='tree' || type==='palm' || type==='palma') palm(out,x,y,z,group,.82+(t%5)*.06,t);
    else {
      garden(out,x-.17,y,z+.13,group,.84+(t%3)*.10,t);
      garden(out,x+.25,y,z-.17,group,.70+(t%2)*.09,t+1);
      banana(out,x+.22,y,z+.17,group,.51,t);
    }
    return out;
  }

  function create() {
    const surfaces=[], props=[];
    const {minX,maxX,minZ,maxZ}=limits;
    const width=maxX-minX+1, grid=new Array(width*(maxZ-minZ+1));
    const index=(x,z)=>(z-minZ)*width+x-minX;
    const tile=(x,z)=>x<minX || x>maxX || z<minZ || z>maxZ ? undefined : grid[index(x,z)];
    for(let z=minZ;z<=maxZ;z++) for(let x=minX;x<=maxX;x++) grid[index(x,z)]=profile(x,z);
    const heightAt=(x,z)=>tile(Math.floor(x+.5),Math.floor(z+.5))?.top ?? -.65;
    const dry=(x,z)=>(tile(x,z)?.top ?? -.65)>=0;
    const four=[[1,0],[-1,0],[0,1],[0,-1]], diagonals=[[1,1],[1,-1],[-1,1],[-1,-1]];
    for(let z=minZ;z<=maxZ;z++) for(let x=minX;x<=maxX;x++){
      const t=tile(x,z);
      const near=four.some(([dx,dz])=>dry(x+dx,z+dz)!==(t.top>=0));
      const two=near || four.some(([dx,dz])=>dry(x+dx*2,z+dz*2)!==(t.top>=0))
                     || diagonals.some(([dx,dz])=>dry(x+dx,z+dz)!==(t.top>=0));
      if(t.zone==='sea'){
        t.color=near?'#88dcd0':two?'#70d4cd':'#52c4cd';
        t.renderY=seaY; t.group='water';
      }else{
        if(t.zone==='grass' || t.zone==='meadow'){
          if (near) t.zone='sand';
          else if(two && hash(Math.floor(x/3),Math.floor(z/3),13)>.28) t.zone='sand';
          else if(two) t.zone='sandHigh';
        }
        t.color=groundShade(x,z,t.zone);
        t.renderY=t.top; t.group=t.zone==='lava'?'lava':'ground';
      }
    }

    // Greedy top rectangles; no horizontal faces are generated below them.
    const used=new Uint8Array(grid.length);
    const eq=(t,q)=>q && q.renderY===t.renderY && q.color===t.color && q.group===t.group;
    for(let z=minZ;z<=maxZ;z++) for(let x=minX;x<=maxX;x++){
      if(used[index(x,z)]) continue;
      const t=tile(x,z);
      let w=1,d=1;
      while(x+w<=maxX && !used[index(x+w,z)] && eq(t,tile(x+w,z))) w++;
      outer: while(z+d<=maxZ){
        for(let i=0;i<w;i++) if(used[index(x+i,z+d)] || !eq(t,tile(x+i,z+d))) break outer;
        d++;
      }
      for(let j=0;j<d;j++) for(let i=0;i<w;i++) used[index(x+i,z+j)]=1;
      const depth=t.group==='water'?.035:.085;
      const lid=makeBox(x+(w-1)/2,t.renderY-depth/2,z+(d-1)/2,w,depth,d,t.color,t.group);
      lid.topOnly=true;
      surfaces.push(lid);
    }
    // Clip and merge cliff ribbons separately; height-matched neighbours
    // never allocate vertical walls. Very thin walls sit inside their tile.
    for(let direction=0;direction<4;direction++){
      const [dx,dz]=four[direction], alongX=dz!==0, segments=new Map();
      for(let z=minZ;z<=maxZ;z++) for(let x=minX;x<=maxX;x++){
        const t=tile(x,z);
        if(t.top<0) continue;
        const neighbor=tile(x+dx,z+dz);
        const bottom=neighbor && neighbor.top>=0 ? neighbor.top : seaY-.07;
        const top=t.top;
        if(top<=bottom+.005) continue;
        const face=alongX?z:x, axis=alongX?x:z;
        let stripes;
        if(bottom<0 && t.top<=0.01) stripes=[[bottom,top,'#d7bc86']];
        else if(top-bottom>.69) stripes=[[bottom,top-.20,cliff(t.zone,t.top)],[top-.20,top,t.zone==='rim'?'#b97c75':t.zone==='terra'?'#b0807e':'#a9b092']];
        else stripes=[[bottom,top,cliff(t.zone,t.top)]];
        for(const [low,high,color] of stripes){
          const k=[face,low,high,color].join('|');
          if(!segments.has(k)) segments.set(k,{face,low,high,color,axis:[]});
          segments.get(k).axis.push(axis);
        }
      }
      for(const s of segments.values()){
        s.axis.sort((a,b)=>a-b);
        for(let from=0;from<s.axis.length;){
          let to=from;
          while(to+1<s.axis.length && s.axis[to+1]===s.axis[to]+1) to++;
          const n=to-from+1, mid=(s.axis[from]+s.axis[to])*.5, wall=s.face+(alongX?dz:dx)*.47;
          const side=makeBox(alongX?mid:wall,(s.low+s.high)/2,alongX?wall:mid,
            alongX?n:.06,s.high-s.low,alongX?.06:n,s.color,'ground');
          side.noBottom=true;
          side.visibleFace=alongX?(dz>0?4:5):(dx>0?0:1);
          surfaces.push(side);
          from=to+1;
        }
      }
    }

    function landPoint(u,v,r=2){
      const [x,z]=stage(u,v);
      if(heightAt(x,z)>=0) return [x,heightAt(x,z),z];
      for(let n=1;n<=r;n++) for(let i=0;i<12;i++){
        const xx=x+Math.cos(i*tau/12)*n*.65,zz=z+Math.sin(i*tau/12)*n*.65, yy=heightAt(xx,zz);
        if(yy>=0) return [xx,yy,zz];
      }
      return null;
    }
    function contact(p,s) {
      const [x,y,z]=p,t=tile(Math.round(x),Math.round(z));
      if (!t || Math.abs(heightAt(x+.50*s,z)-y)>.01 || Math.abs(heightAt(x,z-.37*s)-y)>.01) return;
      const col=t.zone==='sand'?'#dfc58c':t.zone==='high'||t.zone==='falls'?'#78ac75':'#93bd77';
      const a=makeBox(x+.12*s,y+.022,z-.08*s,1.27*s,.025,.69*s,col,'ground');
      const b=makeBox(x+.05*s,y+.023,z-.08*s,.85*s,.025,1.04*s,col,'ground');
      a.topOnly=true; b.topOnly=true; surfaces.push(a,b);
    }

    // The two foreground palms frame the paint table from the starting view.
    const palms=[
      [-7.5,-1.5,1.24], [8.65,-2.7,1.19], [-10.7,-5.1,1.04], [-5.9,-12.9,.85],
      [11.8,-1.1,.91], [13,-7.4,1.14], [-14,-2.4,.97], [-9.2,6.7,.87],
      [-12.2,9.1,.90], [10.9,5.9,.83], [-13.8,-8.7,1.10], [13,-12.5,.91],
      [-3.1,-15.3,.78], [-3.7,-16.5,.69], [-6.8,11.1,.9]
    ];
    palms.forEach(([u,v,s],i)=>{
      const p=landPoint(u,v,4); if(!p) return;
      contact(p,s); palm(props,...p,'palm'+i,s,i+1);
    });

    const woods=[[-13.5,-10.8,1],[-14.6,-10,.87],[-12.7,-12.8,.94],[-9.6,-12.9,.77],
      [-7.5,-15.6,.92],[-8.8,-15,.83],[-.4,-17.7,.82],[1.7,-17,.85],[12.4,-16.4,.78],
      [12.1,-13.3,1.04],[13.4,-11.1,.91],[-11.1,12.1,.88],[-9.7,13.8,.80],
      [-9.3,9.4,.71],[13.5,4,.87],[-12.9,2,.85]];
    woods.forEach(([u,v,s],i)=>{
      const p=landPoint(u,v,2); if(p) {contact(p,s*.86);canopyTree(props,...p,'canopy'+i,s,i);}
    });

    const gardens=[[-5.5,1.9,0],[-6.2,1.5,1],[4.65,2.85,3],[5.12,3.45,1],
      [-4.25,-3.45,0],[3.9,-4.05,2],[5.3,-3.55,0],[-8,-3.1,3],[-9.4,-3.5,1],
      [-12.4,1,4],[-10.7,4.0,2],[-12.7,8,3],[-8.6,9.8,0],[-7.6,11.5,2],
      [-11.5,-12.3,3],[-8.8,-14.2,4],[0,-15,0],[9.6,-11.2,4],[12,-9.9,1],
      [12.8,-2,3],[11.45,3.25,2],[10.4,6.9,0],[-12.1,-8,4],[-3.5,-13.4,2]];
    gardens.forEach(([u,v,t],i)=>{
      const p=landPoint(u,v,1);if(!p) return;
      const [x,y,z]=p,g='blooms'+i, s=.73+hash(i,3)*.4;
      garden(props,x,y,z,g,s,t);
      const xx=x+.34,zz=z+.19,yy=heightAt(xx,zz);
      if(i%3!==1 && yy>=0) {
        const start=props.length;
        garden(props,xx,yy,zz,g,s*.72,(t+4)%5);
        for(let n=start;n<props.length;n++) props[n].detail=i%4===0?2:1;
      }
    });
    const shrubs=[[-5.6,2.8,1],[5.45,1.6,1],[-5.4,-2.8,1],[5.8,-3.4,1],[-7.4,-3.6,1],
      [-11.9,-2.7,1.4],[-10.8,1.5,1.2],[-7.4,6.4,1.3],[-9.3,9.4,1],[-11.6,10,1.3],
      [-13,-6,1.1],[-11,-13,1.45],[-8,-14.5,1],[0,-16,1],[12,-7.2,1.25],
      [11,-3.4,1],[10.5,4,1.4]];
    shrubs.forEach(([u,v,s],i)=>{
      const p=landPoint(u,v,1); if(p) banana(props,...p,'fern'+i,s,i);
    });
    const rocks=[[-5.1,3.5,.65],[5.3,2.1,.52],[-5.2,-2.35,.59],[5.5,-3.8,.75],
      [-6.6,-4.4,.65],[-7.8,4.55,.7],[-9.6,7.8,1.3],[-11.7,10.0,1.1],[-9.8,12.5,.79],
      [-15.3,-8.9,1.6],[-10.8,-11.7,1.18],[-5.5,-14.4,.74],[3.8,-16.9,1.07],
      [12.3,-10.9,1.18],[10,-6.5,.83],[10.1,3.7,.66],[12,8,.86]];
    rocks.forEach(([u,v,s],i)=>{
      const p=landPoint(u,v,2);if(p) stones(props,...p,'pebbles'+i,s,i);
    });

    // Retain a few broad grass stitches and soft pixel tufts, so the open
    // meadow has depth even on the lowest preset without becoming visually busy.
    for(let i=0;i<79;i++){
      const u=(hash(i,12,30)-.5)*28, v=(hash(i,37,52)-.5)*26-1;
      const [x,z]=stage(u,v), t=tile(Math.round(x),Math.round(z));
      if(!t || !['grass','meadow','high'].includes(t.zone)) continue;
      if(Math.hypot(u,v)<2.4) continue;
      const g='grass'+i, w=.24+hash(i,14)*.47;
      props.push(makeBox(x,t.top+.018,z,w,.036,.17,'#94c47a',g, i%3===1?1:0));
      if(i%3===0) props.push(makeBox(x+.10,t.top+.105,z-.04,.12,.21,.13,'#9bc87b',g,1));
    }
    // Little three-toed prints wind from the meadow toward the sandy cove.
    for(let i=0;i<9;i++){
      const v=.0-i*.5, u=4.1+i*.31+(i%2?.23:-.16);
      const [x,z]=stage(u,v), y=heightAt(x,z);
      if(y<0) continue;
      const g='footprint'+i;
      props.push(makeBox(x,y+.029,z,.19,.046,.26,'#9cb57b',g));
      props.push(makeBox(x-.10,y+.03,z-.15,.075,.045,.13,'#9cb57b',g),
                 makeBox(x+.02,y+.03,z-.18,.08,.045,.17,'#9cb57b',g),
                 makeBox(x+.14,y+.03,z-.12,.08,.045,.12,'#9cb57b',g));
    }

    function feature(x,y,z,w,h,d,color,group,detail=0,motion='') {
      surfaces.push(makeBox(x,y,z,w,h,d,color,group,detail,motion));
    }
    // A two-column waterfall hugs the front of its real walkable cliff.
    feature(-9.32,2.187,-9.02,1.65,.054,5.0,'#76d9cf','waterfall');
    feature(-9.12,2.229,-8.57,.31,.034,2.52,'#c2f0df','waterfall',0,'water');
    feature(-9.72,.97,-6.428,.88,2.55,.18,'#79d9d9','waterfall');
    feature(-8.95,.98,-6.41,.70,2.53,.20,'#a2e3df','waterfall');
    feature(-9.80,.96,-6.306,.22,2.12,.10,'#bbefe6','waterfall',0,'water');
    feature(-9.12,1.33,-6.287,.15,1.37,.10,'#d4f4df','waterfall',0,'water');
    feature(-9.42,-.145,-6.10,2.05,.17,.81,'#bef0de','foam',0,'water');
    feature(-8.99,-.157,-5.86,.96,.1,.45,'#ddf4df','foam',0,'water');
    feature(-10.1,-.16,-5.88,.45,.09,.39,'#d4f4e3','foam',1,'water');

    // A pale driftwood crossing over the river. Its deck is also returned by
    // heightAt so a tapped crossing can carry a friend over the water.
    let bridge=null;
    for(let z=-9;z<=0 && !bridge;z++){
      for(let x=3;x<=13 && !bridge;x++){
        const [u,v]=uv(x,z);
        if(v< -3 || v>1.8 || u<6 || u>11 || !dry(x,z) || dry(x+1,z)) continue;
        for(let n=2;n<=4;n++) if(dry(x+n,z)){
          bridge={x0:x,x1:x+n,z,y:Math.max(heightAt(x,z),heightAt(x+n,z))+.18};break;
        }
      }
    }
    if(bridge){
      const b=bridge, span=b.x1-b.x0+.76, mid=(b.x0+b.x1)*.5, count=Math.ceil(span/.40), step=span/count;
      for(let i=0;i<count;i++) props.push(makeBox(mid-span/2+step*(i+.5),b.y-.065,b.z,step-.033,.13,1.17,
        ['#d4aa75','#e6bf85','#dcb47b'][i%3],'riverBridge'));
      for(const xx of [b.x0,b.x1]) for(const zz of [b.z-.51,b.z+.51])
        props.push(makeBox(xx,b.y+.27,zz,.16,.71,.16,'#b68e69','riverBridge'));
      for(const zz of [b.z-.53,b.z+.53]) props.push(makeBox(mid,b.y+.41,zz,span-.52,.09,.10,'#cca677','riverBridge'));
    }
    function walkHeight(x,z){
      if(bridge && x>=bridge.x0-.38 && x<=bridge.x1+.38 && Math.abs(z-bridge.z)<=.59) return bridge.y;
      return heightAt(x,z);
    }

    // A friendly blue-green grotto: the opening is broad enough to see the
    // local egg, and tiny amber and lilac geodes light the inside.
    const caveX=7,caveZ=-11, floor=heightAt(caveX,caveZ);
    if(floor>=0){
      const add=(x,y,z,w,h,d,c)=>props.push(makeBox(caveX+x,floor+y,caveZ+z,w,h,d,c,'grotto'));
      add(0,1.05,-1.15,3.17,2.1,.42,'#709396');
      add(-.22,.84,-.88,2.15,1.34,.22,'#688c90');
      add(-1.50,.65,0,1.02,1.3,2.10,'#98a8a0'); add(1.45,.62,0,.92,1.24,2.06,'#92a69c');
      add(-1.38,1.52,-.02,1.11,.58,2.03,'#a8b5a4'); add(1.28,1.47,-.03,1.05,.54,2.02,'#a5b1a1');
      add(-.07,1.96,-.06,3.24,.47,2.12,'#acbba8'); add(-.12,2.25,-.15,2.66,.18,1.73,'#91bd83');
      add(-.72,2.38,-.14,1.18,.18,1.21,'#a3c888');
      add(-.90,.31,-.38,.22,.62,.23,'#d7abcd'); add(-.69,.20,-.31,.18,.4,.2,'#ebb9ce');
      add(.72,.18,-.59,.22,.36,.24,'#eab978');
    }
    const [vx,vz]=stage(volcanoU,volcanoV);
    // Tiny pastel puffs, deliberately sparse to keep the summit gentle.
    feature(vx-.13,3.97,vz+.05,.39,.29,.38,'#f0d8bf','puff',0,'smoke');
    feature(vx-.43,4.36,vz-.12,.58,.34,.47,'#f6e5ce','puff',0,'smoke');
    feature(vx-.76,4.72,vz-.19,.44,.26,.39,'#f7ecd8','puff',1,'smoke');
    // Water glints are small opaque tiles. No transparent particles or maps.
    let seen=0;
    for(let i=0;i<650 && seen<69;i++){
      const x=-22+44*hash(i,41,87), z=-21+40*hash(i,7,97);
      const t=tile(Math.round(x),Math.round(z));
      if(!t || t.zone!=='sea' || hash(Math.floor(x/2),Math.floor(z/2),11)<.38) continue;
      const w=.36+hash(i,21,3)*.82;
      feature(x,seaY+.022,z,w,.036,.12,seen%3?'#91dfd6':'#aee9da','glint',seen%4===1?1:0,'water');
      if(seen%4===0) feature(x+w*.35,seaY+.023,z+.14,w*.49,.032,.09,'#8cdbd4','glint',2,'water');
      seen++;
    }
    // Rim clouds belong to the scenery outside the play area. Their soft,
    // stepped silhouettes stay well away from the paint target.
    [[-13,-23.8,3.1,1.06],[-1.5,-27,3.0,.70],[14,-23.2,3.3,1.12],
     [23,7,4.4,.9],[-21.5,12,3.6,1.2]].forEach(([u,v,y,s],i)=>{
      const [x,z]=stage(u,v);
      feature(x,y,z,3.4*s,.42*s,1.30*s,'#f9f3d8','cloud');
      feature(x-.32*s,y+.32*s,z,1.73*s,.45*s,1.02*s,'#fff8df','cloud');
      feature(x+1.72*s,y-.075*s,z+.05*s,.62*s,.25*s,.79*s,'#f1eed7','cloud');
      if(i%2===0) feature(x-.67*s,y+.59*s,z-.04*s,.78*s,.20*s,.66*s,'#fff8df','cloud');
    });

    const eggs=[];
    for(const [u,v] of [[-8.35,10.4],[-6.1,-12.9]]){
      const p=landPoint(u,v,5); if(p) eggs.push({x:p[0],y:p[1],z:p[2]});
    }
    eggs.push({x:caveX+.14,y:walkHeight(caveX+.14,caveZ+.84),z:caveZ+.84});
    return {surfaces,props,heightAt:walkHeight,eggs,spawn:[1.7,walkHeight(1.7,2.8),2.8],bounds:{...limits}};
  }
  function wildPlant(kind,x,y,z,s,seed){
    const out=[],put=(dx,dy,dz,w,h,d,c,motion='')=>out.push(makeBox(x+dx*s,y+dy*s,z+dz*s,w*s,h*s,d*s,c,kind,0,motion));
    if(kind==='stones')stones(out,x,y,z,kind,s,seed);
    else if(kind==='shrubs'){banana(out,x,y,z,kind,s,seed);garden(out,x+.45*s,y,z+.2*s,kind,s,seed);}
    else if(kind==='fern'){
      put(0,.92,0,.32,1.84,.37,'#9f805b');put(0,1.78,0,.53,.25,.50,'#c5a876');
      for(let j=0;j<6;j++){const a=Math.PI*j/3+(seed%5)*.18,dx=Math.cos(a),dz=Math.sin(a);
        for(let k=0;k<3;k++){const r=.36+.43*k;
          put(r*dx,2.04+.17*(k===1)-.11*k,r*dz,.45+Math.abs(dx)*.30,.18,.45+Math.abs(dz)*.30,
            ['#3d9e81','#59b38a','#8ccb82'][k],k===2?'leaf':'');}}
      put(.05,2.28,0,.27,.39,.27,'#b5d37f');
    }else{
      canopyTree(out,x,y,z,kind,s*1.52,seed);
      if(kind==='blossom'){const tones=seed%2?['#ae98c4','#c7a5d3','#dfbedb','#f0cfde']:['#cd947c','#e7a78f','#f2bc9f','#f8d3ae'];
        for(let j=3;j<out.length;j++)out[j].color=tones[(j-3)%4];
        put(.66,3.50,.50,.38,.24,.34,tones[3],'leaf');put(-.71,3.2,.53,.32,.24,.30,tones[2],'leaf');}
      else put(-.56,3.22,.46,.46,.35,.40,'#86c383','leaf');
    }
    return out;
  }
  globalThis.IslandArt=Object.freeze({create,makePlant,wildPlant});
})();
