// Twelve painted views let the husk turn while its sunlight stays on the upper left.
const HUSK_FRAMES=12;
function paintCoconuts(){
  const sheet=document.createElement('canvas'),s=80;
  sheet.width=s*HUSK_FRAMES;sheet.height=s;
  const c=sheet.getContext('2d');
  for(let i=0;i<HUSK_FRAMES;i++){
    const turn=i*TAU/HUSK_FRAMES;
    c.save();c.translate(i*s,0);
    c.beginPath();c.moveTo(14,32);
    c.bezierCurveTo(16,19,29,12,41,9);c.quadraticCurveTo(50,5,55,14);
    c.bezierCurveTo(68,23,73,44,65,58);c.bezierCurveTo(56,73,32,76,19,64);
    c.bezierCurveTo(9,56,8,45,14,32);c.closePath();
    const wash=c.createLinearGradient(22,16,56,71);
    for(const [p,color] of [[0,'#e7d56d'],[.28,'#c7bd52'],[.54,'#a79c38'],[.78,'#8a7135'],[1,'#655034']])wash.addColorStop(p,color);
    c.fillStyle=wash;c.fill();c.strokeStyle='#615831';c.lineWidth=2;c.stroke();c.clip();
    for(let n=0;n<11;n++){
      const a=turn+n*TAU/11;
      if(Math.cos(a)<0)continue;
      const side=Math.sin(a);
      c.beginPath();c.moveTo(44+side*7,10);
      c.bezierCurveTo(45+side*39,24,40+side*43,48,37+side*15,69);
      c.strokeStyle=n%3?'#7b723c':'#f2df81';c.globalAlpha=.45;c.lineWidth=n%3?1.5:2.4;c.stroke();
    }
    c.globalAlpha=1;
    const noseX=40+Math.sin(turn)*23,noseY=37+Math.cos(turn)*12;
    if(Math.cos(turn)>0){
      for(const [dx,dy,rad] of [[-2,-2,2.4],[4,-1,2.0],[.5,4,1.8]]){
        c.fillStyle='#77582e';c.beginPath();c.ellipse(noseX+dx,noseY+dy,rad,rad*.75,-.4,0,TAU);c.fill();
      }
    }
    c.restore();
  }
  return sheet;
}

function coconutCard(b){
  const frame=((Math.round(b.roll*HUSK_FRAMES/TAU)%HUSK_FRAMES)+HUSK_FRAMES)%HUSK_FRAMES;
  const land=shoreAmount(b.x,b.z),size=b.radius*2.52;
  return {atlas:'coconuts',pos:[b.x,0,b.z],w:size,h:size,rect:[frame/HUSK_FRAMES,0,1/HUSK_FRAMES,1],
    anchor:.65+.25*land,angle:0,alpha:1,flip:1,tint:[1,1,1],mode:0,phase:0};
}

function beachPropShadows(ink,pose,cameraX,viewWidth){
  const umber=[.31,.23,.14];
  for(const b of [...pose.beachRocks,...pose.beachProps]){
    if(Math.abs(b.x-cameraX)>viewWidth/2+(b.length||2*b.radius)/2)continue;
    const land=shoreAmount(b.x,b.z);
    if(land<=0)continue;
    const co=Math.cos(b.yaw||0),si=Math.sin(b.yaw||0),half=(b.half||0)+b.radius;
    if(ink.ctx){
      const c=ink.ctx,unit=ink.canvas.width/ink.extent[0];
      c.save();c.translate(...ink.point([b.x+.07,.018,b.z+.10]));
      c.scale(unit,unit*FILM.sine);c.rotate(b.yaw||0);c.beginPath();
      c.ellipse(0,0,half,b.radius*.96,0,0,TAU);c.fillStyle='rgba(79,59,36,'+(.28*land)+')';
      c.fill();c.restore();continue;
    }
    ink.stroke(16,b.radius*.96,umber,.28*land,k=>{
      const arm=-Math.cos(k*Math.PI)*half;
      return [b.x+co*arm+.07,.018,b.z+si*arm+.10,Math.sin(k*Math.PI),1];
    });
  }
}
