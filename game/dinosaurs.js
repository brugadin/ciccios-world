/* Hand-sculpted lattice models. Positive X is the nose; positive Y is up. */
globalThis.DinoArt = (() => {
  'use strict';

  const names = ['rex', 'trike', 'stego', 'brachio', 'anky', 'ptera', 'dragon'];
  const cream = '#fff3cb';
  const white = '#fff8d9';
  const pupil = '#263d3c';
  const glint = '#fffdf3';
  const horn = '#ffe3aa';
  const hornShade = '#eac189';
  const sideName = s => s > 0 ? 'L' : 'R';
  const key = (x, y, z) => ((x + 48) * 96 + y + 8) * 96 + z + 48;
  const tintCache = new Map();

  function tint(color, amount) {
    const id = color + amount;
    if (!tintCache.has(id)) {
      const channels = [1,3,5].map(i => {
        const n = parseInt(color.slice(i,i+2),16) + amount;
        return Math.max(0,Math.min(255,n)).toString(16).padStart(2,'0');
      });
      tintCache.set(id,'#'+channels.join(''));
    }
    return tintCache.get(id);
  }

  class Sculpture {
    constructor() {
      this.grid = new Map();
    }

    put(x, y, z, part, color) {
      this.grid.set(key(x, y, z), {x, y, z, part, color});
    }

    box(x0, x1, y0, y1, z0, z1, part, color) {
      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          for (let z = z0; z <= z1; z++) this.put(x, y, z, part, color);
        }
      }
    }

    // Each cross section specifies floor, ceiling and half width. The top
    // and underside narrow by a cell so large forms catch light naturally.
    loft(start, rows, part, palette, rounded = true) {
      rows.forEach(([floor, ceiling, half], i) => {
        const x = start + i;
        for (let y = floor; y <= ceiling; y++) {
          const edge = rounded && half >= 2 && (y === floor || y === ceiling);
          const width = half - (edge ? 1 : 0);
          for (let z = -width; z <= width; z++) {
            let color = palette;
            let label = part;
            if (Array.isArray(palette)) {
              const [skin, light, belly] = palette;
              const fraction = (y - floor) / Math.max(1, ceiling - floor);
              const under = fraction < 0.23 && (Math.abs(z) < half || y === floor);
              label = under && belly ? 'belly' : part;
              color = under && belly ? belly : fraction > 0.79 ? light : skin;
            }
            this.put(x, y, z, label, color);
          }
        }
      });
    }

    // Paint a design onto both cheeks/flanks without adding a floating layer.
    sides(x, y, part, color, allow) {
      for (const sign of [-1, 1]) {
        for (let w = 18; w >= 0; w--) {
          const cell = this.grid.get(key(x, y, sign * w));
          if (!cell) continue;
          if (!allow || allow.includes(cell.part)) {
            cell.part = part;
            cell.color = color;
          }
          break;
        }
      }
    }

    finish() {
      const deltas = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
      const cells = Array.from(this.grid.values()).filter(c =>
        deltas.some(([dx,dy,dz]) => !this.grid.has(key(c.x+dx, c.y+dy, c.z+dz)))
      );
      // Stable coordinates and stable indices are part of the save format.
      cells.sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z);
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (const c of cells) {
        if (['body','neck','head','tail','armor'].includes(c.part)) {
          // Subtle skin flecks make individual blocks legible up close.
          const fleck = Math.abs(c.x*17 + c.y*31 + Math.abs(c.z)*43) % 19;
          if (fleck === 0 || fleck === 6) c.color = tint(c.color,5);
          if (fleck === 13) c.color = tint(c.color,-5);
        }
        c.y += 0.5;
        [c.x,c.y,c.z].forEach((v, axis) => {
          min[axis] = Math.min(min[axis], v - 0.5);
          max[axis] = Math.max(max[axis], v + 0.5);
        });
      }
      return {cells, bounds: {min, max}};
    }
  }

  function flankSpots(a, coords, color) {
    for (const [x,y] of coords) a.sides(x, y, 'markings', color, ['body','tail','neck','head']);
  }

  function eye(a, start, base, pattern) {
    const shades = {w: white, p: pupil, h: glint};
    pattern.forEach((row, i) => {
      for (let j = 0; j < row.length; j++) {
        if (shades[row[j]]) a.sides(start+j, base+pattern.length-1-i, 'detailEye', shades[row[j]]);
      }
    });
  }

  function mark(a, coords, part, color) {
    for (const [x, y] of coords) a.sides(x, y, part, color);
  }

  function sole(a, x, z, height, radius, color, toeColor, part) {
    a.box(x-1, x, 1, height, z-radius, z+radius, part, color);
    a.box(x+1,x+1,Math.max(2,height-2),height,z-radius,z+radius,part,color);
    a.box(x+1,x+1,1,1,z-radius,z+radius,part,tint(color,4));
    a.box(x-1, x+1, 0, 0, z-radius, z+radius, part, color);
    a.put(x+2, 0, z-radius, part, toeColor);
    a.put(x+2, 0, z+radius, part, toeColor);
  }

  function rex() {
    const a = new Sculpture();
    const skin = '#81bd56', light = '#a2cf65', belly = '#f5d582';
    const green = [skin,light,belly];
    a.loft(-13, [
      [6,6,0],[5,6,0],[5,6,1],[5,6,1],[5,7,1],
      [5,7,1],[5,8,1],[5,8,2],[5,9,2]
    ], 'tail', ['#81ba58','#9bc866','#d8d182']);
    a.loft(-6, [
      [5,8,2],[4,9,2],[4,10,3],[4,10,3],[4,10,3],
      [4,10,3],[5,10,3],[5,10,2],[6,10,2],[7,10,2]
    ], 'body', green);
    a.loft(0, [[7,10,2],[7,11,2],[7,12,2],[7,12,2],[8,12,2]], 'neck', green);
    // Stout, offset three-toed hind feet and the characteristically tiny arms.
    for (const s of [-1,1]) {
      const part = 'legBack' + sideName(s);
      const step = s > 0 ? 0 : 1;
      const z = s * 2;
      a.box(-4+step,-2+step,3,6,Math.min(z,s*3),Math.max(z,s*3),part,skin);
      a.box(-4+step,-3+step,1,3,z-1,z+1,part,'#78ad53');
      a.box(-4+step,-1+step,0,1,z-1,z+1,part,'#86b855');
      a.put(step,0,z-1,part,hornShade);
      a.put(step,0,z+1,part,horn);
      a.put(-1+step,0,z,part,'#ebcd8c');
      const arm = 'legFront' + sideName(s);
      a.put(1,7,s*3,arm,'#92c45b');
      a.put(2,7,s*3,arm,'#92c45b');
      a.put(2,6,s*3,arm,skin);
      a.put(2,6,s*4,arm,skin);
      a.put(3,6,s*4,arm,'#b0cb65');
      a.put(3,5,s*4,arm,'#e7cc80');
    }
    a.loft(1, [
      [9,12,2],[8,13,3],[8,14,3],[8,14,3],[8,14,3],
      [8,14,3],[8,13,3],[8,12,3],[8,12,3],[8,12,3],[8,11,2]
    ], 'head', green);
    for (let x = 6; x <= 11; x++) {
      for (let y = 8; y <= 10; y++) {
        for (let z = -3; z <= 3; z++) {
          const c = a.grid.get(key(x,y,z));
          if (c && (c.part === 'head' || c.part === 'belly')) {
            c.part = 'muzzle';
            c.color = y < 10 ? '#f5d787' : '#a8ca67';
          }
        }
      }
    }
    // A low scalloped ridge continues all the way from nape to tail.
    for (const [x,y,length] of [[-10,7,1],[-7,8,1],[-5,10,1],[-3,11,2],[0,11,1],[2,13,1]]) {
      a.box(x,x+length-1,y,y,0,0,'crest','#ec945d');
      if (length > 1) a.put(x+1,y+1,0,'crest','#f5ab65');
    }
    a.put(2,14,0,'crest','#ec945d');
    flankSpots(a,[[-6,7],[-5,8],[-4,8],[-3,7],[-2,9],[-1,8],[-1,9],[1,10],[2,12],[3,13]],'#afd36d');
    eye(a,4,11,['.ww','wph','wpp']);
    mark(a,[[3,10],[4,10]],'detailCheek','#f4a778');
    mark(a,[[7,10],[8,9],[9,9],[10,9]],'detailSmile','#586443');
    mark(a,[[8,9],[10,9]],'detailTooth',cream);
    a.box(11,11,9,9,-1,1,'detailSmile','#768249');
    mark(a,[[10,11]],'detailNose','#557541');
    a.put(11,11,1,'detailNose','#607e48');
    a.put(11,11,-1,'detailNose','#607e48');
    return a.finish();
  }

  function trike() {
    const a = new Sculpture(), skin = '#e7a06c', light = '#efb779';
    a.loft(-11,[[4,4,0],[4,5,0],[4,5,1],[4,5,1],[4,6,1],[4,6,2]],'tail',[skin,light,'#f4c78b']);
    a.loft(-6,[[3,6,2],[3,7,2],[3,8,3],[3,8,3],[3,8,3],[3,8,3],[3,8,3],[3,8,3],[3,7,3],[3,7,2],[4,7,2]],'body',[skin,light,'#f5ce94']);
    for (const s of [-1,1]) {
      sole(a,-4+(s<0?1:0),s*2,4,1,'#d98d62',hornShade,'legBack'+sideName(s));
      sole(a,2+(s<0?1:0),s*2,4,1,'#e69a68',horn,'legFront'+sideName(s));
    }
    // Broad, fan-shaped frill tipped with little golden scallops.
    const fan = [[4,2],[5,3],[6,4],[7,4],[8,4],[9,4],[10,3],[11,2]];
    for (const [y,width] of fan) {
      const x = y >= 9 ? 2 : y >= 6 ? 3 : 4;
      for (let z = -width; z <= width; z++) {
        const w = Math.abs(z);
        const edge = w === width || y === 11;
        const color = edge ? '#efae76' : '#cd7260';
        a.put(x,y,z,'frill',color);
        a.put(x+1,y,z,'frill',edge ? '#f7c287' : w === 2 && y >= 8 ? '#f4ab76' : '#dc8064');
      }
    }
    for (const s of [-1,1]) {
      a.put(2,11,s*3,'frill','#ffd494');
      a.put(3,9,s*5,'frill','#f6c387');
      a.put(3,7,s*5,'frill','#e9a778');
    }
    a.loft(4,[[4,8,2],[4,9,2],[3,8,3],[3,8,3],[3,7,2],[3,6,2],[4,6,1]],'head',[skin,'#efa972','#f5d099']);
    a.loft(9,[[3,5,2],[3,5,1],[4,5,1]],'muzzle',['#edbd83','#f0c891','#f6d8a6']);
    for (const s of [-1,1]) {
      a.put(5,8,s*2,'horns',hornShade);
      a.put(6,9,s*2,'horns',hornShade);
      a.put(7,9,s*2,'horns',horn);
      a.put(8,9,s*2,'horns',horn);
      a.put(8,10,s*2,'horns',horn);
      a.put(9,10,s*2,'horns',cream);
    }
    a.put(9,7,0,'horns',hornShade);
    a.put(10,7,0,'horns',horn);
    a.put(10,8,0,'horns',cream);
    eye(a,6,6,['wh','wp']);
    mark(a,[[6,5]],'detailCheek','#f38576');
    mark(a,[[8,4],[9,3]],'detailSmile','#936c54');
    mark(a,[[9,5]],'detailNose','#9e7556');
    flankSpots(a,[[-5,6],[-4,6],[-3,7],[-1,6],[0,6],[1,7]],'#f4ba7b');
    return a.finish();
  }

  function stego() {
    const a = new Sculpture(), skin = '#5db9ac', light = '#77cec0';
    a.loft(-12,[[5,5,0],[5,5,1],[5,6,1],[5,6,1],[5,6,1],[5,7,1],[5,7,2]],'tail',[skin,light,'#b0dbb2']);
    a.loft(-6,[[4,7,2],[3,8,2],[3,9,3],[3,9,3],[3,9,3],[3,9,3],[3,9,3],[3,8,3],[3,8,2],[3,7,2],[3,6,2],[3,5,1]],'body',[skin,light,'#bee0b5']);
    for (const s of [-1,1]) {
      sole(a,-4+(s<0?1:0),s*2,5,1,'#56a99f','#b0cfa9','legBack'+sideName(s));
      sole(a,3+(s<0?1:0),s*2,3,1,'#63b4a5','#d0d9af','legFront'+sideName(s));
      a.put(-10,6,s,'spikes',hornShade);
      a.put(-10,6,s*2,'spikes',hornShade);
      a.put(-11,6,s*2,'spikes',horn);
      a.put(-11,7,s*2,'spikes',horn);
      a.put(-8,6,s,'spikes',hornShade);
      a.put(-9,6,s*2,'spikes',horn);
      a.put(-9,6,s,'spikes',hornShade);
      a.put(-9,7,s*2,'spikes',cream);
    }
    a.loft(4,[[3,6,1],[3,6,1],[3,6,2],[2,6,2],[2,6,2],[2,5,2],[3,5,1],[3,4,1]],'head',[skin,light,'#c5dfb7']);
    // Alternating left and right rows of leaf-shaped dorsal plates.
    for (const [x,base,z,h] of [[-8,6,-1,3],[-6,7,1,4],[-4,9,-1,5],[-1,9,1,5],[2,8,-1,4],[4,6,1,3],[6,6,0,2]]) {
      for (let j = 0; j < h; j++) {
        const span = h >= 3 && j > 0 && j < h-1 ? 1 : 0;
        for (let dx=-span;dx<=span;dx++) {
          const col = j === 0 ? '#d66d69' : j === h-1 ? '#ffbf8b' : dx < 0 ? '#ef8e78' : '#f6a084';
          a.put(x+dx,base+j,z,'plates',col);
          if (h>=4 && j < h-1) a.put(x+dx,base+j,0,'plates',col);
        }
      }
    }
    eye(a,7,4,['wh','wp']);
    mark(a,[[7,3]],'detailCheek','#f6a68c');
    mark(a,[[9,3]],'detailSmile','#427f77');
    mark(a,[[10,4]],'detailNose','#4a8e7e');
    flankSpots(a,[[-6,6],[-4,7],[-3,7],[-1,7],[0,6],[2,6]],'#95d4b0');
    return a.finish();
  }

  function brachio() {
    const a = new Sculpture(), skin = '#a394ce', light = '#bdacdf';
    a.loft(-12,[[6,6,0],[6,6,1],[5,6,1],[5,6,1],[5,7,1],[5,7,2],[5,8,2]],'tail',[skin,light,'#dcc2cf']);
    a.loft(-6,[[5,8,2],[5,9,2],[5,10,3],[5,10,3],[5,10,3],[5,10,3],[5,10,3],[5,11,3],[6,11,2],[6,11,2],[7,11,2]],'body',[skin,light,'#dfc6db']);
    for (const s of [-1,1]) {
      sole(a,-4+(s<0?1:0),s*2,6,1,'#a48ec6','#dbbcca','legBack'+sideName(s));
      sole(a,2+(s<0?1:0),s*2,7,1,'#ae9bd1','#e2c4d1','legFront'+sideName(s));
    }
    const neck = [[8,2,4,2],[9,2,5,2],[10,2,5,2],[11,3,5,2],[12,3,6,2],[13,4,6,2],[14,4,7,1],[15,4,7,2],[16,5,7,2]];
    for (const [y,x0,x1,w] of neck) {
      for (let x=x0;x<=x1;x++) {
        for (let z=-w;z<=w;z++) {
          const front = x === x1 && Math.abs(z) < w;
          a.put(x,y,z,front?'belly':'neck',front?'#efcfb8':x===x0?'#a28bc1':'#b8a4d7');
        }
      }
    }
    a.loft(4,[[15,17,1],[15,18,2],[15,19,2],[15,19,2],[15,18,2],[15,17,2],[15,17,2],[15,16,1]],'head',[skin,light,'#e4c6d4']);
    eye(a,6,16,['.wh','wpp']);
    mark(a,[[6,15]],'detailCheek','#ed9eaf');
    mark(a,[[9,15]],'detailSmile','#7c7294');
    mark(a,[[10,16]],'detailNose','#837499');
    flankSpots(a,[[-6,7],[-5,7],[-4,8],[-3,8],[-1,9],[-1,8],[1,8],[3,11],[4,13],[5,14]],'#887eb6');
    return a.finish();
  }

  function anky() {
    const a = new Sculpture(), skin = '#e0b15d', light = '#edc773';
    a.loft(-13,[[4,5,1],[3,6,2],[3,6,2],[4,6,2],[4,5,1]],'club',['#659592','#8fb4a2','#d0c595']);
    a.loft(-9,[[4,5,1],[4,5,1],[4,5,1],[4,6,2],[4,6,2]],'tail',[skin,light,'#ead294']);
    a.loft(-6,[[3,6,2],[3,7,3],[3,7,3],[3,7,4],[3,7,4],[3,7,4],[3,7,4],[3,7,4],[3,7,3],[3,6,3],[3,6,2],[3,5,2]],'body',[skin,light,'#f5d398']);
    for (const s of [-1,1]) {
      sole(a,-4+(s<0?1:0),s*2,4,1,'#c69b58','#ead194','legBack'+sideName(s));
      sole(a,2+(s<0?1:0),s*2,4,1,'#d8a65b','#ebd290','legFront'+sideName(s));
    }
    for (let x=-6;x<=4;x++) {
      const w = x === -6 || x === 4 ? 1 : x === -5 || x === 3 ? 2 : 3;
      for (let z=-w;z<=w;z++) {
        const segment = (x+8+Math.abs(z)) % 3;
        const h = (x>=-4 && x<=2 && Math.abs(z)<2) ? 7 : 6;
        a.put(x,h,z,'armor',segment ? '#6d9b8e' : '#94b393');
        if (segment && h>6) a.put(x,h+1,z,'armor',Math.abs(z)===0 ? '#a2bf9f' : '#83ab97');
      }
      if ((x+6)%3===0) {
        for (const s of [-1,1]) {
          a.put(x,6,s*(w+1),'spikes','#f2d291');
          a.put(x,6,s*(w+2),'spikes',horn);
        }
      }
    }
    a.loft(4,[[3,6,2],[3,6,3],[2,6,3],[2,6,3],[2,5,2],[2,5,2],[3,5,1]],'head',[skin,light,'#f2d396']);
    for (const s of [-1,1]) {
      a.put(4,5,s*3,'spikes',hornShade);
      a.put(4,6,s*4,'spikes',horn);
      a.put(5,3,s*3,'spikes',hornShade);
    }
    eye(a,6,4,['wh','wp']);
    mark(a,[[6,3]],'detailCheek','#ed9b71');
    mark(a,[[8,3]],'detailSmile','#95784f');
    mark(a,[[9,4]],'detailNose','#9a8052');
    return a.finish();
  }

  function ptera() {
    const a = new Sculpture(), skin = '#d97d87', light = '#ed99a0';
    a.loft(-4,[[3,4,0],[3,5,1],[2,6,1],[2,6,2],[2,6,2],[3,7,2],[4,7,2],[5,7,1]],'body',[skin,light,'#ffd0a8']);
    for (const s of [-1,1]) {
      const leg = 'legBack'+sideName(s);
      a.put(-1,2,s,leg,'#bf7a81');
      a.put(-2,1,s,leg,'#e99f87');
      a.put(-2,0,s,leg,'#f0b48f');
      a.put(-1,0,s,leg,'#e9ac88');
      a.put(0,0,s,leg,'#f5ca94');
      const wing = 'wing'+sideName(s);
      // Swept wings have a sturdy leading edge and scalloped membrane.
      const span = [[-3,2,5],[-4,3,5],[-5,3,5],[-5,3,6],[-5,2,6],[-5,2,7],[-5,1,7],[-5,0,7],[-6,-1,8],[-6,-2,8],[-6,-3,8],[-7,-4,8],[-7,-6,9]];
      span.forEach(([back,front,y],i) => {
        const z=(i+1)*s;
        for (let x=back;x<=front;x++) {
          const shade = x === front ? '#cd6c82' : x === back ? '#efaaa7' : i<4 ? '#e78a96' : '#ef99a2';
          a.put(x,y,z,wing,shade);
          if (i>0 && y>span[i-1][2]) a.put(x,y-1,z,wing,'#e5949b');
          if (x===front && i<8) a.put(x,y+1,z,wing,'#edac9b');
        }
        if (i===3 || i===7) a.put(front+1,y+1,z,wing,'#f6c49a');
      });
    }
    a.loft(1,[[5,8,1],[5,9,2],[5,10,2],[5,9,2],[5,8,2],[6,8,1]],'head',[skin,light,'#f6bd9d']);
    a.loft(5,[[5,7,2],[5,7,2],[5,7,1],[6,7,1],[6,6,1],[6,6,0],[6,6,0]],'beak',['#efad6d','#ffcb82','#e99767']);
    for (const [x,y,w] of [[2,9,1],[1,9,1],[0,10,1],[-1,10,1],[-2,11,1],[-3,11,0],[-4,12,0]]) {
      a.box(x,x,y,y+1,-w,w,'crest',w ? '#c97493' : '#e28c9f');
    }
    eye(a,3,7,['wh','wp']);
    mark(a,[[3,6]],'detailCheek','#ffb29b');
    mark(a,[[6,6],[7,6]],'detailSmile','#b57b60');
    mark(a,[[6,7]],'detailNose','#b78f69');
    return a.finish();
  }

  function dragon() {
    const a = new Sculpture();
    const jade = ['#479d99', '#73c9b7', '#ffe2a3'];
    a.loft(-13, [[6,6,0],[5,6,0],[4,6,1],[4,5,1],[4,6,1],[4,6,1],[4,7,2],[4,7,2]], 'tail', jade);
    a.loft(-6, [[3,7,2],[3,8,2],[3,9,3],[3,9,3],[3,10,3],[4,10,3],[4,10,3],[5,10,2],[6,10,2]], 'body', jade);
    a.loft(0, [[7,10,2],[7,11,2],[8,12,2],[8,12,2],[9,12,2]], 'neck', jade);
    a.loft(3, [[9,13,2],[9,14,3],[9,14,3],[9,14,3],[9,13,3],[9,12,2]], 'head', jade);
    a.loft(7, [[8,11,2],[8,11,2],[8,10,2],[8,10,1],[9,10,1]], 'muzzle', ['#81cbb3','#a1dec1','#ffe7ae']);
    for (const side of [-1,1]) {
      const suffix = sideName(side);
      sole(a,-4,side*2,4,0,'#448c91',horn,'legBack'+suffix);
      sole(a,1,side*2,5,0,'#55a497',horn,'legFront'+suffix);
      // Swept bat wings, with two scallops and a contrasting leading spar.
      const spans = [[-4,0,8],[-5,0,8],[-6,0,9],[-7,0,10],[-6,-1,11],[-5,-1,12],
        [-7,-2,12],[-8,-3,13],[-7,-4,13],[-8,-5,14],[-9,-7,14],[-10,-8,15]];
      spans.forEach(([back,front,y],i)=>{
        const z=(i+2)*side, part='wing'+suffix;
        for(let x=back;x<=front;x++){
          const c=x===front?'#527d98':x===back?'#dd95bd':(x-front+i)%4===0?'#b58bc0':'#e5a8cb';
          a.put(x,y,z,part,c);
          if(i&&spans[i-1][2]<y)a.put(x,y-1,z,part,c);
        }
      });
      for(const [x,y] of [[4,13],[3,14],[3,15],[2,15],[2,16],[1,16]])a.put(x,y,side*2,'horns',y<15?'#dcae68':'#ffe6a0');
      a.put(6,12,side*3,'detailEye',white);
      a.put(5,12,side*3,'detailEye',pupil);
      a.put(5,11,side*3,'detailEye',pupil);
      a.put(4,12,side*3,'detailEye',white);
      a.put(4,10,side*3,'detailCheek','#f2a68d');
      a.put(9,10,side*2,'detailNose','#477b74');
      a.put(8,9,side*2,'detailSmile','#648b78');
    }
    for(const [x,y] of [[-12,6],[-9,6],[-6,7],[-4,9],[-2,10],[0,10],[2,12]]) {
      a.put(x,y+1,0,'crest','#f2ad68');a.put(x-1,y+1,0,'crest','#e58b63');
    }
    a.put(-13,7,0,'crest','#f9c777');a.put(-14,7,0,'crest','#ed996b');
    return a.finish();
  }

  function kart() {
    const a = new Sculpture();
    a.box(-7,7,1,2,-4,4,'chassis','#459b9c');
    a.box(-6,7,3,3,-4,4,'chassis','#efb85e');
    a.box(4,7,4,4,-3,3,'hood','#f8c761');
    a.box(5,7,4,4,-1,0,'stripe','#f9f0ce');
    a.box(-8,-7,3,3,-4,4,'bumper','#dc8c63');
    a.box(7,8,2,2,-4,4,'bumper','#f8edc5');
    for (const side of [-1,1]) {
      a.box(-6,2,4,4,side*4,side*4,'rim','#62c3b8');
      a.put(7,3,side*3,'lamp','#fff0a0');
      for (const cx of [-5,5]) {
        const part=cx>0?'wheelFront':'wheelBack';
        for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
          if(Math.abs(dx)+Math.abs(dy)>3)continue;
          a.put(cx+dx,2+dy,side*5,part,'#444c51');
          const hub=Math.abs(dx)+Math.abs(dy)<=1;
          a.put(cx+dx,2+dy,side*6,part,hub?(dx===1?'#c47c42':'#ffd276'):'#3d5458');
        }
      }
    }
    a.box(-6,-5,4,5,-2,2,'seat','#b47459');
    return a.finish();
  }

  function explorer(seated) {
    const a = new Sculpture();
    const skin = '#dba077', sunSkin = '#e9b287', hair = '#744c42';
    const teal = '#479e99', denim = '#398680', band = '#ec8767';
    for (const s of [-1,1]) {
      const part = 'legBack'+sideName(s);
      const z = s*(seated?2:1);
      if (seated) {
        a.box(-1,1,2,2,Math.min(s,z),Math.max(s,z),part,denim);
        a.box(1,2,1,2,z,z,part,teal);
        a.box(1,3,0,0,z,z,part,'#42657a');
        a.put(3,0,z,part,'#f4dfbc');
      } else {
        const stride = s>0 ? 0 : -1;
        a.box(-1+stride,stride,1,2,z,z,part,denim);
        a.box(-1+stride,1+stride,0,0,z,z,part,'#42657a');
        a.put(1+stride,0,z,part,'#f4dfbc');
      }
    }
    a.box(-1,1,2,4,-1,1,'outfit',teal);
    a.box(-1,1,4,5,-1,1,'shirt','#f8d887');
    a.box(1,1,3,4,-1,1,'outfit',teal);
    a.put(1,4,-1,'outfit','#f7c675');
    a.put(1,4,1,'outfit','#f7c675');
    a.put(1,5,0,'scarf',band);
    a.put(2,4,0,'scarf','#f19c74');
    // Small ochre explorer pack and outside pocket.
    a.box(-2,-2,3,5,-1,1,'backpack','#bc804e');
    a.put(-3,3,0,'backpack','#e2ac65');
    for (const s of [-1,1]) {
      const arm = 'legFront'+sideName(s);
      a.put(0,5,s*2,arm,'#f7d78a');
      a.put(0,4,s*2,arm,'#f5d18b');
      a.put(seated?1:0,3,s*2,arm,skin);
      if (seated) a.put(1,4,s*2,arm,sunSkin);
    }
    a.box(-1,2,6,8,-2,2,'head',sunSkin);
    a.box(-2,-1,7,8,-2,2,'hair',hair);
    a.box(-1,1,8,8,-2,2,'hair',hair);
    for (const s of [-1,1]) {
      a.put(0,7,s*2,'hair',hair);
      a.put(-1,6,s*2,'hair','#82554a');
      a.put(2,7,s,'detailEye','#3b4141');
      a.put(2,6,s*2,'detailCheek','#edac85');
    }
    a.put(3,6,0,'head',skin);
    a.put(2,6,0,'detailSmile','#ac725d');
    // A broad straw sunhat with a coral grosgrain band.
    for (let x=-3;x<=3;x++) {
      const w = Math.abs(x)>=3 ? 2 : 3;
      a.box(x,x,9,9,-w,w,'hat','#e9bf72');
      if (x===3) a.box(x,x,9,9,-1,1,'hat','#f5d587');
    }
    a.box(-2,1,10,10,-2,2,'hatband',band);
    a.box(-2,1,11,11,-2,2,'hat','#edc47b');
    a.box(-1,1,12,12,-1,1,'hat','#f4d68a');
    a.put(0,10,3,'hatband','#79b998');
    return a.finish();
  }

  function balloon(){
    const a=new Sculpture();
    for(const [y,r] of [[10,1],[11,2],[12,3],[13,4],[14,4],[15,4],[16,3],[17,2],[18,1]]){
      for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(Math.abs(x)+Math.abs(z)<=r+1)
        a.put(x,y,z,'silk',(Math.abs(x+z)%4<2)?'#f49377':'#ffcf78');
    }
    a.box(-2,2,0,0,-2,2,'basket','#ad7956');
    for(const s of [-1,1]){a.box(-2,2,1,2,s*2,s*2,'basket','#dba761');a.box(s*2,s*2,1,2,-2,2,'basket','#e4b979');
      for(const z of [-2,2])a.box(s*2,s*2,3,10,z,z,'rope','#aa8067');}
    return a.finish();
  }
  const factories = {rex, trike, stego, brachio, anky, ptera, dragon, kart, balloon, kid: () => explorer(false), rider: () => explorer(true)};
  const cache = Object.create(null);
  function get(species) {
    const id = Object.hasOwn(factories,species) ? species : 'rex';
    if (!cache[id]) cache[id] = factories[id]();
    return cache[id];
  }
  return {names: Object.freeze(names), get};
})();
