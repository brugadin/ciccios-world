'use strict';
// Reopen a save written by the normal fixed-step adventure, then exercise the
// family menus, audible output and a clean free-swimming view in a real browser.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {launch}=require('./browser-common.cjs');
const [file,out,saveFile]=process.argv.slice(2);
async function run(){
  const b=await launch(file,out,{viewport:{width:1600,height:900}});
  const p=b.page,checks=[],records={};
  const check=(label,ok)=>{checks.push({label,passed:!!ok});assert.ok(ok,label);};
  const click=action=>p.locator('[data-act='+action+']').click();
  try{
    const save=JSON.parse(fs.readFileSync(saveFile,'utf8'));
    assert.ok(save.crowned&&save.discovered.includes('sunfin'));
    await p.evaluate(s=>localStorage.setItem('crocodile-world.adventure.v1',JSON.stringify(s)),save);
    await b.context.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...rest){
        const value=connect.call(this,destination,...rest);
        if(destination instanceof AudioDestinationNode&&!window.probeAudio){
          const analyser=this.context.createAnalyser();analyser.fftSize=512;
          connect.call(this,analyser);window.probeAudio=analyser;
        }
        return value;
      };
    });
    await p.reload();await p.waitForFunction(()=>window.livingCanvas?.ready());
    check('Restored an earned King save from the normal simulation',await p.evaluate(()=>livingCanvas.getGame().crowned&&document.querySelector('[data-act=start]').textContent.includes('Continue')));
    const brand = "Ciccio's Crocodile";
    assert.equal(await p.locator('h1').innerText(), brand);
    await click('options');
    await p.waitForFunction(()=>window.probeAudio?.context.state==='running');
    const audioSample=p.evaluate(async()=>{
      await new Promise(resolve=>document.addEventListener('click',resolve,{capture:true,once:true}));
      let peak=0,above=0,state='unavailable';
      const values=new Float32Array(512);
      for(let i=0;i<75;i++){
        await new Promise(done=>setTimeout(done,16));
        const a=window.probeAudio;if(!a)continue;state=a.context.state;a.getFloatTimeDomainData(values);
        let highest=0;for(const s of values)highest=Math.max(highest,Math.abs(s));
        peak=Math.max(peak,highest);if(highest>.0003)above++;
      }
      return{peak,above,state};
    });
    await click('back');records.audio=await audioSample;
    check('A real menu click produced a nonzero Web Audio waveform',records.audio.state==='running'&&records.audio.peak>.001&&records.audio.above>=2);
    await click('options');
    records.languages=[];
    const subtitles={en:'Sunfall Lagoon',es:'Laguna del Sol',nl:'Zonnelagune',pl:'Słoneczna Laguna'};
    const verifiedTitles=new Set();
    for(const expected of ['en','es','nl','pl','en']){
      await click('set-lang');
      const language=await p.locator('html').getAttribute('lang'),heading=await p.locator('.menu-head h2').innerText();
      assert.equal(language,expected);records.languages.push([language,heading]);
      await click('back');
      assert.equal(await p.locator('h1').innerText(), brand);
      const subtitle = await p.locator('.location').textContent();
      assert.equal(subtitle,subtitles[language]);
      assert.equal(await p.title(), brand+' · '+subtitle);
      verifiedTitles.add(language);
      await click('options');
    }
    check('Four localized settings panels rendered',new Set(records.languages.map(item=>item[1])).size===4);
    check('All four languages retained the brand in the menu and localized the browser tab',verifiedTitles.size===4);
    for(const k of ['music','sfx','reduced','guides','vibrate','voice','mute'])await click('set-'+k);
    const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('crocodile-world.options.v1')));
    await p.reload();await p.waitForFunction(()=>window.livingCanvas?.ready());
    const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('crocodile-world.options.v1')));
    assert.deepEqual(before,after);
    check('Family audio, hint, language, vibration and effects settings persisted',after.mute&&after.voice&&!after.guides&&!after.vibrate&&after.reduced&&after.sfx>.76);
    await click('options');
    for(const k of ['reduced','guides','vibrate','voice','mute'])await click('set-'+k);
    await click('back');await click('start');
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(()=>{
      const a=livingCanvas.getAnimation();
      return Math.cos(a.yaw)>.94&&Math.abs(Math.sin(a.yaw))<.34;
    },null,{timeout:4000});
    await b.shot('Lagoon-King');await p.keyboard.up('ArrowRight');
    records.photo=await p.evaluate(()=>({state:livingCanvas.getGame().behaviour,stage:livingCanvas.getGame().stage,profile:livingCanvas.getMetrics().profile,pose:livingCanvas.getPhysics().croc}));
    await p.keyboard.press('Escape');await click('help');
    await p.waitForFunction(()=>[...document.querySelectorAll('.guide-entry img')].every(image=>image.complete&&image.naturalWidth>0));
    const marked=await p.evaluate(()=>{
      const entries=[...document.querySelectorAll('.guide-entry')];
      const species=Object.keys(FAUNA);
      if(entries.length!==species.length)return null;
      return species.filter((_,i)=>entries[i].querySelector('b').textContent.trim()==='\u2713');
    });
    check('The field guide preserves the discoveries from the saved adventure',
      marked!==null && save.discovered.every(kind=>marked.includes(kind)));
    assert.deepEqual(marked.sort(),await p.evaluate(()=>livingCanvas.getGame().discovered.sort()));
    await b.shot('Field-Guide');
    check('No offline requests or console errors',b.external.length===0&&b.errors.length===0);
  }catch(e){records.error=String(e);await b.shot('Error-family').catch(()=>{});throw e;}
  finally{
    fs.writeFileSync(path.join(b.out,'family.json'),JSON.stringify({scenario:'family',sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),checks,records,errors:b.errors,requests:b.external},null,2));
    console.log(JSON.stringify({checks,audio:records.audio,error:records.error}));await b.close();
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
