/* Bounded creative edits, undo transactions and navigation on the island grid. */
globalThis.DinoWorldData=(()=>{
  const SAVE='ciccio.dino.world.v1',hex=/^#[0-9a-f]{6}$/i;
  const dict=()=>Object.create(null);
  function defaults(){const meadow=DinoArchipelago.meadowOffset.slice(),courses=dict();courses.starter=DinoRace.starterAt(meadow);
    return {version:1,landVersion:4,meadow,legacyRegions:[],legacyWater:[],terrainPatches:[],waterPatches:[],species:'rex',drafts:dict(),friends:[],blocks:dict(),plants:dict(),env:dict(),tiles:dict(),courses,lastCourse:'starter',camp:null,hatched:dict(),nextId:1,settings:{lang:DinoWords.preferredLanguage(globalThis.navigator),preset:'beautiful',volume:.62,muted:false,music:false,overlay:false}};}
  const pointOK=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger);
  function upgradeLand(s){
    const ids=new Set(),water=new Set(),keep=(x,z)=>ids.add(DinoArchipelago.key(DinoArchipelago.region(x),DinoArchipelago.region(z)));
    for(const k of Object.keys(s.blocks)){const [x,y,z]=k.split(',').map(Number);keep(x,z);if(y<.45&&Math.abs(x)<32&&Math.abs(z)<32)water.add(x+','+z);}
    for(const k of Object.keys(s.tiles))keep(...k.split(',').map(Number));
    for(const p of Object.values(s.plants))keep(p.x,p.z);
    for(const k of Object.keys(s.env)){const m=/^r(-?\d+_-?\d+):/.exec(k);if(m)ids.add(m[1]);}
    for(const c of Object.values(s.courses))for(const p of DinoRace.nodesOf(c))keep(...p);
    for(const f of s.friends)keep(...f.home);if(s.camp)keep(...s.camp);
    s.legacyRegions=[...ids];s.legacyWater=[...water];s.meadow=DinoArchipelago.chooseMeadow(ids);s.courses.starter=DinoRace.starterAt(s.meadow);
  }
  function cleanPaint(p,limit){const out=dict();if(p&&typeof p==='object')for(const [i,c] of Object.entries(p))if(/^\d+$/.test(i)&&+i<limit&&hex.test(c))out[i]=c;return out;}
  function foundations(s,water=false){
    const protectedPatches=new Set(),patch=DinoHighlands.patch;
    function keep(x,z,r=2){for(let i=patch(x-r);i<=patch(x+r);i++)for(let j=patch(z-r);j<=patch(z+r);j++)protectedPatches.add(i+'_'+j);}
    for(const k of Object.keys(s.blocks)){const [x,,z]=k.split(',').map(Number);keep(x,z);}
    for(const k of Object.keys(s.tiles))keep(...k.split(',').map(Number));
    for(const p of Object.values(s.plants))keep(p.x,p.z,3);
    const places=water&&DinoHighlands.sites(s.meadow,new Set(s.terrainPatches),new Set(s.legacyRegions));
    for(const id of Object.keys(s.env)){const p=DinoArchipelago.oldPlant(id,s.meadow);if(p){keep(...p,3);continue;}
      if(!water)continue;
      const v=/^v(-?\d+)_(-?\d+):/.exec(id),g=/^g(\d+):/.exec(id);
      if(v)keep(+v[1]*64,+v[2]*64,32);
      else if(g&&DinoHighlands.groves[+g[1]]){const [x,z]=DinoHighlands.groves[+g[1]];keep(s.meadow[0]+x,s.meadow[1]+z,8);}
      else if(/^i\d+[ab]:/.test(id))keep(...s.meadow,76);
      else if(places.spring&&/^(s|h20)/.test(id))keep(...places.spring,19);
      else if(places.pinwheels&&/^(w|h23)/.test(id))keep(...places.pinwheels,12);
    }
    if(s.camp)keep(...s.camp);for(const f of s.friends)keep(...f.home);
    const oval=DinoRace.starterAt(s.meadow);
    for(const [id,c] of Object.entries(s.courses)){
      if(id==='starter'&&JSON.stringify(DinoRace.nodesOf(c))===JSON.stringify(DinoRace.nodesOf(oval)))continue;
      for(const p of DinoRace.nodesOf(c))keep(...p,6);const t=DinoRace.make(c);
      if(t)for(let d=0;d<t.length;d+=5){const p=t.at(d);keep(p.x,p.z,8);}
    }
    return [...protectedPatches];
  }
  function load(){const s=defaults();try{
    const a=JSON.parse(localStorage.getItem(SAVE));if(!a||a.version!==1)return s;
    const kinds=DinoArt.names;
    if(kinds.includes(a.species))s.species=a.species;
    for(const k of kinds)s.drafts[k]=cleanPaint(a.drafts?.[k],DinoArt.get(k).cells.length);
    s.friends=(Array.isArray(a.friends)?a.friends:[]).slice(0,90).filter(f=>f&&Number.isSafeInteger(f.id)&&kinds.includes(f.species)).map(f=>({id:f.id,species:f.species,baby:!!f.baby,paint:cleanPaint(f.paint,DinoArt.get(f.species).cells.length),home:Array.isArray(f.home)&&f.home.length===2&&f.home.every(Number.isFinite)?f.home:[2,1]}));
    s.nextId=Math.max(1,Number.isSafeInteger(a.nextId)?a.nextId:1,...s.friends.map(f=>f.id+1));
    if(a.settings){const q=a.settings,t=s.settings;
      if(typeof q.lang==='string'&&Object.hasOwn(DinoWords.languages,q.lang))t.lang=q.lang;
      if(['eco','balanced','beautiful'].includes(q.preset))t.preset=q.preset;
      t.volume=Number.isFinite(q.volume)?Math.max(0,Math.min(1,q.volume)):t.volume;for(const k of ['music','muted','overlay'])t[k]=q[k]===true;}
    for(const [k,v] of Object.entries(a.blocks||{})){const p=k.split(',').map(Number);if(p.length===3&&pointOK([p[0],p[2]])&&Number.isFinite(p[1])&&Math.abs(p[1])<45&&hex.test(v))s.blocks[k]=v;}
    for(const [k,v] of Object.entries(a.plants||{}))if(/^p\d+$/.test(k)&&v&&['tree','garden'].includes(v.type)&&[v.x,v.y,v.z,v.seed].every(Number.isFinite))s.plants[k]=v;
    for(const [k,v] of Object.entries(a.env||{}))if(/^[a-zA-Z0-9_:-]{1,55}$/.test(k)&&hex.test(v))s.env[k]=v;
    for(const [k,v] of Object.entries(a.tiles||{}))if(/^-?\d+,-?\d+$/.test(k)&&hex.test(v))s.tiles[k]=v;
    s.courses=dict();
    for(const [k,v] of Object.entries(a.courses||{})){
      if(!v||!/^(starter|t\d+|-?\d+_-?\d+)$/.test(k)||!(pointOK(v.start)||v.start===null)||!Array.isArray(v.flags)||v.flags.length>DinoRace.maxFlags||!v.flags.every(pointOK))continue;
      const c={start:v.start,flags:v.flags,wide:v.wide===true};
      if(!c.start&&!c.flags.length||c.start&&c.flags.some(p=>Math.hypot(p[0]-c.start[0],p[1]-c.start[1])>DinoRace.maxReach)||DinoRace.perimeter(c)>DinoRace.maxLength)continue;
      if(Array.isArray(v.cuts)&&v.cuts.length)c.cuts=[...new Set(v.cuts.filter(k=>typeof k==='string'&&/^-?\d+,-?\d+$/.test(k)))];
      s.courses[k]=c;}
    if(typeof a.lastCourse==='string'&&/^(starter|t\d+|-?\d+_-?\d+)$/.test(a.lastCourse))s.lastCourse=a.lastCourse;
    if(pointOK(a.camp))s.camp=a.camp;
    if([2,3,4].includes(a.landVersion)){if(pointOK(a.meadow))s.meadow=a.meadow;
      s.legacyRegions=(Array.isArray(a.legacyRegions)?a.legacyRegions:[]).filter(k=>/^-?\d+_-?\d+$/.test(k));
      s.legacyWater=(Array.isArray(a.legacyWater)?a.legacyWater:[]).filter(k=>/^-?\d+,-?\d+$/.test(k));}
    else upgradeLand(s);
    const patches=v=>(Array.isArray(v)?v:[]).filter(k=>/^-?\d+_-?\d+$/.test(k));
    s.terrainPatches=a.landVersion>=3?patches(a.terrainPatches):foundations(s);
    s.waterPatches=a.landVersion===4?patches(a.waterPatches):foundations(s,true);
    for(const [k,v] of Object.entries(a.hatched||{}))if(['0','1','2'].includes(k)&&s.friends.some(f=>f.id===v))s.hatched[k]=v;
  }catch{}return s;}
  class Journal{
    constructor(){this.stacks=new Map();this.tx=null;this.onEdit=null;}
    stack(ctx){if(!this.stacks.has(ctx))this.stacks.set(ctx,{undo:[],redo:[]});return this.stacks.get(ctx);}
    begin(ctx){if(!this.tx)this.tx={ctx,changes:new Map()};}
    set(table,key,value,tag){const old=table[key];if(old===value)return false;
      if(!this.tx)throw Error('Missing edit transaction');const id=tag+'|'+key,entry=this.tx.changes.get(id);
      if(entry)entry.after=value;else this.tx.changes.set(id,{table,key,tag,before:old,after:value});
      if(value===undefined)delete table[key];else table[key]=value;this.onEdit?.(tag,key,old,value);return true;
    }
    end(){if(!this.tx)return false;const {ctx,changes}=this.tx;this.tx=null;
      const delta=[...changes.values()].filter(c=>c.before!==c.after);if(!delta.length)return false;
      const s=this.stack(ctx);s.undo.push(delta);if(s.undo.length>64)s.undo.shift();s.redo.length=0;return true;}
    apply(ctx,redo){this.end();const s=this.stack(ctx),from=redo?s.redo:s.undo,to=redo?s.undo:s.redo;
      const d=from.pop();if(!d)return [];for(const e of d){const v=redo?e.after:e.before,old=e.table[e.key];if(v===undefined)delete e.table[e.key];else e.table[e.key]=v;this.onEdit?.(e.tag,e.key,old,v);}to.push(d);return d;}
  }
  const posKey=(x,y,z)=>[x,Math.round(y*100)/100,z].join(',');
  function template(kind,color){const cells=new Map(),put=(x,y,z,c=color)=>cells.set(posKey(x,y,z),[x,y,z,c]);
    if(kind==='house'){for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++){for(let y=0;y<3;y++){
      if((Math.abs(x)===2||Math.abs(z)===1)&&!(z===1&&x===0&&y<2)&&!(z===1&&Math.abs(x)===1&&y===1))put(x,y,z);
    }put(x,3,z,'#df846b');if(z===0)put(x,4,z,'#f3ac77');}put(-1,4,-1,'#b79a83');}
    if(kind==='castle'){for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if(Math.abs(x)===2||Math.abs(z)===2){
      const corner=Math.abs(x)===2&&Math.abs(z)===2;for(let y=0;y<(corner?4:2);y++)if(!(z===2&&x===0))put(x,y,z,corner?'#b6b0cc':color);
      if(corner||((x+z)%2===0&&!(z===2&&x===0)))put(x,corner?4:2,z,'#e5d3a1');}}
    if(kind==='bridge'){for(let x=-3;x<=3;x++)for(let z=-1;z<=1;z++){put(x,1,z,color);
      if(Math.abs(x)===3&&Math.abs(z)===1){put(x,0,z,'#ad8364');put(x,2,z,'#d5b58a');}else if(Math.abs(z)===1&&x%2===0)put(x,2,z,'#e6c58e');}}
    if(kind==='shelter'){for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){if(Math.abs(x)===2&&Math.abs(z)===2)for(let y=0;y<3;y++)put(x,y,z,'#bb9168');
      put(x,3,z,color);if(Math.abs(z)<2)put(x,4,z,'#9ac476');}}
    return [...cells.values()];}
  function eggBoxes(egg,i){const {x,y,z}=egg,g='egg'+i,out=[];
    const add=(dx,dy,dz,w,h,d,color)=>out.push({x:x+dx,y:y+dy,z:z+dz,w,h,d,color,group:g,egg:i});
    const shell=['#ffdf8b','#f5c1c3','#c9e3ac'][i],spot=['#e99c64','#a983b6','#6ea89b'][i];
    add(0,.10,0,1.12,.18,.93,'#b8905b');add(0,.18,0,.91,.15,.75,'#dbb776');
    add(0,.37,0,.57,.32,.52,shell);add(0,.61,0,.67,.31,.60,shell);add(0,.84,0,.50,.24,.46,shell);add(0,1,0,.29,.11,.26,shell);
    add(.12,.58,.307,.18,.14,.023,spot);add(-.13,.82,.24,.12,.13,.022,spot);add(.337,.63,-.06,.022,.13,.15,spot);
    return out;}
  function path(start,end,height){
    const [ax,az]=start.map(Math.round),[bx,bz]=end.map(Math.round),radius=12;
    if(Math.abs(ax-bx)+Math.abs(az-bz)>128)return [];
    const x0=Math.min(ax,bx)-radius,z0=Math.min(az,bz)-radius,x1=Math.max(ax,bx)+radius,z1=Math.max(az,bz)+radius,stride=z1-z0+1;
    const id=(x,z)=>(x-x0)*stride+(z-z0);
    const valid=(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&height(x,z)>=-.05;
    if(!valid(bx,bz))return [];const finish=id(bx,bz),startId=id(ax,az),seen=new Map([[startId,null]]),queue=[[ax,az]];let reached=startId,closest=Math.hypot(bx-ax,bz-az);
    for(let i=0;i<queue.length&&i<2400;i++){const [x,z]=queue[i],from=id(x,z);if(from===finish){reached=finish;break;}
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,k=id(xx,zz);if(seen.has(k)||!valid(xx,zz)||Math.abs(height(x,z)-height(xx,zz))>1.16)continue;
        seen.set(k,[x,z]);queue.push([xx,zz]);const d=Math.hypot(xx-bx,zz-bz);if(d<closest){closest=d;reached=k;}}
    }
    const points=[];for(let k=reached;k!==startId;){const x=Math.floor(k/stride)+x0,z=k%stride+z0;points.push([x,z]);const prev=seen.get(k);if(!prev)break;k=id(...prev);}
    points.reverse();if(reached===finish&&height(...end)>=-.05)points.push(end);return points;
  }
  class SpatialEdits {
    constructor(state){this.areas=new Map();this.columns=new Map();for(const tag of ['blocks','tiles','plants'])for(const [id,v] of Object.entries(state[tag]))this.change(tag,id,undefined,v);}
    area(x,z){return DinoArchipelago.key(DinoArchipelago.region(x),DinoArchipelago.region(z));}
    change(tag,id,old,value){if(!['blocks','tiles','plants'].includes(tag))return;
      const p=tag==='plants'?[ (value||old).x,(value||old).z ]:id.split(',').map(Number),x=p[0],z=p.at(-1),area=this.area(x,z);
      if(!this.areas.has(area))this.areas.set(area,{blocks:new Set(),tiles:new Set(),plants:new Set()});
      const sets=this.areas.get(area),ids=sets[tag];if(value===undefined)ids.delete(id);else ids.add(id);
      if(!sets.blocks.size&&!sets.tiles.size&&!sets.plants.size)this.areas.delete(area);
      if(tag==='blocks'){const column=x+','+z;if(!this.columns.has(column))this.columns.set(column,new Set());
        const levels=this.columns.get(column);if(value===undefined)levels.delete(p[1]+.5);else levels.add(p[1]+.5);
        if(!levels.size)this.columns.delete(column);}
    }
    count(tag,x,z){return this.areas.get(this.area(x,z))?.[tag].size||0;}
    nearby(tag,x,z){const ids=[],rx=DinoArchipelago.region(x),rz=DinoArchipelago.region(z);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const s=this.areas.get(DinoArchipelago.key(rx+i,rz+j));if(s)ids.push(...s[tag]);}return ids;}
    top(x,z){const levels=this.columns.get(Math.round(x)+','+Math.round(z));return levels?Math.max(...levels):-42;}
  }
  return {defaults,load,write:s=>localStorage.setItem(SAVE,JSON.stringify(s)),Journal,SpatialEdits,posKey,template,eggBoxes,path};
})();
