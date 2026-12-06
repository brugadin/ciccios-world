/* Run the lagoon's own waterMarks animation against a Canvas ribbon brush. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const surface = (u, v) => [(u - .5) * 16, 0, (v - .5) * 9 / .55];
  const WATERFALL = { u: 0, v: 0 };
  /* Strokes are two-sided ribbons on world-space water. Pool once, fill only the
   visible length each frame. The tapered ends reproduce a lifted paintbrush. */
const FOAM={milk:[.92,1,.91],sun:[.88,.97,.67],mint:[.61,.94,.82],blue:[.32,.80,.79],deep:[.02,.42,.44]};
class BrushStream{
  constructor(){this.data=new Float32Array(7*28000);this.reset();}
  reset(){this.count=0;this.objects=0;}
  vertex(p,c,a){const k=this.count++*7,d=this.data;d[k]=p[0];d[k+1]=p[1];d[k+2]=p[2];d[k+3]=c[0];d[k+4]=c[1];d[k+5]=c[2];d[k+6]=a;}
  stroke(samples,width,color,opacity,point){
    let a=point(0);
    for(let i=1;i<=samples;i++){
      const b=point(i/samples), dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz)||1;
      const nx=-dz/length*width,nz=dx/length*width;
      const side=(p,s)=>this.vertex([p[0]+nx*p[3]*s,p[1],p[2]+nz*p[3]*s],color,opacity*p[4]);
      side(a,-1);side(a,1);side(b,-1);side(b,-1);side(a,1);side(b,1);a=b;
    }
    this.objects++;
  }
  dot(x,y,z,rx,rz,up,c,alpha){
    for(let i=0;i<6;i++){
      this.vertex([x,y,z],c,alpha);
      for(let n=0;n<2;n++){
        const angle=(i+n)*TAU/6;
        this.vertex([x+rx*Math.cos(angle),y+up*Math.sin(angle),z+rz*Math.sin(angle)],c,alpha);
      }
    }
    this.objects++;
  }
}
const taper=k=>Math.pow(Math.max(0,Math.sin(Math.PI*k)),.62);
function ring(ink,x,z,rx,rz,t,seed,alpha,width,color,arc=4.77){
  const offset=seed*1.81+.11*Math.sin(t*.74+seed);
  ink.stroke(25,width,color,alpha,k=>{
    const a=k*arc+offset,rough=1+.025*Math.sin(6*a+seed+.86*t)+.017*Math.sin(10*a-seed);
    return [x+rx*Math.cos(a)*rough,.031,z+rz*Math.sin(a)*rough,taper(k)*(.82+.18*Math.sin(a*5)),1];
  });
}
function waterMarks(ink,cast,t,finish){
  ink.reset();
  const count=finish===2?50:finish===1?34:21;
  for(let i=0;i<count;i++){
    const u=(.43523+i*.61803398875)%1;
    const v=(i%4===0?.48:.235)+(.17+.51*((i*.388531+.3)%1))*(i%4===0?.94:.35);
    const [x,,z]=surface(u,v), life=.5+.5*Math.sin(t*(.67+i%5*.043)+i*2.19);
    const span=(.15+.51*((i*.72311)%1))*(.78+.33*life);
    ink.stroke(7,.013+.013*life,i%5?FOAM.mint:FOAM.milk,.36+.44*life,k=>
      [x+span*(k-.5)+.045*Math.sin(t*.69+i),.018,z+.031*Math.sin(4.2*k+i+t*.53),taper(k),life]);
  }
  for(const s of cast.stones){
    const [x,,z]=s.pos;
    for(let i=0;i<2;i++){
      const p=((t*.15+i*.49)%1);
      ring(ink,x,z,s.worldW*(.48+.032*p),s.worldW*(.10+.049*p),t,1.2+i,.83-.43*p,.035-.006*i,i?FOAM.blue:FOAM.milk,4.12);
    }
  }
  for(const [i,p] of cast.pads.entries()){
    const x=p.card.pos[0], z=p.card.pos[2], rad=p.w*8;
    ring(ink,x,z,rad*1.13,rad*.43,t,i*.6,.67,.022,FOAM.mint,3.0+i%3*.47);
  }
  const [fx,,fz]=surface(WATERFALL.u,WATERFALL.v);
  const rings=finish===0?3:5;
  for(let n=0;n<rings;n++){
    const ph=(t*.33+n/rings)%1;
    ring(ink,fx+.069*Math.sin(n*2.),fz+.08,(.63+ph*1.35),(.13+ph*.62),t,n*.43,
      .98*(1-ph*.85),.053-.016*ph,n%3?FOAM.milk:FOAM.mint,4.55);
  }
  // Short branching white crests keep the plunge pool irregular inside the outer rings.
  const crests=finish===0?7:14;
  for(let n=0;n<crests;n++){
    const age=(t*(.69+n%4*.031)+n*.618034)%1;
    const x=fx+((n*.754877)%1-.5)*1.43,z=fz-.08+(n%4)*.062+age*.21;
    const height=(.048+.119*((n*.3819)%1))*Math.sin(age*Math.PI);
    ink.stroke(8,.037+.018*(n%3),n%4?FOAM.milk:FOAM.mint,.82*(1-.42*age),k=>
      [x+(k-.5)*(.19+.24*age),.041+Math.sin(Math.PI*k)*height,z+.039*Math.sin(k*6+n),taper(k),1]);
  }
  for(let n=0;n<(finish===0?12:30);n++){
    const ph=(t*(.73+n%5*.041)+n*.726)%1, spread=(n*.618034)%1;
    const x=fx+(spread-.5)*2.0+.19*ph*Math.sin(n*31.61), z=fz+.13+(n%4)*.049+ph*.31;
    ink.dot(x,.020+.17*Math.sin(ph*Math.PI),z,.014+.030*(1-ph),.014,.018+.025*(1-ph),n%3?FOAM.milk:FOAM.mint,.87*(1-ph*.47));
  }
}


  const meadow = new Path2D('M426 244 Q520 242 622 244 L631 264 Q568 268 581 288 Q501 284 470 305 Q461 322 526 331 L584 346 Q638 357 700 365 L666 386 Q615 393 613 411 L496 448 Q478 457 501 472 Q555 487 614 484 L600 511 Q620 532 737 552 L708 620 L483 620 Q467 577 408 562 L314 542 L245 536 L229 510 Q253 476 310 456 L389 440 Q405 418 491 407 Q546 387 520 369 Q506 351 447 344 L391 337 L342 343 L308 337 Q399 321 394 312 L413 302 L458 289 Q476 275 426 271Z');
  const pool = new Path2D('M0 204 Q153 166 294 195 T550 203 Q690 191 768 182 T1000 175 L1000 620 L0 620Z');
  const sites = [
    { mask: meadow, fall: [.537,.397], pads: [[.452,.70,.050],[.490,.835,.09]] },
    { mask: pool, fall: [.595,.321], pads: [[.37,.64,.07],[.69,.75,.08]] }
  ];
  for (const site of sites) {
    site.cast = { stones: [], pads: site.pads.map(([u,v,w]) => ({ w, card: { pos: surface(u,v) } })) };
  }
  const colors = new Map(Object.values(FOAM).map(rgb => [rgb,'rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')']));
  const xx = x => 500 + x * 62.5;
  const yy = (y,z) => 310 + (z*.55-y*.835)*620/9;
  const edge = new Float32Array(64);
  const brush = {
    c: null,
    reset() {},
    stroke(count, width, tint, alpha, sample) {
      const c=this.c;
      c.beginPath();
      for (let i=0;i<=count;i++) {
        const [x,y,z,taper,fade]=sample(i/count);
        const px=xx(x), py=yy(y,z), r=width*42*taper;
        if (!i) { c.moveTo(px,py-r); c.globalAlpha=alpha*fade*.78; }
        else c.lineTo(px,py-r);
        edge[i*2]=px; edge[i*2+1]=py+r;
      }
      for(let i=count;i>=0;i--) c.lineTo(edge[i*2],edge[i*2+1]);
      c.fillStyle=colors.get(tint); c.fill();
    },
    dot(x,y,z,rx,rz,up,tint,alpha) {
      const c=this.c;
      c.globalAlpha=alpha*.72; c.fillStyle=colors.get(tint); c.beginPath();
      c.ellipse(xx(x),yy(y,z),rx*49,(rz+up)*22,0,0,TAU); c.fill();
    }
  };
  window.GardenWater = (c,index,time,detail,panorama) => {
    const site=sites[index];
    [WATERFALL.u,WATERFALL.v]=site.fall;
    brush.c=c; c.save(); c.clip(site.mask);
    // Refract the cached painting through the same waterline mask as the foam.
    // Distance compresses the ripples near the falls; deeper water magnifies them.
    if(panorama) {
      const offset=index===1?900:0;
      const left=index===1?96:220, width=index===1?850:520;
      c.globalAlpha=.38;
      for(let y=index===1?214:246;y<620;){
        const depth=y/620, height=Math.min(620-y,Math.ceil(5+11*depth));
        const wave=depth*(2.3*Math.sin(y*.063+time*1.65)+1.2*Math.sin(y*.031-time*.84));
        c.drawImage(panorama,offset+left+wave,y,width,height,left,y,width,height);
        y+=height;
      }
    }
    waterMarks(brush,site.cast,time,detail);
    c.restore(); brush.c=null;
  };
})();
