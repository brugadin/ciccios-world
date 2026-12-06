/* Recordings travel inside the page. Only the selected language is decoded. */
(() => {
  const recordings = /*__RECORDINGS__*/ {};
  const timings = /*__TIMINGS__*/ {};
  const lines = /*__LINES__*/ {};
  let ctx, decoded, loadedLanguage, active=null, latest=[], muted=false, held=false, serial=0;
  let language=document.documentElement.lang;
  function stop() {
    serial++;
    if(active) { try {active.stop();} catch {} active=null; }
  }
  function load() {
    if(loadedLanguage===language && decoded)return decoded;
    const bytes=Uint8Array.from(atob(recordings[language]),ch=>ch.charCodeAt(0));
    loadedLanguage=language;
    const decoding=ctx.decodeAudioData(bytes.buffer).catch(error=>{if(decoded===decoding)decoded=null;throw error;});
    decoded=decoding;
    return decoded;
  }
  async function play() {
    stop();
    if(!latest.length || muted || held || document.hidden)return;
    const token=serial;
    const sequence=latest.slice();
    try {
      if(!ctx || ctx.state!=='running')return;
      const buffer=await load();
      if(token!==serial)return;
      // A single active source keeps retries, language changes and pause immediate.
      function next(index) {
        if(token!==serial || index===sequence.length) {if(token===serial)active=null;return;}
        const key=sequence[index], [offset,duration]=timings[language][key];
        const node=ctx.createBufferSource(); node.buffer=buffer; node.connect(ctx.destination);
        node.onended=()=>{node.disconnect();if(token===serial)next(index+1);};
        active=node;node.start(ctx.currentTime+(index ? .13 : 0),offset,duration);
        window.dispatchEvent(new CustomEvent('garden:speaking',{detail:{language,key}}));
      }
      next(0);
    } catch { /* The same instructions and visual cues remain available on screen. */ }
  }
  function unlock() {
    if(muted || held)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try {
      if(!ctx)ctx=new Audio();
      if(ctx.state!=='running')ctx.resume().then(()=>{if(!active && latest.length)play();}).catch(()=>{});
    } catch {}
  }
  for(const name of ['pointerdown','keydown'])window.addEventListener(name,unlock,{capture:true,passive:true});
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.GardenGuide={
    unlock,
    say(keys) {
      latest=keys.filter(k=>Object.hasOwn(lines[language],k));
      if(latest.length)play();
    },
    configure(next) {
      const changed=language!==next.language || muted!==next.muted || held!==next.paused;
      language=next.language; muted=next.muted; held=next.paused;
      if(changed){stop(); if(!held && !muted){unlock();play();}}
    },
    duration(keys) {
      return keys.reduce((sum,key)=>sum+(timings[language][key]?.[1]||0)+.16,0);
    },
    text(key) { return lines[language][key]; },
    stop
  };
})();
