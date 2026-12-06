/* Run the lagoon's own waterMarks animation against a Canvas ribbon brush. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const surface = (u, v) => [(u - .5) * 16, 0, (v - .5) * 9 / .55];
  const WATERFALL = { u: 0, v: 0 };
  /*__LAGOON_FOAM__*/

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
  window.GardenWater = (c,index,time,detail) => {
    const site=sites[index];
    [WATERFALL.u,WATERFALL.v]=site.fall;
    brush.c=c; c.save(); c.clip(site.mask);
    waterMarks(brush,site.cast,time,detail);
    c.restore(); brush.c=null;
  };
})();
