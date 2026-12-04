const SAVE_KEY='crocodile-world.adventure.v1';
const SETTINGS_KEY='crocodile-world.options.v1';
class LagoonSave {
  constructor(storage){this.storage=storage;this.available=true;}
  load(key){try{return JSON.parse(this.storage()?.getItem(key)||'null');}catch{this.available=false;return null;}}
  write(key,obj){try{this.storage()?.setItem(key,JSON.stringify(obj));}catch{this.available=false;}}
  progress(){
    const p=this.load(SAVE_KEY);
    if(!p||p.version!==1||!Number.isFinite(p.xp)||p.xp<0||!Number.isInteger(p.eaten)||p.eaten<0)return null;
    const clean={version:1,xp:Math.min(1000000,p.xp),eaten:Math.min(1000000,p.eaten),crowned:p.crowned===true&&p.xp>=EVOLUTION[3].xp,
      activeTime:Number.isFinite(p.activeTime)?Math.max(0,p.activeTime):0,fishSeed:Number.isInteger(p.fishSeed)?p.fishSeed>>>0:13};
    clean.loose=p.loose===true;clean.sunVisits=p.sunVisits===1?1:0;
    clean.discovered=Array.isArray(p.discovered)?Object.keys(FAUNA).filter(k=>p.discovered.includes(k)):[];
    for(const k of ['croc','log','heavy']){
      const b=p[k];
      const bounds=HABITAT.bounds;
      if(b&&Number.isFinite(b.x)&&Number.isFinite(b.z)&&Number.isFinite(b.yaw)&&
          b.x>=bounds.left&&b.x<=bounds.right&&b.z>=shoreBack(b.x)&&b.z<=shoreFront(b.x))
        clean[k]={x:b.x,z:b.z,yaw:b.yaw%(Math.PI*2)};
    }
    return clean;
  }
  save(adv,w){const pick=b=>({x:b.x,z:b.z,yaw:b.yaw});this.write(SAVE_KEY,{version:1,xp:adv.xp,eaten:adv.eaten,crowned:adv.crowned,sunVisits:adv.sunVisits,discovered:[...adv.discovered],activeTime:adv.activeTime,fishSeed:adv.seed,croc:pick(w.croc),log:pick(w.log),heavy:pick(w.heavy),loose:!w.heavy.lodged});}
  options(){
    const o=this.load(SETTINGS_KEY)||{},vol=(k,v)=>Number.isFinite(o[k])?Math.max(0,Math.min(1,o[k])):v;
    return {lang:['en','es','nl','pl'].includes(o.lang)?o.lang:'auto',music:vol('music',.35),sfx:vol('sfx',.76),mute:o.mute===true,
      voice:o.voice===true,vibrate:o.vibrate!==false,guides:o.guides!==false,reduced:o.reduced??(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)};
  }
  storeOptions(o){this.write(SETTINGS_KEY,o);}
}
