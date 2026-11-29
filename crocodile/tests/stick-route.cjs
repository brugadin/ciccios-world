'use strict';
// Browser test driver. Replan around observed rocks and both logs using only
// a read-only scene snapshot. The only output sent to the game is a stick vector.
module.exports=function stickRoute(game,scene,time){
  const a=scene.croc,food=game.animals.filter(f=>f.visible&&f.edible);
  if(!food.length)return{dx:0,dz:0};
  let m=stickRoute.memory;
  if(!m||time<m.last){m=stickRoute.memory={last:time,planAt:-2,path:[],id:null,x:a.x,z:a.z,check:time,escape:0};}
  m.last=time;
  const rank={minnow:1,tadpole:1,skimmer:1,stripe:2,froglet:2,shrimp:2,crab:3,coral:3,sunfin:4};
  const mouth={x:a.x+Math.cos(a.yaw)*a.length*.43,z:a.z+Math.sin(a.yaw)*a.length*.43};
  if(time-m.check>2.8){
    if(Math.hypot(a.x-m.x,a.z-m.z)<.37){
      const sign=(Math.floor(time/2.8)%2)*2-1;
      m.escape=time+1.7;m.planAt=-2;m.escapeYaw=a.yaw+Math.PI+sign*.51;
    }
    m.check=time;m.x=a.x;m.z=a.z;
  }
  let goal=food.find(f=>f.id===m.id);
  if(time-m.planAt>.8||!goal){
    m.planAt=time;
    const cols=26,rows=17,cell=.49,left=-5.88,back=-2.82;
    const X=i=>left+(i%cols)*cell,Z=i=>back+Math.floor(i/cols)*cell;
    const obstacles=[...scene.rocks,{x:-5.75,z:4.8,radius:1.1},{x:5.87,z:5.15,radius:1.06}];
    for(const b of [scene.heavy,scene.log])if(b)for(let j=-2;j<=2;j++)obstacles.push({x:b.x+b.half*(j/2)*Math.cos(b.yaw),z:b.z+b.half*(j/2)*Math.sin(b.yaw),radius:b.radius+.10});
    const open=new Uint8Array(rows*cols),distance=new Float64Array(open.length).fill(Infinity),prev=new Int16Array(open.length).fill(-1),queue=[];
    for(let i=0;i<open.length;i++)open[i]=obstacles.every(r=>Math.hypot(X(i)-r.x,Z(i)-r.z)>r.radius+a.radius+.11);
    function nearest(x,z,distOnly=false){
      let best=-1,min=Infinity;
      for(let i=0;i<open.length;i++){if(!open[i]||(distOnly&&!Number.isFinite(distance[i])))continue;
        const c=(X(i)-x)**2+(Z(i)-z)**2;if(c<min){min=c;best=i;}}
      return best;
    }
    const start=nearest(a.x,a.z);
    if(start>=0){
      queue.push(start);distance[start]=0;
      for(let q=0;q<queue.length;q++){
        const i=queue[q],cx=i%cols,cz=Math.floor(i/cols);
        for(const [ox,oz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
          const xx=cx+ox,zz=cz+oz,j=zz*cols+xx;
          if(xx<0||xx>=cols||zz<0||zz>=rows||!open[j])continue;
          if(ox&&oz&&(!open[cz*cols+xx]||!open[zz*cols+cx]))continue;
          const d=distance[i]+(ox&&oz?1.4142:1);
          if(d<distance[j]-.001){distance[j]=d;prev[j]=i;queue.push(j);}
        }
      }
      let best=Infinity,end=-1;
      for(const f of food){
        const j=nearest(f.x,f.z,true);if(j<0)continue;
        const c=distance[j]*cell+.65*Math.hypot(f.x-mouth.x,f.z-mouth.z)+1.4*Math.hypot(f.x-X(j),f.z-Z(j))-
          .85*rank[f.kind]-(f.id===m.id?.36:0)-(game.stage===3&&!game.crowned&&f.kind==='sunfin'?70:0);
        if(c<best){best=c;end=j;goal=f;}
      }
      m.path=[];for(let i=end;i>=0&&i!==start;i=prev[i])m.path.unshift([X(i),Z(i)]);
    }
    goal=goal||food[0];m.id=goal.id;
  }
  goal=goal||food[0];let tx=goal.x,tz=goal.z;
  while(m.path.length&&Math.hypot(m.path[0][0]-a.x,m.path[0][1]-a.z)<1.05)m.path.shift();
  if(m.path.length&&Math.hypot(a.x-goal.x,a.z-goal.z)>2.0){[tx,tz]=m.path[0];}
  if(time<m.escape){
    tx=a.x+2*Math.cos(m.escapeYaw);tz=a.z+2*Math.sin(m.escapeYaw);
  }
  const len=Math.max(.01,Math.hypot(tx-a.x,tz-a.z));return {dx:(tx-a.x)/len,dz:(tz-a.z)/len};
};
