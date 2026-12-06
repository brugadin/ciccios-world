/* The garden backdrop is embedded so the downloadable world also works offline. */
(() => {
  'use strict';

  const backdrop = new Image();
  backdrop.src = '{{GARDEN_SCENE}}';
  const plantSprites = new Map();
  const TAU = Math.PI * 2;

  function ellipse(c, x, y, rx, ry, fill, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  }

  function curve(c, coordinates, color, width) {
    c.beginPath();
    c.moveTo(coordinates[0], coordinates[1]);
    c.bezierCurveTo(...coordinates.slice(2));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.lineCap = 'round';
    c.stroke();
  }

  function ink(c, d, fill, stroke, weight = 1) {
    const path = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(path); }
  }

  function wash(c, x0, y0, x1, y1, ...colors) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }

  function leaf(c, x, y, angle, size, bright) {
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size);
    ink(c, 'M0 0 Q-16 -18 -8 -33 Q-4 -46 1 -50 Q8 -37 11 -24 Q14 -11 0 0 Z',
      wash(c, 0, 0, 0, -49, '#135b58', bright ? '#458d45' : '#28735d', bright ? '#bcce4e' : '#62ad71'), '#174f4d', 1);
    curve(c, [0,-1, 1,-18, -2,-33, 1,-47], '#a6c970', 1.2);
    curve(c, [0,-14, -4,-18, -6,-21, -8,-23], '#6fa364', .8);
    curve(c, [0,-22, 4,-24, 6,-27, 8,-29], '#91bc68', .8);
    c.restore();
  }

  const species = {
    hibiscus: ['#9e203e', '#e43c4b', '#ff9878'],
    orchid: ['#88295f', '#dc62ad', '#ffcae5'],
    hidden: ['#46307f', '#8e72e9', '#edccff'],
    plumeria: ['#d98a47', '#fff1be', '#fffef3'],
    ginger: ['#b62962', '#ed4f77', '#ffb08e'],
    paradise: ['#bf512d', '#ff882c', '#ffe184'],
    lotus: ['#a73670', '#eb83ad', '#ffe3d7'],
    giant: ['#ad3572', '#f282ab', '#fff2c4']
  };

  function petal(c, angle, length, width, colors, style = 'oval') {
    c.save(); c.rotate(angle); c.scale(width, length);
    const outline = {
      ruffle: 'M0 0 C-.43 -.14 -1 -.51 -.82 -.73 Q-.89 -.89 -.65 -.89 Q-.54 -1.06 -.32 -.96 Q-.05 -1.11 .13 -.98 Q.47 -1.06 .5 -.92 Q.85 -.93 .8 -.74 C1 -.48 .26 -.14 0 0Z',
      oval: 'M0 0 C-.4 -.13 -.96 -.48 -.86 -.76 C-.77 -1.08 -.17 -1.1 .26 -.97 C.98 -.78 .88 -.33 0 0Z',
      spear: 'M0 0 C-.45 -.13 -.86 -.55 -.57 -.77 Q-.22 -.98 0 -1.07 Q.1 -.9 .48 -.77 C.97 -.46 .43 -.12 0 0Z',
      twist: 'M0 0 C-.2 -.13 -.95 -.46 -.65 -.78 Q-.5 -1.08 .04 -1.02 Q.4 -.99 .59 -.76 C.75 -.41 .08 -.25 0 0Z'
    };
    ink(c, outline[style], wash(c,0,0,-.3,-1,...colors));
    ink(c, 'M0 -.05 Q-.31 -.45 -.37 -.8 Q-.13 -.58 .1 -.26Z', '#fff2d52c');
    ink(c, 'M0 -.04 Q.15 -.48 .42 -.65 Q.17 -.42 .07 -.15Z', '#7b294d25');
    c.restore();
  }

  function core(c, size = 1) {
    c.save(); c.scale(size,size);
    ellipse(c,0,0,9,7,'#db8735'); ellipse(c,0,-2,7.8,5.5,'#ffcb59');
    for (let i=0;i<8;i++) {
      const a=i*2.39;
      ellipse(c,Math.cos(a)*(2+i*.45),-2+Math.sin(a)*(2+i*.25),1.25,1,'#fff2a1');
    }
    c.restore();
  }

  function hibiscus(c, colors) {
    for (let i=0;i<5;i++) petal(c,i*TAU/5-.22,39,23,colors,'ruffle');
    ellipse(c,0,1,7.2,6,'#a62444');
    curve(c,[0,1, 6,-1, 10,-10, 19,-14],'#f6b14b',3.3);
    for(let i=0;i<7;i++) {
      const a=i*2.3;
      ellipse(c,17+Math.cos(a)*4, -14+Math.sin(a)*3,1.9,1.8,'#ffdf67');
    }
    [0,1,2].forEach(i=>ellipse(c,20+i*1.6,-17+i%2,1.9,1.8,'#ff7966'));
  }

  function orchid(c, colors) {
    petal(c,-.12,35,16,colors,'spear');
    petal(c,-2.36,26,12,colors,'spear'); petal(c,2.38,27,12,colors,'spear');
    petal(c,-1.23,39,24,colors); petal(c,1.24,39,24,colors);
    petal(c,Math.PI,21,15,[colors[0],colors[1],'#fff4ea'],'ruffle');
    ink(c,'M-9 5 Q-11 -6 -4 -6 Q0 -10 6 -6 Q11 -2 8 8 L3 15 Q-2 19 -6 11Z',wash(c,0,-6,0,15,'#fff2be','#f5bd5b','#c64a76'));
    for(let i=0;i<12;i++) {
      const a=i*2.4;
      ellipse(c,Math.sin(a)*(2+i*.42),5+Math.cos(a)*(1+i*.36),.8,.78,colors[0]);
    }
  }

  function paradise(c, colors) {
    c.save(); c.rotate(.28);
    for (let i=0;i<5;i++) {
      c.save(); c.translate(-15+i*5,3+i*.3);
      petal(c,-.24+i*.2,36+Math.sin(i)*6,6.6,colors,'spear'); c.restore();
    }
    ink(c,'M-18 8 Q-9 -4 1 -17 L2 -12 L13 -22 Q9 -13 8 -6 Q21 -14 30 -14 Q14 -5 5 5Z',wash(c,0,7,5,-18,'#394eaa','#927ddf','#bec6ff'));
    ink(c,'M-30 4 Q-14 -1 -3 1 Q15 3 39 -5 Q22 7 3 13 Q-15 17 -30 4Z',wash(c,-9,16,3,1,'#257662','#68a866','#fc8f5b'),'#236958',1.2);
    curve(c,[-26,4,-10,2,7,5,32,-3],'#f58968',2.2); c.restore();
  }

  function plumeria(c, colors) {
    for(let i=0;i<5;i++)petal(c,i*TAU/5+.28,31,16,colors,'twist');
    for(let i=0;i<5;i++)petal(c,i*TAU/5+.28,11,3.8,['#e2a53c','#ffcf54','#fff4ba'],'twist');
    ellipse(c,0,0,3.7,3,'#ea9d32');
  }

  function ginger(c,colors) {
    c.rotate(-.16);
    for(let i=0;i<10;i++) {
      const side=i%2 ? 1 : -1;
      const row=Math.floor(i/2);
      c.save(); c.translate(side*3,-23+row*9);
      petal(c,side*(.66+row*.07),14+row*2,8+row*.9,colors,'spear'); c.restore();
    }
    petal(c,.06,8,4,['#e77954','#ffce7e','#fff4ac']);
  }

  function lotus(c, colors, giant) {
    const scale=giant?1.52:1;
    c.scale(scale,scale);
    for(let i=0;i<9;i++)petal(c,i*TAU/9+.31,35+Math.sin(i*2)*4,12,colors,'spear');
    for(let i=0;i<7;i++)petal(c,i*TAU/7,26,11,[colors[0],colors[2],'#fff3d4'],'spear');
    core(c,1.1);
  }

  function plantSprite(kind, frame) {
    if(!species[kind])kind='hibiscus';
    const key=kind+'-'+frame;
    if(plantSprites.has(key))return plantSprites.get(key);
    const el=document.createElement('canvas');
    el.width=250; el.height=250;
    const c=el.getContext('2d');
    c.scale(1.7,1.7); c.translate(73,72);
    const colors=species[kind];
    const o=frame/8;
    if(kind==='giant') {
      for(const [angle, size] of [[-1.41,.63],[-.83,.56],[1.33,.68],[.79,.49]])leaf(c,0,20,angle,size,true);
      curve(c,[0,20, -3,15, -1,8, 0,0],'#457a48',4);
    } else if(kind==='lotus') {
      const w=35, y=23;
      c.save(); c.translate(0,y); c.scale(w/42,w/42);
      ink(c,'M-4 3 L29 -7 C16 -17 -34 -13 -40 -3 C-47 10 -16 17 10 14 Q32 11 39 2Z',wash(c,0,-14,0,16,'#a5cf78','#579e73','#387d72'),'#356e60',1);
      for(let j=0;j<5;j++) {
        const a=1+j*.82;
        curve(c,[-4,3,Math.cos(a)*10,Math.sin(a)*3,Math.cos(a)*28,Math.sin(a)*8,Math.cos(a)*36,Math.sin(a)*9],'#a0c582',.8);
      } c.restore();
    } else {
      const bend=kind==='paradise'?-10:6;
      const height=kind==='ginger'?47:43;
      ellipse(c,3,height+4,25,5.8,'#194f413c');
      curve(c,[3,height,bend+6,30,bend-5,16,0,0],'#17594b',5.3);
      curve(c,[2,height,bend+5,30,bend-5,16,0,0],'#9fb75b',1.55);
      leaf(c,3,height-1,-1.03,.69,true); leaf(c,4,height-6,.91,.72,false);
      leaf(c,2,height-10,-.5,.4,false);
    }
    if(o<1) {
      c.save(); c.globalAlpha=1-Math.max(0,o-.4)/.6;
      const k=kind==='giant'?1.62:1.35;
      c.scale(k,k);
      petal(c,-.18,22,11,[colors[0],colors[1],colors[2]],'spear');
      petal(c,.16,18,8,[colors[0],colors[1],colors[2]],'spear');
      curve(c,[-3,-4,-1,-10,2,-14,0,-18],colors[2],.9);
      ink(c,'M-10 -8 L-4 -4 L-2 -10 L2 -5 L8 -11 Q9 -2 2 2 Q-5 5 -10 -8Z','#378c5e');
      c.restore();
    }
    if(o>0) {
      c.save();
      c.globalAlpha=Math.min(1,o*2.7); c.scale(.18+o*.82,.42+o*.58); c.rotate((1-o)*.5);
      if(kind==='hibiscus')hibiscus(c,colors);
      else if(kind==='orchid'||kind==='hidden')orchid(c,colors);
      else if(kind==='paradise')paradise(c,colors);
      else if(kind==='ginger')ginger(c,colors);
      else if(kind==='plumeria')plumeria(c,colors);
      else lotus(c,colors,kind==='giant');
      c.restore();
    }
    plantSprites.set(key,el);
    return el;
  }

  function drawSymbol(c,x,y,shape,t,glow) {
    const radius=glow?10:8.6;
    c.save(); c.translate(x,y+Math.sin(t*2)*1.1);
    ellipse(c,0,.8,radius+2,radius+2,'#174746bd'); ellipse(c,0,0,radius,radius,'#fff3cc');
    if(shape==='circle')ellipse(c,0,0,4.4,4.4,'#ba5145');
    else if(shape==='diamond')ink(c,'M0 -5.7 L4.6 0 L0 5.7 L-4.6 0Z','#3c6b8c');
    else if(shape==='star')ink(c,'M0 -5.7 L1.7 -1.5 L5.8 -1.5 L2.6 1.1 L3.7 5.1 L0 2.8 L-3.7 5.1 L-2.6 1.1 L-5.8 -1.5 L-1.7 -1.5Z','#805196');
    c.restore();
  }

  function gleam(c,x,y,r,tint) {
    c.fillStyle=tint; c.beginPath(); c.moveTo(x,y-r);
    c.quadraticCurveTo(x+.1*r,y-.12*r,x+r*.73,y);
    c.quadraticCurveTo(x+.12*r,y+.10*r,x,y+r);
    c.quadraticCurveTo(x-.12*r,y+.10*r,x-r*.73,y);
    c.quadraticCurveTo(x-.1*r,y-.12*r,x,y-r);c.fill();
  }

  // Sample an illustrated mossy stepping stone, keeping its original paint texture.
  const stoneOutline = new Path2D('M390 505 L393 487 Q397 483 405 481 Q431 468 462 466 Q476 463 488 466 Q525 469 548 478 L560 482 L564 502 Q563 506 555 509 Q501 523 433 519 Q403 515 390 505Z');
  function mossStone(c,x,y,scale) {
    if(!backdrop.complete || !backdrop.naturalWidth)return;
    c.save(); c.translate(x,y); c.scale(scale,scale); c.translate(-475,-483);
    c.clip(stoneOutline); c.drawImage(backdrop,0,0,1000,620); c.restore();
  }

  const pillarOutline = new Path2D('M465 213 Q491 208 528 215 L526 227 L523 230 L525 237 L522 245 L525 251 Q512 255 503 253 L490 257 L479 252 L469 253 L468 246 L464 238 L466 230Z');
  function ledge(c) {
    if(backdrop.complete && backdrop.naturalWidth) {
      c.save(); c.clip(pillarOutline);
      // Stretch the painted rock face into a freestanding outcrop at the foot of the falls.
      c.drawImage(backdrop,392*1.08,494*670/620,171*1.08,22*670/620,460,212,72,48);
      c.fillStyle='#457f6922'; c.fillRect(460,212,72,48); c.restore();
      curve(c,[466,253,479,257,493,261,506,257],'#c4f4d0',1.7);
      curve(c,[516,255,523,254,530,253,531,251],'#e8ffdc',1.2);
    }
    mossStone(c,499,209,.57);
    c.save(); c.translate(504,219);
    for(let i=0;i<5;i++) {
      const x=-35+i*14, length=8+(Math.sin(i*12)+1)*8;
      curve(c,[x,0,x+1,6,x+4,length-2,x,length],'#558d68',1.25);
      leaf(c,x+1,5, i%2?1.9:-1.9,.115,false);
      leaf(c,x+2,9, i%2?-1.98:1.98,.089,true);
    }
    c.restore();
  }

  function ladybug(c,t,open) {
    const scale=Math.min(1,(open-.65)/.35);
    c.save(); c.translate(14+4*Math.sin(t*.58),-15+Math.cos(t*.9)*1.5);
    c.scale(scale,scale); c.rotate(-.8+.28*Math.sin(t*.58));
    const peek=Math.pow(Math.max(0,Math.sin(t*.9)),18);
    for(const side of [-1,1]) {
      for(let j=0;j<3;j++)curve(c,[2*side,-2+j*2,4*side,-3+j*2,5*side,-2+j*2,5.5*side,-1+j*2],'#33483e',.7);
    }
    ellipse(c,0,-3.3,2.4,2.5,'#33423b');
    ellipse(c,0,.7,3.8,4.4,'#532f32');
    for(const side of [-1,1]) {
      c.save(); c.rotate(side*(-.13-peek*.36));
      ellipse(c,side*1.6,.6,2.1,4.1,'#da5543');
      ellipse(c,side*2.7,.1,.75,.9,'#4d3533');
      ellipse(c,side*1.7,2.9,.59,.65,'#4d3533'); c.restore();
    }
    ellipse(c,-1.7,-1.7,.7,.8,'#ffb48c'); c.restore();
  }

  function drawPlant(c,plant,t) {
    const {x,y,kind,glow,symbol}=plant;
    const o=Math.max(0,Math.min(1,Number(plant.open)||0));
    if(kind==='plumeria'||kind==='ginger')mossStone(c,x,y+44,.36);
    c.save(); c.translate(x,y);
    if(glow) {
      const lum=c.createRadialGradient(0,0,1,0,0,47);
      lum.addColorStop(0,'#fff1a3b0'); lum.addColorStop(1,'#fff9a500');
      c.fillStyle=lum;c.fillRect(-47,-47,94,94);
      for(let i=0;i<3;i++) {
        const angle=i*TAU/3+t*.55;
        gleam(c,Math.cos(angle)*28,Math.sin(angle)*19-6,3+1.6*Math.sin(t*2+i),'#fffac3');
      }
    }
    const sway=Math.sin(t*1.45+x)*.027;
    c.rotate(sway);
    c.drawImage(plantSprite(kind,Math.round(o*8)),-73,-72,250/1.7,250/1.7);
    if((kind==='orchid'||kind==='hidden') && o>.65)ladybug(c,t,o);
    if(symbol)drawSymbol(c,22,23,symbol,t+.002*x,glow);
    c.restore();
  }

  function bee(c,t,landed) {
    const winglift=landed ? .12+.06*Math.sin(t*3) : (Math.sin(t*28)+1)/2;
    c.save(); c.translate(-2,-6); c.rotate(-.3+winglift*.3);
    ink(c,'M0 2 C-6 0 -20 -10 -18 -17 C-16 -26 -4 -20 -1 -11 Q4 -23 10 -20 Q19 -14 7 -4Z','#d4f7eddf','#357574',1.3);
    curve(c,[0,-2,-6,-10,-14,-13,-15,-17],'#8dbfc2',.85); c.restore();
    for(let n=0;n<3;n++)curve(c,[-8+n*6,7,-9+n*6,12,-7+n*6,14,-4+n*6,14],'#4b4032',1.7);
    ink(c,'M-17 1 L-24 0 L-17 5Z','#4a4435');
    c.save(); c.rotate(-.05);
    const body=new Path2D('M-19 0 C-17 -12 -1 -14 8 -7 Q18 -1 9 8 Q-2 16 -14 8 Q-19 5 -19 0Z');
    c.fillStyle=wash(c,0,-11,0,11,'#ffed95','#ffbd40','#d48033'); c.fill(body);
    c.save(); c.clip(body);
    ink(c,'M-14 -12 Q-20 1 -11 13 L-5 13 Q-14 3 -8 -12Z','#493b36');
    ink(c,'M-2 -13 Q-10 2 0 12 L5 11 Q-2 4 4 -12Z','#493b36'); c.restore();
    c.lineWidth=1.6; c.strokeStyle='#4b4a39'; c.stroke(body); c.restore();
    ellipse(c,11,-.5,8,8.5,'#5b4938'); ellipse(c,12,-1.4,7,7.7,'#ffca59');
    ellipse(c,15,-3,2.4,3.2,'#343c39'); ellipse(c,15.7,-4.2,.9,1.05,'#fff8df');
    ellipse(c,16.3,1.6,2.2,1.1,'#e98b59');
    curve(c,[11,-8,11,-12,9,-14,8,-15],'#554334',1.2);
    curve(c,[14,-8,15,-13,17,-14,18,-15],'#554334',1.3);
    ellipse(c,8,-15,1.4,1.4,'#554334'); ellipse(c,18,-15,1.45,1.45,'#554334');
  }

  function butterflyWing(c,left) {
    c.save(); c.scale(left?-1:1,1);
    ink(c,'M0 0 C3 -12 12 -23 22 -24 C28 -22 27 -12 24 -7 Q22 -1 17 3 Q25 7 19 14 Q14 19 10 16 Q4 14 0 4Z',wash(c,0,0,24,-14,'#322e66','#4274a6','#202f5b'),'#253851',1.1);
    ink(c,'M2 -1 C8 -10 15 -18 22 -20 Q24 -12 20 -7 L12 -2Z',wash(c,2,0,21,-20,'#78efde','#36c6d0','#398cc0'));
    ink(c,'M2 3 Q16 -1 19 3 Q13 7 8 7Z','#77dbdb');
    ink(c,'M3 5 Q12 10 17 8 Q15 16 11 13 Q5 11 3 5Z','#67becd');
    curve(c,[1,1,8,-6,17,-9,22,-16],'#3687a6',1);
    [[22,-19],[23,-14],[21,-8],[18,-3],[17,11]].forEach(([x,y])=>ellipse(c,x,y,1.15,1.55,'#fff0c9',.4));
    c.restore();
  }

  function butterfly(c,t,landed) {
    c.rotate(.31);
    const stretch=landed ? .85+.13*Math.sin(t*2) : .58+.42*(.5+.5*Math.sin(t*12));
    c.save();c.scale(stretch,1);butterflyWing(c,true);butterflyWing(c,false);c.restore();
    ellipse(c,0,4,2.15,9.3,'#313b4a'); ellipse(c,0,-2.4,3,5.6,'#48524d');
    ellipse(c,0,-7.6,3.4,3.2,'#45483f'); ellipse(c,-.8,-8,1,1,'#f8ce81');
    curve(c,[-.6,-9,-3,-14,-5,-16,-7,-15],'#353d3c',1.2);
    curve(c,[.6,-9,2,-14,3,-17,6,-18],'#353d3c',1.2);
  }

  function drawPlayer(c,p,t,index) {
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
    const butterflyRole=p.kind==='butterfly';
    const bob=p.landed?3:Math.sin(t*(butterflyRole?3.7:5.1)+index)*2;
    c.save();c.translate(p.x,p.y);
    ellipse(c,0,15,12,3.3,'#164c452c');
    if(p.pollen) {
      for(let i=0;i<7;i++) {
        const a=t*1.8+i*TAU/7;
        ellipse(c,Math.cos(a)*22,Math.sin(a)*8+6,2.3,2,'#fff4a1');
        ellipse(c,Math.cos(a)*22,Math.sin(a)*8+6,1.3,1.3,'#eaa44f');
      }
    }
    c.translate(0,bob-5);c.scale(p.facing===-1?-1:1,1);
    if(butterflyRole)butterfly(c,t,p.landed);else bee(c,t,p.landed);
    c.restore();
  }

  const panels = ['{{POOL_FLOOR}}','{{POOL_BANK}}','{{POOL_FRAME}}','{{ORCHID_GROVE}}'].map(src=>{
    const im=new Image(); im.src=src; return im;
  });
  let panorama=null;
  function paintedLandscape(c,view) {
    if(!panorama && [backdrop,...panels].every(im=>im.complete && im.naturalWidth)) {
      panorama=document.createElement('canvas'); panorama.width=2800; panorama.height=620;
      const paint=panorama.getContext('2d');
      paint.drawImage(backdrop,0,0,1000,620);
      const layer=document.createElement('canvas'); layer.width=1000; layer.height=620;
      const tile=layer.getContext('2d');
      function blendAt(x) {
        const fade=tile.createLinearGradient(0,0,100,0);
        fade.addColorStop(0,'transparent'); fade.addColorStop(1,'black');
        tile.globalCompositeOperation='destination-in';tile.fillStyle=fade;tile.fillRect(0,0,1000,620);
        tile.globalCompositeOperation='source-over';paint.drawImage(layer,x,0);
        tile.clearRect(0,0,1000,620);
      }
      tile.drawImage(panels[0],0,0,1000,620);
      tile.drawImage(panels[1],0,-10,1000,226);
      tile.drawImage(panels[2],0,0,1000,620);
      for(const [x,y,size] of [[225,286,.32],[270,277,.22],[748,248,.26],[785,242,.21],[846,478,.39],[895,474,.3]]) {
        tile.drawImage(plantSprite('lotus',8),x-73*size,y-72*size,147*size,147*size);
      }
      blendAt(900);
      tile.drawImage(panels[3],0,0,1000,620);
      blendAt(1800);
      // Smaller, open blossoms belong to the scenery. Playable buds glow in the clearing.
      const plant=(kind,x,y,size)=>{
        paint.drawImage(plantSprite(kind,8),x-73*size,y-72*size,147*size,147*size);
      };
      for(const [x,y,kind,size] of [
        [1914,220,'plumeria',.52],[1937,226,'ginger',.45],[1980,209,'paradise',.55],
        [2013,212,'orchid',.33],[2114,188,'hibiscus',.37],[2210,191,'plumeria',.36],
        [2270,178,'orchid',.32],[2330,153,'plumeria',.28],[2498,172,'hidden',.38],
        [2530,160,'orchid',.38],[2568,172,'plumeria',.35],[2688,186,'ginger',.53],
        [2734,204,'paradise',.72],[2020,560,'ginger',.89],[2052,574,'hibiscus',.91],
        [2078,582,'plumeria',.73],[2455,605,'ginger',.87],[2484,589,'paradise',1.12],
        [2524,592,'orchid',.89],[2721,529,'hidden',1.13],[2751,550,'plumeria',.84]
      ])plant(kind,x,y,size);
      // A low border of leaves frames the far garden without hiding either landing.
      for(let j=0;j<24;j++) {
        const x=1840+j*42, y=620+7*Math.sin(j*1.6);
        leaf(paint,x,y,-.92+.25*Math.sin(j),.65+(j%4)*.17,true);
        leaf(paint,x+9,y,.78,.62+(j%3)*.17,false);
      }
    }
    if(panorama)c.drawImage(panorama,view.origin,0,view.width,620,view.origin,0,view.width,620);
    else if(backdrop.complete && backdrop.naturalWidth)c.drawImage(backdrop,0,0,1000,620);
  }

  function background(c,t,view) {
    paintedLandscape(c,view);
    const right=view.origin+view.width;
    if(view.origin<1000)window.GardenWater(c,0,t,view.seat===null?2:0);
    if(right>996 && view.origin<1850) {
      c.save(); c.translate(900,0); c.beginPath(); c.rect(96,0,854,620); c.clip();
      window.GardenWater(c,1,t+.61,view.seat===null?2:0);
      for(let j=0;j<20;j++) {
        const age=(t*(.53+(j%4)*.06)+j*.618)%1;
        const x=607+(j%8-3.5)*5.6-age*14, y=12+age*164;
        c.globalAlpha=.13*Math.sin(age*Math.PI);curve(c,[x,y,x-1,y+4,x-2,y+9,x-3,y+15],'#f4fff5',2);
      }
      c.restore();
    }
    c.save();
    for(let i=0;i<14;i++) {
      const progress=(t*.46+i*.183)%1;
      const x=523+Math.sin(i*35.2)*12, y=119+progress*115;
      c.globalAlpha=Math.sin(progress*Math.PI)*.17;
      curve(c,[x,y, x-.5,y+2, x-.7,y+6, x-.6,y+11],'#ffffe6',1.3);
    }
    for(let i=0;i<19;i++) {
      const n=(t*.037+i*.113)%1;
      const x=(i*261+Math.sin(n*5+i)*9)%940+27+Math.floor(view.origin/900)*900;
      const y=610-((i*121+n*51)%580);
      const alpha=.13+.33*Math.max(0,Math.sin(t*.85+i));
      c.globalAlpha=alpha; ellipse(c,x,y,1.6,1.4,'#fff3aa');
    }
    c.restore();
  }

  function draw(c,state,t,view) {
    background(c,t,view);
    const visible=x=>x+80>=view.origin && x-80<=view.origin+view.width;
    if(visible(515))ledge(c);
    const landing=Math.min(1,Math.max(0,state.giantPulse || 0));
    const bounce=landing*Math.sin((1-landing)*Math.PI*2)*4;
    if(visible(515))drawPlant(c,{x:515,y:190+bounce,kind:'giant',open:state.giant||0},t);
    if(landing>0 || state.together) {
      c.save(); c.globalAlpha=state.together ? .63 : .9*landing;
      for(let i=0;i<8;i++) {
        const angle=i*TAU/8+t*.34, spread=45+8*(1-landing);
        gleam(c,515+Math.cos(angle)*spread,191+Math.sin(angle)*29,2.5+Math.sin(t*3+i),'#fff4ad');
      }
      c.restore();
    }
    for(const f of state.flowers || [])if(f && visible(f.x) && f.kind!=='giant' && f.visible!==false)drawPlant(c,f,t);
    for(const p of state.particles || []) {
      if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
      c.save();c.globalAlpha=Math.max(0,Math.min(1,p.life ?? 1));
      if(p.type==='pollen')ellipse(c,p.x,p.y,2.1,2,'#ffe074');
      else gleam(c,p.x,p.y,p.type==='trail'?3:4,p.type==='trail'?'#d8fbf2':'#fff4bb');
      c.restore();
    }
    (state.players||[]).forEach((p,i)=>{if(visible(p.x))drawPlayer(c,p,t,i);});
    if(state.started) {
      for(const dir of [-1,1]) {
        if(dir<0 ? view.origin<12 : view.origin+view.width>2788)continue;
        const x=view.origin+(dir<0 ? 27 : view.width-27);
        c.save(); c.translate(x,310); c.scale(dir,1);
        ellipse(c,0,0,19,21,'#17483be0');curve(c,[-4,-8,0,-5,4,-2,7,0],'#fff4c9',3);
        curve(c,[7,0,4,3,0,6,-4,9],'#fff4c9',3);c.restore();
      }
    }
    if(view.seat!==null) {
      c.save();c.translate(view.origin+30,35);
      ellipse(c,0,0,21,21,'#153f39e5');
      c.scale(.72,.72); if(view.seat)butterfly(c,0,true);else bee(c,0,true);c.restore();
    }
  }

  function nursery(c,t,players,controllers) {
    c.save();c.translate(-1800,0);background(c,t,{origin:1800,width:1000,seat:null});c.restore();
    window.Nursery.draw(c,t,players,controllers,{plant:drawPlant,player:drawPlayer});
  }
  window.FlowerArt={draw,nursery};
})();
