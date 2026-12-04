// A single world-space texture is shared by WebGL and Canvas. The eastern
// painting reaches just past the last camera position to cover its filter edge.
const BEACH_RECT=[.61,0,1.42,.759];
const LAGOON_BEACH_RECT=[.61,.17,.39,.28];

function paintLagoonBeach(art){
  const [left,top,width,height]=LAGOON_BEACH_RECT;
  const canvas=document.createElement('canvas');
  canvas.width=568;canvas.height=230;
  const c=canvas.getContext('2d',{willReadFrequently:true}),w=canvas.width,h=canvas.height;
  const random=randSource(30213);
  const px=(u)=>(u-left)/width*w,py=(v)=>(v-top)/height*h;
  const worldZ=(v)=>(v-.5)*9/FILM.sine;
  const edge=[],cliff=[];
  for(let i=0;i<w;i++){
    const u=left+width*i/w;
    edge.push(shoreEdge((u-.5)*16));
    cliff.push(nearShore(u));
  }

  // Borrow the broad and broken brushwork in the original lagoon-bed
  // painting. Recolour its values with a warm palette of dry and wet sand.
  c.drawImage(art.floor,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h),data=pixels.data;
  const sun=[243,203,127],shade=[180,129,91],wet=[159,146,108],shallows=[125,192,161];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const n=(j*w+i)*4,v=top+height*j/h;
    const dist=edge[i]-worldZ(v);
    if(dist<-.32){data[n+3]=0;continue;}
    const ink=(data[n]*.29+data[n+1]*.56+data[n+2]*.15)/255;
    const fleck=random()*.10;
    const glow=sat(.30+ink*.75+fleck+.10*Math.sin(i*.039-j*.017));
    const moisture=1-smooth(-.04,.58,dist+.15*ink+.045*Math.sin(i*.09));
    const fringe=1-smooth(-.19,.015,dist);
    const shadow=.28*(1-smooth(.002,.047,v-cliff[i]));
    for(let k=0;k<3;k++){
      const dry=mix(shade[k],sun[k],glow-shadow);
      data[n+k]=mix(mix(dry,wet[k]+24*(ink-.4),moisture),shallows[k],fringe);
    }
    data[n+3]=255*smooth(-.32,-.035,dist);
  }
  c.putImageData(pixels,0,0);

  // Occasional flecks of shell and rippled sand sit in short clustered
  // strokes. Keeping most of the beach open leaves space to read the animals.
  const flecks=['#926c53','#ffe2a5','#deb078','#ab805b','#f5d894'];
  for(let k=0;k<160;k++){
    const x=random()*w,y=random()*h;
    const z=worldZ(top+y/h*height);
    if(z>edge[Math.floor(x)]-.32)continue;
    for(let tiny=0;tiny<3;tiny++){
      const sx=x+random()*11,sy=y+random()*2;
      c.fillStyle=flecks[Math.floor(random()*flecks.length)];
      c.globalAlpha=.35+random()*.35;
      c.beginPath();c.ellipse(sx,sy,.55+random()*2.2,.30+random()*.54,-.22,0,TAU);c.fill();
    }
  }
  // Broken foam curls follow the exact shallow-water transition.
  c.lineCap='round';
  for(let i=0;i<w;){
    const length=3+Math.floor(random()*22),offset=-.01-random()*.12;
    c.beginPath();
    for(let k=0;k<=length&&i+k<w;k++){
      const z=edge[i+k]-offset+.025*Math.sin(k*.21+i);
      const y=py(.5+z*FILM.sine/9);
      if(k)c.lineTo(i+k,y);else c.moveTo(i+k,y);
    }
    c.strokeStyle='#e2f5cc';c.lineWidth=.55+random()*1.25;c.globalAlpha=.36+.39*random();c.stroke();
    i+=length+2+Math.floor(random()*9);
  }
  c.globalAlpha=1;
  // The rock painting is partly translucent inside the waterfall. Clip the
  // sand and foam to its bank so neither can shine through the falling water.
  c.globalCompositeOperation='destination-in';
  c.fillStyle='#fff';c.beginPath();c.moveTo(0,h);c.lineTo(w,h);
  for(let i=w-1;i>=0;i--){
    const bank=py(cliff[i]-.012);
    c.lineTo(i,edge[i]>worldZ(cliff[i])-.12?bank:h);
  }
  c.closePath();c.fill();
  // Keep the bases and silhouettes of the original painted cliffs.
  c.globalCompositeOperation='destination-out';
  c.drawImage(art.bank,px(0),py(FILM.bankTop),w/width,FILM.bankHeight*h/height);
  c.globalCompositeOperation='source-over';
  // Sparse salt grass roots where cliff and sand meet. The broad foreground
  // is deliberately bare so small crabs remain legible on a phone.
  for(const [u,size] of [[.735,.56],[.750,.82],[.820,.56],[.895,.75],[.908,.50],[.988,.58]]){
    const x=px(u),y=py(nearShore(u)+.004);
    if(worldZ(top+y/h*height)>edge[Math.floor(x)]-.18)continue;
    c.fillStyle='rgba(99,81,49,.20)';
    c.beginPath();c.ellipse(x+3*size,y+size,12*size,2.4*size,-.06,0,TAU);c.fill();
    for(let i=0;i<11;i++){
      const base=x+(random()-.5)*8*size,lean=(random()-.5)*30*size,rise=(5+random()*11)*size;
      c.fillStyle=['#62713b','#80883b','#a1a546','#b3ac4e'][i%4];
      c.beginPath();c.moveTo(base-1.6*size,y);
      c.quadraticCurveTo(base+lean*.34,y-rise*.82,base+lean,y-rise);
      c.quadraticCurveTo(base+lean*.38,y-rise*.54,base+1.3*size,y);
      c.fill();
    }
  }
  return canvas;
}

function paintBeach(art){
  const [left,top,width,height]=BEACH_RECT;
  const canvas=document.createElement('canvas');
  canvas.width=1792;canvas.height=540;
  const ctx=canvas.getContext('2d');
  const px=u=>(u-left)*canvas.width/width;
  const py=v=>(v-top)*canvas.height/height;

  // Keep the waterfall bank intact. The original sand runs under the new
  // clearing for a metre, where a feathered join conceals the painting edges.
  const [u,v,w,h]=LAGOON_BEACH_RECT;
  ctx.drawImage(paintLagoonBeach(art),px(u),py(v),w*canvas.width/width,h*canvas.height/height);
  const firstX=6.7,join=px(.5+firstX/16);
  const east=document.createElement('canvas');
  east.width=Math.ceil(canvas.width-join);east.height=canvas.height;
  const g=east.getContext('2d',{willReadFrequently:true});
  const plate=art.eastGlade,sourceHorizon=Math.floor(plate.height*.38);
  const horizon=Math.round(py(.5+shoreBack(12)*FILM.sine/9));
  // The foot of the painted arch stands just beyond the walkable back edge.
  g.drawImage(plate,0,0,plate.width,sourceHorizon,0,0,east.width,horizon);
  g.drawImage(plate,0,sourceHorizon,plate.width,plate.height-sourceHorizon,
    0,horizon,east.width,east.height-horizon);

  const pixels=g.getImageData(0,0,east.width,east.height),rgba=pixels.data;
  const metresPerRow=height*9/(FILM.sine*east.height);
  const shoreline=new Float32Array(east.width);
  const wetSand=[168,151,110],shallow=[155,209,176];
  for(let col=0;col<east.width;col++){
    const x=firstX+col*16*width/canvas.width;
    const edge=py(.5+shoreEdge(x)*FILM.sine/9);
    shoreline[col]=edge;
    const joinAlpha=smooth(firstX,7.98,x);
    for(let row=0;row<east.height;row++){
      const n=(row*east.width+col)*4;
      const dist=(edge-row)*metresPerRow;
      if(dist<-.29){rgba[n+3]=0;continue;}
      // Sand darkens under the last wash of water and dissolves into the
      // moving lagoon. The exact same edge drives footfalls and swimming.
      if(dist<.54){
        const moisture=1-smooth(-.04,.54,dist);
        const outer=1-smooth(-.20,.005,dist);
        const grain=(rgba[n+1]-174)*.18;
        for(let k=0;k<3;k++){
          const damp=mix(rgba[n+k],wetSand[k]+grain,moisture);
          rgba[n+k]=mix(damp,shallow[k],outer);
        }
      }
      rgba[n+3]=Math.round(255*joinAlpha*smooth(-.29,-.035,dist));
    }
  }
  g.putImageData(pixels,0,0);
  g.lineCap='round';
  const rng=randSource(43701);
  for(let x=0;x<east.width;){
    const length=3+Math.floor(rng()*25),waterSide=(.03+.09*rng())/metresPerRow;
    g.globalAlpha=(.42+.4*rng())*smooth(firstX,7.98,firstX+x*16*width/canvas.width);
    g.strokeStyle='#e7f1cf';g.lineWidth=.65+rng()*1.20;g.beginPath();
    for(let i=0;i<length&&x+i<east.width;i++){
      const y=shoreline[x+i]+waterSide+.4*Math.sin(i*.32);
      if(i)g.lineTo(x+i,y);else g.moveTo(x,y);
    }
    g.stroke();x+=length+2+Math.floor(rng()*14);
  }
  ctx.drawImage(east,join,0);
  ctx.save();
  ctx.translate(px(.5),py(.5));
  ctx.scale(canvas.width/(16*width),canvas.height*FILM.sine/(9*height));
  paintBeachFloor(ctx);
  ctx.restore();
  return canvas;
}

function paintBeachFloor(c){
  const random=randSource(9453);
  // Wind lays the sand in scalloped ridges. Their painted extent also sets
  // the change in traction, and the firm sand between them stays clear.
  for(const d of SAND_DRIFTS){
    c.save();c.translate(d.x,d.z);c.scale(d.rx,d.rz);
    const ochre=c.createRadialGradient(-.12,-.08,.08,0,0,1);
    ochre.addColorStop(0,'rgba(200,143,69,.55)');ochre.addColorStop(.64,'rgba(217,159,78,.35)');
    ochre.addColorStop(1,'rgba(222,169,96,0)');
    c.fillStyle=ochre;c.fillRect(-1,-1,2,2);
    c.lineCap='round';
    for(let i=0;i<36;i++){
      const a=random()*TAU,r=Math.sqrt(random())*.84,x=r*Math.cos(a),z=r*Math.sin(a);
      const w=(.05+random()*.22)*(1-.55*r),bend=.016+random()*.027;
      for(const [offset,color] of [[.023,'rgba(160,111,58,.42)'],[0,'rgba(255,227,163,.86)']]){
        c.beginPath();c.moveTo(x-w,z+offset);c.quadraticCurveTo(x,z-bend+offset,x+w,z+.013+offset);
        c.lineWidth=.014+(.008*(1-r));c.strokeStyle=color;c.stroke();
      }
    }
    c.restore();
  }
  // A fan of shells marks the tidal reach. Low salt grass grows in pockets
  // around the rooted stones, leaving the space between clumps walkable.
  for(const [x,z] of [[10.4,1.35],[12.32,1.38],[17.75,1.98]]){
    for(let i=0;i<14;i++){
      const sx=x+(random()-.5)*1.44,sz=z+(random()-.5)*.49;
      if(sz>shoreEdge(sx)-.16)continue;
      c.save();c.translate(sx,sz);c.rotate((random()-.5)*1.2);
      const scale=.53+random()*.70;c.scale(scale,scale);
      c.fillStyle='rgba(114,83,60,.32)';c.beginPath();c.ellipse(.018,.021,.082,.041,.14,0,TAU);c.fill();
      c.fillStyle=i%3?'#f8e7c2':'#ebb495';c.beginPath();c.moveTo(0,.041);
      c.bezierCurveTo(-.21,-.040,-.04,-.16,.068,-.089);c.quadraticCurveTo(.12,-.041,0,.041);c.fill();
      c.strokeStyle='#b99371';c.lineWidth=.010;
      for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(0,.027);c.lineTo(j*.046,-.064);c.stroke();}
      c.restore();
    }
  }
  for(const r of BEACH_ROCKS){
    for(let i=0;i<7;i++){
      const a=(i*.39+.86)*Math.PI,x=r.x+Math.cos(a)*(r.radius+.17),z=r.z+Math.sin(a)*(r.radius+.20);
      for(let j=0;j<7;j++){
        const lean=(random()-.48)*.35,h=.13+random()*.29;
        const bx=x+(random()-.5)*.15;
        c.fillStyle=['#7b894a','#92994f','#a6a659','#c5b863'][j%4];
        c.beginPath();c.moveTo(bx-.028,z);c.quadraticCurveTo(bx+lean*.20,z-h*.74,bx+lean,z-h);
        c.quadraticCurveTo(bx+lean*.37,z-h*.50,bx+.026,z);c.fill();
      }
    }
  }
}
