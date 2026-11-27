/* A small WebGL 2 instanced-face renderer. World coordinates are in island blocks. */
(() => {
  'use strict';
  const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const axes = [2,2,0,0,0,0], verticalAxes = [1,1,2,2,1,1];
  const colorCache = new Map();
  function rgb(hex) {
    if (!colorCache.has(hex)) {
      const n = parseInt(hex.slice(1),16);
      colorCache.set(hex,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]);
    }
    return colorCache.get(hex);
  }
  const vshader = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 ctr; layout(location=1) in vec3 dim;
  layout(location=2) in vec2 faceCell; layout(location=3) in vec3 tint;
  layout(location=4) in float motion; layout(location=5) in vec4 cornerShade;
  uniform vec3 rightV,upV,backV,target,origin;
  uniform vec2 lens,turn; uniform float scaleM,clock,stepPhase,pace,actor,farFog;
  uniform sampler2D colours;uniform float hoverCell;uniform vec3 hoverTint;
  uniform vec3 raceMotion; /* gait, ground-relative body lift in voxels, bank */
  uniform vec2 bite; /* opening and sideways turn of the running T-rex */
  out vec3 col; out vec2 uv; out float edgeAmount; out float fog;
  vec3 rot(vec3 p){return vec3(turn.x*p.x-turn.y*p.z,p.y,turn.y*p.x+turn.x*p.z);}
  vec2 swivel(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
  void main(){
    vec2 q=vec2(0);
    int vi=gl_VertexID; if(vi==1||vi==2||vi==4) q.x=1.; if(vi==2||vi==4||vi==5) q.y=1.;
    uv=q; int f=int(faceCell.x+.1);
    vec3 n,u,v;
    if(f==0){n=vec3(1,0,0);u=vec3(0,0,-1);v=vec3(0,1,0);}
    else if(f==1){n=vec3(-1,0,0);u=vec3(0,0,1);v=vec3(0,1,0);}
    else if(f==2){n=vec3(0,1,0);u=vec3(1,0,0);v=vec3(0,0,-1);}
    else if(f==3){n=vec3(0,-1,0);u=vec3(1,0,0);v=vec3(0,0,1);}
    else if(f==4){n=vec3(0,0,1);u=vec3(1,0,0);v=vec3(0,1,0);}
    else{n=vec3(0,0,-1);u=vec3(-1,0,0);v=vec3(0,1,0);}
    vec3 p=ctr+dim*(.5*n+(q.x-.5)*u+(q.y-.5)*v);
    if(raceMotion.x==1.&&(motion==8.||motion==9.)){
      float phase=fract(stepPhase/6.2831853+(motion-8.)*.5);
      float swing=clamp((phase-.38)/.62,0.,1.);
      float reach=phase<.38?2.28-12.*phase:mix(-2.28,2.28,smoothstep(0.,1.,swing));
      float weight=clamp((6.8-p.y)/6.3,0.,1.);
      p.x+=reach*weight*pace;p.y+=(2.65*sin(3.14159*swing)-raceMotion.y)*weight*pace;
    }else if(motion==1.||motion==2.||motion==8.||motion==9.){
      float side=motion>=8.?motion-8.:motion-1.;
      float swing=sin(stepPhase+side*3.14159)*pace;p.x+=swing*.67;p.y+=max(swing,0.)*.36;}
    if(motion==12.&&raceMotion.x==1.){float tip=clamp((-p.x-4.)/9.,0.,1.);p.y+=sin(stepPhase*2.+.4)*tip*.58;p.z+=cos(stepPhase)*tip*.56;}
    if(motion==13.||motion==14.){
      float angle=(motion==14.?-.64:.10)*bite.x;
      vec2 hinge=vec2(4.25,10.);p.xy=hinge+swivel(p.xy-hinge,angle);n.xy=swivel(n.xy,angle);
      p.x+=bite.x*.65;p.xz=vec2(2.5,0.)+swivel(p.xz-vec2(2.5,0.),bite.y);n.xz=swivel(n.xz,bite.y);}
    if(motion==3.||motion==4.)p.y+=sin(stepPhase)*max(0.,abs(p.z)-2.)*(raceMotion.x==2.?.32:.035+.12*pace);
    if(motion==10.||motion==11.){vec2 hub=vec2(motion==10.?5.:-5.,2.5),v=p.xy-hub;
      float c=cos(stepPhase),s=sin(stepPhase);p.xy=hub+vec2(c*v.x+s*v.y,-s*v.x+c*v.y);}
    if(raceMotion.x==2.){float c=cos(raceMotion.z),s=sin(raceMotion.z);p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);}
    if(motion==5.)p.x+=sin(clock*1.5+ctr.z)*.035;
    if(motion==6.)p.y+=sin(clock*1.8+ctr.x*1.7+ctr.z)*.028;
    if(motion==7.)p.x+=sin(clock*.75+ctr.z)*.08;
    if(motion==15.){vec2 hub=ctr.xy+cornerShade.xy;float a=clock*1.35+faceCell.y;
      p.xy=hub+swivel(p.xy-hub,a);n.xy=swivel(n.xy,a);}
    if(motion==16.)p.y-=.23*(fract(clock*1.45+ctr.x*.28)-.5);
    if(motion==17.){float t=clock+faceCell.y;vec2 hub=ctr.xy+cornerShade.xy;
      float a=cornerShade.z*(.55+.54*sin(t*9.));p.xy=hub+swivel(p.xy-hub,a);n.xy=swivel(n.xy,a);
      p+=vec3(.55*sin(t*1.17),.18*sin(t*2.05),.31*cos(t*.94));}
    if(motion==18.){float t=clock*.63+faceCell.y;p+=vec3(.85*sin(t),.045*sin(t*3.),.43*cos(t));}
    if(motion==19.)p.x+=.39*sin(clock*.92+faceCell.y);
    float waterLight=0.;
    if(motion==20.&&f==2){float s=faceCell.y+dot(p.xz-ctr.xz,vec2(.205,.12));
      waterLight=.026*sin(s+clock*.47)+.013*sin(2.*s-clock*.63);}
    p=rot(p*scaleM)+origin; n=rot(n);
    vec3 rel=p-target;
    gl_Position=vec4(dot(rel,rightV)*lens.x,dot(rel,upV)*lens.y,-dot(rel,backV)/115.,1.);
    vec3 base=tint;
    if(actor>.5&&faceCell.y>=0.){int i=int(faceCell.y+.1);base=texelFetch(colours,ivec2(i%256,i/256),0).rgb;if(abs(faceCell.y-hoverCell)<.2)base=mix(base,hoverTint,.48);}
    float light=.79+.22*max(n.y,0.)+.115*max(n.z,0.)+.13*max(-n.x,0.)-.11*max(-n.y,0.);
    float ao=(motion==15.||motion==17.)?1.:mix(mix(cornerShade.x,cornerShade.y,q.x),mix(cornerShade.w,cornerShade.z,q.x),q.y);
    col=base*light*ao+waterLight*vec3(.72,1.,.86);
    fog=smoothstep(farFog*.45,farFog,max(0.,-dot(rel,backV)))*.55;
    edgeAmount=actor;
  }`;
  const fshader = `#version 300 es
  precision mediump float; in vec3 col;in vec2 uv;in float edgeAmount;in float fog;out vec4 outC;
  void main(){vec2 dist=min(uv,1.-uv);float seam=1.-smoothstep(0.,.036,min(dist.x,dist.y));
    outC=vec4(mix(col*(1.-edgeAmount*seam*.075),vec3(.55,.81,.80),fog),1.);}`;
  const skyV=`#version 300 es
  precision highp float; out vec2 p;void main(){vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);p=a;gl_Position=vec4(a*2.-1.,.999,1.);}`;
  const skyF=`#version 300 es
  precision mediump float;in vec2 p;out vec4 outC;uniform float angle,aspect,skyline;
  float tent(float x,float c,float w,float h){return max(0.,1.-abs(x-c)/w)*h;}
  float cloud(vec2 q){q=floor(q*125.)/125.;return max(max(step(abs(q.x),.095)*step(abs(q.y),.013),step(abs(q.x+.018),.064)*step(abs(q.y-.017),.014)),step(abs(q.x-.003),.026)*step(abs(q.y-.038),.015));}
  void main(){float y=p.y;float x=p.x*aspect+angle*.61;float h=skyline;
    vec3 sky=mix(vec3(.91,.96,.82),vec3(.30,.79,.90),clamp((y-h+.12)*1.85,0.,1.));
    vec2 sun=vec2(fract(x*.20+.38)*5.-2.5,y-h-.24);float sd=length(sun);sky=mix(sky,vec3(1.,.94,.72),.16*(1.-smoothstep(.08,.34,sd)));
    vec2 cl=vec2(fract(x*.53+.17)*1.89-.945,y-h-.22);sky=mix(sky,vec3(.98,.98,.87),.9*cloud(cl));
    cl=vec2(fract(x*.43+.68)*2.33-1.165,y-h-.33);sky=mix(sky,vec3(.96,.98,.90),.78*cloud(cl*1.30));
    float xx=fract(x*.23+.2)*4.35;float hills=floor((tent(xx,.85,.64,.090)+tent(xx,1.45,.52,.061)+tent(xx,3.42,.94,.083))*83.)/83.;
    if(y<h+hills)sky=mix(vec3(.54,.79,.77),vec3(.69,.86,.78),step(h+.03,y));
    if(y<h-.009){sky=mix(vec3(.26,.73,.77),vec3(.60,.86,.83),clamp((y-h+.26)*4.,0.,1.));}
    outC=vec4(sky,1.);
  }`;
  const flatV = `#version 300 es
  precision highp float;layout(location=0)in vec3 pos;layout(location=1)in vec4 tintSize;
  uniform vec3 rightV,upV,backV,target;uniform vec2 lens;
  uniform float pixelH,shadowPass;out vec3 color;out float isHeart;out vec2 local;
  void main(){vec3 p=pos;local=vec2(0);isHeart=tintSize.w< -16.?3.:tintSize.w< -8.?2.:step(tintSize.w,0.);color=tintSize.rgb;
    if(shadowPass>.5){int i=gl_VertexID;local=vec2(0);if(i==1||i==2||i==4)local.x=1.;if(i==2||i==4||i==5)local.y=1.;local=local*2.-1.;p.xz+=local*tintSize.w*vec2(1.,.65);}
    vec3 rel=p-target;gl_Position=vec4(dot(rel,rightV)*lens.x,dot(rel,upV)*lens.y,-dot(rel,backV)/115.,1.);
    float size=abs(tintSize.w)-(isHeart>2.5?16.:isHeart>1.5?8.:0.);gl_PointSize=clamp(size*pixelH*lens.y*.5,3.,57.);}`;
  const flatF=`#version 300 es
  precision highp float;in vec3 color;in float isHeart;in vec2 local;uniform float shadowPass;out vec4 outC;
  void main(){if(shadowPass>.5){float r=dot(local,local);if(r>1.)discard;outC=vec4(.11,.28,.22,.23*(1.-smoothstep(.45,1.,r)));return;}
    vec2 p=gl_PointCoord*2.-1.;if(isHeart>2.5){float d=length(p*vec2(1.,2.));if(d>.93||d<.83)discard;outC=vec4(color,1.);return;}
    if(isHeart>1.5){p=floor(p*8.)/8.;if(p.y<-.56&&p.x>-.05&&p.x<.48){outC=vec4(.32,.61,.31,1.);return;}
      if(dot(vec2(p.x,p.y-.12),vec2(p.x,p.y-.12))>.57||p.y<-.53)discard;outC=vec4(mix(color,vec3(1.,.86,.55),.43*step(p.x,-.23)),1.);return;}
    if(isHeart>.5){p.y=-p.y;float a=p.x*p.x+p.y*p.y-.52;if(a*a*a-p.x*p.x*p.y*p.y*p.y>.0)discard;}
    else if(abs(p.x)+abs(p.y)>1.1)discard;outC=vec4(color,1.);}`;
  function program(gl,v,f) {
    const shaders=[v,f].map((s,i)=>{const sh=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);
      gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;});
    const p=gl.createProgram();shaders.forEach(sh=>gl.attachShader(p,sh));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));shaders.forEach(sh=>gl.deleteShader(sh));
    const loc={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const k=gl.getActiveUniform(p,i).name;loc[k]=gl.getUniformLocation(p,k);}
    return {p,loc};
  }
  const key=(x,y,z)=>x+','+y+','+z;
  const extent=(b)=>[b.w,b.h,b.d];
  const center=(b)=>[b.x,b.y,b.z];
  function bounds(boxes) {
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const b of boxes){const p=center(b),s=extent(b);for(let k=0;k<3;k++){
      const c=b.pivot&&k<2?b.pivot[k]:p[k],r=b.pivot&&k<2?b.sweep:s[k]/2+(k===2&&b.motion==='butterfly'?.32:0);
      const drift=b.motion==='duck'?[.85,.05,.44][k]:b.motion==='current'&&k===0?.4:0;
      lo[k]=Math.min(lo[k],c-r-drift);hi[k]=Math.max(hi[k],c+r+drift);}}
    return {min:lo,max:hi};
  }
  function slab(ray,lo,hi) {
    let near=-Infinity,far=Infinity,axis=0,sign=0;
    for(let i=0;i<3;i++){const a=ray.o[i],d=ray.d[i];if(Math.abs(d)<1e-8){if(a<lo[i]||a>hi[i])return null;continue;}
      let t0=(lo[i]-a)/d,t1=(hi[i]-a)/d,sg=-1;if(t0>t1){[t0,t1]=[t1,t0];sg=1;}
      if(t0>near){near=t0;axis=i;sign=sg;}far=Math.min(far,t1);if(far<near)return null;
    }
    if(far<0)return null;return {t:Math.max(near,0),axis,sign,far};
  }
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const point=(ray,t)=>ray.o.map((n,i)=>n+t*ray.d[i]);
  function motionCode(part){
    const s=part.toLowerCase();if(s.startsWith('legback'))return s.endsWith('l')?8:9;
    if(s.startsWith('leg'))return s.endsWith('l')?2:1;
    if(s==='tail')return 12;if(s==='wheelfront')return 10;if(s==='wheelback')return 11;
    if(s.startsWith('wing'))return s.endsWith('l')?3:4;
    return part==='leaf'?5:part==='water'?6:part==='smoke'?7:part==='pinwheel'?15:part==='cascade'?16:part==='butterfly'?17:part==='duck'?18:part==='current'?19:part==='waterLight'?20:0;
  }
  class Renderer {
    constructor(canvas) {
      const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false});
      if(!gl)throw Error('WebGL 2');this.gl=gl;this.canvas=canvas;this.scene=program(gl,vshader,fshader);this.sky=program(gl,skyV,skyF);this.fx=program(gl,flatV,flatF);
      this.empty=gl.createVertexArray();this.staticChunks=[];this.extraChunks=[];this.landChunks=[];this.trackChunks=[];this.showRegions=false;this.models=new Map();this.palettes=new Set();
      this.fxData=new Float32Array(80*7);this.fxVA=gl.createVertexArray();this.fxBuf=gl.createBuffer();gl.bindVertexArray(this.fxVA);gl.bindBuffer(gl.ARRAY_BUFFER,this.fxBuf);gl.bufferData(gl.ARRAY_BUFFER,this.fxData.byteLength,gl.DYNAMIC_DRAW);
      for(const [i,n,o] of [[0,3,0],[1,4,12]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o);gl.vertexAttribDivisor(i,1);}
      gl.bindVertexArray(null);this.blankPalette=this.palette({cells:[{color:'#ffffff'}]},{});gl.enable(gl.DEPTH_TEST);
      this.info={calls:0,triangles:0};this.animTime=0;
    }
    faceBuffer(data){
      const g=this.gl,vao=g.createVertexArray(),buffer=g.createBuffer();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);
      for(const [i,n,o] of [[0,3,0],[1,3,3],[2,2,6],[3,3,8],[4,1,11],[5,4,12]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,64,o*4);g.vertexAttribDivisor(i,1);}
      g.bindVertexArray(null);return {vao,buffer,count:data.length/16};
    }
    release(batch){const g=this.gl;g.deleteBuffer(batch.buffer);g.deleteVertexArray(batch.vao);}
    getModel(species,variant=''){
      const cacheKey=species+variant;if(this.models.has(cacheKey))return this.models.get(cacheKey);
      const m=DinoArt.get(species),map=new Map(m.cells.map((c,i)=>[key(c.x,c.y,c.z),i])),data=[];
      // Flood only the outside air. Sculptures store their shells, so an absent
      // interior cell should never create an inward-facing rendered polygon.
      const low=m.bounds.min.map(v=>v-.5),high=m.bounds.max.map(v=>v+.5);
      const air=new Set([key(...low)]),queue=[low];
      for(let at=0;at<queue.length;at++)for(const d of dirs){
        const p=queue[at].map((v,j)=>v+d[j]),k=key(...p);
        if(p.some((v,j)=>v<low[j]||v>high[j])||map.has(k)||air.has(k))continue;
        air.add(k);queue.push(p);
      }
      const offsets=[[0,0,-1],[0,0,1],[1,0,0],[1,0,0],[1,0,0],[-1,0,0]];
      const ups=[[0,1,0],[0,1,0],[0,0,-1],[0,0,1],[0,1,0],[0,1,0]];
      const running=species==='rex'&&variant==='run';
      const motions=m.cells.map(c=>running&&c.x>=3&&c.y>=8.5?(c.x>=5&&c.y<=9.5?14:13):motionCode(c.part));
      m.cells.forEach((c,i)=>{const p=[c.x,c.y,c.z],mc=motions[i];
        if(variant==='seat'&&c.part.startsWith('leg'))return;
        dirs.forEach((n,f)=>{
        const neighbour=p.map((v,j)=>v+n[j]),id=key(...neighbour),other=m.cells[map.get(id)];
        const joint=(variant==='run'||species==='kart')&&other&&motions[map.get(id)]!==mc;
        const seat=variant==='seat'&&other?.part.startsWith('leg');
        if(!air.has(id)&&!joint&&!seat)return;
        const ao=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
          const u=offsets[f].map(v=>v*a),v=ups[f].map(x=>x*b);
          const has=(s,t)=>map.has(key(...neighbour.map((w,k)=>w+s*u[k]+t*v[k])));
          return 1-.047*((+has(1,0))+(+has(0,1))+(+has(1,1)));});
        data.push(...p,1,1,1,f,i,1,1,1,mc,...ao);
      });});
      // The painted sculpture is a hollow shell. Close the mouth's two newly
      // exposed surfaces without adding cells to its saved paint palette.
      if(running){data.push(8,10.015,0,6.35,.02,3.7,3,-1,...rgb('#b77970'),13,1,1,1,1);
        data.push(8,9.98,0,6.35,.02,3.7,2,-1,...rgb('#d58b84'),14,1,1,1,1);
        data.push(8.5,10.005,0,3.3,.03,1.5,2,-1,...rgb('#efaaa3'),14,1,1,1,1);}
      const model={...m,map,batch:this.faceBuffer(data),lattice:[m.cells[0].x%1,(m.cells[0].y%1+1)%1,m.cells[0].z%1]};
      this.models.set(cacheKey,model);return model;
    }
    palette(model,paint){
      const gl=this.gl,count=Math.ceil(model.cells.length/256),bytes=new Uint8Array(256*count*4),tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      model.cells.forEach((c,i)=>{const h=parseInt((paint[i]||c.color).slice(1),16);bytes.set([h>>16&255,h>>8&255,h&255,255],i*4);});
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,count,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      const pal={tex,bytes,height:count};this.palettes.add(pal);return pal;
    }
    refresh(pal,model,paint){model.cells.forEach((c,i)=>{const n=parseInt((paint[i]||c.color).slice(1),16),j=i*4;pal.bytes[j]=n>>16;pal.bytes[j+1]=n>>8;pal.bytes[j+2]=n;});
      const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,pal.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,pal.height,gl.RGBA,gl.UNSIGNED_BYTE,pal.bytes);}
    freePalette(p){if(p&&this.palettes.delete(p))this.gl.deleteTexture(p.tex);}
    chunks(boxes,chunkSize=9){
      const groups=new Map(),planes=new Map(),rounded=v=>Math.round(v*1000);
      for(const b of boxes){
        const k=Math.floor(b.x/chunkSize)+','+Math.floor(b.z/chunkSize)+','+(b.detail||0);
        if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b);
        if(b.motion)continue;
        const pos=center(b),size=extent(b);
        for(let f=0;f<6;f++){const ax=f>>1,plane=rounded(pos[ax]+(f%2?-1:1)*size[ax]/2),a=axes[f],d=verticalAxes[f];
          const tag=f+','+plane+','+rounded(pos[a])+','+rounded(size[a])+','+rounded(pos[d])+','+rounded(size[d]);planes.set(tag,b);}
      }
      return [...groups.values()].map(list=>{const arr=[],ox=Math.floor(list[0].x/chunkSize)*chunkSize,oz=Math.floor(list[0].z/chunkSize)*chunkSize;
        for(const b of list){const pos=center(b),s=extent(b),clr=rgb(b.color),side=b.sideColor?rgb(b.sideColor):clr;b.faceStart=arr.length/16;
          for(let f=0;f<6;f++){if(b.topOnly&&f!==2)continue;if(b.visibleFace!==undefined&&f!==b.visibleFace)continue;if(b.noBottom&&f===3)continue;
            const ax=f>>1,p=rounded(pos[ax]+(f%2?-1:1)*s[ax]/2),a=axes[f],d=verticalAxes[f];
            const neighbor=planes.get((f^1)+','+p+','+rounded(pos[a])+','+rounded(s[a])+','+rounded(pos[d])+','+rounded(s[d]));
            if(neighbor&&neighbor!==b&&(neighbor.detail||0)<=(b.detail||0))continue;
            const ao=f===2?1:.945;
            arr.push(pos[0]-ox,pos[1],pos[2]-oz,...s,f,b.phase||0,...(f===2?clr:side),motionCode(b.motion||''),
              b.pivot?b.pivot[0]-b.x:ao,b.pivot?b.pivot[1]-b.y:ao,b.wing??1,1);
          }b.faceEnd=arr.length/16;}
        const batch=this.faceBuffer(arr);for(const b of list)b.renderBatch=batch;
        return {batch,boxes:list,bounds:bounds(list),ox,oz,detail:list[0].detail||0};
      });
    }
    tintBox(b,color){b.color=color;if(!b.renderBatch)return;const g=this.gl,val=new Float32Array(rgb(color));
      g.bindBuffer(g.ARRAY_BUFFER,b.renderBatch.buffer);for(let i=b.faceStart;i<b.faceEnd;i++)g.bufferSubData(g.ARRAY_BUFFER,i*64+32,val);}
    setWorld(boxes,extra=false){const k=extra?'extraChunks':'staticChunks';this[k].forEach(c=>this.release(c.batch));this[k]=this.chunks(boxes);}
    camera(cam){
      const a=cam.a,p=cam.p,sa=Math.sin(a),ca=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p),w=this.canvas.width,h=this.canvas.height;
      this.view={r:[ca,0,-sa],u:[-sa*sp,cp,-ca*sp],b:[sa*cp,sp,ca*cp],target:cam.target,h:cam.h,w:cam.h*w/h,angle:a,pitch:p};
    }
    visible(bd,far=75){const v=this.view,p=bd.min.map((n,i)=>(n+bd.max[i])*.5-v.target[i]),s=bd.min.map((n,i)=>(bd.max[i]-n)*.5);
      const inside=(axis,lim)=>Math.abs(dot(p,axis))<=lim+s.reduce((sum,t,i)=>sum+t*Math.abs(axis[i]),0);
      return inside(v.r,v.w/2)&&inside(v.u,v.h/2)&&inside(v.b,far);}
    project(p){const v=this.view,r=p.map((n,i)=>n-v.target[i]);return [.5+dot(r,v.r)/v.w,.5-dot(r,v.u)/v.h];}
    ray(nx,ny){const v=this.view;return {o:v.target.map((c,i)=>c+v.r[i]*(nx-.5)*v.w+v.u[i]*(.5-ny)*v.h+v.b[i]*110),d:v.b.map(x=>-x)};}
    pickDino(ray,actor){
      const m=actor.model,sc=actor.scale,cs=Math.cos(actor.yaw),sn=Math.sin(actor.yaw);
      const inv=p=>[(cs*p[0]+sn*p[2])/sc,p[1]/sc,(-sn*p[0]+cs*p[2])/sc];
      const local={o:inv(ray.o.map((v,i)=>v-actor.pos[i])),d:inv(ray.d)};
      const hit=slab(local,m.bounds.min,m.bounds.max);if(!hit)return null;
      let t=hit.t+.00001;let pt=point(local,t),cell=pt.map((n,i)=>Math.floor(n-m.lattice[i]+.5)+m.lattice[i]);
      for(let step=0;step<160&&t<=hit.far+.0001;step++){const id=m.map.get(key(...cell));if(id!==undefined)return {kind:'dino',actor,index:id,t,point:point(ray,t)};
        let next=Infinity,axis=0;for(let i=0;i<3;i++){const d=local.d[i];if(Math.abs(d)<1e-9)continue;
          const edge=cell[i]+Math.sign(d)*.5,at=(edge-local.o[i])/d;if(at<next){next=at;axis=i;}}
        if(!Number.isFinite(next))break;cell[axis]+=Math.sign(local.d[axis]);t=next+.000001;
      }return null;
    }
    pickWorld(ray,filter,editableCourse=null){let best=null;
      const layers=this.showRegions?[this.staticChunks,this.landChunks,this.trackChunks,this.extraChunks]:[this.staticChunks,this.extraChunks];
      for(const chunks of layers)for(const ch of chunks){if(ch.detail>this.tier)continue;const cb=slab(ray,ch.bounds.min,ch.bounds.max);if(!cb||(best&&cb.t>best.t))continue;
        for(const b of ch.boxes){if((b.noPick&&!(b.marker!==undefined&&(editableCourse===true||b.course===editableCourse)))||(filter&&!filter(b)))continue;
          let local=ray,cos=1,sin=0;
          if(b.pivot){const [px,py]=b.pivot,a=(this.time||0)*1.35+b.phase,x=ray.o[0]-px,y=ray.o[1]-py;
            cos=Math.cos(a);sin=Math.sin(a);
            local={o:[px+cos*x+sin*y,py-sin*x+cos*y,ray.o[2]],d:[cos*ray.d[0]+sin*ray.d[1],-sin*ray.d[0]+cos*ray.d[1],ray.d[2]]};}
          const hit=slab(local,[b.x-b.w/2,b.y-b.h/2,b.z-b.d/2],[b.x+b.w/2,b.y+b.h/2,b.z+b.d/2]);
          if(hit&&(!best||hit.t<best.t)){const normal=[0,0,0];normal[hit.axis]=hit.sign;
            if(b.pivot){const [x,y]=normal;normal[0]=cos*x-sin*y;normal[1]=sin*x+cos*y;}
            best={kind:'world',box:b,t:hit.t,normal,point:point(ray,hit.t)};}
        }}
      return best;
    }
    uniforms(l){const g=this.gl,v=this.view;g.uniform3fv(l.rightV,v.r);g.uniform3fv(l.upV,v.u);g.uniform3fv(l.backV,v.b);g.uniform3f(l.target,0,0,0);g.uniform2f(l.lens,2/v.w,2/v.h);}
    drawBatch(b){if(!b.count)return;const gl=this.gl;gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,6,b.count);this.info.calls++;this.info.triangles+=2*b.count;}
    flat(n,shadow){if(!n)return;const g=this.gl,l=this.fx.loc;g.useProgram(this.fx.p);this.uniforms(l);g.uniform1f(l.pixelH,this.canvas.height);g.uniform1f(l.shadowPass,shadow?1:0);
      g.bindVertexArray(this.fxVA);g.bindBuffer(g.ARRAY_BUFFER,this.fxBuf);g.bufferSubData(g.ARRAY_BUFFER,0,this.fxData,0,n*7);
      g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.disable(g.CULL_FACE);
      if(shadow){g.drawArraysInstanced(g.TRIANGLES,0,6,n);this.info.triangles+=n*2;}else g.drawArraysInstanced(g.POINTS,0,1,n);
      this.info.calls++;g.depthMask(true);g.disable(g.BLEND);g.enable(g.CULL_FACE);
    }
    draw(cam,actors,particles,settings,t){
      const g=this.gl;if(g.isContextLost())return;this.camera(cam);this.tier=settings.tier;this.time=t;
      this.info.calls=1;this.info.triangles=1;g.viewport(0,0,this.canvas.width,this.canvas.height);g.clear(g.DEPTH_BUFFER_BIT);
      g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.useProgram(this.sky.p);g.bindVertexArray(this.empty);
      g.uniform1f(this.sky.loc.aspect,this.canvas.width/this.canvas.height);g.uniform1f(this.sky.loc.angle,cam.a);
      g.uniform1f(this.sky.loc.skyline,Math.min(.94,.66+(cam.p-.24)*.42));g.drawArrays(g.TRIANGLES,0,3);
      g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);const L=this.scene.loc;
      const scene=()=>{g.useProgram(this.scene.p);this.uniforms(L);g.uniform1f(L.clock,t);g.uniform1f(L.farFog,settings.far);g.uniform1i(L.colours,0);};
      scene();g.uniform3f(L.origin,0,0,0);g.uniform2f(L.turn,1,0);g.uniform1f(L.scaleM,1);g.uniform1f(L.actor,0);g.uniform1f(L.pace,0);
      g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.blankPalette.tex);
      const [tx,ty,tz]=cam.target;g.uniform3f(L.raceMotion,0,0,0);g.uniform2f(L.bite,0,0);
      const batches=this.showRegions?[this.staticChunks,this.landChunks,this.trackChunks,this.extraChunks]:[this.staticChunks,this.extraChunks];
      for(const chunks of batches)for(const c of chunks)if(c.detail<=settings.tier&&this.visible(c.bounds,settings.far)){
        g.uniform3f(L.origin,c.ox-tx,-ty,c.oz-tz);this.drawBatch(c.batch);}
      const active=actors.filter(a=>{const rad=a.radius||3,p=a.pos;a.inView=this.visible({min:[p[0]-rad,p[1]-.5,p[2]-rad],max:[p[0]+rad,p[1]+rad*1.7,p[2]+rad]},settings.far);return a.inView;});
      let n=0;for(const a of active)if(a.shadow){this.fxData.set([a.pos[0]-tx,a.ground+.026-ty,a.pos[2]-tz,0,0,0,a.shadow],n++*7);}this.flat(n,true);
      scene();for(const a of active){if(a.foreground)g.clear(g.DEPTH_BUFFER_BIT);g.uniform3f(L.origin,a.pos[0]-tx,a.pos[1]-ty,a.pos[2]-tz);g.uniform3f(L.raceMotion,a.gait||0,a.lift||0,a.bank||0);g.uniform2f(L.bite,a.jaw||0,a.headTurn||0);g.uniform2f(L.turn,Math.cos(a.yaw),Math.sin(a.yaw));g.uniform1f(L.scaleM,a.scale);g.uniform1f(L.actor,1);g.uniform1f(L.pace,a.pace||0);g.uniform1f(L.stepPhase,a.phase||0);g.uniform1f(L.hoverCell,a.hover??-1);g.uniform3fv(L.hoverTint,a.hoverTint||[1,1,1]);g.bindTexture(g.TEXTURE_2D,a.pal.tex);this.drawBatch(a.model.batch);}
      n=0;for(const a of active)if(a.feed>0){const reach=a.model.bounds.max[0]*a.scale+.18+a.feed*.54;
        this.fxData.set([a.x+Math.cos(a.yaw)*reach-tx,a.pos[1]+a.model.bounds.max[1]*a.scale*.62+Math.sin(a.feed*3)*.18-ty,a.z+Math.sin(a.yaw)*reach+.08-tz,.97,.46,.28,-8.49],n++*7);}
      for(const p of particles)if(p.life>0&&n<78){this.fxData.set([p.x-tx,p.y-ty,p.z-tz,...p.rgb,p.ripple?-16-p.size:p.size*(p.heart?-1:1)],n++*7);}this.flat(n,false);g.bindVertexArray(null);
    }
    dispose(){for(const cs of [this.staticChunks,this.extraChunks,this.trackChunks,this.landChunks])for(const c of cs)this.release(c.batch);for(const m of this.models.values())this.release(m.batch);
      for(const pal of this.palettes)this.gl.deleteTexture(pal.tex);const g=this.gl;g.deleteVertexArray(this.empty);g.deleteVertexArray(this.fxVA);g.deleteBuffer(this.fxBuf);[this.scene,this.sky,this.fx].forEach(p=>g.deleteProgram(p.p));}
  }
  globalThis.DinoGL={Renderer,rgb,slab};
})();
