// The beach is a small, cached painting on the same camera plane as the
// lagoon. Both backends use these pixels and physics uses the same waterline.
const BEACH_RECT=[.61,.17,.39,.28];
function paintBeach(art){
  const [left,top,width,height]=BEACH_RECT;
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
