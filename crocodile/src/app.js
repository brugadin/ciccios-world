(function startWorld(){
  const $=id=>document.getElementById(id),glSurface=$('world'),safeSurface=$('compatibility');
  const lab=new URLSearchParams(location.search).has('lab')||location.hash==='#lab';
  const store=new LagoonSave(()=>lab?null:window.localStorage);
  const options=store.options(),audio=new LagoonAudio(options);
  let saved=lab?null:store.progress(),has=!!saved;
  let world,adventure,rig,pose,animated,ui,input;
  let renderer,art,scene,fallback,raf=0,last=0,ambient=0,rendered=0,lastHUD=0,lastSave=0,oldEvent=0,winTime=null;
  let lost=0,restores=0,backendChanges=0,lastError='',started=false,debug=lab;
  let viewWidth=16,pan=0,filmCenterX=0,cameraTime=0,portrait=false,fieldW=0,filmW=0;
  const director=new FrameDirector(),extent=[16,9];
  const propCues=new PropCues($('film'));
  let stats={calls:0,triangles:0,objects:0},initialResolution=null,physicsMs=0,frameSum=0,frameCount=0;
  function reset(p){
    world=new LagoonPhysics();adventure=new LagoonAdventure(world,p);rig=new SwimmerRig(world);
    pose=world.pose();animated=adventure.decorate(world,rig.pose(world,pose));oldEvent=0;winTime=null;lastSave=0;
    adventure.guides=options.guides;adventure.quietFX=options.reduced;pan=0;cameraTime=0;
  }
  reset(saved);
  function persist(){if(!lab&&has)store.save(adventure,world);}
  function activate(){audio.unlock();}
  function modeChanged(old,mode){
    input?.clear();last=0;
    if(mode==='play'){
      if(!has){has=true;persist();audio.say(ui?.words.startHint||WORDS.en.startHint,ui?.lang||'en');}
    }else{if(old==='play')persist();audio.pause();}
  }
  const api={options,audio,activate,adv:()=>adventure,input:()=>input,onShore:()=>animated.a.ground>.55,
    filmCenter:()=>filmCenterX,
    hasSave:()=>has,storable:()=>store.available,
    mode:()=>ui?.mode||'title',modeChanged,nav:d=>ui.nav(d),action:a=>ui.action(a),
    saveOptions:()=>{store.storeOptions(options);audio.update();adventure.guides=options.guides;adventure.quietFX=options.reduced;},
    newGame:()=>{reset(null);has=true;persist();audio.say(ui.words.startHint,ui.lang);},
    interrupt:(reason='')=>{if(ui?.mode==='play')ui.show('pause',reason);},
    deviceChanged:()=>{ui?.hud(true);},
    playAction:a=>{if(a==='debug'){debug=!debug;$('diagnostics').hidden=!debug;return;}
      if(ui.mode!=='play')return;if(a==='bite')adventure.requestBite();if(a==='boost')input.boostPulse=true;}
  };
  ui=new LagoonUI(api);input=new LagoonInput(api);ui.hud(true);
  function metrics(){
    const s=summary(director.recent),ordered=director.recent.slice().sort((a,b)=>a-b);
    return {backend:renderer?.backend||'Starting',profile:director.active.name,width:renderer?.canvas.width||0,height:renderer?.canvas.height||0,
      camera:{centerX:pan,filmCenterX,left:pan-viewWidth/2,right:pan+viewWidth/2,width:viewWidth},
      fps:s.avg?1000/s.avg:0,avgMs:s.avg,p95Ms:s.p95,p99Ms:ordered[Math.max(0,Math.ceil(ordered.length*.99)-1)]||0,gpuMs:renderer?.gpu.ms??null,
      gpuTimerSupported:!!renderer?.gpu.ext,calls:stats.calls,triangles:stats.triangles,objects:stats.objects,
      textureMiB:renderer?.textureBytes==null?null:renderer.textureBytes/1048576,animals:adventure.population.filter(f=>!f.until).length,
      renderedFrames:rendered,simTime:world.time,physicsMs,physicsTickHz:120,shaderPrograms:renderer?.shaderPrograms.slice()||[],
      mode:ui.mode,device:input.device,controller:input.connected,qualityChanges:director.changes.slice(),contextLosses:lost,restores,backendChanges,lastError,
      initialResolution,contacts:world.contacts.map(c=>c.kind),recovery:adventure.behaviour(),brace:animated.a.braceLoad,assist:adventure.assist,
      activeParticles:adventure.effects.length,ripples:rig.marks.length,language:ui.lang,storage:store.available,lab};
  }
  function diagnostic(ts){
    if(!debug||ts-lastHUD<340)return;lastHUD=ts;const m=metrics(),num=x=>x==null?'—':x.toFixed(2);
    $('diagnostics').hidden=false;
    $('diagnostics').textContent=[m.backend+' · '+m.profile+' · '+m.width+'×'+m.height+' · '+num(m.fps)+' fps',
      'avg '+num(m.avgMs)+' · p95 '+num(m.p95Ms)+' · p99 '+num(m.p99Ms)+' ms'+(m.gpuMs==null?'':' · GPU '+num(m.gpuMs)+' ms'),
      (m.calls??'—')+' draws · '+(m.triangles??'—')+' tris · '+num(m.textureMiB)+' MiB · '+m.animals+' animals',
      m.device+' · pad '+(m.controller?'on':'off')+' · '+m.recovery+' · brace '+num(m.brace)+' · assist '+num(m.assist),
      'contacts '+(m.contacts.join(', ')||'—')+' · '+(adventure.target?.state||'float')+' · '+adventure.xp+' XP'+(lab?' · LAB':'')].join('\n');
  }
  function resize(){
    const W=innerWidth,H=innerHeight;portrait=H>W;
    const bw=portrait?W:Math.min(W,H*16/9),bh=portrait?H:bw*9/16;
    const fieldH=portrait?Math.min(H*.65,W*1.37):bh;fieldW=bw;filmW=fieldH*16/9;
    const top=portrait?Math.max(H*.085,(H-fieldH)*.26):0;
    const nextWidth=bw*16/filmW,changed=!cameraTime||Math.abs(nextWidth-viewWidth)>.001;
    Object.assign($('board').style,{width:bw+'px',height:bh+'px'});
    Object.assign($('view').style,{width:bw+'px',height:fieldH+'px',left:'0',top:top+'px'});
    Object.assign($('film').style,{width:filmW+'px',height:fieldH+'px'});viewWidth=nextWidth;
    camera(0,changed);
    if(!renderer)return;const limit=Math.min(renderer.caps?.maxRenderbuffer||4096,2048);
    const scale=Math.min(director.active.scale,limit/1280),w=2*Math.round(640*scale),h=2*Math.round(360*scale);
    if(!initialResolution)initialResolution={width:w,height:h};
    if(renderer.canvas.width!==w||renderer.canvas.height!==h||!renderer.extent)renderer.resize(w,h,extent);
  }
  function camera(dt,snap=false){
    const margin=Math.max(0,(16-viewWidth)/2);
    const focus=ui?.mode==='title'&&!has?-1.25:pose.croc.x;
    // Keep the lagoon's wide establishing shot until the player heads east.
    // On a narrow screen, leave room to see what's on either side of the snout.
    const goal=CW_LIMIT(portrait?focus:focus-3.1,-margin,16+margin);
    pan=snap?goal:pan+(goal-pan)*(1-Math.exp(-dt*4.8));
    // Crop the current 16 m rendering to fit the phone. Once we reach its
    // edge, move the renderer's world origin without growing the framebuffer.
    filmCenterX=CW_LIMIT(pan-margin,0,16);
    const offset=(fieldW-filmW)*.5-(pan-filmCenterX)*filmW/16;
    const transform='translateX('+offset.toFixed(2)+'px)';
    if($('film').style.transform!==transform)$('film').style.transform=transform;
  }
  function events(){
    for(const e of adventure.events){
      if(e.id<=oldEvent)continue;oldEvent=e.id;audio.event(e.type);input.rumble(e.type,options.vibrate);
      if(['eat','grow','crown','freed','leap'].includes(e.type))persist();
      if(e.type==='leap'){ui.cue(ui.words.sunHint,'fish',1.6,world.time);audio.say(ui.words.sunHint,ui.lang);}
      if(e.type==='grow'){ui.cue(ui.words.stage[e.stage],STAGE_SIGNS[e.stage],2.0,world.time);audio.say(e.stage===3?ui.words.sunHint:ui.words.growHint,ui.lang);}
      if(e.type==='startle'){ui.cue(ui.words.strongHint,'wave',1.7,world.time);audio.say(ui.words.strongHint,ui.lang);}
      if(e.type==='crown'){ui.cue(ui.words.wins,'crown',2.25,world.time);audio.say(ui.words.winHint,ui.lang);winTime=world.time+2.3;}
    }
    if(winTime!==null&&world.time>=winTime){winTime=null;ui.show('win');}
  }
  function afterStep(w,dx,dz,dt){adventure.tick(w,dx,dz,dt);rig.step(w,dx,dz,dt);}
  const boot={ready:false};
  function draw(ts){
    if(document.hidden||!renderer)return;raf=requestAnimationFrame(draw);
    const dt=last?Math.min(.15,Math.max(0,(ts-last)/1000)):0;last=ts;input.poll(ts);
    const begin=performance.now();
    if(ui.mode==='play'){
      pose=world.advance(dt,adventure.swimInput(input.read(world.croc)),afterStep);events();
      if(world.time-lastSave>6){lastSave=world.time;persist();}
    }else if(ui.mode==='title'){ambient+=dt;}
    frameSum+=performance.now()-begin;if(++frameCount>=90){physicsMs=frameSum/frameCount;frameCount=0;frameSum=0;}
    audio.tick(ui.mode==='play');
    if(!director.shouldDraw(ts))return;if(director.sample(ts))resize();
    camera(Math.min(.15,(ts-cameraTime)/1000),!cameraTime);cameraTime=ts;
    const clock=ui.mode==='title'?ambient:pose.time;
    try{
      animated=adventure.decorate(world,rig.pose(world,pose));
      if(ui.mode==='play')propCues.draw(pose,world.growth.stage,ui.lang,filmW,filmCenterX);
      if(ui.mode==='title'){animated.a.blink=Math.max(0,1-Math.abs((ambient+.9)%5.1-.14)/.14);animated.a.y+=Math.sin(ambient*1.75)*.012;animated.a.tailLag+=.035*Math.sin(ambient);}
      stats=renderer.render(clock,director.active,animated,filmCenterX);rendered++;ui.tick(world.time);diagnostic(ts);boot.ready=rendered>=4;
    }catch(e){if(renderer.backend==='WebGL 2'&&!glSurface.getContext('webgl2')?.isContextLost())compatibility(e);
      else if(renderer.backend==='Canvas 2D'){lastError=String(e);$('notice').hidden=false;$('notice').textContent=lastError;}}
  }
  function restart(){cancelAnimationFrame(raf);last=0;director.reset();if(!document.hidden)raf=requestAnimationFrame(draw);}
  function compatibility(e){
    lastError=e?.message||String(e);backendChanges++;
    if(!fallback)fallback=new LagoonCanvas(safeSurface,art,scene);
    renderer=fallback;safeSurface.hidden=false;glSurface.hidden=true;resize();restart();
  }
  glSurface.addEventListener('webglcontextlost',e=>{e.preventDefault();lost++;if(started&&art&&scene){persist();compatibility(new Error('WebGL context lost'));}});
  glSurface.addEventListener('webglcontextrestored',()=>{if(!art||!scene)return;
    try{renderer=new LagoonGL(glSurface,art,scene);restores++;backendChanges++;lastError='';glSurface.hidden=false;safeSurface.hidden=true;resize();restart();}
    catch(e){compatibility(e);}
  });
  window.addEventListener('resize',resize,{passive:true});window.addEventListener('pagehide',persist);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();restart();});
  const inspection={getMetrics:metrics,getPhysics:()=>JSON.parse(JSON.stringify(pose)),getGame:()=>adventure.snapshot(),
    getAnimation:()=>({...animated.a,paddles:Array.from(animated.a.paddles)}),ready:()=>boot.ready};
  if(lab)inspection.lab=Object.freeze({
    stage:n=>{const i=CW_LIMIT(Math.round(n),0,3);if(!Number.isFinite(i))return;reset({xp:EVOLUTION[i].xp});has=true;ui.show('play');},
    quality:n=>{if(Number.isInteger(n)&&n>=0&&n<PROFILES.length){director.change(n-director.index,performance.now(),'isolated visual inspection');resize();}},
    strike:()=>{world.croc.brace=1;world.lastBrace=world.time;world.croc.vz+=.8;}
  });
  Object.defineProperty(window,'livingCanvas',{value:Object.freeze(inspection)});
  function image(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('Embedded painting could not be decoded'));im.src=src;});}
  function openFrameEdge(frame){
    // The old leaves filled the right edge of a single painting. Feather that
    // edge once so it can pass through the middle of the scrolling view.
    const layer=document.createElement('canvas');
    layer.width=frame.width;layer.height=frame.height;
    const c=layer.getContext('2d');
    c.drawImage(frame,0,0);
    c.globalCompositeOperation='destination-out';
    const fade=c.createLinearGradient(layer.width*.93,0,layer.width,0);
    fade.addColorStop(0,'transparent');fade.addColorStop(1,'#000');
    c.fillStyle=fade;c.fillRect(0,0,layer.width,layer.height);
    return layer;
  }
  async function init(){
    resize();try{
      art=Object.fromEntries(await Promise.all(Object.entries(EMBEDDED_ART).map(async([k,v])=>[k,await image(v)])));
      art.frame=openFrameEdge(art.frame);
      art.beach=paintBeach(art);
      art.coconuts=paintCoconuts();
      scene=makeScene();started=true;
      try{renderer=new LagoonGL(glSurface,art,scene);}catch(e){compatibility(e);}
      $('notice').hidden=true;resize();restart();
    }catch(e){lastError=String(e);$('notice').textContent='The lagoon could not open. Reopen the complete file in Chrome or Edge.';}
  }
  init();
})();
