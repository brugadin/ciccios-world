/* The log's long axis is local +X. Its model is scaled from the actual
   tip-to-tip length and radius each draw, including during collisions. */
const PLAY_PROP_VS=HEADER+CAMERA+`
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in float aMaterial;
uniform vec4 uPose;
uniform vec3 uScale;
uniform int uMode;
out vec2 vUV;out vec3 vNormal,vLocal;out float vHeight;
flat out int vMaterial;
void main(){
  float yaw=uPose.w;
  mat2 turn=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
  vec3 p=aPosition*uScale;
  p.xz=turn*p.xz;p+=uPose.xyz;
  vNormal=aNormal;vNormal.xz=turn*vNormal.xz;
  vUV=aUV;vLocal=aPosition;vHeight=p.y;
  if(aMaterial>1.5){
    vec3 q=p-uPose.xyz;
    vUV=vec2(.50+.38*q.x/uScale.x,.65+.31*q.z/uScale.z-.47*q.y/uScale.y);
  }
  vMaterial=int(aMaterial+.5);
  if(uMode==1){
    p=submergedShadow(p);
  }else if(uMode==2){
    p.y=-max(0.,p.y)*.76-.028;p.z+=.042;
    p.x+=.032*sin(p.z*16.+uTime*1.83);
  }
  gl_Position=project(p);
}`;
const PLAY_PROP_FS=HEADER+`
uniform sampler2D uBark,uRockArt;
uniform vec4 uRockRect;
uniform float uTime;
uniform int uMode;
in vec2 vUV;in vec3 vNormal,vLocal;in float vHeight;
flat in int vMaterial;out vec4 frag;
void main(){
  if(vHeight<-.024)discard;
  if(uMode==1){frag=vec4(.018,.29,.265,vMaterial==2?.23:.34);return;}
  vec3 n=normalize(vNormal);vec3 c;
  float light=dot(n,normalize(vec3(-.43,.82,.37)));
  if(vMaterial==0){
    c=texture(uBark,vUV).rgb;
    vec3 shaded=c*vec3(.63,.65,.72)+vec3(.016,.013,.027);
    c=mix(shaded,c*vec3(1.09,1.075,1.025),smoothstep(-.15,.49,light));
    c+=vec3(.064,.047,.013)*smoothstep(.77,.97,light);
  }else if(vMaterial==1){
    vec2 xy=vUV*2.-1.;float r=length(xy);
    float a=atan(xy.y,xy.x);
    float ring=r+.047*sin(a*2.+r*5.)+.024*sin(a*5.+r*3.);
    float seams=1.-smoothstep(.055,.19,abs(fract(ring*4.8+.22)-.5));
    c=mix(vec3(.91,.68,.38),vec3(.65,.36,.19),seams*.82);
    float split=(1.-smoothstep(.012,.035,abs(xy.y-.14*xy.x-.04*sin(xy.x*10.))))*smoothstep(.20,.81,xy.x);
    c=mix(c,vec3(.32,.20,.17),max(split,smoothstep(.86,.97,r)*.77));
    c*=.80+.22*smoothstep(-.32,.52,light);
  }else{
    // Reproject the already-painted stone pigment onto a rounded footprint;
    // the violet face and gold top stay registered as the body writes depth.
    vec4 rock=texture(uRockArt,uRockRect.xy+clamp(vUV,0.,1.)*uRockRect.zw);
    vec3 base=mix(vec3(.35,.30,.39),vec3(.91,.67,.40),smoothstep(.49,.8,n.y));
    c=mix(base,rock.rgb,smoothstep(.68,.96,rock.a));
    c*=.82+.20*smoothstep(-.38,.74,light);
  }
  float wet=1.-smoothstep(.027,.11,vHeight);
  c=mix(c,c*vec3(.53,.70,.70)+vec3(.008,.09,.10),wet*.72);
  if(uMode==2){
    float broken=.48+.52*smoothstep(-.65,.80,sin(vLocal.z*19.+vLocal.y*37.+uTime*2.3));
    frag=vec4(mix(c*vec3(.48,.68,.69),vec3(.014,.32,.35),.38),.31*broken);
  }else frag=vec4(c,1.);
}`;

function paintDriftwood(){
  const image=document.createElement('canvas');image.width=512;image.height=256;
  const c=image.getContext('2d'),rand=randSource(8123);
  c.fillStyle='#a76b41';c.fillRect(0,0,512,256);
  const colors=['#bc8050','#976243','#d5955d','#8c5840','#c38c59','#a36b47','#bc8658','#d7aa72'];
  function grain(x,y){return y+5*Math.sin(x*.016+y*.051)+2.5*Math.sin(x*.041-y*.065);}
  function sliver(x,y,w,h,color){
    const bend=(v)=>grain(x+w*v,y);
    c.beginPath();c.moveTo(x,bend(0));
    c.bezierCurveTo(x+w*.24,bend(.24)-h*.74,x+w*.71,bend(.71)-h*.37,x+w,bend(1));
    c.bezierCurveTo(x+w*.73,bend(.73)+h*.10,x+w*.28,bend(.28)+h*.56,x,bend(0));
    c.fillStyle=color;c.fill();
  }
  for(let row=-1;row<34;row++){
    let x=-72*rand();const y=row*8.1;
    while(x<512){const w=48+rand()*169,h=6+rand()*10;
      sliver(x,y,w,h,colors[Math.floor(rand()*colors.length)]);x+=w*(.46+.36*rand());}
  }
  for(let n=0;n<114;n++){
    const x=rand()*550-22,y=rand()*256,w=8+rand()**2*135;
    sliver(x,y,w,.8+rand()*2.3,n%4?'#81543e':'#edc18a');
  }
  // Knots turn the straight grain into a recognisable piece of weathered timber.
  for(const [x,y,w,h] of [[109,39,32,9],[351,102,24,8],[213,177,30,7],[422,219,21,6]]){
    for(let i=0;i<4;i++){
      const shrink=1-i*.24;
      c.beginPath();c.moveTo(x-w*shrink,y+.5);
      c.bezierCurveTo(x-w*.30*shrink,y-h*shrink,x+w*.51*shrink,y-h*shrink,x+w*shrink,y-1);
      c.bezierCurveTo(x+w*.25*shrink,y+h*shrink,x-w*.22*shrink,y+h*shrink,x-w*shrink,y+.5);
      c.fillStyle=['#956043','#d19966','#84503b','#573d35'][i];c.fill();
    }
  }
  // Small lichen islands occupy two shoulders rather than coating the entire trunk.
  for(let i=0;i<102;i++){
    const cluster=i%2?1:0,angle=rand()*TAU,r=Math.sqrt(rand());
    const x=[106,386][cluster]+Math.cos(angle)*r*35, y=[8,243][cluster]+Math.sin(angle)*r*10;
    sliver(x,y,3+rand()*12,2+rand()*5,['#858340','#9d9d44','#c5bd64','#777744'][i%4]);
  }
  return image;
}

function propMeshBuilder(){
  return {vertices:[],indices:[],put(pos,normal,u,v,material){
    this.vertices.push(...pos,...normal,u,v,material);return this.vertices.length/9-1;
  }};
}
function bakePropMesh(gl,data){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  makeBuffer(gl,gl.ARRAY_BUFFER,new Float32Array(data.vertices));
  attribute(gl,0,3,36,0);attribute(gl,1,3,36,12);attribute(gl,2,2,36,24);attribute(gl,3,1,36,32);
  makeBuffer(gl,gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(data.indices));
  return {vao,count:data.indices.length};
}
function logGeometry(){
  const mesh=propMeshBuilder(),segments=24;
  // The bevels carry the cut end inward from the physics capsule's rounded tip.
  const slices=[[-.50,.62],[-.475,.86],[-.42,.97],[-.29,.95],[-.13,1.0],[.04,.99],[.20,.91],[.35,.91],[.43,.93],[.479,.83],[.50,.67]];
  const profile=(x,a,r)=>r*(1+.034*Math.cos(a*3+.7)+.027*Math.sin(a*5+x*4.));
  for(let row=0;row<slices.length;row++)for(let j=0;j<=segments;j++){
    const [x,r]=slices[row],a=TAU*j/segments,rad=profile(x,a,r);
    const y=Math.cos(a),z=Math.sin(a);
    const drift=.075*Math.sin((x+.5)*5.8)-.035;
    const px=x+.0038*Math.sin(3*a+.81)*Math.abs(x)*2.;
    const k=mesh.put([px,y*rad+.12*x,z*rad+drift],[0,y,z],x+.5,j/segments,0);
    if(row&&j)mesh.indices.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1);
  }
  for(const [x,r] of [slices[0],slices[slices.length-1]]){
    const drift=.075*Math.sin((x+.5)*5.8)-.035, sign=Math.sign(x);
    const center=mesh.put([x+.001*sign,.12*x,drift],[sign,0,0],.5,.5,1);
    for(let j=0;j<=segments;j++){
      const a=TAU*j/segments,rad=profile(x,a,r),y=Math.cos(a),z=Math.sin(a);
      const k=mesh.put([x+.0038*Math.sin(a*3+.81)+.0003*sign,y*rad+.12*x,z*rad+drift],[sign,0,0],.5+.5*z,.5+.5*y,1);
      if(j)mesh.indices.push(center,k-1,k);
    }
  }
  // A broken branch breaks up the centreline silhouette. Its stump and pale
  // end share the body draw, and its base stays within the collision radius.
  const rows=[[-.246,.68,.28,.051,.44],[-.236,1.12,.32,.037,.32],[-.206,1.57,.43,.025,.24]];
  const n=10,start=mesh.vertices.length/9;
  for(let row=0;row<rows.length;row++)for(let j=0;j<=n;j++){
    const [x,y,z,rx,rz]=rows[row],a=TAU*j/n,ca=Math.cos(a),sa=Math.sin(a);
    const k=mesh.put([x+rx*ca,y+.066*sa,z+rz*sa],[ca,.16,sa],row*.24+.42,j/n,0);
    if(row&&j)mesh.indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
  }
  const tip=mesh.put([-.206,1.574,.43],[0,1,0],.5,.5,1);
  for(let j=0;j<=n;j++){
    const v=(start+2*(n+1)+j)*9,a=TAU*j/n;
    const k=mesh.put(mesh.vertices.slice(v,v+3),[0,1,0],.5+.5*Math.cos(a),.5+.5*Math.sin(a),1);
    if(j)mesh.indices.push(tip,k-1,k);
  }
  return mesh;
}
function gapStoneGeometry(seed){
  const mesh=propMeshBuilder(),rand=randSource(seed),sides=12,offset=rand()*.6;
  const outline=Array.from({length:sides},()=>.94+rand()*.075);
  const shoulders=Array.from({length:sides},()=>.43+rand()*.23);
  const top=Array.from({length:sides},()=>.78+rand()*.2);
  const rings=[];
  for(let row=0;row<5;row++){
    const ring=[];
    for(let j=0;j<sides;j++){
      const a=offset+TAU*j/sides;
      const r=[1,.985,.83,.60,.18][row]*outline[j];
      const y=[-.036,.120,shoulders[j],top[j],1.03+.05*Math.cos(a*2.2)][row];
      ring.push([r*Math.cos(a)-.10*(row/4),y,r*Math.sin(a)+.10*(row/4)]);
    }
    rings.push(ring);
  }
  // Split adjacent faces to retain the planes of a painted block of stone.
  function triangle(a,b,c){
    const e=b.map((x,i)=>x-a[i]),f=c.map((x,i)=>x-a[i]);
    let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
    if(n[0]*a[0]+n[2]*a[2]+n[1]*a[1]<0)n=n.map(v=>-v);
    const len=Math.hypot(...n)||1;n=n.map(v=>v/len);
    mesh.indices.push(mesh.put(a,n,0,0,2),mesh.put(b,n,0,0,2),mesh.put(c,n,0,0,2));
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const k=(j+1)%sides;
    triangle(rings[i-1][j],rings[i][j],rings[i][k]);triangle(rings[i-1][j],rings[i][k],rings[i-1][k]);
  }
  for(let j=0;j<sides;j++)triangle(rings[4][j],[-.10,1.057,.10],rings[4][(j+1)%sides]);
  return mesh;
}

class PlayProps{
  constructor(gl){
    this.program=compilePipeline(gl,'Driftwood and channel stones',PLAY_PROP_VS,PLAY_PROP_FS);
    this.logMesh=bakePropMesh(gl,logGeometry());
    this.stones=[bakePropMesh(gl,gapStoneGeometry(4429)),bakePropMesh(gl,gapStoneGeometry(82704))];
    this.bark=rgbaTexture(gl,paintDriftwood(),11,true);this.textureBytes=this.bark.bytes;
    gl.useProgram(this.program.program);gl.uniform1i(this.program.u.uBark,11);gl.uniform1i(this.program.u.uRockArt,4);
    gl.bindVertexArray(null);
  }
  draw(renderer,pose,mode){
    const gl=renderer.gl,u=renderer.use(this.program);
    gl.uniform1i(u.uMode,mode);
    const trunks=[pose.log,pose.heavy],rocks=pose.rocks.slice();
    for(const b of pose.beachProps){
      if(b.kind==='trunk'&&(mode===0||shoreAmount(b.x,b.z)<.5))trunks.push(b);
    }
    if(mode===0)rocks.push(...pose.beachRocks);
    for(const log of trunks){
      if(!log)continue;
      if(Math.abs(log.x-renderer.cameraX)>renderer.extent[0]/2+log.length/2)continue;
      const bob=.018*Math.sin(pose.time*2.08+log.z);
      const land=log.kind==='trunk'?shoreAmount(log.x,log.z):0;
      gl.uniform4f(u.uPose,log.x,mix(.050+bob,log.radius*.88,land),log.z,log.yaw);
      gl.uniform3f(u.uScale,log.length,log.radius,log.radius);
      renderer.mesh(this.logMesh,mode===0?1:0);
    }
    for(const [i,r] of rocks.entries()){
      if(Math.abs(r.x-renderer.cameraX)>renderer.extent[0]/2+r.radius)continue;
      const key=i%2?'outcrop':'stone';
      gl.uniform4fv(u.uRockRect,ART_LAYOUT.rects[key]);
      gl.uniform4f(u.uPose,r.x,0,r.z,i%2?.43:-.24);
      gl.uniform3f(u.uScale,r.radius,r.radius*(i%2?.74:.82),r.radius);
      renderer.mesh(this.stones[i%2],mode===0?1:0);
    }
  }
}

function propWaterMarks(ink,pose,t){
    const log=pose.log,co=Math.cos(log.yaw),si=Math.sin(log.yaw);
    const half=(log.length-2*log.radius)*.5;
    const tide=log.current;
    for(const r of pose.rocks)ring(ink,r.x,r.z,r.radius*1.038,r.radius*1.025,t,3+r.z,.73,.021,FOAM.mint,4.27);
    for(const side of [-1,1]){
      ink.stroke(18,.018,FOAM.mint,.70,k=>{
        const x=(2*k-1)*half,z=side*log.radius*(.99+.025*Math.sin(t*2.4+k*8.));
        return [log.x+x*co-z*si,.017,log.z+x*si+z*co,taper(k),.91];
      });
      const px=side*half*co,pz=side*half*si;
      const vx=log.vx-log.omega*pz-tide.x,vz=log.vz+log.omega*px-tide.z;
      const speed=Math.hypot(vx,vz);
      if(speed>.064){
        const x=log.x+px,z=log.z+pz;
        const span=Math.min(.85,.72*speed),alpha=Math.min(.88,.82*speed);
        for(const wing of [-1,1])ink.stroke(10,.023,FOAM.milk,alpha,k=>{
          const spread=wing*(log.radius*.72+.18*k)*Math.sin(k*2.0+.41);
          return [x-vx/speed*span*k-vz/speed*spread,.028,z-vz/speed*span*k+vx/speed*spread,taper(k),1-.52*k];
        });
      }
    }
    // Pale streaks and small seed leaves drift along the gap's current vector.
    for(let i=0;i<12;i++){
      const c=pose.gap.current,speed=Math.hypot(c.x,c.z);
      if(speed<.025)break;
      const dx=c.x/speed,dz=c.z/speed,age=(t*speed/3.6+i*.618034)%1;
      const lateral=((i*.754877)%1-.5)*pose.gap.width*.94;
      const x=pose.gap.x+dx*(age-.58)*3.6-dz*lateral,z=pose.gap.z+dz*(age-.58)*3.6+dx*lateral;
      const leaf=i%4===0,life=Math.sin(age*Math.PI),span=leaf?.11:.21;
      ink.stroke(6,leaf?.028:.015,leaf?FOAM.sun:FOAM.mint,life*(leaf?.85:.68),k=>
        [x+dx*k*span,.015,z+dz*k*span+.013*Math.sin(k*4+t+i),taper(k),1]);
    }
}

function drawProps2D(fallback,pose,landCast,drawHero){
  const c=fallback.ctx;
  const unit=fallback.canvas.width/fallback.extent[0];
  function rock(r,i){
    const key=i%2?'outcrop':'stone';
    fallback.card({key,pos:[r.x,0,r.z+r.radius*.74],w:2*r.radius,h:r.radius*(i%2?1.24:1.34),flip:i%2?1:-1,angle:0,alpha:1,anchor:.966});
  }
  function trunk(log){
    const along=[Math.cos(log.yaw),Math.sin(log.yaw)],half=log.length/2;
    const lift=log.kind==='trunk'?mix(.079,log.radius*.88,shoreAmount(log.x,log.z)):.079;
    function tip(amount){return fallback.point([log.x+along[0]*amount,lift,log.z+along[1]*amount]);}
    const a=tip(-half),b=tip(half),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const radius=log.radius*unit,h=radius*.86;
    c.save();c.translate((a[0]+b[0])*.5,(a[1]+b[1])*.5);c.rotate(ang);
    const gradient=c.createLinearGradient(0,-h,0,h);
    gradient.addColorStop(0,'#e5b179');gradient.addColorStop(.40,'#c18a59');gradient.addColorStop(.61,'#9e6949');gradient.addColorStop(1,'#69574b');
    c.beginPath();c.moveTo(-len*.5+2,-h*.68);
    c.bezierCurveTo(-len*.23,-h*1.08,len*.25,-h*.87,len*.5-2,-h*.69);
    c.quadraticCurveTo(len*.5+2,0,len*.5-2,h*.67);
    c.bezierCurveTo(len*.20,h*.95,-len*.27,h*.92,-len*.5+2,h*.72);
    c.quadraticCurveTo(-len*.5-2,0,-len*.5+2,-h*.68);c.closePath();c.fillStyle=gradient;c.fill();
    for(let i=0;i<12;i++){
      const x=((i*.618034)%1-.47)*len*.84,y=((i*.7634)%1-.5)*h*1.34;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+len*.06,y-1.4,x+len*(.08+.07*(i%2)),y+.7);
      c.strokeStyle=i%3?'#895d46':'#e5b27d';c.lineWidth=i%2?1.2:1.8;c.stroke();
    }
    const sign=along[1]>0?1:-1;
    const ex=sign*(len*.5-2),rx=Math.max(1.6,radius*.65*Math.abs(along[1])),ry=h*.78;
    for(let i=0;i<3;i++){
      c.beginPath();c.ellipse(ex,0,rx*(1-i*.27),ry*(1-i*.27),0,0,TAU);
      c.strokeStyle=i?'#916445':'#72513c';c.lineWidth=i?1:1.3;
      if(!i){c.fillStyle='#dca872';c.fill();}c.stroke();
    }
    c.restore();
  }
  const sorted=[...pose.rocks,...pose.beachRocks].map((r,i)=>({z:r.z,draw:()=>rock(r,i)}));
  for(const b of [pose.log,pose.heavy,...pose.beachProps]){
    if(!b||Math.abs(b.x-fallback.cameraX)>fallback.extent[0]/2+b.length/2)continue;
    sorted.push({z:b.z,draw:b.kind==='coconut'?()=>fallback.card(coconutCard(b)):()=>trunk(b)});
  }
  for(const s of landCast)sorted.push({z:s.pos[2],draw:()=>fallback.card(s)});
  if(drawHero)sorted.push({z:pose.croc.z,draw:drawHero});
  for(const s of sorted.sort((a,b)=>a.z-b.z))s.draw();
}
