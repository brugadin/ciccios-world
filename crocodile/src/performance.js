const PROFILES=Object.freeze([
  {name:'Balanced', scale:1, finish:2, fps:60},
  {name:'Soft light', scale:.83, finish:1, fps:60},
  {name:'Light', scale:.68, finish:0, fps:60},
  {name:'Steady 30', scale:.59, finish:0, fps:30}
]);
function summary(values){
  if(!values.length)return {avg:0,p95:0,p80:0};
  const sorted=values.slice().sort((a,b)=>a-b);
  return {avg:values.reduce((a,b)=>a+b,0)/values.length,
    p95:sorted[Math.ceil(sorted.length*.95)-1],p80:sorted[Math.ceil(sorted.length*.8)-1]};
}
class FrameDirector {
  constructor(){this.index=0;this.reset();this.changes=[];}
  get active(){return PROFILES[this.index];}
  reset(){this.window=[];this.recent=[];this.last=0;this.epoch=0;this.next=0;this.bad=0;this.good=0;this.cool=0;this.probeAt=0;this.probing=false;}
  shouldDraw(ts){
    if(this.active.fps===60||this.probing) return true;
    if(ts<this.next-2.2) return false;
    this.next=this.next&&this.next>ts-42?this.next+1000/30:ts+1000/30;
    return true;
  }
  sample(ts){
    if(!this.last){this.last=ts;this.epoch=ts;return false;}
    const dt=ts-this.last;this.last=ts;
    if(dt<=0||dt>1500){this.window.length=0;this.epoch=ts;return false;}
    this.window.push(dt);this.recent.push(dt);if(this.recent.length>120)this.recent.shift();
    if(ts-this.epoch<2000)return false;
    const stats=summary(this.window);this.window.length=0;this.epoch=ts;
    if(this.probing){
      if(stats.avg<18.5&&stats.p80<20.3)return this.change(-1,ts,'60 Hz recovery probe passed');
      this.probing=false;this.probeAt=ts+30000;this.next=0;return false;
    }
    if(ts<this.cool)return false;
    if(this.index===PROFILES.length-1){
      if(stats.avg<36.2&&stats.p80<37.3&&ts>this.probeAt){
        this.probing=true;this.probeAt=ts+30000;
      }return false;
    }
    this.bad=(stats.avg>20.4||stats.p80>22.6)?this.bad+1:0;
    this.good=(stats.avg<17.8&&stats.p80<19.4)?this.good+1:0;
    if(this.bad>=2)return this.change(1,ts,'sustained missed 60 Hz budget');
    if(this.index>0&&this.good>=9)return this.change(-1,ts,'sustained spare frame budget');
    return false;
  }
  change(delta,ts,why){
    const prev=this.index;this.index=Math.max(0,Math.min(PROFILES.length-1,this.index+delta));
    if(this.index===prev)return false;
    this.changes.push({atSeconds:+(ts/1000).toFixed(2),profile:this.active.name,reason:why});
    if(this.changes.length>24)this.changes.shift();
    this.bad=0;this.good=0;this.probing=false;this.probeAt=ts+30000;
    this.cool=ts+(delta>0?4800:14000);this.next=0;return true;
  }
}
class GpuClock {
  constructor(gl){this.gl=gl;this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.pending=[];this.current=null;this.ms=null;}
  begin(frame){
    const gl=this.gl,e=this.ext;if(!e)return;
    if(gl.getParameter(e.GPU_DISJOINT_EXT)){
      this.pending.forEach(q=>gl.deleteQuery(q));this.pending.length=0;this.ms=null;return;
    }
    while(this.pending.length&&gl.getQueryParameter(this.pending[0],gl.QUERY_RESULT_AVAILABLE)){
      const q=this.pending.shift();this.ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);
    }
    if(frame%24===0&&this.pending.length<4){
      this.current=gl.createQuery();if(this.current)gl.beginQuery(e.TIME_ELAPSED_EXT,this.current);
    }
  }
  end(){if(this.current){this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.current);this.current=null;}}
}
