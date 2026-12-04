/* Poll controllers even in menus. Only the last device with intentional input
   owns movement. The renderer and the solver receive normalized water axes. */
class LagoonInput{
  constructor(api){
    this.api=api;this.keys=new Set();this.touchVector=[0,0];this.padVector=[0,0];this.target=null;
    this.touchId=null;this.tapId=null;this.padIndex=null;this.previous=new Map();this.connected=false;
    this.device=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';this.navAt=0;this.navDir='';
    this.pad=document.getElementById('joystick');this.knob=document.getElementById('knob');this.film=document.getElementById('film');
    const virtual=(on)=>{document.body.dataset.input=this.device;document.body.classList.toggle('has-touch',on);};
    this.present=()=>virtual(this.device==='touch');this.present();
    const activate=()=>api.activate();
    document.addEventListener('pointerdown',e=>{activate();this.choose(e.pointerType==='touch'||e.pointerType==='pen'?'touch':'mouse');},{capture:true});
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      activate();this.choose('keyboard');
      const key=e.key.toLowerCase(),mode=api.mode();
      if(key==='f2'){e.preventDefault();if(!e.repeat)api.action('debug');return;}
      if(key==='escape'){e.preventDefault();if(!e.repeat)api.action('back');return;}
      if(mode!=='play'){
        if(['arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();if(!e.repeat)api.nav(key.slice(5));}
        if((key==='enter'||key===' ')&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)api.action('confirm');}
        return;
      }
      if(['arrowup','arrowdown','arrowleft','arrowright','a','w','s','d',' ','x','shift'].includes(key)){
        e.preventDefault();this.target=null;this.keys.add(key);
        if(!e.repeat&&key==='x')api.action('bite');
        if(!e.repeat&&(key===' '||key==='shift'))api.action('boost');
      }
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
    this.pad.addEventListener('pointerdown',e=>{
      if(this.touchId!==null||api.mode()!=='play')return;
      this.choose('touch');this.touchId=e.pointerId;this.target=null;this.pad.setPointerCapture(e.pointerId);this.drag(e);e.preventDefault();
    });
    this.pad.addEventListener('pointermove',e=>{if(this.touchId===e.pointerId)this.drag(e);});
    const up=e=>{if(e.pointerId===this.touchId){this.touchId=null;this.touchVector=[0,0];this.knob.style.transform='';}};
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.pad.addEventListener(ev,up);
    this.film.addEventListener('pointerdown',e=>{
      if(api.mode()!=='play'||this.touchId!==null||this.tapId!==null||e.button!==0)return;
      this.tapId=e.pointerId;this.film.setPointerCapture(e.pointerId);this.aim(e);e.preventDefault();
    });
    this.film.addEventListener('pointermove',e=>{if(e.pointerId===this.tapId)this.aim(e);});
    this.film.addEventListener('pointerup',e=>{if(e.pointerId===this.tapId){this.aim(e);this.tapId=null;}});
    this.film.addEventListener('pointercancel',e=>{if(e.pointerId===this.tapId){this.tapId=null;this.target=null;}});
    window.addEventListener('gamepaddisconnected',e=>this.disconnect(e.gamepad.index));
    window.addEventListener('blur',()=>{this.clear();api.interrupt();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();api.interrupt();}});
    window.addEventListener('orientationchange',()=>this.clear());
  }
  choose(device){
    if(device===this.device)return;
    this.clear();this.device=device;this.present();this.api.deviceChanged?.();
  }
  aim(e){
    this.pointerX=e.clientX;this.pointerY=e.clientY;this.point();
  }
  point(){
    const r=this.film.getBoundingClientRect();
    const [localX,,worldZ]=surface((this.pointerX-r.left)/r.width,(this.pointerY-r.top)/r.height);
    const bounds=HABITAT.bounds, margin=.38;
    const x=CW_LIMIT(localX+this.api.filmCenter(),bounds.left+margin,bounds.right-margin);
    this.target={x,z:CW_LIMIT(worldZ,shoreBack(x)+margin,shoreFront(x)-margin)};
  }
  drag(e){const r=this.pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),z=(e.clientY-r.top-r.height/2)/(r.height*.36),len=Math.max(1,Math.hypot(x,z));
    this.touchVector=[x/len,z/len];this.knob.style.transform='translate('+this.touchVector[0]*r.width*.24+'px,'+this.touchVector[1]*r.height*.24+'px)';}
  clear(){this.keys.clear();this.touchVector=[0,0];this.padVector=[0,0];this.target=null;this.touchId=null;this.tapId=null;this.boostPulse=false;this.blockHeld=true;if(this.knob)this.knob.style.transform='';}
  disconnect(index){
    this.previous.delete(index);
    if(index===this.padIndex){this.padIndex=null;this.connected=false;if(this.device==='gamepad'){this.clear();this.api.interrupt('controller');}}
  }
  poll(ts){
    let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected&&p.mapping==='standard');}catch{}
    if(this.padIndex!==null&&!pads.some(p=>p.index===this.padIndex))this.disconnect(this.padIndex);
    this.connected=pads.length>0;
    for(const p of pads){
      const states=p.buttons.map(b=>!!(b.pressed||b.value>.50)),last=this.previous.get(p.index)||[],edge=i=>states[i]&&!last[i];
      const ax=p.axes[0]||0,ay=p.axes[1]||0,mag=Math.hypot(ax,ay),dz=.20,norm=mag>dz?Math.min(1,(mag-dz)/(1-dz)):0;
      let x=norm*ax/(mag||1),y=norm*ay/(mag||1);
      if(states[12]||states[13]||states[14]||states[15]){
        x=Number(states[15])-Number(states[14]);y=Number(states[13])-Number(states[12]);const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;
      }
      const stickChanged=Math.hypot(x-(last.x||0),y-(last.y||0))>.035;
      const intentional=states.some((_,i)=>edge(i))||(norm>.06&&stickChanged);
      this.previous.set(p.index,Object.assign(states,{x,y}));
      if(intentional){this.choose('gamepad');this.padIndex=p.index;this.api.activate();}
      if(this.padIndex!==p.index||this.device!=='gamepad')continue;
      if(!states[7]&&Math.hypot(x,y)<.01)this.blockHeld=false;
      const mode=this.api.mode();
      if(edge(9)){this.api.action('pause');continue;}
      if(edge(1)){this.api.action('back');continue;}
      if(mode!=='play'){
        if(edge(0)){this.api.action('confirm');continue;}
        const dir=Math.max(Math.abs(x),Math.abs(y))>.53?(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up')):'';
        if(dir&&(dir!==this.navDir||ts>this.navAt)){this.api.nav(dir);this.navAt=ts+(dir===this.navDir?165:380);}
        this.navDir=dir;
      }else{
        if(this.blockHeld&&stickChanged&&norm>.06)this.blockHeld=false;
        this.padVector=this.blockHeld?[0,0]:[x,y];
        if(edge(2))this.api.action('bite');
        if(edge(7))this.api.action('boost');
      }
    }
  }
  rumble(name,enabled){
    if(!enabled||this.device!=='gamepad'||this.padIndex===null)return;
    try{const pad=navigator.getGamepads()[this.padIndex],act=pad?.vibrationActuator;
      const promise=act?.playEffect?.('dual-rumble',{duration:name==='grow'?170:65,weakMagnitude:name==='grow'?.23:.12,strongMagnitude:.07});promise?.catch?.(()=>{});
    }catch{}
  }
  read(body){
    let x=0,z=0;
    // A held pointer steers toward the ground currently underneath it. A tap
    // that has already ended keeps the world-space destination it selected.
    if(this.tapId!==null&&this.touchId===null)this.point();
    if(this.device==='gamepad')[x,z]=this.padVector;
    else if(this.touchId!==null)[x,z]=this.touchVector;
    else if(this.target){x=this.target.x-body.x;z=this.target.z-body.z;const d=Math.hypot(x,z);
      if(d<.23){this.target=null;x=z=0;}else{const l=Math.max(1,d);x/=l;z/=l;}}
    else{const k=this.keys;x=+(k.has('d')||k.has('arrowright'))-+(k.has('a')||k.has('arrowleft'));z=+(k.has('s')||k.has('arrowdown'))-+(k.has('w')||k.has('arrowup'));}
    const len=Math.max(1,Math.hypot(x,z)),pulse=!!this.boostPulse;this.boostPulse=false;
    return {dx:x/len,dz:z/len,stroke:pulse};
  }
}
