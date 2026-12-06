/* Care states are independent for each bed and advance only during active play. */
(() => {
  const key='ciccio.flower.nursery.v1';
  const tools=['litter','seed','water','sun'];
  const symbols={litter:'🧺',seed:'🌱',water:'💧',sun:'☀️',grow:'🌿',bouquet:'🌺'};
  const kinds=['hibiscus','orchid','paradise'];
  const beds=kinds.map((kind,i)=>({kind,x:228+273*i,y:[344,385,340][i],stage:0,planted:false,rubbish:i===2?2:1,wet:false,light:false}));
  let stored;
  try {stored=JSON.parse(localStorage.getItem(key));}catch{}
  if(Array.isArray(stored)&&stored.length===beds.length)beds.forEach((b,i)=>{
    const v=stored[i];
    if(!v || !Number.isFinite(v.stage))return;
    b.stage=Math.min(1,Math.max(0,v.stage));b.planted=v.planted===true;b.wet=v.wet===true;b.light=v.light===true;
    b.rubbish=Number.isInteger(v.rubbish)?Math.max(0,Math.min(2,v.rubbish)):1;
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
  const complete=()=>beds.every(b=>b.stage===1);
  function need(b){
    if(b.stage===1)return 'bouquet';
    if(b.rubbish)return 'litter';
    if(!b.planted)return 'seed';
    if(!b.wet)return 'water';
    if(!b.light)return 'sun';
    return 'grow';
  }
  function nearest(p,list=beds){return list.reduce((a,b)=>Math.hypot(p.x-b.x,p.y-b.y)<Math.hypot(p.x-a.x,p.y-a.y)?b:a);}
  function hint(p){
    if(complete())return 'bouquet';
    return need(nearest(p,beds.filter(b=>b.stage<1)));
  }
  function use(p,i,signal,bed=nearest(p)){
    if(Math.hypot(p.x-bed.x,p.y-bed.y)>85)return;
    const required=need(bed),tool=tools[selected[i]];
    if(tool!==required){signal(required,false);return;}
    if(tool==='litter')bed.rubbish--;
    if(tool==='seed')bed.planted=true;
    if(tool==='water')bed.wet=true;
    if(tool==='sun')bed.light=true;
    dirty=true;save();signal(need(bed),true);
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
    beds.forEach((b,i)=>{
      if(need(b)!=='grow')return;
      const before=b.stage;b.stage=Math.min(1,b.stage+dt/(15+i*3));dirty=true;
      for(const [j,mark] of [.36,.72].entries())if(before<mark && b.stage>=mark){
        b.stage=mark;b.rubbish=1;
        if(j===0 && i!==0)b.light=false;
        if(j===1)b.wet=false;
        feedback=2;save();signal('gust',false);
      }
      if(b.stage===1){save();signal(complete()?'bouquet':'grow',true);}
    });
    saveTime+=dt;if(saveTime>1){saveTime=0;save();}
  }
  const toolX=i=>365+90*i;
  function tap(x,y,p,i){
    if(y>=523 && y<=606){
      const index=Math.round((x-365)/90);
      if(index>=0 && index<4 && Math.abs(x-toolX(index))<=39){
        selected[i]=index;pending[i]=null;return;
      }
    }
    const bed=nearest({x,y});
    if(Math.abs(x-bed.x)<104 && y>=bed.y-132 && y<=bed.y+67){pending[i]=bed;p.target=bed;}
    else{pending[i]=null;p.target={x,y};}
  }
  function badge(c,x,y,icon,r,fill){
    c.fillStyle=fill;c.strokeStyle='#fff0c1';c.lineWidth=2;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();
    c.font=Math.round(r*1.22)+'px "Segoe UI Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffedbf';c.fillText(icon,x,y);
  }
  function draw(c,t,players,roles,art){
    const finished=complete();
    for(const [i,b] of beds.entries()){
      const {x,y}=b;
      c.save();c.translate(x,y);
      const soil=c.createRadialGradient(-9,-4,4,0,6,104);
      soil.addColorStop(0,b.wet?'#624326':'#a97545');soil.addColorStop(1,'#563c32');
      c.fillStyle=soil;c.beginPath();c.ellipse(0,8,98,33,-.04,0,7);c.fill();
      for(let k=0;k<23;k++){const a=k*2.4,r=Math.sqrt(k/24);c.fillStyle=k%2?'#bb9067':'#4c392b';c.fillRect(Math.cos(a)*84*r,7+Math.sin(a)*23*r,4,2);}
      if(b.light && b.planted){
        const beam=c.createLinearGradient(-63,-193,0,8);beam.addColorStop(0,'#fff6aa00');beam.addColorStop(1,'#ffec8550');c.fillStyle=beam;
        c.beginPath();c.moveTo(-99,-193);c.lineTo(-53,-193);c.lineTo(31,8);c.lineTo(-20,8);c.fill();
      }
      if(b.planted){
        const size=.35+b.stage*.86;
        c.save();c.translate(0,-39*size);c.scale(size,size);
        art.plant(c,{x:0,y:0,kind:b.kind,open:Math.max(0,(b.stage-.58)/.42),glow:b.stage===1},t);c.restore();
      }
      if(!b.light && b.planted){
        c.save();c.translate(2,-56);c.rotate(-.8+.06*Math.sin(t));c.fillStyle='#346946';c.strokeStyle='#8ead65';
        c.beginPath();c.moveTo(-44,0);c.quadraticCurveTo(-3,-34,47,0);c.quadraticCurveTo(4,28,-44,0);c.fill();c.beginPath();c.moveTo(-44,0);c.lineTo(43,0);c.stroke();c.restore();
      }
      for(let k=0;k<b.rubbish;k++){
        c.save();c.translate(-39+k*75,6);c.rotate(.3+k*.8);c.fillStyle='#a5d6d4';c.strokeStyle='#406e71';
        c.fillRect(-6,-9,12,23);c.strokeRect(-6,-9,12,23);c.fillStyle='#db8058';c.fillRect(-4,-14,8,6);c.fillRect(-6,-2,12,8);c.restore();
      }
      if(b.stage<1)badge(c,0,-103,symbols[need(b)],22,'#245644');
      if(b.planted){c.fillStyle='#433929';c.fillRect(-42,45,84,7);c.fillStyle='#b9e57c';c.fillRect(-41,46,82*b.stage,5);}
      c.restore();
    }
    if(finished) {
      for(let i=0;i<32;i++){const x=(i*167+t*(12+i%7))%1040-20,y=(i*53+t*(19+i%11))%530;
        c.save();c.translate(x,y);c.rotate(t+i);c.fillStyle=['#ffd86b','#ffadb3','#cfaff1'][i%3];c.beginPath();c.ellipse(0,0,6,3,0,0,7);c.fill();c.restore();}
      for(let i=0;i<9;i++)art.plant(c,{x:133+i*92,y:445+16*Math.sin(i),kind:kinds[i%3],open:1},t);
    }
    players.forEach((p,i)=>art.player(c,p,t,i));
    for(let i=0;i<4;i++){
      const x=toolX(i);badge(c,x,565,symbols[tools[i]],29,'#204b3f');
      selected.forEach((s,seat)=>{if(s!==i||!roles[seat])return;
        c.strokeStyle=seat?'#96deff':'#ffce57';c.lineWidth=4;c.beginPath();c.arc(x,565,33+seat*4,0,Math.PI*2);c.stroke();});
    }
    if(feedback>0){c.strokeStyle='#fff9cab3';for(let j=0;j<5;j++){const x=(t*290+j*227)%1050-50,y=110+j*41;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+32,y-17,x+74,y-6);c.stroke();}}
  }
  window.Nursery={beds,need,complete,hint,use,tick,tap,draw,save,
    cycle(i){selected[i]=(selected[i]+1)%tools.length;pending[i]=null;},
    leave(){save();pending.fill(null);}};
})();
