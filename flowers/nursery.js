/* Care states are independent for each bed and advance only during active play. */
(() => {
  const key='ciccio.flower.nursery.v1';
  const tools=['litter','seed','water','sun'];
  const kinds=['hibiscus','orchid','paradise'];
  // Total growth across the three beds. A busy gardener can always catch up:
  // while all the roots are blocked, the next gust cannot get any closer.
  const gustMarks=[.48,1.38,2.28];
  const beds=kinds.map((kind,i)=>({kind,x:228+273*i,y:[344,385,340][i],stage:0,planted:false,rubbish:i===2?2:1,wet:false,light:false}));
  let stored;
  try {stored=JSON.parse(localStorage.getItem(key));}catch{}
  if(Array.isArray(stored)&&stored.length===beds.length)beds.forEach((b,i)=>{
    const v=stored[i];
    if(!v || !Number.isFinite(v.stage))return;
    b.stage=Math.min(1,Math.max(0,v.stage));b.planted=v.planted===true;b.wet=v.wet===true;b.light=v.light===true;
    b.rubbish=Number.isInteger(v.rubbish)?Math.max(0,Math.min(2+gustMarks.length,v.rubbish)):1;
  });
  const selected=[0,0], pending=[null,null];
  let saveTime=0,dirty=false, feedback=0;
  function save() {
    if(!dirty)return;
    try{localStorage.setItem(key,JSON.stringify(beds));}catch{}
    dirty=false;
  }
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
  const complete=()=>beds.every(b=>b.stage===1 && !b.rubbish);
  const totalGrowth=()=>beds.reduce((sum,b)=>sum+b.stage,0);
  function need(b){
    if(b.rubbish)return 'litter';
    if(b.stage===1)return 'bouquet';
    if(!b.planted)return 'seed';
    if(!b.wet)return 'water';
    if(!b.light)return 'sun';
    return 'grow';
  }
  function nearest(p,list=beds){return list.reduce((a,b)=>Math.hypot(p.x-b.x,p.y-b.y)<Math.hypot(p.x-a.x,p.y-a.y)?b:a);}
  function hint(p){
    if(complete())return 'bouquet';
    return need(nearest(p,beds.filter(b=>b.stage<1 || b.rubbish)));
  }
  function use(p,i,signal,bed=nearest(p)){
    if(Math.hypot(p.x-bed.x,p.y-bed.y)>85)return;
    const required=need(bed),tool=tools[selected[i]];
    if(tool!==required){signal(required==='bouquet'?hint(p):required,false);return;}
    if(tool==='litter')bed.rubbish--;
    if(tool==='seed')bed.planted=true;
    if(tool==='water')bed.wet=true;
    if(tool==='sun')bed.light=true;
    dirty=true;save();
    const next=need(bed);
    signal(next==='bouquet'?hint(p):next,true);
  }
  function tick(dt,players,signal){
    feedback=Math.max(0,feedback-dt);
    pending.forEach((bed,i)=>{
      if(!bed)return;
      if(players[i].target!==bed){pending[i]=null;return;}
      if(Math.hypot(players[i].x-bed.x,players[i].y-bed.y)<16){
        pending[i]=null;players[i].target=null;use(players[i],i,signal,bed);
      }
    });
    const before=totalGrowth();
    let opened=false;
    beds.forEach((b,i)=>{
      if(need(b)!=='grow')return;
      b.stage=Math.min(1,b.stage+dt/(15+i*3));dirty=true;
      if(b.stage===1)opened=true;
    });
    const after=totalGrowth();
    const gust=gustMarks.findIndex(mark=>before<mark && after>=mark);
    if(gust>=0){
      for(const [i,b] of beds.entries()){
        b.rubbish++;
        if(!b.planted || b.stage===1)continue;
        if(gust===1 || (gust===2 && i===2))b.wet=false;
        if(gust===2 || (gust===0 && i!==0))b.light=false;
      }
      feedback=2;save();signal('gust',false);
    }else if(opened){save();signal(complete()?'bouquet':'grow',true);}
    saveTime+=dt;if(saveTime>1){saveTime=0;save();}
  }
  const toolX=i=>365+90*i;
  function tap(x,y,p,i){
    if(!window.GardenPhone.matches && y>=523 && y<=606){
      const index=Math.round((x-365)/90);
      if(index>=0 && index<4 && Math.abs(x-toolX(index))<=39){
        selected[i]=index;pending[i]=null;return;
      }
    }
    const bed=nearest({x,y});
    if(Math.abs(x-bed.x)<104 && y>=bed.y-132 && y<=bed.y+67){pending[i]=bed;p.target=bed;}
    else{pending[i]=null;p.target={x,y};}
  }
  const quietMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const paths=new Map();
  function shape(c,d,fill,edge,width=1) {
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const path=paths.get(d);
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path);}
  }
  function oval(c,x,y,rx,ry,color,angle=0) {
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
  }
  function wash(c,y1,y2,top,bottom) {
    const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
  }
  function limb(c,x0,y0,mx,my,x1,y1,color,width) {
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';
    c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(mx,my,x1,y1);c.stroke();
  }
  // Flower heads are cut from the same watercolor as the waterfall clearing.
  // Source-space anchors are the throats, so a curved stem meets each bloom naturally.
  const shapes={
    hibiscus:{crop:[111,504,157,160],anchor:[181,590],mask:'M182 585 Q161 579 151 558 Q144 539 153 526 Q157 513 169 506 Q180 512 187 516 Q195 520 199 528 Q210 519 223 524 Q238 520 244 533 Q246 540 252 540 Q262 543 261 554 Q265 566 254 575 Q251 581 238 586 Q257 591 263 606 Q271 616 265 634 Q260 644 254 645 Q243 633 232 633 Q227 631 223 624 Q224 644 211 654 Q205 663 197 660 Q186 666 180 657 Q167 656 162 649 Q154 642 157 625 L162 612 Q145 620 133 616 L122 613 Q113 616 113 604 Q110 593 118 583 Q116 572 126 565 Q130 555 145 554 Q158 555 170 566 Z'},
    orchid:{crop:[28,5,120,105],anchor:[94,68],mask:'M30 59 Q31 47 43 41 Q51 31 65 34 Q60 24 65 14 Q69 5 78 6 Q89 8 96 24 L102 29 Q113 22 124 25 Q138 27 144 37 Q149 48 144 61 Q141 68 135 75 Q142 87 134 99 Q121 100 109 88 Q101 99 92 94 Q83 93 83 83 Q72 100 55 108 Q51 97 55 88 Q42 90 38 81 Q28 75 30 59Z'},
    hidden:{crop:[167,1,93,91],anchor:[214,48],mask:'M170 24 Q176 11 189 14 L201 19 Q202 5 212 3 Q224 -2 229 9 L230 22 Q243 17 251 27 Q261 37 256 49 Q255 60 246 65 L236 65 Q247 79 242 87 Q230 83 220 69 Q213 73 207 65 Q198 75 179 78 Q180 68 190 58 Q178 60 172 49 Q165 38 175 32Z'},
    paradise:{crop:[882,344,187,115],anchor:[1008,431],mask:'M887 429 Q917 411 969 419 L932 397 L951 405 L918 383 Q948 395 976 412 L939 371 Q961 386 986 411 L973 346 Q986 365 995 391 L998 379 L1001 403 L1017 352 Q1021 378 1012 407 L1027 387 L1033 379 L1025 405 L1065 380 Q1056 403 1020 422 Q1011 431 1016 449 L1015 457 Q1006 445 991 441 Q958 438 941 432 Q918 424 887 429Z'},
    plumeria:{crop:[995,43,73,71],anchor:[1031,80],mask:'M1030 76 Q1011 65 1018 49 Q1026 39 1036 47 Q1041 54 1036 67 Q1045 51 1057 54 Q1069 57 1064 70 Q1060 77 1046 80 Q1062 81 1062 93 Q1063 104 1051 101 Q1040 100 1034 88 Q1040 102 1028 110 Q1017 117 1015 105 Q1014 95 1022 88 Q1009 95 1000 87 Q991 78 999 72 Q1012 64 1030 76Z'}
  };
  const blossoms=new Map();
  function paintBlossom(c,painting,kind,x,y,width,tilt=0,mirror=1) {
    const info=shapes[kind];
    if(!info || !painting?.naturalWidth)return false;
    if(!blossoms.has(kind)){
      const [px,py,w,h]=info.crop;
      const image=document.createElement('canvas');image.width=w;image.height=h;
      const layer=image.getContext('2d');layer.translate(-px,-py);layer.clip(new Path2D(info.mask));
      layer.drawImage(painting,0,0,1080,670);blossoms.set(kind,image);
    }
    const [px,py,w]=info.crop,[ax,ay]=info.anchor;
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(mirror*width/w,width/w);
    c.drawImage(blossoms.get(kind),px-ax,py-ay);c.restore();
    return true;
  }
  function leaf(c,x,y,angle,length,broad=false) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(length/60,length/60);
    if(broad)c.scale(1.44,1);
    shape(c,'M0 0 C-9 -5 -18 -27 -13 -40 Q-8 -52 -2 -63 Q0 -53 6 -46 L6 -41 L9 -42 Q16 -22 3 -3Z',
      wash(c,-60,0,'#83ba48','#236044'),'#326549',1.4);
    shape(c,'M-2 -60 Q3 -38 0 -2 Q-6 -23 -2 -60Z','#bbcc6080');
    shape(c,'M1 -14 L8 -26 M1 -24 L8 -37 M-2 -15 L-10 -25 M-2 -26 L-10 -35',null,'#b3c05b8c',1);
    c.restore();
  }
  function bedSurface(c,b,t) {
    // Broad transparent washes pick up the brushwork of the painted planter.
    const wet=b.wet, s=c.createRadialGradient(0,0,2,0,0,79);
    s.addColorStop(0,wet?'#175f5275':'#6d332d2b');s.addColorStop(.7,wet?'#263c4b50':'#7f482027');s.addColorStop(1,'#563c3200');
    c.save();c.scale(1,.31);oval(c,0,8,79,79,s);c.restore();
    if(wet) {
      for(let j=0;j<5;j++){
        const x=-51+j*24, y=8+Math.sin(j*4)*6;
        limb(c,x,y,x+4,y-2,x+10+Math.sin(t+j)*2,y-1,'#b7dfbc91',1.5);
      }
    }else{
      shape(c,'M-62 7 L-50 9 -44 6 -36 7 M-51 9 L-53 14 M17 -7 L26 -4 33 -6 M26 -4 L23 1 M29 17 L40 14 51 16',null,'#7b543a95',1.5);
    }
  }
  function rubbish(c,x,y,i,tilt,scale=1) {
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);
    if(i%3===0) {
      shape(c,'M-5 -14 L5 -14 5 -10 Q10 -7 10 -3 L9 14 Q4 18 -6 15 Q-10 14 -9 8 L-9 -3 Q-8 -8 -4 -10Z',
        wash(c,-16,17,'#d7f4df','#589b98'),'#315f60',1.5);
      shape(c,'M-9 -1 Q-1 -3 9 0 L9 7 Q2 5 -9 7Z','#e7a35a','#ab7146',.8);
      shape(c,'M-5 -17 L5 -17 5 -13 -5 -13Z','#cd6552','#81483e',1);
      limb(c,-5,-5,-6,0,-5,2,'#fbfff4',2);
    }else if(i%3===1){
      shape(c,'M-16 -8 L-9 -5 -3 -12 7 -8 16 -11 13 -4 17 4 9 9 0 7 -9 11 -14 5 -11 0Z',
        wash(c,-12,11,'#edd3bd','#bd75a2'),'#84516b',1.4);
      shape(c,'M-8 -4 L4 -3 9 4 -1 4Z','#866395');
      shape(c,'M-12 5 L-7 0 M10 -6 L5 -3',null,'#fff0c8',1.4);
    }else{
      shape(c,'M-11 -9 Q0 -16 11 -9 L9 11 Q2 16 -9 12Z',wash(c,-11,15,'#e1bd6e','#ab6850'),'#795849',1.4);
      oval(c,0,-9,10,3.8,'#e8d8a6');oval(c,1,-9,4,2,'#796f60');
      shape(c,'M-10 -1 Q1 3 10 -1 L9 6 Q0 8 -9 5Z','#679099');
    }
    c.restore();
  }
  const pile=[[-42,12,-.72],[39,12,.25],[-68,-4,-1.05],[62,-7,-.41],[3,15,.88]];
  function renderPile(c,b,arrival){
    for(let i=0;i<Math.min(pile.length,b.rubbish);i++){
      const [x,y,angle]=pile[i];
      oval(c,x+3,y+7,15,4,'#352e4159');
      // Only the newest piece rides the gust. Older litter stays where it landed.
      const drift=i===b.rubbish-1 ? 1-arrival : 0;
      rubbish(c,x-85*drift,y-3-50*drift-14*Math.sin(Math.PI*drift),i,angle-2*drift);
    }
  }
  function groundShadow(c,x,y,width,strength=.26){
    const g=c.createRadialGradient(0,0,1,0,0,width);g.addColorStop(0,'rgba(39,44,55,'+strength+')');g.addColorStop(1,'rgba(39,44,55,0)');
    c.save();c.translate(x,y);c.scale(1,.23);oval(c,0,0,width,width,g);c.restore();
  }
  function stem(c,x,y,dx,height){
    limb(c,x,y,x+dx*.2-5,y-height*.62,x+dx,y-height,'#2c6548',4.7);
    limb(c,x-.7,y-1,x+dx*.2-6,y-height*.62,x+dx-.5,y-height,'#a4b958',1.45);
  }
  function bloom(c,art,kind,x,y,width,tilt,mirror,t){
    if(paintBlossom(c,art.flowerPainting,kind,x,y,width,tilt,mirror))return;
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(mirror*width/86,width/86);
    art.plant(c,{x:0,y:0,kind,open:1},t);c.restore();
  }
  function plantClump(c,b,i,art,t){
    const growth=b.stage, size=.26+.74*growth, sway=Math.sin(t*1.14+i*1.8);
    const open=Math.min(1,Math.max(0,(growth-.60)/.40));
    groundShadow(c,12,8,55*size);
    c.save();c.translate(0,4);c.scale(size,size);
    const h=[85,99,111][i], off=[-4,9,-7][i], bloomWidth=[90,88,108][i];
    for(let n=0;n<6;n++){
      const side=n%2?-1:1, reach=27+((n*17+i*7)%29), height=18+(n%3)*10;
      stem(c,0,1,side*reach*.33,height*.44);
      leaf(c,side*reach*.25,-height*.40,side*(.70+.14*n)+sway*.03,reach,i===1);
    }
    // A species-specific spray opens progressively on the same rooted stems.
    for(let n=0;n<3;n++){
      const side=n===0?-1:n===1?1:0;
      const dx=off+side*(i===1?41:35)+sway*(2+n);
      const height=h*(n===2?1:n===0?.71:.55);
      stem(c,side*3,0,dx,height);
      leaf(c,dx*.32,-height*.44,(side||1)*.86,32+i*3);
      if(i===2)leaf(c,dx*.24+4,-height*.22,-.48,52);
      const reveal=Math.min(1,Math.max(0,open*(n===2?1.7:2)-(n===2?0:n===0?.42:.78)));
      const width=bloomWidth*(n===2?1:n===0?.66:.51);
      if(reveal<.95){
        c.save();c.translate(dx,-height);c.rotate(side*.38);
        shape(c,'M0 5 Q-16 -5 -5 -22 Q-2 -27 1 -31 Q13 -16 8 -4Z',
          wash(c,-30,4,['#ef8b79','#ce96d8','#ffac49'][i],'#6c935b'),'#58794f',1.3);
        shape(c,'M0 6 Q-9 2 -9 -7 L-3 -3 0 -12 3 -5 9 -9 Q7 0 0 6Z','#5a9757');
        c.restore();
      }
      if(reveal>0){
        c.save();c.globalAlpha=Math.min(1,reveal*3);
        bloom(c,art,b.kind,dx,-height,width*(.18+.82*reveal),side*.16+sway*.025,side<0?-1:1,t);
        c.restore();
      }
    }
    c.restore();
  }
  function shadeLeaf(c,g,t) {
    c.save();c.globalAlpha=.35*(1-g);
    oval(c,0,2,44,10,'#233c44',-.1);c.restore();
    // Opening the canopy folds its shade back toward the edge of the bed.
    c.save();c.translate(-28,-20);c.rotate(-.30+g*1.18);c.globalAlpha=1-g;
    limb(c,-12,25,-36,-13,-23,-58,'#376449',3.3);
    leaf(c,-24,-53,1.52+Math.sin(t*1.15)*.025,85,true);c.restore();
  }
  function glyph(c,key){
    c.lineJoin='round';c.lineCap='round';
    const edge='#375144';
    switch(key){
      case 'litter':
        shape(c,'M-12 -5 Q-10 -25 0 -24 Q11 -24 13 -5',null,'#563d31',4);
        shape(c,'M-12 -5 Q-10 -24 0 -23 Q10 -23 12 -5',null,'#e7c780',2.4);
        shape(c,'M-18 -9 Q-2 -12 18 -9 L13 13 Q0 20 -13 13Z',wash(c,-9,17,'#eab65b','#b8783e'),'#704a35',1.7);
        shape(c,'M-16 -7 Q0 -10 17 -7 L16 -3 Q-1 -5 -16 -3Z','#f1cd83');
        shape(c,'M-10 0 L-8 12 M-3 -1 L-3 14 M5 -1 L4 14 M12 0 L9 11 M-13 3 Q0 6 14 2 M-12 9 Q0 12 12 8',null,'#996136',1.4);break;
      case 'seed':
        shape(c,'M0 13 Q-1 0 7 -10',null,'#41774a',3.2);
        shape(c,'M2 -1 Q-14 -1 -16 -15 Q-2 -17 2 -1Z',wash(c,-16,-1,'#c7de79','#619649'),edge,1.5);
        shape(c,'M3 -3 Q3 -20 18 -20 Q19 -7 3 -3Z',wash(c,-20,-2,'#deeb9b','#74ad58'),edge,1.5);
        shape(c,'M-10 12 Q-8 4 1 4 Q10 4 13 13 Q5 20 -5 17Z',wash(c,4,18,'#d9aa6c','#9e7148'),'#654c3b',1.5);break;
      case 'water':
        shape(c,'M1 -22 C-2 -13 -14 -3 -14 5 C-14 23 14 23 14 5 C14 -3 5 -11 1 -22Z',
          wash(c,-20,17,'#c8f2f0','#4ea9bf'),'#33677a',1.7);
        shape(c,'M-3 -8 Q-12 2 -8 8',null,'#edffff',2.8);break;
      case 'sun':
        for(let j=0;j<8;j++){const a=j*Math.PI/4;limb(c,Math.cos(a)*15,Math.sin(a)*15,Math.cos(a)*17,Math.sin(a)*17,Math.cos(a)*20,Math.sin(a)*20,'#f8c763',2.8);}
        oval(c,0,0,12,12,'#ba8542');oval(c,0,-1,10.8,10.8,wash(c,-12,10,'#fff0a1','#f2ac4f'));break;
      case 'grow':
        leaf(c,0,16,-.52,31);leaf(c,0,10,.61,34);break;
    }
  }
  const glyphs=new Map();
  function drawGlyph(c,key,x,y,size) {
    if(!glyphs.has(key)){
      const icon=document.createElement('canvas');icon.width=104;icon.height=104;
      const pen=icon.getContext('2d');pen.translate(52,52);pen.scale(2,2);
      glyph(pen,key);glyphs.set(key,icon);
    }
    c.drawImage(glyphs.get(key),x-size/2,y-size/2,size,size);
  }
  function marker(c,b){
    const task=need(b);
    if(task==='bouquet')return;
    c.save();c.translate(-76,-50);c.rotate(-.073);
    shape(c,'M-3 8 L4 8 3 49 0 54 -3 48Z','#aa8150','#604c35',1.3);
    shape(c,'M-19 -14 Q-18 -22 -9 -23 L11 -22 Q21 -20 22 -11 L22 9 Q21 18 12 20 L-11 20 Q-20 19 -21 10Z',
      wash(c,-22,20,'#fff1c5','#d5ba82'),'#72583b',2.5);
    drawGlyph(c,task,0,-1,40);
    if(b.planted){
      shape(c,'M-13 15 L14 15',null,'#967c54',3);
      limb(c,-13,15,-13+13*b.stage,15,-13+27*b.stage,15,'#36784f',3);
    }
    c.restore();
  }
  function tray(c,roles){
    c.save();c.translate(500,565);
    shape(c,'M-186 -26 Q-193 -24 -189 -7 L-182 24 Q-181 32 -163 33 Q-3 41 166 32 Q181 31 184 21 L191 -13 Q194 -25 180 -26Z',
      wash(c,-25,40,'#546a50','#584638'),'#52493a',2);
    shape(c,'M-185 -30 Q-2 -38 184 -28 Q193 -26 187 -16 L179 19 Q178 26 167 26 Q-4 34 -170 25 Q-178 24 -180 17 L-189 -18 Q-191 -27 -185 -30Z',
      wash(c,-32,30,'#c7a46d','#92704b'),'#624e3b',2);
    shape(c,'M-176 -24 Q-12 -30 172 -24 M-171 18 Q2 25 168 19',null,'#ecd39c',1.7);
    for(let i=0;i<4;i++){
      const x=toolX(i)-500;
      oval(c,x,4,32,31,'#69573f');
      oval(c,x,-1,31,31,'#e9c88d');
      oval(c,x,-2,28,28,wash(c,-31,27,'#265b4e','#153e37'));
      selected.forEach((s,seat)=>{
        if(s!==i||!roles[seat])return;
        c.strokeStyle=seat?'#a1ebff':'#ffe07d';c.lineWidth=3.3;
        c.beginPath();c.arc(x,-2,30+seat*3.5,0,Math.PI*2);c.stroke();
        const mark=seat?9:-9;oval(c,x+mark,26+seat*2,4,4,c.strokeStyle);
      });
      drawGlyph(c,tools[i],x,-1,52);
    }
    c.restore();
  }
  const transitions=beds.map(()=>({previous:null,when:0,event:'',removed:0}));
  function cues(b,i,t){
    const fx=transitions[i], prev=fx.previous;
    if(prev){
      let event='';
      if(b.rubbish<prev.rubbish){event='litter';fx.removed=b.rubbish;}
      else if(b.rubbish>prev.rubbish)event='gust';
      else if(b.planted&&!prev.planted)event='seed';
      else if(b.wet&&!prev.wet)event='water';
      else if(b.light&&!prev.light)event='sun';
      if(event){fx.event=event;fx.when=t;}
    }
    if(!prev || prev.rubbish!==b.rubbish || prev.planted!==b.planted || prev.wet!==b.wet || prev.light!==b.light)
      fx.previous={rubbish:b.rubbish,planted:b.planted,wet:b.wet,light:b.light};
    return fx;
  }
  function actionEffect(c,fx,t){
    const age=t-fx.when;
    if(!fx.event || age<0 || age>1.0)return;
    const u=age, fade=1-u;
    c.save();c.globalAlpha=fade;
    if(fx.event==='litter'){
      const [x,y,a]=pile[Math.min(fx.removed,4)];
      rubbish(c,x+u*24,y-6-Math.sin(u*Math.PI/2)*58,fx.removed,a+u,1-u*.48);
    }else if(fx.event==='seed'){
      for(let j=0;j<5;j++)oval(c,Math.cos(j*2.4)*u*24,7-Math.sin(u*Math.PI)*12-3*Math.sin(j),2.2,1.4,'#a8804e');
    }else if(fx.event==='water'){
      for(let j=0;j<9;j++){
        const a=(u*1.6+j/9)%1;
        oval(c,25-j*5-a*9,-70+72*a,2.1,4.2,'#9de9ee',-.18);
      }
    }else if(fx.event==='sun'){shadeLeaf(c,u,t);}
    c.restore();
  }
  function spark(c,x,y,size,alpha){
    c.save();c.globalAlpha=alpha;c.translate(x,y);c.scale(size,size);
    shape(c,'M0 -1 Q.1 -.13 .65 0 Q.1 .13 0 1 Q-.1 .13 -.65 0 Q-.1 -.13 0 -1Z','#fff2bc');
    c.restore();
  }
  // Root each bonus spray at the painted pergola and let blooms cascade along it.
  const garland=[
    [415,171,'plumeria',22],[430,186,'hidden',21],[442,198,'hidden',16],
    [504,170,'plumeria',18],[520,175,'hibiscus',27],[535,189,'hibiscus',21],
    [688,174,'plumeria',22],[703,187,'orchid',26],[713,201,'orchid',18],
    [829,172,'plumeria',18],[843,183,'hidden',22],[855,195,'hidden',17],
    [925,166,'plumeria',18],[940,179,'hibiscus',22]
  ];
  let festivalAt=null;
  function festival(c,art,t,now){
    const age=now-festivalAt;
    garland.forEach(([x,y,kind,width],j)=>{
      const reveal=quietMotion?.matches?1:Math.max(0,Math.min(1,(age-(j%5)*.24)*2));
      if(reveal<=0)return;
      const tilt=.1*Math.sin(t*.7+j);
      if(j%3!==0)limb(c,x-13,y-14,x-9,y-7,x,y,'#456e41',2);
      bloom(c,art,kind,x,y,width*reveal,tilt,j%3===0?-1:1,t);
    });
    if(quietMotion?.matches)return;
    for(let i=0;i<21;i++){
      const drift=(t*(13+i%6)+i*36)%380;
      const x=27+(i*141)%935+Math.sin(drift*.04+i)*16;
      const y=85+drift+13*Math.sin(t*.42+i);
      const alpha=.72*Math.sin(drift/380*Math.PI);
      c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(Math.sin(drift*.04)+i);
      oval(c,0,0,3.8,1.8+1.1*Math.sin(i+t),['#ffd279','#eeb2bb','#f9e3be'][i%3]);c.restore();
    }
  }
  // An epiphytic orchid hangs in front of the terrace. Its small travel relative
  // to the fixed stone beds gives the flight direction a near-field depth cue.
  function foregroundSpray(c,art,t,players) {
    if(!art.flowerPainting?.naturalWidth)return;
    const center=(players[0].x+players[1].x)*.5;
    const shift=quietMotion?.matches?0:(500-center)*.018;
    c.save();c.translate(997+shift,5);c.rotate(-.05+Math.sin(t*.58)*.016);
    limb(c,14,-8,-16,11,-20,38,'#3f5843',4.2);
    limb(c,-20,34,-42,49,-51,65,'#536547',3.3);
    limb(c,-31,45,-25,59,-29,76,'#526848',2.4);
    leaf(c,-18,28,-1.30,50,true);
    leaf(c,-17,27,1.00,44,true);
    paintBlossom(c,art.flowerPainting,'orchid',-20,34,43,-.25,-1);
    paintBlossom(c,art.flowerPainting,'hidden',-52,65,41,.25,1);
    paintBlossom(c,art.flowerPainting,'hidden',-29,77,27,.56,-1);
    c.restore();
  }
  function draw(c,time,players,roles,art){
    const staticMode=quietMotion?.matches;
    const t=staticMode?0:time,finished=complete();
    if(finished && festivalAt===null)festivalAt=time;
    if(!finished)festivalAt=null;
    if(finished)festival(c,art,t,time);
    for(const [i,b] of beds.entries()){
      const fx=cues(b,i,time);
      c.save();c.translate(b.x,b.y-(i===1?25:19));
      bedSurface(c,b,t);
      if(b.planted){
        if(b.light){
          const light=c.createLinearGradient(-55,-130,8,7);
          light.addColorStop(0,'#ffe7a100');light.addColorStop(.64,'#ffecaa16');light.addColorStop(1,'#ffe8a034');
          shape(c,'M-79 -146 L-46 -146 28 8 Q15 15 -13 9Z',light);
        }
        c.save();
        if(!staticMode && feedback>0){
          const age=2-feedback;
          c.rotate(Math.sin(age*10-i*.3)*Math.min(1,age*9)*feedback*.045);
        }
        plantClump(c,b,i,art,t);
        c.restore();
        if(!b.light)shadeLeaf(c,0,t);
      }
      const arrival=fx.event==='gust' && !staticMode ? Math.min(1,(time-fx.when)/.65) : 1;
      renderPile(c,b,arrival);
      marker(c,b);
      if(!staticMode)actionEffect(c,fx,time);
      if(finished && !staticMode){
        for(let j=0;j<5;j++){
          const a=t*.35+j*2.40+i;
          const glint=Math.max(0,Math.sin(t*1.32+j*2.06+i));
          if(glint>.12)spark(c,Math.cos(a)*65,-68+Math.sin(a)*53,2+glint*3.2,glint*.79);
        }
      }
      c.restore();
    }
    players.forEach((p,i)=>{
      groundShadow(c,p.x+8,p.y+18,24,.29);
      art.player(c,p,t,i);
    });
    if(feedback>0 && !staticMode){
      c.save();c.globalAlpha=Math.min(.57,feedback*.5);
      for(let j=0;j<4;j++){
        const x=(t*250+j*239)%1100-90,y=150+j*50;
        limb(c,x,y,x+25,y-16,x+64,y-8,'#fff2c9',1.8);
        leaf(c,x+56,y-9,1.4+t*2+j,11);
      }
      c.restore();
    }
    foregroundSpray(c,art,t,players);
    if(!window.GardenPhone.matches)tray(c,roles);
  }
  window.Nursery={tools,drawGlyph,selected,selectTool(seat,index){selected[seat]=index;pending[seat]=null;},paintBlossom,beds,need,complete,hint,use,tick,tap,draw,save,
    cycle(i){selected[i]=(selected[i]+1)%tools.length;pending[i]=null;},
    leave(){save();pending.fill(null);}};
})();
