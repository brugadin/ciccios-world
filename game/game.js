(() => {
  'use strict';
  const $=id=>document.getElementById(id),el=(tag,cls)=>Object.assign(document.createElement(tag),cls?{className:cls}:{}),icon=(name,size=28)=>ToyIcons.svg(name,size);
  const stage=$('stage'),canvas=$('scene'),dialog=$('dialog'),audio=DinoAudio,data=DinoWorldData;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(k,dt)=>1-Math.exp(-k*dt),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const shortest=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const colours=['#ef7569','#f6a25b','#f8d15c','#a5cd63','#65b874','#48bfad','#63a9de','#9c87ce','#e994b0','#fff0cb'];
  const tileColours=['#e5edcf','#e8e1ee','#f4dfca','#dcebdd','#e2e4eb','#f5dfcf'];
  const species=DinoArt.names,quality={eco:{width:1280,height:720,far:45,tier:0,particles:16,npc:4},balanced:{width:1600,height:900,far:58,tier:1,particles:32,npc:5},beautiful:{width:1920,height:1080,far:72,tier:2,particles:50,npc:6}};
  let state=data.load(),s=state.settings,mode='paint',tool='brush',colourIndex=0,selected=state.species,dialogKind='',page=0;
  const tx=new data.Journal(),tr=k=>DinoWords.text(s.lang,k),dinoName=k=>DinoWords.names[s.lang][species.indexOf(k)]||k;
  const editContext=()=>mode==='paint'?'paint:'+selected:'world';
  const draft=k=>state.drafts[k]||(state.drafts[k]=Object.create(null));
  const praise=(key,spoken=true)=>{hint(tr(key));if(spoken)audio.speak(tr(key));};
  let gl,world,baseBoxes,envById=new Map(),extrasDirty=true,actors=[],hero,kid,rider,buddy=null,mount=null,follower=null,focusId=null;
  let kidGoal=null,selectedTemplate='house',lastBuild='block',lastInteract='hand',lastPaint='brush',needsThumbnail=false;
  let scale=1,level=0,visualClock=0,lastInput=performance.now(),raf=0,lastDraw=0,lastTick=0,avgMs=16.7,fps=60,frameCount=0,frameSum=0,windowTime=0,slow=0,fast=0,sampleWindow=0;
  let tick=0,hintTimer=0,welcomeTimer=0,saveTimer=0,saveDirty=false,storageError=false,gesture=null,moveKeys=new Set(),lost=false;
  let orbitTarget=.48,pitchTarget=.125,zoom=1,pan=[0,0,0],camSnap=true,orbitOnly=false;
  const cam={a:orbitTarget,p:pitchTarget,h:8.7,target:[0,2.35,0]};
  const particles=Array.from({length:52},()=>({life:0}));let particleCursor=0,frameTime=0,ambientLeft=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hint(message){$('hint').textContent=message;$('hint').hidden=false;clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('hint').hidden=true,2600);}
  function greetBanner(){const b=$('welcome');b.classList.remove('dismiss');$('speech-text').textContent=tr('greet');b.hidden=false;clearTimeout(welcomeTimer);
    welcomeTimer=setTimeout(()=>{b.classList.add('dismiss');welcomeTimer=setTimeout(()=>b.hidden=true,500);},7600);}
  function save(){saveDirty=true;clearTimeout(saveTimer);saveTimer=setTimeout(flush,220);}
  function flush(){if(!saveDirty)return;clearTimeout(saveTimer);try{data.write(state);saveDirty=false;storageError=false;}catch{if(!storageError)hint(tr('storage'));storageError=true;}}
  function touch(){lastInput=performance.now();audio.unlock();}
  function btn(cls,html,label,fn){const b=el('button',cls);b.type='button';b.innerHTML=html;b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;}
  function pressed(b,value){b.setAttribute('aria-pressed',String(!!value));}
  function transStatic(){
    document.documentElement.lang=s.lang;for(const e of document.querySelectorAll('[data-icon]'))e.innerHTML=icon(e.dataset.icon);
    for(const b of document.querySelectorAll('[data-label]')){const k=b.dataset.label;b.title=tr(k);b.setAttribute('aria-label',tr(k));}
    const orbitName={es:'Arrastra para girar',en:'Drag to rotate',nl:'Sleep om te draaien',pl:'Przeciągnij, aby obrócić'}[s.lang];$('turn-mode').title=orbitName;$('turn-mode').setAttribute('aria-label',orbitName);
    $('album-name').textContent=tr('album');$('modes').setAttribute('aria-label',[tr('paint'),tr('build'),tr('explore')].join(', '));stage.setAttribute('aria-label',tr('island'));updateSound();
  }
  function updateSound(){const b=$('sound');b.innerHTML=icon(s.muted?'mute':'sound');b.setAttribute('aria-label',tr(s.muted?'sound':'mute'));b.title=tr(s.muted?'sound':'mute');pressed(b,!s.muted);audio.configure(s);}
  function syncTabs(){const wrap=$('modes');wrap.replaceChildren();for(const k of ['paint','build','explore']){const b=btn('mode-tab',icon(k)+'<span>'+tr(k)+'</span>',tr(k),()=>setMode(k));b.dataset.mode=k;pressed(b,mode===k);wrap.append(b);}}
  const toolHints={brush:'tipBrush',bucket:'tipBucket',eraser:'tipEraser',rainbow:'tipRainbow',block:'tipBlock',remove:'tipRemove',tree:'tipTree',garden:'tipGarden',paint:'tipBuildPaint',template:'tipTemplate',hand:'tipHand',food:'tipFood',ride:'tipRide',follow:'tipFollow'};
  function selectTool(k,show=true){finishEdit();orbitOnly=false;pressed($('turn-mode'),false);tool=k;if(mode==='paint')lastPaint=k;else if(mode==='build')lastBuild=k;else lastInteract=k;
    syncTools();syncShelf(false);if(show){praise(toolHints[k],false);audio.play('select');}}
  function syncTools(){const rack=$('tools');rack.replaceChildren();rack.setAttribute('aria-label',tr(mode));const keys=mode==='paint'?['brush','bucket','eraser','rainbow']:mode==='build'?['block','remove','paint','tree']:['hand','food','ride','follow'];
    keys.forEach(k=>{const b=btn('tool',icon(k==='paint'?'brush':k),tr(k),()=>selectTool(k));b.dataset.tool=k;pressed(b,k===tool||(mode==='build'&&k==='tree'&&tool==='garden'));rack.append(b);});}
  function updateHistory(){const st=tx.stack(editContext());$('undo').disabled=mode==='explore'||!st.undo.length;$('redo').disabled=mode==='explore'||!st.redo.length;}
  const thumbCache=new Map();
  function thumb(k){if(!thumbCache.has(k))thumbCache.set(k,DinoPortrait(k,draft(k)));return thumbCache.get(k);}
  function photo(url){const img=el('img');img.draggable=false;img.alt='';img.src=url;return img;}
  function chooseColour(i,voice=true){colourIndex=i;const list=$('left-items');if(list.classList.contains('palette'))[...list.children].forEach((b,j)=>pressed(b,i===j));
    $('chosen-colour').replaceChildren();const dot=el('i');dot.style.background=colours[i];$('chosen-colour').append(dot,document.createTextNode(DinoWords.colours(s.lang)[i]));
    if(voice){audio.play('select');audio.speak(DinoWords.colours(s.lang)[i]);if(mode==='paint'&&['eraser','rainbow'].includes(tool))selectTool('brush',false);}}
  function shelfTool(k,action,selectedNow=false){const b=btn('shelf-tool',icon(k)+'<span>'+tr(k)+'</span>',tr(k),action);b.dataset.shelf=k;pressed(b,selectedNow);return b;}
  function syncShelf(rebuildFriends=true){
    const left=$('left-items'),right=$('right-items');left.replaceChildren();$('chosen-colour').replaceChildren();$('album').hidden=false;
    $('left-title').textContent=tr(mode==='explore'?'places':'colors');$('right-title').textContent=tr(mode==='build'?'template':'dinosaurs');
    if(mode!=='explore'){left.className='items palette';const names=DinoWords.colours(s.lang);
      colours.forEach((c,i)=>{const b=btn('swatch','<i></i>',names[i],()=>chooseColour(i));b.style.setProperty('--swatch',c);b.dataset.colour=String(i);pressed(b,i===colourIndex);left.append(b);});chooseColour(colourIndex,false);
    }else{left.className='items';for(const k of ['beach','falls','volcano','cave'])left.append(shelfTool(k,()=>visit(k)));}
    if(mode==='build'){right.className='items';right.replaceChildren();for(const k of ['house','castle','bridge','shelter','garden'])right.append(shelfTool(k,()=>{selectedTemplate=k;selectTool(k==='garden'?'garden':'template');},k==='garden'?tool==='garden':tool==='template'&&selectedTemplate===k));}
    else if(rebuildFriends||!right.classList.contains('friends')){right.className='items friends';right.replaceChildren();
      species.forEach((k,i)=>{const b=btn('dino-card','',dinoName(k),()=>mode==='explore'?invite(k):chooseSpecies(k));b.dataset.species=k;b.style.setProperty('--tile',tileColours[i]);b.append(photo(thumb(k)));pressed(b,mode==='paint'&&k===selected);right.append(b);});}
    else for(const b of right.children)pressed(b,mode==='paint'&&b.dataset.species===selected);
  }
  function syncAction(){const b=$('action'),paint=mode==='paint';b.classList.toggle('alt',!paint);const k=paint?'heart':mode==='build'?'explore':mount?'offride':'egg';
    b.firstElementChild.innerHTML=icon(paint?'heart':mode==='build'?'explore':mount?'ride':'egg');$('action-text').textContent=tr(paint?'heart':mode==='build'?'explore':mount?'offride':'egg');
    b.title=tr(k);b.setAttribute('aria-label',tr(k));$('actor-name').textContent=paint?dinoName(selected):tr(mode==='build'?'builder':'island');}
  function syncUI(){stage.dataset.mode=mode;transStatic();syncTabs();syncTools();syncShelf();updateHistory();syncAction();}
  function actor(kind,paint,x,z,height,id,baby=false){
    const m=gl.getModel(kind),dx=m.bounds.max[0]-m.bounds.min[0],dy=m.bounds.max[1]-m.bounds.min[1],dz=m.bounds.max[2]-m.bounds.min[2];
    const sc=Math.min(height/dy,height*1.78/dx,height*1.94/dz);return {id,kind,model:m,pal:gl.palette(m,paint),scale:sc,x,z,yaw:0,phase:(Math.abs(x)+Math.abs(z))*.7,
      radius:Math.max(dx,dz)*sc*.62,shadow:Math.min(2.8,dx*sc*.31),ground:0,pos:[x,0,z],pace:0,baby,home:[x,z],path:[],wait:1.6+Math.random()*2.4,react:0,feed:0};
  }
  function posActor(a,bob=0){const h=walkHeight(a.x,a.z);a.ground=Math.max(-.1,h);a.pos[0]=a.x;a.pos[1]=a.ground+bob;a.pos[2]=a.z;}
  function free(a){if(a)gl.freePalette(a.pal);}
  function buildHero(){free(hero);hero=actor(selected,draft(selected),0,0,5.05,-20);hero.ground=0;hero.pos[1]=0;hero.foreground=true;}
  function chooseSpecies(k){finishEdit();if(k!==selected){selected=k;state.species=k;buildHero();chooseCamera();save();}
    if(mode!=='paint')setMode('paint');else{syncShelf();syncAction();updateHistory();}audio.play('select');audio.speak(dinoName(k));}
  function initWorld(){world=IslandArt.create();envById=new Map();baseBoxes=[...world.surfaces,...world.props];const n=world.surfaces.length;
    baseBoxes.forEach((b,i)=>{b.original=b.color;b.id='b'+i;b.isProp=i>=n;b.color=state.env[b.id]||b.original;envById.set(b.id,b);});
    gl.setWorld(baseBoxes);extrasDirty=true;rebuildExtras();
  }
  function rebuildExtras(){const list=[];
    for(const [k,c] of Object.entries(state.blocks)){const [x,y,z]=k.split(',').map(Number);list.push({x,y,z,w:1,h:1,d:1,color:c,built:k});}
    for(const [k,c] of Object.entries(state.tiles)){const [x,z]=k.split(',').map(Number),y=world.heightAt(x,z);
      list.push({x,y:y+.012,z,w:.995,h:.020,d:.995,color:c,topOnly:true,tile:k});}
    for(const [id,p] of Object.entries(state.plants)){const parts=IslandArt.makePlant(p.type,p.x,p.y,p.z,id,p.seed);parts.forEach((b,i)=>{b.plant=id;b.id=id+':'+i;b.original=b.color;b.color=state.env[b.id]||b.color;list.push(b);});}
    for(let i=0;i<world.eggs.length;i++)if(state.hatched[i]===undefined)list.push(...data.eggBoxes(world.eggs[i],i));
    gl.setWorld(list,true);extrasDirty=false;heightsDirty=true;
  }
  let heightsDirty=true,columns=new Map();
  function walkHeight(x,z){if(heightsDirty){columns=new Map();for(const k of Object.keys(state.blocks)){const [bx,by,bz]=k.split(',').map(Number),id=bx+','+bz;columns.set(id,Math.max(columns.get(id)??-42,by+.5));}heightsDirty=false;}
    return Math.max(world.heightAt(x,z),columns.get(Math.round(x)+','+Math.round(z))??-42);}
  function landNear(x,z,limit=5){for(let r=0;r<=limit;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.max(Math.abs(dx),Math.abs(dz))===r&&walkHeight(x+dx,z+dz)>=0)return [x+dx,z+dz];return [0,0];}
  function friendsForScene(pinned){
    actors.forEach(free);actors=[];mount=follower=buddy=null;
    const saved=[...state.friends].reverse();const fav=saved.find(f=>f.id===pinned);
    if(fav)saved.splice(saved.indexOf(fav),1);if(fav)saved.unshift(fav);
    const choices=saved.slice(0,quality[s.preset].npc);
    if(!choices.length)choices.push({id:-1,species:'trike',home:[-2,-1],paint:{}},{id:-2,species:'stego',home:[5,-4],paint:{}});
    else if(choices.length===1)choices.push({id:-1,species:choices[0].species==='trike'?'anky':'trike',home:[-5,-2],paint:{}});
    for(const f of choices){const [x,z]=landNear(...f.home);const a=actor(f.species,f.paint,x,z,f.baby?1.1:2.35,f.id,f.baby);a.yaw=.15+Math.sin(f.id*2)*.9;actors.push(a);posActor(a);}
  }
  function setMode(k,opts={}){
    finishEdit();if(k===mode&&!opts.force){if(k==='paint')chooseCamera();return;}mode=k;moveKeys.clear();kidGoal=null;$('welcome').hidden=true;$('hint').hidden=true;
    orbitOnly=false;pressed($('turn-mode'),false);
    if(k==='paint'){tool=lastPaint;chooseCamera();mount=follower=buddy=null;}
    else if(k==='build'){tool=lastBuild;orbitTarget=.58;pitchTarget=.62;zoom=1;pan=[opts.x??0,0,opts.z??0];mount=follower=buddy=null;}
    else{tool=lastInteract;orbitTarget=.54;pitchTarget=.47;zoom=1;friendsForScene(focusId);
      const f=actors.find(a=>a.id===focusId);const p=f?landNear(f.x+2.1,f.z+1.4):[world.spawn[0],world.spawn[2]];kid.x=p[0];kid.z=p[1];kid.path=[];posActor(kid);buddy=f||actors[0];}
    camSnap=true;syncUI();if(!opts.silent){audio.play('select');if(k!=='paint')praise(k==='build'?'tipBlock':'tipExplore',false);}
  }
  function chooseCamera(){orbitTarget=.48;pitchTarget=.125;zoom=1;}
  function home(){touch();if(dialog.open)dialog.close();setMode('paint',{force:true,silent:true});chooseCamera();audio.play('select');}
  function samePaint(a,b){const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>a[k]===b[k]);}
  function addFriend(kind,paint,baby=false,place=null){
    const existing=!baby&&state.friends.find(f=>!f.baby&&f.species===kind&&samePaint(f.paint,paint));if(existing)return existing;
    if(state.friends.length>=90){praise('cap');return null;}const n=state.nextId++,p=place||landNear((n%4)*1.4-2.3,(n%3)*1.4-.7);
    const f={id:n,species:kind,paint:{...paint},home:p,baby};state.friends.push(f);save();return f;
  }
  function bringLife(){finishEdit();const f=addFriend(selected,draft(selected));if(!f)return;focusId=f.id;setMode('explore',{force:true,silent:true});
    buddy=actors.find(a=>a.id===focusId);if(buddy){buddy.react=1.35;buddy.wait=.55;burst(buddy.x,buddy.ground+1.8,buddy.z,'#f28586',true,14);}
    audio.play('heart');praise('alive');}
  function invite(k){let a=actors.find(f=>f.kind===k);if(!a){const f=[...state.friends].reverse().find(v=>v.species===k);
      const p=landNear(kid.x+1.8,kid.z-1);a=actor(k,f?.paint||draft(k),p[0],p[1],f?.baby?1.1:2.35,f?.id??(-10-species.indexOf(k)),!!f?.baby);
      if(actors.length>=quality[s.preset].npc){const drop=actors.find(v=>v!==mount&&v!==follower&&v!==buddy)||actors.find(v=>v!==mount);if(drop){actors.splice(actors.indexOf(drop),1);free(drop);}}
      actors.push(a);posActor(a);
    }else if(dist(kid,a)>6){const p=landNear(kid.x+1.8,kid.z-1);a.x=p[0];a.z=p[1];a.path=[];posActor(a);}
    buddy=a;focusId=a.id;a.react=.75;burst(a.x,a.ground+1.1,a.z,'#ffdf88',false,6);audio.play('pet');audio.speak(dinoName(k));}
  function finishEdit(){if(tx.end()){save();if(needsThumbnail){thumbCache.delete(selected);if(mode==='paint'){const img=$('right-items').querySelector('[data-species="'+selected+'"] img');if(img)img.src=thumb(selected);}needsThumbnail=false;}}updateHistory();}
  function changeHistory(redo){const edits=tx.apply(editContext(),redo);if(!edits.length)return;
    if(mode==='paint'){gl.refresh(hero.pal,hero.model,draft(selected));thumbCache.delete(selected);syncShelf();}
    else{for(const c of edits)if(c.tag==='env'&&envById.has(c.key)){const b=envById.get(c.key);gl.tintBox(b,state.env[c.key]||b.original);}extrasDirty=true;heightsDirty=true;}
    updateHistory();save();audio.play('undo');}
  function burst(x,y,z,c,heart=false,count=5){const max=budget().particles,col=DinoGL.rgb(c);
    for(let i=0;i<Math.min(max,count);i++){const p=particles[particleCursor++%max];p.x=x+(Math.random()-.5)*.38;p.y=y;p.z=z+(Math.random()-.5)*.38;p.rgb=col;p.heart=heart;p.life=.55+Math.random()*.5;p.vx=(Math.random()-.5)*1.1;p.vz=(Math.random()-.5)*1.1;p.vy=.7+Math.random()*1.3;p.size=(heart?.22:.13)*(1+Math.random());}}
  let rainbowStep=0,lastFx=-1;
  function paintDino(hit,visited){if(!hit)return;const i=hit.index,m=hero.model,part=m.cells[i].part,group=tool==='bucket'?part:i;
    if(visited.has(group))return;visited.add(group);let value=colours[colourIndex];
    if(tool==='rainbow')value=colours[(rainbowStep++)%9];if(tool==='eraser')value=undefined;
    const p=draft(selected);let changed=false;
    const apply=j=>{const next=value?.toLowerCase()===m.cells[j].color.toLowerCase()?undefined:value;if(tx.set(p,j,next,'paint'))changed=true;};
    if(tool==='bucket'){m.cells.forEach((c,j)=>{if(c.part===part)apply(j);});}else apply(i);
    if(!changed)return;gl.refresh(hero.pal,m,p);needsThumbnail=true;
    if(visualClock-lastFx>.075){burst(...hit.point,value||m.cells[i].color,false,tool==='bucket'?8:3);audio.play(tool==='rainbow'?'rainbow':'paint');lastFx=visualClock;}
  }
  const unpaintable=b=>['water','cloud','puff','glint','waterfall','foam'].includes(b.group);
  const inIsland=(x,z)=>x>=world.bounds.minX+1&&x<=world.bounds.maxX-1&&z>=world.bounds.minZ+1&&z<=world.bounds.maxZ-1;
  function editWorld(hit,visited){if(!hit)return;const b=hit.box,point=hit.point,c=colours[colourIndex];
    let x=Math.round(point[0]),z=Math.round(point[2]);if(!inIsland(x,z))return;
    if(tool==='paint'){
      if(b.egg!==undefined||unpaintable(b))return;
      const id=b.built||b.id||b.tile;if((b.built||b.isProp||b.plant)&&visited.has(id))return;
      if(b.built){visited.add(id);if(tx.set(state.blocks,b.built,c,'blocks'))gl.tintBox(b,c);}
      else if(b.isProp||b.plant){visited.add(id);if(tx.set(state.env,b.id,c,'env'))gl.tintBox(b,c);}
      else{const k=x+','+z;if(visited.has(k)||world.heightAt(x,z)<0)return;visited.add(k);if(tx.set(state.tiles,k,c,'tiles'))extrasDirty=true;}
    }else if(tool==='remove'){if(b.built){if(!tx.set(state.blocks,b.built,undefined,'blocks'))return;}else if(b.plant){
        tx.set(state.plants,b.plant,undefined,'plants');for(const k of Object.keys(state.env))if(k.startsWith(b.plant+':'))tx.set(state.env,k,undefined,'env');
      }else if(b.tile){tx.set(state.tiles,b.tile,undefined,'tiles');}else return;extrasDirty=true;}
    else if(tool==='block'){
      if(Object.keys(state.blocks).length>=2500){praise('buildLimit',false);return;}
      let y;if(b.built){x=Math.round(b.x+hit.normal[0]);z=Math.round(b.z+hit.normal[2]);y=b.y+hit.normal[1];}else y=Math.max(-.28,world.heightAt(x,z))+.5;
      if(y>17||y<world.heightAt(x,z)+.44||!inIsland(x,z))return;const k=data.posKey(x,y,z);if(state.blocks[k]!==undefined)return;tx.set(state.blocks,k,c,'blocks');extrasDirty=true;
    }else if(tool==='tree'||tool==='garden'){
      if(Object.keys(state.plants).length>=120){praise('buildLimit',false);return;}const y=walkHeight(x,z);if(y<0)return;
      const id='p'+state.nextId++;tx.set(state.plants,id,{x,y,z,type:tool,seed:state.nextId},'plants');extrasDirty=true;
    }else if(tool==='template'){
      const cells=data.template(selectedTemplate,c),current=Object.keys(state.blocks).length;if(current+cells.length>2500){praise('buildLimit',false);return;}
      const y=Math.max(-.28,walkHeight(x,z))+.5;for(const [dx,dy,dz,col] of cells){if(inIsland(x+dx,z+dz)&&y+dy>=world.heightAt(x+dx,z+dz)+.42)tx.set(state.blocks,data.posKey(x+dx,y+dy,z+dz),col,'blocks');}extrasDirty=true;
    }
    if(extrasDirty)heightsDirty=true;if(visualClock-lastFx>.08){burst(...point,c,false,4);audio.play(tool==='paint'?'paint':'block');lastFx=visualClock;}
  }
  function route(a,x,z){const w=world.bounds;if(!inIsland(x,z)||walkHeight(x,z)<-.05)return false;
    a.path=data.path([a.x,a.z],[x,z],walkHeight,w);return a.path.length>0;}
  function walk(a,dt,speed){let remaining=dt*speed,moved=0;
    while(a.path.length&&remaining>.00001){const [x,z]=a.path[0],dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
      if(d<.025){a.path.shift();continue;}const step=Math.min(d,remaining);
      a.x+=dx/d*step;a.z+=dz/d*step;a.yaw+=shortest(a.yaw,Math.atan2(dz,dx))*smooth(11,dt);remaining-=step;moved+=step;if(step>=d-.001)a.path.shift();}
    a.pace=mix(a.pace,moved>.002?1:0,smooth(10,dt));a.phase+=dt*(a.pace*6.3+1);return moved;
  }
  function approach(a,fn){const who=mount||kid;if(dist(who,a)<3.5){fn();return;}
    const dx=who.x-a.x,dz=who.z-a.z,d=Math.max(.1,Math.hypot(dx,dz));const [x,z]=landNear(a.x+dx/d*1.2,a.z+dz/d*1.2,2);a.path=[];a.wait=7;
    if(route(who,x,z))kidGoal={a,fn};}
  function landRider(){if(!mount)return;const a=mount,p=landNear(a.x+1.5,a.z+.9);kid.x=p[0];kid.z=p[1];kid.path=[];posActor(kid);a.path=[];a.wait=1.8;mount=null;syncAction();praise('walking',false);}
  function interact(a){if(!a)return;buddy=a;focusId=a.id;kidGoal=null;
    if(tool==='follow'){if(mount)landRider();follower=a;kid.path=[];a.wait=.7;a.react=.65;audio.play('pet');praise('following');return;}
    if(tool==='ride'&&a.baby){a.react=1.1;burst(a.x,a.pos[1]+.8,a.z,'#f2a0a7',true,7);praise('tipRide');return;}
    if(tool==='ride'&&mount===a){landRider();return;}follower=null;
    approach(a,()=>{a.react=1.1;a.wait=2.3;a.path=[];const h=a.pos[1]+(a.baby?.85:1.8);
      if(tool==='ride'){if(mount)landRider();mount=a;kid.path=[];audio.play('ride');praise('riding');syncAction();}
      else if(tool==='food'){a.feed=1.15;burst(a.x+.38,h,a.z,'#ffbb68',false,7);audio.play('feed');praise('fed');}
      else{burst(a.x,h,a.z,'#f0939e',true,9);audio.play('pet');praise('petted');}
    });}
  function hatch(i){if(state.hatched[i]!==undefined)return;const e=world.eggs[i];
    const f=addFriend(['brachio','ptera','anky'][i],{},true,[e.x,e.z]);if(!f)return;
    state.hatched[i]=f.id;save();extrasDirty=true;
    if(actors.length>=quality[s.preset].npc){const drop=actors.find(a=>a!==mount&&a!==follower&&a!==buddy)||actors.find(a=>a!==mount);if(drop){actors.splice(actors.indexOf(drop),1);free(drop);}}
    const a=actor(f.species,f.paint,e.x,e.z,1.12,f.id,true);posActor(a);actors.push(a);buddy=a;focusId=a.id;a.react=1.3;
    burst(e.x,e.y+.7,e.z,'#ffdb87',false,13);burst(e.x,e.y+1,e.z,'#f499a2',true,5);audio.play('hatch');praise('hatched');syncAction();}
  function approachEgg(i){const e=world.eggs[i],target={x:e.x,z:e.z,wait:0,path:[]};follower=null;kidGoal=null;
    if(dist(mount||kid,target)<3){hatch(i);return;}const p=landNear(e.x,e.z,3);if(route(mount||kid,...p)){kidGoal={a:target,fn:()=>hatch(i)};praise('nearEgg',false);}}
  function findEgg(){const remain=world.eggs.map((e,i)=>({e,i})).filter(o=>state.hatched[o.i]===undefined);
    if(!remain.length){openAlbum();return;}const who=mount||kid;remain.sort((a,b)=>dist(who,a.e)-dist(who,b.e));
    const {e,i}=remain[0];if(dist(who,e)<3)hatch(i);else{follower=null;const p=landNear(e.x,e.z,3);if(route(who,...p)){kidGoal={a:e,fn:()=>{praise('hatchTip');burst(e.x,e.y+1.2,e.z,'#ffe28b',false,7);}};praise('nearEgg',false);}}}
  const destinations={beach:[3,4],falls:[-8,-8],volcano:[0,-14],cave:[7,-9]};
  function visit(k){const p=landNear(...destinations[k]);follower=kidGoal=null;if(route(mount||kid,...p)){audio.play('select');hint(tr(k));audio.speak(tr(k));}}
  function exploreAt(ray){const worldHit=gl.pickWorld(ray,b=>!['cloud','puff','glint','foam'].includes(b.group));let nearest=null;
    for(const a of actors){const h=gl.pickDino(ray,a);if(h&&(!nearest||h.t<nearest.t))nearest=h;}
    if(nearest&&(!worldHit||nearest.t<worldHit.t+.12)){interact(nearest.actor);return;}
    if(!worldHit)return;if(worldHit.box.egg!==undefined){approachEgg(worldHit.box.egg);return;}
    const [x,y,z]=worldHit.point;if(walkHeight(x,z)<0)return;kidGoal=null;follower=null;if(route(mount||kid,x,z)){burst(x,y+.12,z,'#ffed9f',false,4);audio.play('step');}
  }
  function updateActors(dt){
    const a=mount||kid;let keyX=(moveKeys.has('d')||moveKeys.has('arrowright')?1:0)-(moveKeys.has('a')||moveKeys.has('arrowleft')?1:0),
      keyZ=(moveKeys.has('s')||moveKeys.has('arrowdown')?1:0)-(moveKeys.has('w')||moveKeys.has('arrowup')?1:0);
    if(keyX||keyZ){const l=Math.hypot(keyX,keyZ),dx=(keyX*Math.cos(cam.a)+keyZ*Math.sin(cam.a))/l,dz=(-keyX*Math.sin(cam.a)+keyZ*Math.cos(cam.a))/l;
      const xx=a.x+dx*dt*3.1,zz=a.z+dz*dt*3.1;if(inIsland(xx,zz)&&walkHeight(xx,zz)>=0&&Math.abs(walkHeight(xx,zz)-walkHeight(a.x,a.z))<1.2){a.x=xx;a.z=zz;a.yaw+=shortest(a.yaw,Math.atan2(dz,dx))*smooth(10,dt);}
      a.path=[];a.pace=1;a.phase+=dt*7;follower=kidGoal=null;
    }else if(!mount)walk(kid,dt,2.85);
    if(kidGoal&&dist(a,kidGoal.a)<2.15){const callback=kidGoal.fn;kidGoal=null;a.path=[];callback();}
    for(const d of actors){const distance=Math.hypot(d.x-a.x,d.z-a.z),near=distance<budget().far*.55;
      if((!near||(d.inView===false&&distance>4))&&d!==follower&&d!==mount&&d!==kidGoal?.a)continue;
      if(d!==mount&&!d.path.length){d.wait-=dt;if(d.wait<=0){
        const ang=Math.random()*Math.PI*2,r=1.4+Math.random()*2.9,x=d.home[0]+Math.cos(ang)*r,z=d.home[1]+Math.sin(ang)*r;
        route(d,x,z);d.wait=1.7+Math.random()*3;}}
      if(d!==mount||!(keyX||keyZ))walk(d,dt,d===mount?3.15:d.baby?.91:.72);
      d.react=Math.max(0,d.react-dt);d.feed=Math.max(0,d.feed-dt);
      const hop=Math.sin(d.react*Math.PI)*.15,pace=d.pace*(reducedMotion?.035:.11);posActor(d,Math.abs(Math.sin(d.phase))*pace+Math.max(0,hop)+(d.kind==='ptera'?.25+.10*Math.sin(visualClock*2):0));}
    if(follower&&!mount&&tick%24===0&&dist(kid,follower)>2.4)route(kid,follower.x-.9,follower.z+.6);
    if(!mount)posActor(kid,Math.abs(Math.sin(kid.phase))*.075*kid.pace);
    else{kid.x=mount.x;kid.z=mount.z;rider.x=mount.x;rider.z=mount.z;rider.yaw=mount.yaw;rider.ground=mount.ground;
      const heights={rex:.44,trike:.55,stego:.48,brachio:.34,anky:.58,ptera:.43};
      const h=mount.model.bounds.max[1]*mount.scale;rider.pos=[mount.x,mount.pos[1]+h*(heights[mount.kind]||.5),mount.z];}
  }
  let screenW=0,screenH=0,resizeNeeded=true;
  function budget(){const q=quality[s.preset];if(!level)return q;return {far:q.far*(level===1?.88:.76),tier:Math.max(0,q.tier-level),particles:Math.max(8,Math.floor(q.particles/(level+1))),npc:q.npc};}
  function resize(){const r=canvas.getBoundingClientRect();screenW=r.width;screenH=r.height;const q=quality[s.preset],ratio=Math.min(q.width/r.width,q.height/r.height,Math.min(devicePixelRatio||1,s.preset==='eco'?1:1.6))*scale;
    const w=Math.max(2,Math.round(r.width*ratio)),h=Math.max(2,Math.round(r.height*ratio));if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;resizeNeeded=false;}
  function qualityStep(interval){if(interval>22.8){slow++;fast=0;}else if(interval<18.4){fast++;slow=0;}else{slow=0;fast=0;}
    if(slow>=2){if(scale>.56){scale=Math.max(.54,scale-.12);resizeNeeded=true;}else level=Math.min(2,level+1);slow=0;fast=0;}
    if(fast>=9){if(level)level--;else if(scale<.999){scale=Math.min(1,scale+.07);resizeNeeded=true;}fast=0;slow=0;}}
  function resetGovernor(){scale=1;level=0;slow=fast=0;frameSum=frameCount=0;windowTime=0;resizeNeeded=true;lastDraw=0;lastTick=0;}
  function preset(k){s.preset=k;resetGovernor();if(mode==='explore'){const recent=actors.find(a=>a===mount||a===buddy);if(actors.length>quality[k].npc){for(const v of [...actors].reverse())if(v!==recent&&actors.length>quality[k].npc){actors.splice(actors.indexOf(v),1);free(v);}}}save();settingsDialog();}
  function updateCam(dt){
    cam.a+=shortest(cam.a,orbitTarget)*(camSnap?1:smooth(11,dt));cam.p=mix(cam.p,pitchTarget,camSnap?1:smooth(12,dt));
    let h,target;const aspect=screenW/Math.max(1,screenH);
    if(mode==='paint'){const modelH=hero.model.bounds.max[1]*hero.scale;
      h=Math.max(8.4,10.6/Math.max(.4,aspect))*zoom;target=[-.08,modelH*.49+.06+hero.pos[1],0];
    }else if(mode==='build'){h=Math.max(14.3,16/Math.max(.5,aspect))*zoom;target=[pan[0],Math.max(0,walkHeight(pan[0],pan[2]))+.85,pan[2]];}
    else{const a=mount||kid;h=Math.max(11.5,12.2/Math.max(.5,aspect))*zoom;target=[a.x,a.ground+1.05,a.z];}
    if(!Number.isFinite(target[1]))target[1]=1;cam.h=mix(cam.h,h,camSnap?1:smooth(8,dt));for(let i=0;i<3;i++)cam.target[i]=mix(cam.target[i],target[i],camSnap?1:smooth(mode==='explore'?4.8:10,dt));camSnap=false;
  }
  function frame(now){
    raf=0;if(document.hidden||lost)return;raf=requestAnimationFrame(frame);
    const idle=now-lastInput>55000,modal=dialog.open,slowIdle=idle&&!s.overlay;const minGap=modal&&!s.overlay?195:slowIdle?48:14.1;
    if(lastDraw&&now-lastDraw<minGap)return;const ms=lastDraw?now-lastDraw:16.667;lastDraw=now;const dt=Math.min(ms/1000,.080);
    frameTime=ms;visualClock+=dt;tick++;if(resizeNeeded)resize();if(extrasDirty)rebuildExtras();
    if(!modal){if(mode==='explore')updateActors(dt);else if(mode==='paint'){hero.phase+=dt*1.5;hero.pos[1]=Math.max(0,-cam.p)*2.8+(reducedMotion||gesture?0:.019*Math.sin(visualClock*1.9));}
      else if(moveKeys.size){const dx=(moveKeys.has('d')||moveKeys.has('arrowright')?1:0)-(moveKeys.has('a')||moveKeys.has('arrowleft')?1:0),dy=(moveKeys.has('s')||moveKeys.has('arrowdown')?1:0)-(moveKeys.has('w')||moveKeys.has('arrowup')?1:0);panBy(dx*dt*6,dy*dt*6);}
      for(const p of particles)if(p.life>0){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=dt*1.3;}
    }
    updateCam(dt);const drawActors=mode==='paint'?[hero]:mode==='explore'?[...actors,mount?rider:kid]:[];
    gl.draw(cam,drawActors,particles,budget(),reducedMotion?visualClock*.35:visualClock);
    if(!modal&&!slowIdle){frameCount++;frameSum+=ms;windowTime+=ms;
      if(windowTime>=1000){avgMs=frameSum/frameCount;fps=1000/avgMs;qualityStep(avgMs);frameCount=frameSum=windowTime=0;}}
    if(s.overlay&&(tick%12===0||!lastTick)){const info=gl.info;$('stats').textContent=Math.round(fps)+' FPS  ·  '+avgMs.toFixed(1)+' ms\n'+info.calls+' draws  ·  '+info.triangles.toLocaleString(s.lang)+' △\n'+canvas.width+' × '+canvas.height+'  ·  '+s.preset+' '+Math.round(scale*100)+'%';}
    lastTick=now;
  }
  function panBy(dx,dz){pan[0]=clamp(pan[0]+dx*Math.cos(cam.a)+dz*Math.sin(cam.a),world.bounds.minX+2,world.bounds.maxX-2);pan[2]=clamp(pan[2]-dx*Math.sin(cam.a)+dz*Math.cos(cam.a),world.bounds.minZ+2,world.bounds.maxZ-2);}
  const pointers=new Map();let pinch=null,blockClick=false;
  function xy(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  function rayAt(p){return gl.ray(p[0]/screenW,p[1]/screenH);}
  function paintAt(p,visited){const ray=rayAt(p);if(mode==='paint')paintDino(gl.pickDino(ray,hero),visited);else editWorld(gl.pickWorld(ray,b=>!['cloud','glint','foam','puff'].includes(b.group)),visited);}
  function startGesture(e){if(!gl?.view)return;e.preventDefault();touch();const p=xy(e);pointers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
    hero.hover=-1;
    if(pointers.size===2){if(mode==='paint'&&gesture?.type==='paint'&&!gesture.moved&&tx.tx){for(const ch of tx.tx.changes.values()){if(ch.before===undefined)delete ch.table[ch.key];else ch.table[ch.key]=ch.before;}tx.tx=null;needsThumbnail=false;gl.refresh(hero.pal,hero.model,draft(selected));}
      finishEdit();gesture=null;const [u,v]=[...pointers.values()];pinch={d:Math.max(10,Math.hypot(u[0]-v[0],u[1]-v[1])),zoom,mid:[(u[0]+v[0])/2,(u[1]+v[1])/2]};blockClick=true;return;}
    if(pointers.size!==1)return;blockClick=false;const ray=rayAt(p);
    let type='tap';if(orbitOnly||e.button===2||e.button===1||e.shiftKey)type=mode==='build'&&e.shiftKey?'pan':'orbit';
    else if(mode==='paint')type=gl.pickDino(ray,hero)?'paint':'orbit';else if(mode==='build'&&tool==='paint')type='paint';
    gesture={id:e.pointerId,start:p,last:p,type,visited:new Set(),moved:false};
    if(type==='paint'){tx.begin(editContext());paintAt(p,gesture.visited);}if(type==='orbit')stage.classList.add('rotating');
  }
  function moveGesture(e){if(!pointers.has(e.pointerId)){if(mode==='paint'&&!orbitOnly&&e.pointerType==='mouse'&&gl.view){const h=gl.pickDino(rayAt(xy(e)),hero);hero.hover=h?.index??-1;hero.hoverTint=DinoGL.rgb(tool==='eraser'&&h?hero.model.cells[h.index].color:colours[colourIndex]);}return;}
    e.preventDefault();lastInput=performance.now();const p=xy(e);pointers.set(e.pointerId,p);
    if(pinch&&pointers.size>=2){const [u,v]=[...pointers.values()],mid=[(u[0]+v[0])/2,(u[1]+v[1])/2],d=Math.max(12,Math.hypot(u[0]-v[0],u[1]-v[1]));
      zoom=clamp(pinch.zoom*pinch.d/d,.68,1.85);const dx=mid[0]-pinch.mid[0],dy=mid[1]-pinch.mid[1];
      if(mode==='build')panBy(-dx*cam.h/screenH,-dy*cam.h/screenH);else{orbitTarget-=dx*.010;pitchTarget=clamp(pitchTarget+dy*.006,mode==='paint'?-1.05:.14,1.28);}pinch.mid=mid;return;}
    if(!gesture||gesture.id!==e.pointerId||blockClick)return;const g=gesture,dx=p[0]-g.last[0],dy=p[1]-g.last[1];if(Math.hypot(p[0]-g.start[0],p[1]-g.start[1])>5)g.moved=true;
    if(g.type==='tap'&&g.moved){g.type=mode==='build'?'pan':'orbit';}
    if(g.type==='orbit'){orbitTarget-=dx*.012;pitchTarget=clamp(pitchTarget+dy*.006,mode==='paint'?-1.05:.14,1.28);stage.classList.add('rotating');}
    else if(g.type==='pan'){panBy(-dx*cam.h/screenH,-dy*cam.h/screenH);}
    else if(g.type==='paint'){const steps=Math.min(60,Math.max(1,Math.ceil(Math.hypot(dx,dy)/5)));
      for(let n=1;n<=steps;n++)paintAt([g.last[0]+dx*n/steps,g.last[1]+dy*n/steps],g.visited);}
    g.last=p;
  }
  function endGesture(e,cancel=false){if(!pointers.has(e.pointerId))return;
    if(!cancel&&!pinch&&!blockClick&&gesture?.id===e.pointerId){const g=gesture,p=xy(e);
      if(g.type==='paint'&&(Math.abs(p[0]-g.last[0])+Math.abs(p[1]-g.last[1])>1))moveGesture(e);
      if(g.type==='tap'&&!g.moved){if(mode==='build'){tx.begin(editContext());paintAt(p,g.visited);}else if(mode==='explore')exploreAt(rayAt(p));}}
    pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;if(!pointers.size){blockClick=false;gesture=null;stage.classList.remove('rotating');finishEdit();}
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  }
  function rotate(delta){orbitTarget+=delta;audio.play('select');}
  function openDialog(kind,title){finishEdit();dialogKind=kind;$('dialog-title').textContent=title;$('dialog-content').replaceChildren();if(!dialog.open)dialog.showModal();return $('dialog-content');}
  function openAlbum(){page=0;albumDialog();}
  function albumDialog(){const wrap=openDialog('album',tr('gallery')),count=state.friends.length;
    if(!count){const empty=el('div','empty-gallery');empty.innerHTML='<div class="big-heart">'+icon('heart')+'</div>';const p=el('p');p.textContent=tr('savedEmpty');empty.append(p);wrap.append(empty);return;}
    const p=el('p','small-note');p.textContent=tr('pickFriend');wrap.append(p);const grid=el('div','gallery');wrap.append(grid);
    const saved=[...state.friends].reverse();for(const f of saved.slice(page*9,page*9+9)){const b=btn('','',dinoName(f.species),()=>{
      dialog.close();finishEdit();selected=f.species;state.species=selected;state.drafts[selected]={...f.paint};tx.stacks.delete('paint:'+selected);thumbCache.delete(selected);buildHero();focusId=f.id;setMode('paint',{force:true,silent:true});save();audio.play('select');});b.dataset.friend=f.id;
      const label=el('span');label.textContent=dinoName(f.species)+(f.baby?' ♥':'');b.append(photo(DinoPortrait(f.species,f.paint)),label);grid.append(b);}
    if(count>9){const bar=el('div','gallery-pager');const prev=btn('dialog-button',icon('left'),tr('back'),()=>{page--;albumDialog();}),next=btn('dialog-button',icon('right'),tr('next'),()=>{page++;albumDialog();});prev.disabled=page===0;next.disabled=(page+1)*9>=count;bar.append(prev,document.createTextNode((page+1)+' / '+Math.ceil(count/9)),next);wrap.append(bar);}}
  function settingRow(w,k,node){const row=el('div','row'),lab=el('label');lab.textContent=tr(k);const id='form-'+k;node.id=id;lab.htmlFor=id;row.append(lab,node);w.append(row);}
  function togg(w,k,field,cb){const inp=el('input');inp.type='checkbox';inp.checked=s[field];inp.onchange=()=>{s[field]=inp.checked;cb?.();save();};settingRow(w,k,inp);}
  function settingsDialog(){const w=openDialog('settings',tr('settings')),sel=el('select');for(const [k,n] of Object.entries({es:'Español',en:'English',nl:'Nederlands',pl:'Polski'})){const opt=el('option');opt.value=k;opt.textContent=n;sel.append(opt);}sel.value=s.lang;
    sel.onchange=()=>{s.lang=sel.value;audio.configure(s);save();syncUI();settingsDialog();};settingRow(w,'language',sel);
    const pres=el('div','preset');for(const [k,n] of Object.entries({eco:'Eco',balanced:'Balanced',beautiful:'Beautiful'})){const b=btn('','',n,()=>preset(k));b.textContent=n;pressed(b,s.preset===k);b.dataset.preset=k;pres.append(b);}settingRow(w,'graphics',pres);
    const volume=el('input');volume.type='range';volume.min=0;volume.max=100;volume.value=Math.round(s.volume*100);volume.oninput=()=>{s.volume=+volume.value/100;audio.configure(s);save();};volume.onchange=()=>audio.play('select');settingRow(w,'volume',volume);
    togg(w,'music','music',()=>audio.configure(s));togg(w,'overlay','overlay',()=>{$('stats').hidden=!s.overlay;lastTick=0;});
    const help=el('p','small-note');help.textContent=tr('controls');w.append(help);
    const note=el('p','small-note');note.textContent=(storageError?tr('storage'):tr('localHint'))+' '+tr('voiceHint');w.append(note);
    w.append(btn('reset-link',icon('lock')+' '+tr('reset'),tr('reset'),resetDialog));}
  function resetDialog(){const w=openDialog('reset',tr('reset')),a=12+Math.floor(Math.random()*13),b=3+Math.floor(Math.random()*5),answer=el('input');answer.type='number';answer.inputMode='numeric';answer.autocomplete='off';
    const row=el('div','row'),lab=el('label');answer.id='math';lab.htmlFor='math';lab.textContent=tr('solve')+' '+a+' × '+b;row.append(lab,answer);w.append(row);const bar=el('div','gallery-pager');
    const back=btn('dialog-button',tr('cancel'),tr('cancel'),settingsDialog),yes=btn('dialog-button primary',tr('confirm'),tr('confirm'),()=>{
      if(answer.value!==String(a*b))return;free(hero);hero=null;actors.forEach(free);actors=[];state=data.defaults();s=state.settings;selected=state.species;focusId=null;thumbCache.clear();tx.stacks.clear();tx.tx=null;audio.configure(s);
      initWorld();buildHero();setMode('paint',{force:true,silent:true});colourIndex=0;lastPaint='brush';tool='brush';syncUI();resetGovernor();$('stats').hidden=true;save();flush();dialog.close();greetBanner();});
    yes.disabled=true;answer.oninput=()=>yes.disabled=answer.value!==String(a*b);bar.append(back,yes);w.append(bar);}
  async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{hint(tr('fullscreenFail')+' '+tr('fullHint'));}}
  function wire(){
    $('home').onclick=home;$('home2').onclick=home;$('undo').onclick=()=>changeHistory(false);$('redo').onclick=()=>changeHistory(true);$('turn-l').onclick=()=>rotate(-Math.PI/5);$('turn-r').onclick=()=>rotate(Math.PI/5);
    $('action').onclick=()=>{touch();if(mode==='paint')bringLife();else if(mode==='build')setMode('explore');else if(mount)landRider();else findEgg();};
    $('turn-mode').onclick=()=>{orbitOnly=!orbitOnly;pressed($('turn-mode'),orbitOnly);if(orbitOnly)hint($('turn-mode').title);audio.play('select');};
    $('settings').onclick=settingsDialog;$('album').onclick=openAlbum;$('close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog&&!e.composedPath().some(n=>n===$('dialog-content'))){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
    dialog.addEventListener('close',()=>{dialogKind='';lastInput=performance.now();lastDraw=0;frameCount=frameSum=windowTime=0;});
    $('full').onclick=full;document.addEventListener('fullscreenchange',()=>{pressed($('full'),!!document.fullscreenElement);resizeNeeded=true;});
    $('sound').onclick=()=>{s.muted=!s.muted;updateSound();save();if(!s.muted)audio.play('select');};$('greet').onclick=()=>{touch();audio.greet();greetBanner();};
    window.addEventListener('pointerdown',touch,{capture:true,passive:true});window.addEventListener('keydown',touch,{capture:true,passive:true});
    canvas.addEventListener('pointerdown',startGesture);canvas.addEventListener('pointermove',moveGesture);canvas.addEventListener('pointerleave',()=>hero.hover=-1);canvas.addEventListener('pointerup',e=>endGesture(e));canvas.addEventListener('pointercancel',e=>endGesture(e,true));canvas.addEventListener('lostpointercapture',e=>endGesture(e,true));canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{e.preventDefault();lastInput=performance.now();zoom=clamp(zoom*Math.exp(e.deltaY*.0014),.68,1.85);},{passive:false});
    window.addEventListener('keydown',e=>{if(dialog.open||e.altKey||e.target.matches('input,select'))return;const k=e.key.toLowerCase();
      if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='y')){e.preventDefault();changeHistory(k==='y'||e.shiftKey);return;}
      if(['arrowleft','arrowright','arrowup','arrowdown','a','s','d','w','q','e','+','-','home'].includes(k)){e.preventDefault();
        if(k==='home')home();else if(k==='q'||(mode==='paint'&&k==='arrowleft'))orbitTarget-=.22;else if(k==='e'||(mode==='paint'&&k==='arrowright'))orbitTarget+=.22;
        else if(k==='+'||k==='-')zoom=clamp(zoom*(k==='+'?.9:1.1),.68,1.85);else if(mode==='paint')pitchTarget=clamp(pitchTarget+(k==='arrowup'?.08:-.08),-.1,1.1);else moveKeys.add(k);}
    });window.addEventListener('keyup',e=>moveKeys.delete(e.key.toLowerCase()));
    window.addEventListener('blur',()=>{moveKeys.clear();finishEdit();flush();});
    const ro=new ResizeObserver(()=>resizeNeeded=true);ro.observe(stage);
    document.addEventListener('visibilitychange',()=>{audio.pause(document.hidden);if(document.hidden){cancelAnimationFrame(raf);raf=0;moveKeys.clear();finishEdit();flush();}else if(!raf&&!lost){lastDraw=0;lastInput=performance.now();frameCount=frameSum=windowTime=0;raf=requestAnimationFrame(frame);}});
    window.addEventListener('pagehide',()=>{finishEdit();flush();audio.pause(true);});
    window.addEventListener('pageshow',()=>{audio.pause(document.hidden);if(!document.hidden&&!raf&&!lost){lastDraw=0;raf=requestAnimationFrame(frame);}});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);raf=0;finishEdit();flush();});
    canvas.addEventListener('webglcontextrestored',()=>location.reload());
  }
  function init(){audio.configure(s);
    try{gl=new DinoGL.Renderer(canvas);}catch(e){console.error(e);const err=$('gpu-error');err.hidden=false;err.textContent='Para jugar, activa la aceleración gráfica en Edge o Chrome y vuelve a abrir la isla.';return;}
    initWorld();buildHero();kid=actor('kid',{},world.spawn[0],world.spawn[2],1.29,-30);rider=actor('rider',{},0,0,1.15,-31);rider.shadow=0;posActor(kid);
    wire();syncUI();$('stats').hidden=!s.overlay;resize();updateCam(1);gl.draw(cam,[hero],[],budget(),0);
    greetBanner();audio.greet();if(!document.hidden)raf=requestAnimationFrame(frame);
  }
  init();
})();
