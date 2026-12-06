(() => {
  'use strict';

  const canvas = document.getElementById('garden');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const WIDTH = 1000;
  const HEIGHT = 620;
  const camera = window.GardenCamera;
  const guide = window.GardenGuide;
  const SAVE_KEY = 'ciccio.flower.garden.v1';
  const SHAPES = ['circle', 'diamond', 'star'];
  const SPEED = 235;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const channel = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
  const flower = (x, y, kind, open, symbol = '') => ({ x, y, kind, open, symbol, glow: false });
  const buds = [
    flower(290, 335, 'hibiscus', 0), flower(595, 320, 'orchid', 0), flower(800, 395, 'paradise', 0)
  ];
  const stations = [
    flower(250, 425, 'plumeria', 1, 'circle'), flower(505, 480, 'ginger', 1, 'diamond'),
    flower(680, 535, 'lotus', 1, 'star')
  ];
  const wild = [flower(1270,385,'lotus',0), flower(1585,454,'lotus',0),
    flower(2180,360,'orchid',0), flower(2490,425,'hidden',0)];
  const reached = new Set([0]);
  const regionAt = x => x >= 1870 ? 2 : x >= 1020 ? 1 : 0;
  let lastRegion=0;
  const secretOrchid = flower(380, 245, 'hidden', 0);
  const giantFlower = { x: 515, y: 190 };
  const perch = i => ({ x: giantFlower.x + (i ? 20 : -20), y: giantFlower.y - 7 });
  const player = (kind, x, facing) => ({
    kind, x, y: 385, facing, pollen: kind === 'bee', target: null, wait: 0,
    touching: null, nextShare: 0, assist: false, markerVisited: false,
    landed: false, landWait: 0, steering: false
  });
  const players = [player('bee', 390, 1), player('butterfly', 475, -1)];
  const scene = { flowers: [...buds, ...stations, ...wild], players, particles: [], giant: 0, together: false, giantPulse: 0 };
  const controllers = [null, null]; // One physical input per insect, always in bee / butterfly order.
  const padHistory = new Map();
  const previousPads = new Map();
  const keys = new Set();
  const moveKeys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS']);
  let progress = { buds: [false, false, false], wild: wild.map(()=>false), landed:false, secrets: 0 };
  let started = false, paused = false, preferred = 0, time = 0;
  let trail = [], trailStep = 0, trailPhase = 'idle', trailOwner = 0, previewLeft = 0;
  let secretVisible = false, announcement = '', announcementUntil = 0;
  let lastHud = '', domTimer = 0, lastTime = 0, scale = 1, marginX = 0, marginY = 0;
  let audio = null, muted = false, resumePending = false;
  try { muted = localStorage.getItem(SAVE_KEY + '.muted') === 'true'; } catch { /* Optional preference. */ }

  function unlockAudio() {
    guide.unlock();
    if (muted || !window.AudioContext) return;
    try {
      if (!audio) audio = new AudioContext();
      if (audio.state === 'suspended' && !resumePending) {
        resumePending = true;
        audio.resume().catch(() => {}).finally(() => { resumePending = false; });
      }
    } catch { /* Be fully playable with audio disabled by the browser. */ }
  }
  window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { capture: true });

  const melodies = {
    pollen: [784, 988], bloom: [523, 659, 784], giant: [392, 523, 659, 784, 1047],
    trail: [880], secret: [523, 698, 880, 1047, 1397]
  };
  function chime(event) {
    if (muted || !audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    melodies[event].forEach((frequency, index) => {
      const start = now + .085 * index, gain = audio.createGain(), note = audio.createOscillator();
      note.type = 'sine'; note.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.043, start + .013);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .29);
      note.connect(gain); gain.connect(audio.destination);
      note.start(start); note.stop(start + .3);
      note.onended = () => { note.disconnect(); gain.disconnect(); };
    });
  }

  function readProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!value || value.version !== 1) return;
      if (Array.isArray(value.buds)) progress.buds = buds.map((_, i) => value.buds[i] === true);
      progress.landed=value.landed===true;
      if (Array.isArray(value.wild)) progress.wild = wild.map((_,i)=>value.wild[i] === true);
      if (Number.isSafeInteger(value.secrets)) progress.secrets = clamp(value.secrets, 0, 1000000);
    } catch { /* Local storage can be unavailable in private or offline documents. */ }
  }

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, ...progress })); }
    catch { /* The garden remains playable in memory. */ }
  }

  function showOrchid() {
    if (!secretVisible) scene.flowers.push(secretOrchid);
    secretVisible = true;
  }

  readProgress();
  buds.forEach((f, i) => { f.open = Number(progress.buds[i]); });
  wild.forEach((f,i)=>{f.open=Number(progress.wild[i]);f.glow=!progress.wild[i];});
  if (progress.secrets) { showOrchid(); secretOrchid.open = 1; }
  const countBlooms = () => progress.buds.filter(Boolean).length;
  scene.giant = Number(countBlooms() === 3);
  const role = binding => binding?.type || 'helper';
  const padKey = pad => pad.index + ':' + pad.id;

  const FLOWER_BEDS = 1;
  const WATERFALL = 2;
  const phone=window.GardenPhone, options=document.getElementById('garden-options');
  let viewWidth=WIDTH, bedIndex=0, nurseryOrigin=0;
  let level, meadowPlayers;
  const care=window.Nursery;
  let nextCareSpeech=0, lastCareCue='';
  function localSeat(){
    const bound=controllers.findIndex(b=>b?.type==='touch' || b?.type==='keyboard');
    return bound<0?preferred:bound;
  }
  function changeBed(step){
    bedIndex=clamp(bedIndex+step,0,care.beds.length-1);
    announcementUntil=0;hud();
  }
  document.getElementById('prev-bed').onclick=()=>changeBed(-1);
  document.getElementById('next-bed').onclick=()=>changeBed(1);
  const dock=document.getElementById('touch-tools');
  care.tools.forEach((key,index)=>{
    const button=dock.children[index], icon=document.createElement('canvas');
    icon.width=icon.height=72;icon.setAttribute('aria-hidden','true');
    care.drawGlyph(icon.getContext('2d'),key,36,36,70);
    button.prepend(icon);
    button.onclick=()=>{
      if(paused)return;
      const seat=bindLocal('touch');
      if(seat>=0)care.selectTool(seat,index);
      hud();
    };
  });
  function careCue(key,success){
    say(key,4);
    // Cleaning a pile takes several actions. Let the child hear the whole hint.
    if(key!==lastCareCue || time>=nextCareSpeech){
      guide.say([key]);
      lastCareCue=key;
      nextCareSpeech=time+guide.duration([key])+2;
    }
    if(success)chime(key==='bouquet'?'secret':'bloom');
  }
  function changeLevel(){
    if (!paused) openLevel(level === FLOWER_BEDS ? WATERFALL : FLOWER_BEDS);
  }
  function openLevel(destination){
    level = destination;
    const entering = level === FLOWER_BEDS;
    if(entering){
      bedIndex=0;
      meadowPlayers=players.map(p=>({...p}));
      players.forEach((p,i)=>Object.assign(p,player(p.kind,310+i*74,i?-1:1),{pollen:false}));
      if(!controllers.some(Boolean))controllers[preferred]={type:navigator.maxTouchPoints?'touch':'keyboard',provisional:true};
      started=true;scene.started=true;
    }else{
      care.leave();players.forEach((p,i)=>Object.assign(p,meadowPlayers[i]));
    }
    keys.clear();announcementUntil=0;lastCareCue='';
    guide.say(entering?['nursery',...hint()]:hint());hud();
  }
  function hud() {
    const bloomed = countBlooms();
    const phaseMessage = trailPhase === 'preview' ? 'remember' : trailPhase === 'seek' ? 'follow' : '';
    const message = !started ? 'ready' : paused ? 'paused' : time < announcementUntil
      ? announcement : (level===WATERFALL && phaseMessage) || hint()[0];
    const detail = {
      level, bed:bedIndex, closeUp:viewWidth<850, tool:care.selected[localSeat()], careCount:care.beds.filter(b=>b.stage===1 && !b.rubbish).length, message, bloomed, giant: bloomed === 3, roles: controllers.map(role),
      padNumbers: controllers.map(b => b?.type === 'controller' ? b.number : null),
      joins: controllers.filter(b => b?.type === 'controller').length,
      trail: [...trail], trailStep, challenge: ['preview', 'seek'].includes(trailPhase),
      phase: trailPhase, hideTrail: trailPhase === 'seek', secret: secretVisible,
      hints: Math.max(0, Math.ceil(previewLeft)), remembered: progress.secrets, started, paused, muted,
      firstSeat: preferred, together: scene.together, region:lastRegion, wild:[...progress.wild]
    };
    const signature = JSON.stringify(detail);
    if (signature !== lastHud) {
      lastHud = signature;
      Object.assign(canvas.dataset, { level, started, paused, bloomed, phase: trailPhase, trailStep, secret: secretVisible, together: scene.together });
      channel('garden:hud', detail);
    }
  }

  function say(message, seconds = 2) { announcement = message; announcementUntil = time + seconds; }
  function hint(seat=preferred) {
    if(level===FLOWER_BEDS){
      if(phone.matches && viewWidth<850)return [care.hint(care.beds[bedIndex])];
      return [care.hint(players[controllers[seat]?seat:1-seat])];
    }
    if(!started)return ['ready'];
    if(trailPhase==='preview' || trailPhase==='seek')return ['remember',...trail,'follow'];
    const region=regionAt(players[controllers[seat]?seat:1-seat].x);
    if(region===2)return [progress.wild.slice(2).every(Boolean)?'done':'grove'];
    if(region===1)return [progress.wild.slice(0,2).every(Boolean)?'groveNext':'pond'];
    return [countBlooms()<3?'flowers':progress.landed?'east':'giant'];
  }
  function speakHint(seat) {guide.unlock();guide.say(hint(seat));}
  function start() {
    if (!started) {
      started=true; scene.started=true;
      const b=controllers.find(Boolean);
      guide.say([b?.type==='controller'?'pad':b?.type==='touch'?'touch':'keyboard',...hint()]);
      say(countBlooms()===3?'giant':'flowers');
    }
    hud();
  }

  function setPause(value) {
    if (!started) return;
    paused = value;
    guide.configure({language:document.documentElement.lang,muted,paused});
    if(!paused)speakHint();
    keys.clear();
    hud();
  }

  function swap() {
    [controllers[0], controllers[1]] = [controllers[1], controllers[0]];
    preferred = 1 - preferred;
    if (trailOwner !== null) trailOwner = 1 - trailOwner;
    for (const [i, binding] of controllers.entries()) {
      if (binding?.type === 'controller') padHistory.set(binding.key, { seat: i, number: binding.number });
      players[i].target = null;
    }
    hud();
  }

  function chooseSlot() {
    return controllers[preferred] === null ? preferred : controllers[1 - preferred] === null ? 1 - preferred : -1;
  }

  function bindLocal(type) {
    let i = controllers.findIndex(b => b?.type === 'keyboard' || b?.type === 'touch');
    if (i < 0) i = chooseSlot();
    if (i < 0) return -1;
    controllers[i] = { type };
    start();
    return i;
  }

  function joinPad(pad) {
    const key = padKey(pad);
    let i = controllers.findIndex(b => b?.key === key);
    if (i >= 0) return i;
    const remembered = padHistory.get(key);
    const provisional = controllers.findIndex(b => b?.provisional);
    if (remembered && (!controllers[remembered.seat] || controllers[remembered.seat].provisional)) i = remembered.seat;
    else i = provisional >= 0 ? provisional : chooseSlot();
    // A second physical controller can take over the keyboard/touch seat.
    if (i < 0) i = controllers.findIndex(b => b?.type !== 'controller');
    if (i < 0) return -1;
    const numbers = controllers.filter(b => b?.type === 'controller').map(b => b.number);
    const number = remembered && !numbers.includes(remembered.number) ? remembered.number : numbers.includes(1) ? 2 : 1;
    controllers[i] = { type: 'controller', key, number, dx: 0, dy: 0 };
    padHistory.set(key, { seat: i, number });
    players[i].target = null;
    start();
    if(controllers.every(b=>b?.type==='controller'))guide.say(['both',...hint(i)]);
    return i;
  }

  function newPattern() {
    const length = Math.min(5, 3 + progress.secrets);
    const order = [...SHAPES];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    while (order.length < length) {
      const choices = SHAPES.filter(shape => shape !== order[order.length - 1]);
      order.push(choices[Math.floor(Math.random() * choices.length)]);
    }
    return order;
  }

  function beginTrail(owner) {
    if (paused) return;
    start();
    if (trailPhase !== 'seek' && trailPhase !== 'preview') {
      trail = newPattern();
      trailStep = 0;
    }
    if (Number.isInteger(owner) && owner >= 0) trailOwner = owner;
    else {
      const local = controllers.findIndex(b => b?.type === 'keyboard' || b?.type === 'touch');
      trailOwner = local >= 0 ? local : controllers[1] ? 1 : controllers[0] ? 0 : null;
    }
    previewTrail(false);
    announcementUntil = time;
    hud();
  }

  function previewTrail(retry) {
    trailPhase='preview';
    const spoken=[retry?'retry':'remember',...trail];
    previewLeft=Math.max(trail.length*1.25+1.1, guide.duration(spoken)+.4);
    guide.say(spoken);
  }

  function restart() {
    progress.landed=false; progress.wild=wild.map(()=>false);
    wild.forEach(f=>{f.open=0;f.glow=true;});
    reached.clear(); reached.add(0); lastRegion=0; camera.reset();
    progress.buds = [false, false, false];
    for (const f of buds) f.open = 0;
    scene.giant = 0; scene.giantPulse = 0; scene.together = false;
    scene.particles.length = 0;
    trailPhase = 'idle'; trail = []; trailStep = 0; previewLeft = 0;
    players.forEach((p, i) => Object.assign(p, player(p.kind, i === 0 ? 390 : 475, i === 0 ? 1 : -1)));
    save();
    paused = false;
    start();
    guide.say(['flowers']); say('flowers'); hud();
  }

  window.addEventListener('garden:action', e => {
    switch (e.detail) {
      case 'level': changeLevel(); break;
      case 'start':
        if (!controllers.some(Boolean)) controllers[preferred] = { type: navigator.maxTouchPoints ? 'touch' : 'keyboard', provisional: true };
        start(); break;
      case 'listen': speakHint(); break;
      case 'language': guide.configure({language:document.documentElement.lang,muted,paused}); speakHint(); break;
      case 'swap': swap(); break;
      case 'trail': beginTrail(); break;
      case 'replay': restart(); break;
      case 'pause': setPause(true); break;
      case 'resume': setPause(false); break;
      case 'sound':
        muted = !muted;
        try { localStorage.setItem(SAVE_KEY + '.muted', String(muted)); } catch { /* Optional preference. */ }
        guide.configure({language:document.documentElement.lang,muted,paused});
        if (!muted) { unlockAudio();speakHint(); }
        hud(); break;
    }
  });

  guide.configure({language:document.documentElement.lang,muted,paused});
  document.addEventListener('toggle',event=>{
    if(event.target.id==='world-menu' && event.target.open)guide.stop();
  },true);

  function particles(at, type, count) {
    for (let i = 0; i < count && scene.particles.length < 95; i++) {
      const radius = Math.random() * 7, angle = Math.random() * Math.PI * 2;
      const speed = 16 + Math.random() * 36;
      scene.particles.push({ x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 9, life: 1,
        decay: 0.6 + Math.random() * .55, type });
    }
  }

  function pollenLine(from, to) {
    const length = distance(from, to);
    const n = Math.min(22, Math.ceil(length / 11));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      particles({ x: from.x + (to.x-from.x)*t, y: from.y + (to.y-from.y)*t - Math.sin(Math.PI*t)*14 }, 'pollen', 1);
    }
  }

  function nearest(at, list) {
    let best = null, closest = Infinity;
    for (const item of list) {
      const d = distance(at, item);
      if (d < closest) { best = item; closest = d; }
    }
    return best;
  }

  function steer(p, dx, dy, dt, speed = SPEED) {
    const length = Math.hypot(dx, dy);
    if (!length) return;
    const stride = speed * dt / Math.max(1, length);
    p.x = clamp(p.x + dx * stride, 42, (level===FLOWER_BEDS?WIDTH:camera.worldWidth)-42);
    p.y = clamp(p.y + dy * stride, 72, HEIGHT-38);
    if (Math.abs(dx) > .09) p.facing = dx > 0 ? 1 : -1;
  }

  function flyTo(p, target, dt, speed) {
    const dx = target.x-p.x, dy = target.y-p.y, length = Math.hypot(dx, dy);
    if (length <= 2) return;
    const reach = Math.min(speed, length / dt);
    steer(p, dx / length, dy / length, dt, reach);
  }

  function interact(i) {
    if (i < 0 || !started || paused) return;
    if(level===FLOWER_BEDS){care.use(players[i],i,careCue);return;}
    const p = players[i], f = nearest(p, scene.flowers);
    if (scene.giant > .3 && distance(p, giantFlower) < 91) { p.target = perch(i); return; }
    if (f && distance(p, f) < 70) { p.target = { x: f.x, y: f.y }; p.wait = Math.max(.32, p.wait); }
  }

  function tapCanvas(e){
    if (paused || e.button !== 0 || !e.isPrimary) return;
    const box = canvas.getBoundingClientRect();
    const screenX = ((e.clientX - box.left) * canvas.width / box.width - marginX) / scale;
    const y = ((e.clientY - box.top) * canvas.height / box.height - marginY) / scale;
    if (screenX < 0 || screenX > viewWidth || y < 0 || y > HEIGHT) return;
    const i = bindLocal('touch');
    if (i < 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if(level===FLOWER_BEDS){care.tap(screenX+nurseryOrigin,y,players[i],i);return;}
    const x=camera.at(screenX,i);
    if(x===null)return;
    const pane=camera.views().find(v=>v.seat===null || v.seat===i);
    const local=screenX-pane.left;
    if(Math.abs(y-310)<34) {
      const dir=local<54 && pane.origin>12 ? -1 : local>pane.width-54 && pane.origin+pane.width<2788 ? 1 : 0;
      if(dir) {
        const destinations=[giantFlower,wild[0],wild[2]];
        const region=regionAt(players[i].x);
        const next=clamp(region+dir,0,2);
        players[i].target=next===region ? (dir>0 ? {x:camera.worldWidth-58,y:385} : {x:58,y:385}) : destinations[next];
        return;
      }
    }
    const pos = { x: clamp(x,42,camera.worldWidth-42), y: clamp(y,72,HEIGHT-38) };
    const f = nearest(pos, scene.flowers);
    if (scene.giant > .3 && distance(pos,giantFlower) < 65) players[i].target = perch(i);
    else players[i].target = f && distance(pos, f) < 49 ? { x: f.x, y: f.y } : pos;
  }
  let touchStart=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || paused)return;
    if(level===FLOWER_BEDS && phone.matches && viewWidth<850 && e.pointerType==='touch'){
      touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
    }else tapCanvas(e);
  });
  canvas.addEventListener('pointerup',e=>{
    if(touchStart?.id!==e.pointerId)return;
    const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;
    if(paused || level!==FLOWER_BEDS)return;
    if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy))changeBed(dx<0?1:-1);
    else if(Math.hypot(dx,dy)<20)tapCanvas(e);
  });
  canvas.addEventListener('lostpointercapture',()=>{touchStart=null;});

  window.addEventListener('keydown', e => {
    if(options.open)return;
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('#world-menu')?.open) return;
    if (e.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
    if (e.target?.closest?.('button,a') && ['Space','Enter'].includes(e.code)) return;
    if (e.code === 'Escape' && started) {
      e.preventDefault(); if (!e.repeat) setPause(!paused); return;
    }
    if (paused) return;
    if(e.code==='Digit2' && !e.repeat){changeLevel();return;}
    if(e.code==='KeyH' && !e.repeat){speakHint();return;}
    if (moveKeys.has(e.code) || ['Space','Enter','KeyX','KeyY'].includes(e.code)) {
      e.preventDefault();
      if (moveKeys.has(e.code)) {
        const i = bindLocal('keyboard');
        if (i >= 0) { keys.add(e.code); players[i].target = null; }
      } else if (!e.repeat) {
        if (e.code === 'KeyY') { swap(); return; }
        const i = bindLocal('keyboard');
        if (e.code === 'KeyX') {if(level===FLOWER_BEDS && i>=0)care.cycle(i);else if(level===WATERFALL)beginTrail(i);}
        else if (i >= 0) interact(i);
      }
    }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && started) setPause(true);
    lastTime = 0;
  });

  const btn = (pad, n) => Boolean(pad.buttons[n]?.pressed || pad.buttons[n]?.value > .52);
  const deadzone = value => Math.abs(value || 0) < .17 ? 0 : Math.sign(value) * (Math.abs(value)-.17)/.83;

  function pollPads() {
    if(options.open)return;
    let pads = [];
    try { pads = Array.from(navigator.getGamepads?.() || []).filter(pad => pad && pad.connected !== false); }
    catch { return; }
    const live = new Set(pads.map(padKey));
    for (const [i, binding] of controllers.entries()) {
      if (binding?.type === 'controller' && !live.has(binding.key)) {
        controllers[i] = null;
        players[i].target = null;
        if (i === trailOwner) trailOwner = null;
      }
    }
    for (const key of previousPads.keys()) if (!live.has(key)) previousPads.delete(key);
    for (const pad of pads) {
      const key = padKey(pad), prev = previousPads.get(key) || {};
      const dx = deadzone(pad.axes[0]) || Number(btn(pad,15))-Number(btn(pad,14));
      const dy = deadzone(pad.axes[1]) || Number(btn(pad,13))-Number(btn(pad,12));
      const curr = { a: btn(pad,0), b: btn(pad,1), x: btn(pad,2), y: btn(pad,3), menu: btn(pad,9), listen:btn(pad,4),level:btn(pad,5),
        nav: Math.abs(dy) > .5 ? Math.sign(dy) : Math.abs(dx) > .5 ? Math.sign(dx) : 0 };
      previousPads.set(key, curr);
      if (curr.a && !prev.a) unlockAudio();
      if (document.querySelector('#world-menu')?.open) {
        if (curr.nav && curr.nav !== prev.nav) window.CiccioWorldMenu?.nav(curr.nav);
        if (curr.a && !prev.a) window.CiccioWorldMenu?.action('confirm');
        if (curr.b && !prev.b) window.CiccioWorldMenu?.action('back');
        continue;
      }
      let i = controllers.findIndex(binding => binding?.key === key);
      if (curr.a && !prev.a && i < 0) { i = joinPad(pad); }
      if (i < 0) continue;
      if (curr.menu && !prev.menu) setPause(!paused);
      if (paused) { if ((curr.b && !prev.b) || (curr.a && !prev.a)) setPause(false); continue; }
      // Re-read the owner after a role swap, including swaps requested by the other pad.
      if (curr.y && !prev.y) { swap(); i = 1-i; }
      const binding = controllers[i];
      binding.dx = dx; binding.dy = dy;
      if (dx || dy) players[i].target = null;
      if (curr.listen && !prev.listen)speakHint(i);
      if(curr.level && !prev.level)changeLevel();
      if (curr.x && !prev.x){if(level===FLOWER_BEDS)care.cycle(i);else beginTrail(i);}
      if (level===WATERFALL && curr.b && !prev.b && countBlooms() === 3) restart();
      if (curr.a && !prev.a) interact(i);
    }
  }

  function updatePlayer(p, i, dt) {
    const binding = controllers[i];
    p.steering = false;
    if (binding) {
      let dx = binding.dx || 0, dy = binding.dy || 0;
      if (binding.type === 'keyboard') {
        dx = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
        dy = Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW'));
      }
      if (dx || dy) { p.steering = true; steer(p, dx, dy, dt); }
      else if (p.target) flyTo(p, p.target, dt, SPEED+35);
    } else if (controllers[1-i]) {
      const friend = players[1-i];
      if(level===FLOWER_BEDS){flyTo(p,{x:friend.x-43,y:friend.y-24},dt,218);return;}
      // The helper fetches pollen while the child explores and brings it to their waiting flower.
      const source = nearest(p, stations);
      const waiting = buds.some((f, j) => !progress.buds[j] && distance(f, friend) < 48);
      let destination;
      if (scene.giant > .3 && distance(friend, giantFlower) < 61) destination = perch(i);
      else if (!p.pollen && !friend.pollen) destination = source;
      else if (waiting && !friend.pollen) destination = friend;
      else destination = { x: friend.x - friend.facing * 60, y: friend.y - 24 + Math.sin(time*1.35)*9 };
      flyTo(p, destination, dt, 218);
    }
  }

  function landOnGiant(dt) {
    if (scene.giant < .3) return;
    scene.giantPulse = Math.max(0, scene.giantPulse-dt*1.1);
    for (const [i,p] of players.entries()) {
      const leaving = p.steering || (p.target && distance(p.target,giantFlower) > 61);
      if (leaving || distance(p,giantFlower) > (p.landed ? 61 : 46)) {
        p.landWait = 0; p.landed = false; continue;
      }
      p.landWait += dt;
      if (p.landWait < .3) continue;
      if (!p.landed) {
        p.landed = true; scene.giantPulse = .65;
        particles(p,'pollen',12);
      }
      flyTo(p,perch(i),dt,95);
      p.facing = i ? -1 : 1;
    }
    const together = players.every(p => p.landed);
    if (together && !scene.together) {
      if(!progress.landed){progress.landed=true;save();}
      scene.giantPulse = 1;
      particles(giantFlower,'bloom',34);
      chime('giant'); guide.say(['together']); say('together',5);
    }
    scene.together = together;
  }

  function visitMarker(p, i, f) {
    if (!controllers[i] || trailPhase !== 'seek' || (trailOwner !== null && i !== trailOwner)) return;
    if (trailOwner === null) trailOwner = i;
    if (f.symbol !== trail[trailStep]) {
      trailStep = 0;
      // Show the shapes again on a miss; the main garden never loses progress.
      previewTrail(true);
      say('retry', 1.25); return;
    }
    trailStep++;
    particles(p, 'trail', 16);
    if (trailStep < trail.length) { chime('trail'); return; }
    trailPhase = 'solved';
    progress.secrets++; save(); showOrchid();
    particles(secretOrchid, 'bloom', 28);
    chime('secret'); guide.say(['secret']);
    say('secret', 5);
  }

  function land(p, i, dt) {
    const f = nearest(p, scene.flowers);
    if (!f || distance(p, f) > 39) { p.touching = null; p.wait = 0; p.assist = false; return; }
    const entered = p.touching !== f;
    if (entered) { p.touching = f; p.wait = 0; p.assist = false; p.markerVisited = false; }
    p.wait += dt;
    // A long tap-to-fly route can cross another station. Count a deliberate landing only.
    if (f.symbol && !p.markerVisited && p.wait > .38 && (!p.target || distance(p.target,f) < 40)) {
      p.markerVisited = true;
      visitMarker(p, i, f);
    }
    const wildIndex=wild.indexOf(f);
    if(wildIndex>=0) {
      if(controllers[i] && !progress.wild[wildIndex] && p.wait>.42) {
        progress.wild[wildIndex]=true; f.glow=false; save(); particles(f,'bloom',25);chime('bloom');
        const region=wildIndex<2?1:2;
        const complete=progress.wild.slice((region-1)*2,region*2).every(Boolean);
        if(complete){const cue=region===1?'groveNext':'done';say(cue,6);guide.say([cue]);}
      }
      return;
    }
    const budIndex = buds.indexOf(f);
    if (f.symbol || (budIndex >= 0 && progress.buds[budIndex])) {
      if (!p.pollen && p.wait > .28) { p.pollen = true; particles(p,'pollen',6); }
      return;
    }
    if (budIndex < 0 || !controllers[i]) return;
    if (!p.pollen && p.wait > 1.35 && !p.assist) {
      // A drifting ribbon also helps when the second child is exploring the far side of the garden.
      pollenLine(nearest(p, stations), p);
      p.pollen = true; p.assist = true;
    }
    if (p.pollen && p.wait > .42) {
      p.pollen = false;
      progress.buds[budIndex] = true; save();
      particles(f, 'bloom', 23);
      chime(countBlooms() === 3 ? 'giant' : 'bloom');
      guide.say([countBlooms()===3?'giant':'bloom']);
      if (countBlooms() === 3) { say('giant', 5); particles({x:515, y:190}, 'bloom', 30); }
      else say('bloom', 2);
    }
  }

  function handoff() {
    if (distance(players[0],players[1]) > 73 || time < players[0].nextShare) return;
    const giver = players[0].pollen ? 0 : 1, taker = 1-giver;
    const from = players[giver], to = players[taker];
    if (!from.pollen || to.pollen) return;
    const waiting = buds.some((f,j) => !progress.buds[j] && distance(f,to) < 54);
    if (!waiting && !(giver === 0 && controllers[taker])) return;
    from.pollen = false; to.pollen = true;
    players[0].nextShare = time + 2.2;
    pollenLine(from,to);
    chime('pollen');
    if (!announcementUntil || announcementUntil < time) say('handoff', 1.1);
  }

  function update(dt) {
    if (!started || paused || options.open || document.querySelector('#world-menu')?.open) return;
    if(level===FLOWER_BEDS){time+=dt;players.forEach((p,i)=>updatePlayer(p,i,dt));care.tick(dt,players,careCue);return;}
    time += dt;
    if (trailPhase === 'preview') {
      previewLeft -= dt;
      if (previewLeft <= 0) {
        previewLeft = 0; trailPhase = 'seek'; announcementUntil = time; guide.say(['follow']);
        // A child starting on a marked flower must leave and land deliberately.
      }
    }
    players.forEach((p,i) => updatePlayer(p,i,dt));
    camera.update(players,controllers,dt);
    players.forEach((p,i)=>{
      if(!controllers[i])return;
      const region=regionAt(p.x);
      if(!reached.has(region)){
        reached.add(region); lastRegion=region;
        const cue=hint(i)[0];
        if(!['preview','seek'].includes(trailPhase)){say(cue,5);guide.say([cue]);}
      }
    });
    lastRegion=regionAt(players[controllers[preferred]?preferred:1-preferred].x);
    wild.forEach((f,i)=>{if(progress.wild[i])f.open=Math.min(1,f.open+dt*1.3);});
    landOnGiant(dt);
    handoff();
    players.forEach((p,i) => { if (controllers[0] || controllers[1]) land(p,i,dt); });
    for (let i = 0; i < buds.length; i++) {
      if (progress.buds[i]) buds[i].open = Math.min(1, buds[i].open + dt*1.3);
      buds[i].glow = !progress.buds[i];
    }
    const previewIndex = Math.min(trail.length-1, Math.max(0, Math.floor((trail.length*1.25 + 1.1-previewLeft)/1.25)));
    for (const f of stations) f.glow = trailPhase === 'preview' && f.symbol === trail[previewIndex];
    if (countBlooms() === 3) scene.giant = Math.min(1, scene.giant + dt*.68);
    if (secretVisible) secretOrchid.open = Math.min(1, secretOrchid.open + dt);
    for (let i = scene.particles.length-1; i >= 0; i--) {
      const p = scene.particles[i];
      p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt*p.decay;
      if (p.life <= 0) scene.particles.splice(i,1);
    }
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.8, 1600/Math.max(1,box.width));
    canvas.width = Math.max(1, Math.round(box.width * dpr));
    canvas.height = Math.max(1, Math.round(box.height * dpr));
    viewWidth=phone.matches ? Math.min(WIDTH,HEIGHT*canvas.width/canvas.height) : WIDTH;
    camera.setWidth(viewWidth);
    scale = Math.min(canvas.width/viewWidth, canvas.height/HEIGHT);
    marginX = (canvas.width-viewWidth*scale)/2;
    marginY = (canvas.height-HEIGHT*scale)/2;
  }
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  resize();
  let artTime = 0;

  function frame(timestamp) {
    const dt = lastTime ? clamp((timestamp-lastTime)/1000, 0, .08) : 0;
    lastTime = timestamp;
    pollPads();
    update(dt);
    if (!paused) artTime += dt;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle = '#123d3a';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,marginX,marginY);
    ctx.save();
    ctx.beginPath(); ctx.rect(0,0,viewWidth,HEIGHT); ctx.clip();
    if(level===FLOWER_BEDS && viewWidth<850){
      const pilot=players.find(p=>p.steering);
      if(pilot)bedIndex=care.beds.indexOf(nearest(pilot,care.beds));
    }
    nurseryOrigin=clamp(care.beds[bedIndex].x-viewWidth/2,0,WIDTH-viewWidth);
    const views=level===FLOWER_BEDS?[{origin:nurseryOrigin,left:0,width:viewWidth,seat:null}]:camera.views();
    for(const view of views) {
      ctx.save();ctx.beginPath();ctx.rect(view.left,0,view.width,HEIGHT);ctx.clip();
      ctx.translate(view.left-view.origin,0);
      if(level===FLOWER_BEDS)window.FlowerArt.nursery(ctx,artTime,players,controllers);
      else window.FlowerArt.draw(ctx,scene,artTime,view);
      ctx.restore();
    }
    if(views.length===2){ctx.fillStyle='#ffedc7';ctx.fillRect(viewWidth/2-2,0,4,HEIGHT);}
    ctx.restore();
    domTimer -= dt;
    if (domTimer <= 0) {
      domTimer = .1;
      canvas.dataset.views=JSON.stringify(views);
      canvas.dataset.players = JSON.stringify(players.map((p,i) => ({
        x: Math.round(p.x), y: Math.round(p.y), kind: p.kind, role: role(controllers[i]),
        pad: controllers[i]?.number || null, pollen: p.pollen
      })));
      hud();
    }
    requestAnimationFrame(frame);
  }
  openLevel(FLOWER_BEDS);
  requestAnimationFrame(frame);
})();
