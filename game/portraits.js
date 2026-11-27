/* A CPU-painted, transparent isometric portrait of the playable sculpture. */
globalThis.DinoPortrait = (() => {
  'use strict';
  const defaults = new Map();
  const cameras = {
    rex: [.51,.38,.90], trike: [.71,.48,.85], stego: [.39,.41,.95],
    brachio: [.47,.33,.92], anky: [.53,.55,.90], ptera: [.70,.81,.78],
    dragon: [.64,.49,.91], kid: [.92,.35,.55], rider: [.92,.35,.55]
  };
  // Counterclockwise cube corners for the three visible face directions.
  const faces = [
    {step:[1,0,0], k:.82, corners:[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]]},
    {step:[0,0,1], k:.96, corners:[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]},
    {step:[0,1,0], k:1.06, corners:[[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]]}
  ];
  const coordKey = (x,y,z) => ((x+64)*128+Math.round(y*2)+16)*128+z+64;

  function getPaint(paint,index,cell) {
    let value;
    if (paint) {
      value = paint instanceof Map ? paint.get(index) ?? paint.get(String(index)) : paint[index];
    }
    if (typeof value === 'number' && value >= 0 && value <= 0xffffff) return value.toString(16).padStart(6,'0');
    if (typeof value === 'string') {
      const raw = value.startsWith('#') ? value.slice(1) : value;
      if (/^[\da-f]{6}$/i.test(raw)) return raw;
      if (/^[\da-f]{3}$/i.test(raw)) return raw.replace(/./g, digit => digit+digit);
    }
    return cell.color.slice(1);
  }

  function shade(hex, factor, cache) {
    const key = hex + factor;
    if (cache.has(key)) return cache.get(key);
    const val = parseInt(hex,16);
    const red = Math.min(255,Math.round((val>>16)*factor));
    const green = Math.min(255,Math.round(((val>>8)&255)*factor));
    const blue = Math.min(255,Math.round((val&255)*factor));
    const result = 'rgb('+red+','+green+','+blue+')';
    cache.set(key,result);
    return result;
  }

  return function DinoPortrait(species,paint={},width=148,height=95) {
    width = Math.max(1,Math.min(1024,Math.round(width)||148));
    height = Math.max(1,Math.min(1024,Math.round(height)||95));
    const base = !paint || (paint instanceof Map ? paint.size === 0 : Object.keys(paint).length === 0);
    const cacheable = base && width===148 && height===95 && DinoArt.names.includes(species);
    if (cacheable && defaults.has(species)) return defaults.get(species);

    const {cells} = DinoArt.get(species);
    const [dx,dy,dz] = cameras[species] || cameras.rex;
    const h = Math.hypot(dx,dz), d = Math.hypot(h,dy);
    const right = [dz/h,0,-dx/h], up = [-dx*dy/(h*d),h/d,-dz*dy/(h*d)];
    const occupied = new Set(cells.map(c=>coordKey(c.x,c.y,c.z)));
    const projected = [], shades = new Map();
    let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
    for (let index=0;index<cells.length;index++) {
      const c = cells[index];
      const cx = c.x*right[0]+c.z*right[2];
      const cy = c.x*up[0]+c.y*up[1]+c.z*up[2];
      const depth = c.x*dx+c.y*dy+c.z*dz;
      const hex = getPaint(paint,index,c);
      for (const face of faces) {
        const [sx,sy,sz] = face.step;
        if (occupied.has(coordKey(c.x+sx,c.y+sy,c.z+sz))) continue;
        const xy = [];
        for (const [ox,oy,oz] of face.corners) {
          const x = cx+ox*right[0]+oz*right[2];
          const y = cy+ox*up[0]+oy*up[1]+oz*up[2];
          xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);
          ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
          xy.push(x,y);
        }
        projected.push({depth:depth+(dx*sx+dy*sy+dz*sz)*.5,xy,color:shade(hex,face.k,shades)});
      }
    }
    projected.sort((a,b)=>a.depth-b.depth);
    const canvas = document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx = canvas.getContext('2d');
    const gutter = Math.max(1,Math.min(width,height)*.045);
    const scale = Math.max(.01,Math.min((width-2*gutter)/(xmax-xmin),(height-2*gutter)/(ymax-ymin)));
    const tx=width*.5-(xmax+xmin)*.5*scale, ty=height*.5+(ymax+ymin)*.5*scale;
    ctx.lineWidth=.62;
    ctx.lineJoin='round';
    for (const f of projected) {
      ctx.fillStyle=ctx.strokeStyle=f.color;
      ctx.beginPath();
      ctx.moveTo(tx+f.xy[0]*scale,ty-f.xy[1]*scale);
      for (let i=2;i<f.xy.length;i+=2) ctx.lineTo(tx+f.xy[i]*scale,ty-f.xy[i+1]*scale);
      ctx.closePath();
      ctx.fill();
      // An identical sub-pixel stroke closes anti-alias seams between faces.
      ctx.stroke();
    }
    const url = canvas.toDataURL('image/png');
    if (cacheable) defaults.set(species,url);
    return url;
  };
})();
