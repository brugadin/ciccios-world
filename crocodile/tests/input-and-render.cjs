'use strict';
const {launch}=require('./browser-common.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [file,out,scenario='desktop']=process.argv.slice(2);
const wait=(p,n)=>p.waitForTimeout(n);
async function run(){
  const mobile=['portrait','touch'].includes(scenario);
  const opt={pad:scenario==='controller',touch:mobile,mobile:scenario==='portrait',locale:scenario==='portrait'?'pl-PL':'en-GB',
    nogl:scenario==='fallback',failProgram:scenario==='shaderfail',badStore:scenario==='storage',lab:scenario==='stages',
    viewport:scenario==='portrait'?{width:393,height:873}:scenario==='touch'?{width:873,height:393}:{width:1440,height:810}};
  const b=await launch(file,out,opt),p=b.page,checks=[],records={};const check=(label,c)=>{checks.push({label,passed:!!c});assert.ok(c,label);};
  const game=()=>p.evaluate(()=>livingCanvas.getGame()),world=()=>p.evaluate(()=>livingCanvas.getPhysics()),rig=()=>p.evaluate(()=>livingCanvas.getAnimation());
  const mode=async m=>p.waitForFunction(n=>livingCanvas.getMetrics().mode===n,m,{timeout:4500});
  const key=async(k,n)=>{await p.keyboard.down(k);await wait(p,n);await p.keyboard.up(k);};
  const pressPad=async id=>{await p.evaluate(i=>{__pad.buttons[i].pressed=true;__pad.buttons[i].value=1;},id);await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));await wait(p,65);await p.evaluate(i=>{__pad.buttons[i].pressed=false;__pad.buttons[i].value=0;},id);await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await wait(p,70);};
  const stick=async(x,y,ms=130)=>{await p.evaluate(([x,y])=>{__pad.axes[0]=x;__pad.axes[1]=y;},[x,y]);await wait(p,ms);};
  try{
    records.start=await b.stats();check('Standalone file initialized',records.start.backend===(opt.nogl||opt.failProgram?'Canvas 2D':'WebGL 2'));
    if(scenario==='desktop'){
      await b.shot('Title');await p.locator('[data-act=start]').click();await mode('play');
      check('Technical HUD hidden during play',await p.locator('#diagnostics').isHidden());
      const start=await world();await key('ArrowRight',1250);
      check('First automatic hunt on directional input',(await game()).eaten>=1);
      await key('ArrowRight',1030);const pushed=await world();
      check('Solved log moved on snout contact',pushed.counters.logPushes>0&&Math.hypot(pushed.log.x-start.log.x,pushed.log.z-start.log.z)>.35);
      await b.shot('First-Hunt');
      await p.keyboard.press('Escape');await mode('pause');const frozen=await world();await wait(p,240);
      check('Pause freezes the actual simulation',(await world()).time===frozen.time);
      await p.locator('[data-act=options]').click();await mode('settings');
      await p.locator('[data-act=set-lang]').click();await p.locator('[data-act=set-lang]').click();
      check('Spanish manual selection',(await b.stats()).language==='es');
      await p.locator('[data-act=set-vibrate]').click();await p.locator('[data-act=set-mute]').click();await p.locator('[data-act=back]').click();
      await p.locator('[data-act=fresh]').click();await mode('confirm');await p.locator('[data-act=back]').click();await mode('pause');
      const saved=(await game()).xp;await p.reload();await p.waitForFunction(()=>window.livingCanvas?.ready());
      check('Persistent language survives refresh',(await b.stats()).language==='es');await p.locator('[data-act=start]').click();
      check('Continue restores earned growth',(await game()).xp===saved&&saved>0);
      const pos=await world(),rect=await p.locator('#film').boundingBox();
      await p.mouse.click(rect.x+rect.width*.25,rect.y+rect.height*.68);await wait(p,1200);
      const after=await world();check('Mouse destination produces world movement',Math.hypot(after.croc.x-pos.croc.x,after.croc.z-pos.croc.z)>.25&&(await b.stats()).device==='mouse');
      await p.keyboard.press('F2');await wait(p,400);check('Developer panel reachable on demand',await p.locator('#diagnostics').isVisible());
      await p.keyboard.press('F2');await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await mode('pause');
      await p.locator('[data-act=fresh]').click();await p.locator('[data-act=new]').click();check('Confirmed new adventure resets growth',(await game()).xp===0);
      records.log={before:start.log,after:pushed.log,contacts:pushed.counters.logPushes};
    }else if(mobile){
      if(scenario==='portrait'){check('Polish selected from browser language',(await b.stats()).language==='pl');await b.shot('Portrait-Title');}
      await p.locator('[data-act=start]').tap();await mode('play');
      const pad=p.locator('#joystick'),box=await pad.boundingBox(),before=await world();
      check('Touch pad is comfortably sized and on-screen',box&&box.width>=85&&box.y+box.height<=opt.viewport.height+1);
      const cdp=await b.context.newCDPSession(p),cx=box.x+box.width*.5,cy=box.y+box.height*.5;
      const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await send('touchStart',[{x:cx,y:cy,id:1}]);await send('touchMove',[{x:cx+box.width*.38,y:cy-box.height*.06,id:1}]);await wait(p,850);await send('touchEnd',[]);
      const moved=await world();check('One-finger directional pad swims and auto-bites',moved.croc.x>before.croc.x+.3&&(await game()).eaten>=1);
      const field=await p.locator('#view').boundingBox();await p.touchscreen.tap(field.x+field.width*.33,field.y+field.height*.66);await wait(p,1000);
      const tap=await world();check('Tap-to-swim follows the visible water',Math.hypot(tap.croc.x-moved.croc.x,tap.croc.z-moved.croc.z)>.25);
      await b.shot(scenario==='portrait'?'Portrait-Play':'Touch-Play');
      await p.setViewportSize({width:opt.viewport.height,height:opt.viewport.width});await p.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));await wait(p,160);
      await p.locator('#pause').tap();await mode('pause');await p.locator('[data-act=resume]').tap();await mode('play');
      check('Rotation keeps progress and pause controls',(await game()).xp>=2);
    }else if(scenario==='motion'){
      await p.locator('[data-act=start]').click();
      await p.evaluate(()=>{window.__turn=[];function take(){const a=livingCanvas.getAnimation();__turn.push([a.yaw,a.phase,a.headLead,a.tailLag,a.jaw]);if(!window.__stopTurn)requestAnimationFrame(take);}requestAnimationFrame(take);});
      for(const [input,angle] of [['ArrowUp',-Math.PI/2],['ArrowLeft',-Math.PI],['ArrowDown',-1.5*Math.PI],['ArrowRight',-2*Math.PI],['ArrowUp',-2.5*Math.PI]]){
        await p.keyboard.down(input);await p.waitForFunction(v=>Math.abs(livingCanvas.getAnimation().yaw-v)<.18,angle,{timeout:5500});await p.keyboard.up(input);
      }
      const t=await p.evaluate(()=>{window.__stopTurn=true;return __turn;});const maxStep=Math.max(...t.slice(1).map((r,i)=>Math.abs(r[0]-t[i][0])));
      check('Real directional keys turn through a continuous full circle',Math.abs(t.at(-1)[0]-t[0][0])>Math.PI*2&&maxStep<.48);
      check('Live limb stroke phase continues through all headings',t.every((r,i)=>!i||r[1]>=t[i-1][1]));
      const compare=await p.evaluate(()=>{const a=livingCanvas.getAnimation(),b=__renderedCroc(),gpu=[...b.root,...b.growth,...b.feet],cpu=[a.x,a.y,a.z,a.yaw,a.size,a.age,a.jaw,a.throat,...a.paddles];return Math.max(...gpu.map((v,i)=>Math.abs(v-cpu[i])));});
      check('GPU torso, growth, articulated jaw and four paddles match the live pose',compare<.00005);records.turn={degrees:(t.at(-1)[0]-t[0][0])*180/Math.PI,maxStep,absoluteUniformError:compare};
    }else if(scenario==='controller'){
      await pressPad(0);await mode('play');check('A starts game with controller only',(await b.stats()).device==='gamepad');
      const start=await world();await stick(.13,.06,480);const dead=await world();check('Radial dead zone suppresses drift',Math.hypot(dead.croc.x-start.croc.x,dead.croc.z-start.croc.z)<.035);
      await stick(.53,0,400);const half=(await world()).croc.swim;await stick(1,0,730);const full=(await world()).croc.swim;
      check('Analog magnitude affects throttle',half>.2&&full>half+.3);
      await stick(0,0);await pressPad(2);await pressPad(7);check('X bite and RT boost accepted',(await world()).croc.stroke>.14);
      await pressPad(9);await mode('pause');await pressPad(13);await pressPad(0);await mode('settings');
      await pressPad(1);await mode('pause');await pressPad(9);await mode('play');
      await p.evaluate(()=>__pad.connected=false);await mode('pause');check('Active controller loss clears input and pauses',!(await b.stats()).controller);
      await p.evaluate(()=>{__pad.connected=true;delete __pad.vibrationActuator;});await pressPad(0);await mode('play');
      await pressPad(12);await key('d',270);check('Keyboard can take over',(await b.stats()).device==='keyboard');await stick(-.81,.37,320);
      check('Reconnected pad can retake steering',(await b.stats()).device==='gamepad'&&await p.locator('#joystick').isHidden());
      await stick(0,0);await pressPad(9);await mode('pause');for(let i=0;i<3;i++)await pressPad(13);await pressPad(0);await mode('confirm');
      await pressPad(13);await pressPad(0);await mode('play');check('Controller-only confirmed restart',(await game()).xp===0);
      records.analog={half,full};records.haptics=await p.evaluate(()=>__vibration.length);
    }else if(scenario==='fallback'||scenario==='restore'||scenario==='storage'||scenario==='shaderfail'){
      await p.locator('[data-act=start]').click();await key('ArrowRight',1010);
      const before=await game();check('Earned a meal in this mode',before.xp>0);
      if(scenario==='restore'){
        await p.evaluate(()=>{const gl=document.querySelector('#world').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');testLoss.loseContext();});
        await p.waitForFunction(()=>livingCanvas.getMetrics().backend==='Canvas 2D');await key('ArrowDown',400);
        const safe=await world();await p.evaluate(()=>testLoss.restoreContext());await p.waitForFunction(()=>livingCanvas.getMetrics().restores===1);
        check('Real context loss preserves control and earned progress',(await game()).xp>=before.xp&&safe.time>.9&&(await b.stats()).backend==='WebGL 2');
      }else if(scenario==='storage'){check('Storage failure stays playable',!(await b.stats()).storage);}
      else{if(opt.nogl)await b.shot('Software-Play');const body=await world();await key('ArrowDown',550);check('Software scene uses continuous steering',Math.abs((await world()).croc.yaw-body.croc.yaw)>.15);}
    }else if(scenario==='stages'){
      for(let i=0;i<4;i++){
        await p.evaluate(idx=>livingCanvas.lab.stage(idx),i);await wait(p,340);const a=await rig();
        (records.sizes??=[]).push([a.size,a.age]);await b.shot(['Baby','Young','Mighty','King'][i]);
      }
      check('All four development-stage visual captures have distinct sizes',records.sizes.every((v,i,a)=>!i||v[0]>a[i-1][0]+.10));
      await p.evaluate(()=>livingCanvas.lab.quality(3));await wait(p,300);const m=await b.stats();await b.shot('Low-Quality');
      check('Lowest graphics profile retains gameplay and growth',m.width<800&&m.profile==='Steady 30'&&(await game()).stage===3);
      await p.evaluate(()=>livingCanvas.lab.strike());await wait(p,50);const hit=await rig();await wait(p,900);const recovered=await rig();
      check('Contact reaction recovers into ongoing stroke',recovered.braceLoad<hit.braceLoad&&recovered.phase>hit.phase);
    }
    records.final=await b.stats();records.links=await p.evaluate(()=>__links);
    check('No external game requests',b.external.length===0);check('No browser script or console errors',b.errors.length===0);
    if(opt.failProgram)check('Injected program-link rejection recovered to a playable backend',records.links.some(l=>!l.ok)&&records.final.backend==='Canvas 2D');
    else if(!opt.nogl)check('GPU shader programs linked',records.links.length>=10&&records.links.every(l=>l.ok));
  }catch(e){records.error=String(e);await b.shot('Error-'+scenario).catch(()=>{});throw e;}
  finally{
    const result={scenario,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),checks,records,errors:b.errors,requests:b.external};
    fs.writeFileSync(path.join(b.out,scenario+'.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify({scenario,passed:checks.filter(c=>c.passed).length,failure:records.error,errors:b.errors}));await b.close();
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
