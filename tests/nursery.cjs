const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function checkNursery(){
  const data=new Map(), events=[];
  function open(){
    const window={addEventListener(){}};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../flowers/nursery.js'),'utf8'),{
      window,document:{addEventListener(){}},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
    });
    return window.Nursery;
  }
  let care=open();
  const players=[{x:0,y:0},{x:0,y:0}],signal=k=>events.push(k);
  const tool=['litter','seed','water','sun'];
  function act(i,key,seat){
    const bed=care.beds[i];
    Object.assign(players[seat],{x:bed.x,y:bed.y});
    care.tap(365+90*tool.indexOf(key),565,players[seat],seat);
    care.use(players[seat],seat,signal);
  }
  for(const [i,bed] of care.beds.entries()){
    const seat=i%2;
    act(i,'water',seat);
    assert.equal(bed.planted,false);
    for(let n=0;n<3 && bed.rubbish;n++)act(i,'litter',seat);
    for(const key of ['seed','water','sun'])act(i,key,seat);
  }
  for(let n=0;n<1200;n++){
    care.tick(.05,players,signal);
    if(n===178){
      const stage=care.beds[0].stage;
      for(let j=0;j<20;j++)care.tick(.05,players,signal);
      assert.equal(care.beds[0].stage,stage);
      care.leave();care=open();assert.equal(care.beds[0].stage,stage);
    }
    if(n>178)care.beds.forEach((b,i)=>{const k=care.need(b);if(tool.includes(k))act(i,k,i%2);});
  }
  assert.equal(events.filter(x=>x==='gust').length,6);
  assert.equal(events.filter(x=>x==='bouquet').length,1);
  assert.equal(open().complete(),true);
}
module.exports={checkNursery};
if(require.main===module)checkNursery();
