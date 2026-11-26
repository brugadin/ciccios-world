/* Bounded creative edits, undo transactions and navigation on the island grid. */
globalThis.DinoWorldData=(()=>{
  const SAVE='ciccio.dino.world.v1',hex=/^#[0-9a-f]{6}$/i;
  const dict=()=>Object.create(null);
  const defaults=()=>({version:1,species:'rex',drafts:dict(),friends:[],blocks:dict(),plants:dict(),env:dict(),tiles:dict(),hatched:dict(),nextId:1,settings:{lang:'es',preset:'eco',volume:.62,muted:false,music:false,overlay:false}});
  function cleanPaint(p,limit){const out=dict();if(p&&typeof p==='object')for(const [i,c] of Object.entries(p))if(/^\d+$/.test(i)&&+i<limit&&hex.test(c))out[i]=c;return out;}
  function load(){const s=defaults();try{
    const a=JSON.parse(localStorage.getItem(SAVE));if(!a||a.version!==1)return s;
    const kinds=DinoArt.names;
    if(kinds.includes(a.species))s.species=a.species;
    for(const k of kinds)s.drafts[k]=cleanPaint(a.drafts?.[k],DinoArt.get(k).cells.length);
    s.friends=(Array.isArray(a.friends)?a.friends:[]).slice(0,90).filter(f=>f&&Number.isSafeInteger(f.id)&&kinds.includes(f.species)).map(f=>({id:f.id,species:f.species,baby:!!f.baby,paint:cleanPaint(f.paint,DinoArt.get(f.species).cells.length),home:Array.isArray(f.home)&&f.home.length===2&&f.home.every(Number.isFinite)?f.home:[2,1]}));
    s.nextId=Math.max(1,Number.isSafeInteger(a.nextId)?a.nextId:1,...s.friends.map(f=>f.id+1));
    if(a.settings){const q=a.settings,t=s.settings;t.lang=['es','en','nl','pl'].includes(q.lang)?q.lang:'es';t.preset=['eco','balanced','beautiful'].includes(q.preset)?q.preset:'eco';t.volume=Number.isFinite(q.volume)?Math.max(0,Math.min(1,q.volume)):t.volume;for(const k of ['music','muted','overlay'])t[k]=q[k]===true;}
    for(const [k,v] of Object.entries(a.blocks||{}).slice(0,2500)){const p=k.split(',').map(Number);if(p.length===3&&p.every(Number.isFinite)&&p.every(n=>Math.abs(n)<45)&&hex.test(v))s.blocks[k]=v;}
    for(const [k,v] of Object.entries(a.plants||{}).slice(0,120))if(/^p\d+$/.test(k)&&v&&['tree','garden'].includes(v.type)&&[v.x,v.y,v.z,v.seed].every(Number.isFinite))s.plants[k]=v;
    for(const [k,v] of Object.entries(a.env||{}).slice(0,6000))if(/^[a-zA-Z0-9_:-]{1,40}$/.test(k)&&hex.test(v))s.env[k]=v;
    for(const [k,v] of Object.entries(a.tiles||{}).slice(0,2500))if(/^-?\d+,-?\d+$/.test(k)&&hex.test(v))s.tiles[k]=v;
    for(const [k,v] of Object.entries(a.hatched||{}))if(['0','1','2'].includes(k)&&s.friends.some(f=>f.id===v))s.hatched[k]=v;
  }catch{}return s;}
  class Journal{
    constructor(){this.stacks=new Map();this.tx=null;}
    stack(ctx){if(!this.stacks.has(ctx))this.stacks.set(ctx,{undo:[],redo:[]});return this.stacks.get(ctx);}
    begin(ctx){if(!this.tx)this.tx={ctx,changes:new Map()};}
    set(table,key,value,tag){const old=table[key];if(old===value)return false;
      if(!this.tx)throw Error('Missing edit transaction');const id=tag+'|'+key,entry=this.tx.changes.get(id);
      if(entry)entry.after=value;else this.tx.changes.set(id,{table,key,tag,before:old,after:value});
      if(value===undefined)delete table[key];else table[key]=value;return true;
    }
    end(){if(!this.tx)return false;const {ctx,changes}=this.tx;this.tx=null;
      const delta=[...changes.values()].filter(c=>c.before!==c.after);if(!delta.length)return false;
      const s=this.stack(ctx);s.undo.push(delta);if(s.undo.length>64)s.undo.shift();s.redo.length=0;return true;}
    apply(ctx,redo){this.end();const s=this.stack(ctx),from=redo?s.redo:s.undo,to=redo?s.undo:s.redo;
      const d=from.pop();if(!d)return [];for(const e of d){const v=redo?e.after:e.before;if(v===undefined)delete e.table[e.key];else e.table[e.key]=v;}to.push(d);return d;}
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
  function path(start,end,height,bounds){
    const [ax,az]=start.map(Math.round),[bx,bz]=end.map(Math.round),id=(x,z)=>(x+40)*90+z+40;
    const valid=(x,z)=>x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ&&height(x,z)>=-.05;
    if(!valid(bx,bz))return [];const finish=id(bx,bz),startId=id(ax,az),seen=new Map([[startId,null]]),queue=[[ax,az]];let reached=startId,closest=Math.hypot(bx-ax,bz-az);
    for(let i=0;i<queue.length&&i<2400;i++){const [x,z]=queue[i],from=id(x,z);if(from===finish){reached=finish;break;}
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,k=id(xx,zz);if(seen.has(k)||!valid(xx,zz)||Math.abs(height(x,z)-height(xx,zz))>1.16)continue;
        seen.set(k,[x,z]);queue.push([xx,zz]);const d=Math.hypot(xx-bx,zz-bz);if(d<closest){closest=d;reached=k;}}
    }
    const points=[];for(let k=reached;k!==startId;){const x=Math.floor(k/90)-40,z=k%90-40;points.push([x,z]);const prev=seen.get(k);if(!prev)break;k=id(...prev);}
    points.reverse();if(reached===finish&&height(...end)>=-.05)points.push(end);return points;
  }
  return {defaults,load,write:s=>localStorage.setItem(SAVE,JSON.stringify(s)),Journal,posKey,template,eggBoxes,path};
})();
