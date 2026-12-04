// Place the same signs in the camera film for WebGL and Canvas, so resizing,
// portrait panning and graphics quality changes keep them with their objects.
const PUSH_LABELS = {
  en:{push:'Push now',grow:'Push when Mighty',fixed:'Always stays put'},
  es:{push:'Ya puedes empujarlo',grow:'Podrás empujarlo cuando seas poderoso',fixed:'Siempre se queda en su sitio'},
  nl:{push:'Dit kun je duwen',grow:'Duw als sterke krokodil',fixed:'Blijft altijd staan'},
  pl:{push:'Już możesz pchać',grow:'Pchniesz jako potężny krokodyl',fixed:'Zawsze na miejscu'}
};

function propCueLegend(lang){
  return '<ul class="push-key">'+Object.entries(PUSH_LABELS[lang]).map(([cue,label])=>
    '<li><span class="push-sign" data-cue="'+cue+'">'+glyph(cue)+'</span>'+label+'</li>').join('')+'</ul>';
}

class PropCues {
  constructor(filmElement){
    this.layer=document.createElement('div');
    this.layer.id='prop-cues';
    filmElement.append(this.layer);
    this.markers=new Map();
    this.anchors=[];
  }
  mark(id,body,height,player,stage,lang){
    let node=this.markers.get(id);
    if(!node){
      node=document.createElement('span');
      node.className='push-sign';
      node.dataset.prop=id;
      node.setAttribute('role','img');
      this.layer.append(node);
      this.markers.set(id,node);
    }
    const cue=LagoonPhysics.pushCue(body,stage);
    if(node.dataset.cue!==cue){
      node.dataset.cue=cue;
      node.innerHTML=glyph(cue);
    }
    const label=PUSH_LABELS[lang][cue];
    if(node.getAttribute('aria-label')!==label)node.setAttribute('aria-label',label);
    // Measure to the object's edge. A crocodile can be close to the tip of
    // a long piece of wood while the centre of that wood is still far away.
    const co=Math.cos(body.yaw||0),si=Math.sin(body.yaw||0),half=body.half||0;
    const dx=player.x-body.x,dz=player.z-body.z,along=CW_LIMIT(dx*co+dz*si,-half,half);
    const near=Math.hypot(dx-along*co,dz-along*si)<body.radius+player.length*.5+1;
    if(node.classList.contains('near')!==near)node.classList.toggle('near',near);
    // Keep rock signs on their summits. If signs meet in the camera view,
    // pin the wood sign closer to either end of the same physical trunk.
    let u,v;
    for(const arm of [0,half*.8,-half*.8]){
      [u,v]=film([body.x+arm*co,height,body.z+arm*si]);
      if(this.anchors.every(p=>Math.abs(p[0]-u)>=this.signGap||Math.abs(p[1]-v)>=this.signGap*16/9))break;
    }
    this.anchors.push([u,v]);
    const left=Number((100*(u-this.cameraX/16)).toFixed(2))+'%',top=Number((100*v).toFixed(2))+'%';
    if(node.style.left!==left)node.style.left=left;
    if(node.style.top!==top)node.style.top=top;
  }
  draw(pose,stage,lang,filmWidth,cameraX=0){
    this.cameraX=cameraX;
    this.anchors.length=0;
    this.signGap=36/filmWidth;
    for(let i=0;i<pose.rocks.length;i++){
      const rock=pose.rocks[i];
      this.mark('rock-'+i,rock,rock.radius*.78,pose.croc,stage,lang);
    }
    this.mark('light-log',pose.log,pose.log.radius+.12,pose.croc,stage,lang);
    if(pose.heavy)this.mark('heavy-log',pose.heavy,pose.heavy.radius+.12,pose.croc,stage,lang);
    for(const r of pose.beachRocks||[])this.mark(r.id,r,r.radius*.80,pose.croc,stage,lang);
    for(const b of pose.beachProps||[])this.mark(b.id,b,b.radius*(1+shoreAmount(b.x,b.z))+.06,pose.croc,stage,lang);
  }
}
