'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url');
const pw=require(process.env.LIVING_CANVAS_PLAYWRIGHT||'playwright');
async function launch(file,dir,opt={}){
  const root=fs.realpathSync(file),out=path.resolve(dir);fs.mkdirSync(out,{recursive:true});
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'cw01-'));
  const exe=process.env.LIVING_CANVAS_BROWSER||(process.platform==='win32'?path.join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'):undefined);
  const context=await pw.chromium.launchPersistentContext(profile,{headless:true,executablePath:exe,
    args:process.platform==='win32'?['--disable-crashpad-for-testing','--disable-breakpad','--disable-crash-reporter','--no-sandbox','--disable-gpu-sandbox','--use-gl=angle','--use-angle=d3d11']:[],
    viewport:opt.viewport||{width:1440,height:810},deviceScaleFactor:opt.dpr||1,hasTouch:!!opt.touch,isMobile:!!opt.mobile,locale:opt.locale||'en-GB'});
  await context.setOffline(true);
  await context.addInitScript(arg=>{
    const links=[];window.__links=links;
    if(window.WebGL2RenderingContext){const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram;
      let rejected=null;
      if(arg.failProgram){
        const parameter=proto.getProgramParameter;
        proto.getProgramParameter=function(program,key){
          if(program===rejected&&key===this.LINK_STATUS)return false;
          return parameter.call(this,program,key);
        };
      }
      proto.linkProgram=function(p){const r=link.call(this,p);if(arg.failProgram&&!rejected)rejected=p;
        const okay=this.getProgramParameter(p,this.LINK_STATUS);links.push({ok:okay,msg:this.getProgramInfoLog(p)});
        if(okay){const growth=this.getUniformLocation(p,'uGrowth');if(growth){const gl=this;window.__renderedCroc=()=>({
          growth:Array.from(gl.getUniform(p,growth)),root:Array.from(gl.getUniform(p,gl.getUniformLocation(p,'uPose'))),
          feet:[0,1,2,3].flatMap(i=>Array.from(gl.getUniform(p,gl.getUniformLocation(p,'uPaddles['+i+']'))))
        });}}return r;};
    }
    if(arg.nogl){const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...options){return k==='webgl2'?null:old.call(this,k,...options);};}
    if(arg.badStore)Object.defineProperty(window,'localStorage',{get(){throw Error('Storage unavailable for test');}});
    if(arg.pad){
      const log=[];window.__vibration=log;
      const pad={id:'Simulated standard Xbox layout',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0})),vibrationActuator:{playEffect:(type,e)=>{log.push({type,e});return Promise.resolve('complete');}}};
      window.__pad=pad;Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[null]});
    }
    if(arg.meter){
      const gl=WebGL2RenderingContext.prototype,raf=window.requestAnimationFrame.bind(window);
      let submitted=false;window.__drawStamps=[];
      for(const key of ['drawElements','drawArrays','drawElementsInstanced']){
        const original=gl[key];gl[key]=function(...a){submitted=true;return original.apply(this,a);};
      }
      window.requestAnimationFrame=fn=>raf(function(stamp){
        submitted=false;fn(stamp);
        if(submitted&&window.__collectDraws)window.__drawStamps.push(stamp);
      });
    }
    if(arg.scale){const original=window.requestAnimationFrame.bind(window);const origin=performance.now();window.requestAnimationFrame=fn=>original(t=>fn(origin+(t-origin)*arg.scale));}
  },opt);
  const page=context.pages()[0];const errors=[],external=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
  await page.goto(pathToFileURL(root).href+(opt.lab?'#lab':''),{waitUntil:'load'});
  try{await page.waitForFunction(()=>window.livingCanvas?.ready(),{},{timeout:20000});}
  catch(e){const status=await page.locator('#notice').textContent().catch(()=>null);
    await context.close();throw Error('Game initialization: '+JSON.stringify({errors,status}));}
  const stats=()=>page.evaluate(()=>livingCanvas.getMetrics());
  const shot=async n=>page.screenshot({path:path.join(out,n+'.png'),timeout:10000});
  async function close(){await context.close();const actual=fs.realpathSync(profile),parent=fs.realpathSync(os.tmpdir());
    if(path.dirname(actual)===parent&&path.basename(actual).startsWith('cw01-'))fs.rmSync(actual,{recursive:true,force:true,maxRetries:4,retryDelay:100});}
  return {context,page,stats,shot,close,errors,external,out};
}
module.exports={launch};
