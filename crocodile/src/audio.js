/* Original pentatonic reed and marimba cues, synthesized without sample files. */
class LagoonAudio{
  constructor(options){this.o=options;this.ctx=null;this.next=0;this.beat=0;this.resumePending=false;this.nodes=new Set();}
  unlock(){
    try{
      if(!this.ctx){
        const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
        this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=.50;
        this.master.connect(this.ctx.destination);
        this.music=this.ctx.createGain();this.sfx=this.ctx.createGain();
        this.music.connect(this.master);this.sfx.connect(this.master);this.update();
      }
      if(this.ctx.state==='suspended'&&!this.resumePending){
        this.resumePending=true;
        this.ctx.resume().catch(()=>{}).finally(()=>{this.resumePending=false;});
      }
    }catch{}
  }
  update(){
    if(!this.ctx)return;const t=this.ctx.currentTime;
    this.music.gain.setTargetAtTime(this.o.mute?0:this.o.music,t,.05);
    this.sfx.gain.setTargetAtTime(this.o.mute?0:this.o.sfx,t,.035);
    if(this.o.mute||!this.o.voice)window.speechSynthesis?.cancel();
  }
  tone(hz,when,life,gain,type,bus,slide=0){
    const c=this.ctx;if(!c||!Number.isFinite(hz)||this.nodes.size>28)return;
    const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=hz;
    if(slide)o.frequency.exponentialRampToValueAtTime(hz*slide,when+life*.8);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),when+.018);
    g.gain.exponentialRampToValueAtTime(.0001,when+life);o.connect(g);g.connect(bus);
    this.nodes.add(o);o.onended=()=>{this.nodes.delete(o);o.disconnect();g.disconnect();};o.start(when);o.stop(when+life+.015);
  }
  event(name){
    if(!this.ctx||this.ctx.state!=='running'||this.o.mute)return;
    const t=this.ctx.currentTime;
    const seq={eat:[659,880],grow:[392,494,587,784],crown:[392,523,659,784,1046],leap:[659,988,880],freed:[196,294,392],startle:[311,261],bump:[165],tap:[523]}[name];
    if(seq)seq.forEach((hz,i)=>this.tone(hz,t+i*(name==='eat'?.075:.145),name==='bump'?.095:.31,.13,'sine',this.sfx,name==='eat'?1.07:0));
  }
  tick(play){
    if(!this.ctx||this.ctx.state!=='running'||!play||this.o.mute||!this.o.music)return;
    const t=this.ctx.currentTime;if(t<this.next)return;this.next=t+.72;
    const melody=[0,0,659,0,587,0,494,0,0,523,587,0,0,392,0,0,494,0,587,659,0,0,523,0];
    const k=this.beat++,hz=melody[k%melody.length];if(hz)this.tone(hz,t,.64,.073,'sine',this.music);
    if(k%4===0)this.tone([196,174.61,146.83,174.61][Math.floor(k/4)%4],t,1.24,.075,'triangle',this.music);
  }
  say(text,lang){
    if(!this.o.voice||this.o.mute||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
    const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(lang));
    if(!voice)return;const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.86;u.volume=this.o.sfx;
    speechSynthesis.cancel();speechSynthesis.speak(u);
  }
  pause(){window.speechSynthesis?.cancel();if(this.ctx)this.next=this.ctx.currentTime+.5;}
}
