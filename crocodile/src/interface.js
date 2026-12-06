const ICONS={
 push:'<path d="M3 12h18M8 7l-5 5 5 5m8-10 5 5-5 5" stroke-width="2.8"/>',
 grow:'<path d="M8 10V7a4 4 0 0 1 8 0v3" stroke-width="2.6"/><rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor" stroke="none"/><circle cx="12" cy="15.5" r="1.6" fill="#ffe4a0" stroke="none"/>',
 fixed:'<path d="M7.5 13.5v-7a1.5 1.5 0 0 1 3 0v4.3-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6.2-4.1a1.5 1.5 0 0 1 3 0V14c0 4.5-2.6 7.5-6.4 7.5-3 0-5.3-1.6-7-4l-3.3-4.3c-1.1-1.6.7-3.3 2-2.1l2.7 2.4Z" fill="currentColor" stroke-width=".7"/>',
 play:'<path d="m8 4 12 8-12 8z" fill="currentColor" stroke-width="1"/>',pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 gear:'<path d="m10 3 4 0 .6 2.3 2.2.9 2.1-1.1 2 3.4-1.7 1.7.3 2.1 1.3 1.5-2 3.5-2.2-.6-1.8 1-.7 2.1h-4l-.6-2.1-1.9-1-2.2.6-2-3.5 1.5-1.6.2-2L3.4 8.5l2-3.4 2.1 1.1 2.1-.9z"/><circle cx="12" cy="12" r="3"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>',back:'<path d="m14 5-7 7 7 7"/>',restart:'<path d="M5 9a8 8 0 1 1-1 6M4 4v6h6"/>',
 egg:'<path d="M18.5 14.8c0 4-2.8 6.2-6.6 6.2s-6.3-2.6-6.3-6.2C5.6 10 9.5 3 12 3s6.5 7 6.5 11.8Z"/><path d="m6.8 12.2 3.1 1.7 2.5-2.8 2.3 1.6 2.6-1.3"/>',
 leaf:'<path d="M4 18c0-9 6-14 16-14 0 11-6 16-13 15"/><path d="M3 21 16 8m-6 6-1-4m4 1 4 0"/>',
 wave:'<path d="M2 17c2 0 3-3 5-3 2 0 2.7 3 5 3s3-3 5-3 3 3 5 3M4 11l3-6 3 6m1 0 3-8 4 8"/>',
 crown:'<path d="m3 7 5 4 4-7 4 7 5-4-3 12H6z"/><path d="M7 16h10"/>',
 star:'<path d="m12 2 2.4 7.5L22 12l-7.6 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
 gamepad:'<path d="M7 7h10c2 0 3 2 4 7s-1 6-3 4l-3-3H9l-3 3c-2 2-4 1-3-4s2-7 4-7z"/><path d="M8 9v4m-2-2h4m5-1h.1m2 2h.1"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2 2 2 6 0 8m3-10c3 3 3 9 0 12"/>',
 fish:'<path d="M2 12c5-7 11-7 15-1l5-4v10l-5-4c-4 6-10 6-15-1z"/><circle cx="6" cy="11" r=".8"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 7.5-1.9 6.1-5.1 2.9 1.9-6.1z"/>',
 book:'<path d="M3 6q5-2 9 1 5-3 9-1v13q-5-2-9 1-4-3-9-1zM12 7v13"/>'
};
function glyph(name,cl=''){return '<svg class="ico '+cl+'" viewBox="0 0 24 24" aria-hidden="true">'+ICONS[name]+'</svg>';}
const STAGE_SIGNS=['egg','leaf','wave','crown'];
const LANGUAGE_NAMES={auto:'◉',en:'English',es:'Español',nl:'Nederlands',pl:'Polski'};
class LagoonUI{
  constructor(api){
    this.api=api;this.mode='title';this.origin='title';this.index=0;this.toastEnd=0;
    this.panel=document.getElementById('panel');this.overlay=document.getElementById('overlay');this.toast=document.getElementById('toast');
    this.panel.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)this.command(b.dataset.act);});
    const pause=document.getElementById('pause');
    pause.innerHTML=glyph('pause');
    pause.addEventListener('click',()=>this.show('pause'));
    document.getElementById('avatar').src=ICON_ART.portrait;
    this.show('title');
  }
  applyLanguage(){
    this.lang=gameLanguage(this.api.options.lang,navigator.languages);
    this.words=WORDS[this.lang];
    document.documentElement.lang=this.lang;
    document.title=GAME_TITLE+' · '+this.words.lagoon;
  }
  buttons(){return [...this.panel.querySelectorAll('button[data-act]')];}
  button(act,name,label,main=false){return '<button type="button" data-act="'+act+'" class="btn '+(main?'primary':'')+'">'+glyph(name)+label+(main&&this.mode==='title'?glyph('arrow','arrow-end'):'')+'</button>';}
  select(index,focus=false){
    const list=this.buttons();if(!list.length)return;
    this.index=(index+list.length)%list.length;
    list.forEach((b,i)=>b.dataset.selected=String(i===this.index&&this.api.input()?.device==='gamepad'));
    if(focus){list[this.index].focus({preventScroll:true});list[this.index].scrollIntoView({block:'nearest'});}
  }
  nav(dir){
    if(CiccioWorldMenu.nav(dir==='left'||dir==='up'?-1:1))return;
    if(this.mode==='play')return;
    const list=this.buttons(),active=list.indexOf(document.activeElement);
    if(active>=0)this.index=active;
    const id=list[this.index]?.dataset.act;
    if(this.mode==='settings'&&(dir==='left'||dir==='right')&&id?.startsWith('set-')){this.setting(id.slice(4),dir==='right'?1:-1);return;}
    this.select(this.index+((dir==='left'||dir==='up')?-1:1),true);
  }
  show(mode,reason=''){
    const old=this.mode;
    if(mode==='settings'||mode==='help'||mode==='confirm')this.origin=old==='settings'||old==='help'||old==='confirm'?this.origin:old;
    this.mode=mode;document.body.dataset.mode=mode;this.api.modeChanged(old,mode);
    this.applyLanguage();
    this.overlay.className=mode==='title'?'title':'';this.reason=reason;
    if(mode==='play'){this.toast.hidden=true;this.panel.innerHTML='';document.activeElement?.blur?.();this.hud(true);return;}
    this.toast.hidden=true;this.renderPanel();this.select(0,this.api.input()?.device==='gamepad');
    this.hud(true);
  }
  renderPanel(){
    const q=this.words,m=this.mode,btn=(...a)=>this.button(...a);
    const has=this.api.hasSave(),o=this.api.options;let html='';
    const worlds='<button class="btn world-trigger" type="button" data-act="worlds" data-world-menu><span data-world-stamp>'+ToyIcons.svg('islandMap',26)+'</span><span data-world-label>'+CiccioWorldMenu.label()+'</span></button>';
    if(m==='title'){
      html='<div class="title-sign"><img class="title-mascot" src="'+ICON_ART.portrait+'" alt=""><div class="location">'+q.lagoon+'</div></div><h1>'+GAME_TITLE+'</h1><div class="menu-actions">'+
        btn('start','play',has?q.continue:q.play,true)+(has?btn('fresh','restart',q.fresh):'')+btn('options','gear',q.options)+worlds+'</div>'+
        '<div class="title-bottom">'+glyph('gamepad')+'<span id="pad-prompt">'+(this.api.input()?.device==='gamepad'?q.inputPad:q.padHint)+'</span></div>';
    }else if(m==='settings'){
      const rows=['lang','music','sfx','mute','voice','vibrate','guides','reduced'];
      const labels=[q.language,q.music,q.sound,q.mute,q.voice,q.vibe,q.guides,q.reduced];
      html='<div class="menu-head"><h2>'+q.options+'</h2>'+glyph('gear')+'</div><div class="settings-grid">'+rows.map((k,i)=>{
        const v=o[k],value=k==='lang'?(v==='auto'?q.auto:LANGUAGE_NAMES[v]):(k==='music'||k==='sfx')?Math.round(v*100)+'%':(v?q.on:q.off);
        return '<button class="setting" data-act="set-'+k+'"><span>'+labels[i]+'</span><strong>‹ &nbsp;'+value+'&nbsp; ›</strong></button>';}).join('')+'</div>'+btn('back','back',q.back);
    }else if(m==='pause'){
      html='<div class="menu-head"><h2>'+q.paused+'</h2>'+glyph('pause')+'</div><div class="menu-actions">'+btn('resume','play',q.resume,true)+btn('options','gear',q.options)+btn('help','help',q.help)+btn('fresh','restart',q.fresh)+worlds+'</div>'+
        '<div class="menu-note">'+(this.reason==='controller'?q.controller:this.api.storable()?q.local:q.offline)+'</div>';
    }else if(m==='confirm'){
      html='<div class="menu-head"><h2>'+q.confirm+'</h2></div><p class="desc">'+q.replace+'</p><div class="menu-actions">'+btn('back','back',q.keep,true)+btn('new','restart',q.yes)+'</div>';
    }else if(m==='help'){
      const g=this.api.adv();
      const grid=Object.entries(FAUNA).map(([k,s],i)=>'<div class="guide-entry '+(s.tier>g.build.stage?'later':'')+'"><img src="'+ICON_ART[s.art]+'" alt=""><span>'+q.species[i]+'</span><b>'+(g.discovered.has(k)?'✓':glyph(STAGE_SIGNS[s.tier]))+'</b></div>').join('');
      html='<div class="menu-head"><h2>'+q.help+'</h2>'+glyph('compass')+'</div><div class="field-guide">'+grid+'</div><p class="desc">'+q.how+'</p>'+propCueLegend(this.lang)+btn('back','back',q.back,true);
    }else if(m==='win'){
      html='<div class="centered"><div class="portrait"><img src="'+ICON_ART.portrait+'" alt=""></div><div class="menu-head"><h2>'+q.wins+'</h2></div><div class="rule" style="justify-content:center"><span></span></div>'+btn('resume','crown',q.again,true)+'</div>';
    }
    this.panel.innerHTML=html;
  }
  setting(k,delta){
    const o=this.api.options;
    if(k==='lang'){const all=Object.keys(LANGUAGE_NAMES);o.lang=all[(all.indexOf(o.lang)+delta+all.length)%all.length];this.applyLanguage();}
    else if(k==='music'||k==='sfx'){const n=Math.round(o[k]*10)+delta;o[k]=(delta>0&&n>10?0:Math.max(0,Math.min(10,n)))/10;}
    else o[k]=!o[k];
    this.api.saveOptions();this.renderPanel();this.select(this.index,this.api.input()?.device==='gamepad');this.hud(true);
  }
  command(cmd){
    const list=this.buttons(),at=list.findIndex(x=>x.dataset.act===cmd);if(at>=0)this.index=at;
    this.api.activate();this.api.audio.event('tap');
    if(cmd.startsWith('set-')){this.setting(cmd.slice(4),1);return;}
    if(cmd==='fresh'){this.show('confirm');return;}
    if(cmd==='new'){this.api.newGame();this.show('play');return;}
    if(cmd==='start'||cmd==='resume'){this.show('play');return;}
    if(cmd==='back'){
      if(['settings','help','confirm'].includes(this.mode))this.show(this.origin);
      else if(this.mode==='play')this.show('pause');else if(this.mode==='pause'||this.mode==='win')this.show('play');
      return;
    }
    if(cmd==='options')this.show('settings');if(cmd==='help')this.show('help');
  }
  action(act){
    if(CiccioWorldMenu.action(act))return;
    if(act==='confirm'){if(this.mode!=='play')this.buttons()[this.index]?.click();return;}
    if(act==='pause'){if(this.mode==='play')this.show('pause');else if(this.mode==='pause'||this.mode==='win')this.show('play');else if(this.mode==='title')this.command('start');else this.command('back');return;}
    if(act==='back'){this.command('back');return;}this.api.playAction(act);
  }
  cue(text,sign,duration,t){
    if(this.mode!=='play')return;this.toast.innerHTML='<div class="toast-card">'+glyph(sign)+text+'</div>';this.toast.hidden=false;this.toastEnd=t+duration;
  }
  hud(force=false){
    const a=this.api.adv(),q=this.words,i=a.build.stage,dev=this.api.input()?.device||'keyboard';
    const food=this.api.onShore()?'sandcrab':a.crowned?(a.target?.kind||'sunfin'):EVOLUTION[i].food;
    const sig=[a.xp,a.crowned,a.sunVisits,i,food,dev,this.lang].join('|');
    if(!force&&this.hudKey===sig)return;this.hudKey=sig;
    const art=FAUNA[food].art;
    document.getElementById('food-image').src=ICON_ART[art];
    document.getElementById('food-verb').textContent=a.crowned?q.free:q.food;
    document.getElementById('food-name').textContent=q.species[Object.keys(FAUNA).indexOf(food)];
    document.getElementById('current-stage').textContent=q.stage[i];
    const pct=i===3&&!a.crowned?(a.sunVisits?62:16):Math.round(100*a.build.progress),track=document.getElementById('growth-track');
    track.setAttribute('aria-label',q.growth);track.setAttribute('aria-valuenow',pct);
    document.getElementById('growth-ink').style.width=pct+'%';
    document.getElementById('timeline').innerHTML=STAGE_SIGNS.map((k,n)=>'<span class="medal '+(i===n?'live':i>n?'earned':'')+'" title="'+q.stage[n]+'" aria-label="'+q.stage[n]+'">'+glyph(k)+'</span>').join('');
    document.getElementById('pause').setAttribute('aria-label',q.paused);
    document.getElementById('joystick').setAttribute('aria-label',q.swipe);
    document.getElementById('device-cue').innerHTML=dev==='gamepad'?glyph('gamepad')+' LS · '+q.steer+' &nbsp; <kbd>X</kbd> '+q.bite:dev==='mouse'?glyph('compass')+' '+q.steer:'<kbd>WASD</kbd> <span> / </span> <kbd>↑↓←→</kbd> '+q.steer;
    const prompt=document.getElementById('pad-prompt');if(prompt)prompt.textContent=dev==='gamepad'?q.inputPad:q.padHint;
  }
  tick(t){this.hud();if(!this.toast.hidden&&t>=this.toastEnd)this.toast.hidden=true;}
}
