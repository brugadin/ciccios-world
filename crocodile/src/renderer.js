const QUAD=new Float32Array([0,0,0,1,1,0,1,0,0,1,1,1]);
function geometry(gl,mesh,dimensions=3){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  makeBuffer(gl,gl.ARRAY_BUFFER,new Float32Array(mesh.vertices));attribute(gl,0,dimensions);
  makeBuffer(gl,gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(mesh.indices));
  return {vao,count:mesh.indices.length};
}
class LagoonGL{
  constructor(canvas,art,scene){
    const gl=canvas.getContext('webgl2',{alpha:false,depth:true,stencil:true,antialias:true,
      premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'default'});
    if(!gl)throw Error('WebGL 2 context unavailable');
    this.gl=gl;this.canvas=canvas;this.scene=scene;this.backend='WebGL 2';this.frame=0;
    this.caps={maxRenderbuffer:gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
    this.gpu=new GpuClock(gl);this.ink=new BrushStream();
    const compile=(name,vs,fs)=>compilePipeline(gl,name,vs,fs);
    this.pass={bed:compile('Submerged pigment',BED_VS,BED_FS),water:compile('Reflective water',BED_VS,WATER_FS),
      bank:compile('Bank and falling water',SCREEN_VS,BANK_FS),beach:compile('Painted sand',SCREEN_VS,BEACH_FS),
      frame:compile('Near leaves',SCREEN_VS,FRAME_FS),
      form:compile('Skinned painted relief',RELIEF_VS,RELIEF_FS),cast:compile('Wildlife atlas',CAST_VS,CAST_FS),
      stroke:compile('Watercolour crests',STROKE_VS,STROKE_FS),wake:compile('Traveling foam cel',WAKE_VS,WAKE_FS)};
    this.shaderPrograms=Object.values(this.pass).map(x=>x.label);
    this.samplers={floor:0,bank:1,frame:2,beach:3,cast:4,field:5,shore:6,wake:7,shoreCast:12,coconuts:13};
    this.textures=Object.entries(this.samplers).map(([name,i])=>rgbaTexture(gl,art[name],i,name==='field'));
    this.textureBytes=this.textures.reduce((sum,tex)=>sum+tex.bytes,0);
    for(const p of Object.values(this.pass)){
      gl.useProgram(p.program);
      for(const [name,i] of Object.entries(this.samplers)){
        const uniform=p.u['u'+name[0].toUpperCase()+name.slice(1)];
        if(uniform!=null)gl.uniform1i(uniform,i);
      }
    }
    this.bed=geometry(gl,scene.bed);this.water=geometry(gl,scene.water);
    this.playHero=new VolumeCroc(gl);this.playProps=new PlayProps(gl);
    this.shaderPrograms.push(this.playHero.program.label,this.playProps.program.label);
    this.textureBytes+=this.playProps.textureBytes;
    this.stone=geometry(gl,ART_LAYOUT.meshes.stone);
    this.outcrop=ART_LAYOUT.meshes.outcrop?geometry(gl,ART_LAYOUT.meshes.outcrop):this.stone;
    this.quad=gl.createVertexArray();gl.bindVertexArray(this.quad);
    makeBuffer(gl,gl.ARRAY_BUFFER,QUAD);attribute(gl,0,2);
    const strip={vertices:[],indices:[]};
    // Segments let fish bend their tail and dragonfly wings beat in a single instanced batch.
    for(let j=0;j<=4;j++)for(let i=0;i<=10;i++){
      strip.vertices.push(i/10,j/4);const k=j*11+i;
      if(i&&j)strip.indices.push(k-12,k-1,k,k-12,k,k-11);
    }
    this.cards=geometry(gl,strip,2);
    this.cardData=new Float32Array(40*20);
    this.instanceBuffer=makeBuffer(gl,gl.ARRAY_BUFFER,this.cardData.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<5;i++)attribute(gl,i+1,4,80,16*i,1);
    const wake={vertices:[],indices:[]};
    for(let j=0;j<=10;j++)for(let i=0;i<=40;i++){
      wake.vertices.push(i/40,j/10);const k=j*41+i;
      if(i&&j)wake.indices.push(k-42,k-1,k,k-42,k,k-41);
    }
    this.wake=geometry(gl,wake,2);
    this.inkVao=gl.createVertexArray();gl.bindVertexArray(this.inkVao);
    this.inkBuffer=makeBuffer(gl,gl.ARRAY_BUFFER,this.ink.data.byteLength,gl.DYNAMIC_DRAW);
    attribute(gl,0,3,28,0);attribute(gl,1,4,28,12);
    gl.bindVertexArray(null);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LEQUAL);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('GPU resource initialization '+error);
  }
  resize(w,h,extent){this.canvas.width=w;this.canvas.height=h;this.extent=extent;this.gl.viewport(0,0,w,h);}
  use(p){
    const gl=this.gl,u=p.u;gl.useProgram(p.program);
    if(u.uTime!=null)gl.uniform1f(u.uTime,this.t);
    if(u.uCameraX!=null)gl.uniform1f(u.uCameraX,this.cameraX);
    if(u.uExtent!=null)gl.uniform2f(u.uExtent,...this.extent);
    if(u.uFinish!=null)gl.uniform1i(u.uFinish,this.profile.finish);
    if(u.uBankRange!=null)gl.uniform3f(u.uBankRange,FILM.bankTop,FILM.bankHeight,0);
    return u;
  }
  add(tris,objects=0){this.stats.calls++;this.stats.triangles+=tris;this.stats.objects+=objects;}
  mesh(m,objects){const gl=this.gl;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);this.add(m.count/3,objects);}
  screen(p,x,y,w,h,objects){
    const left=this.cameraX/16;
    if(x+w<=left||x>=left+1)return;
    const gl=this.gl,u=this.use(p);gl.uniform4f(u.uRect,x,y,w,h);
    gl.bindVertexArray(this.quad);gl.drawArrays(gl.TRIANGLES,0,6);this.add(2,objects);
  }
  forms(poses,shadow){
    const gl=this.gl,u=this.use(this.pass.form);
    gl.uniform1i(u.uShadow,Number(shadow));gl.uniform1i(u.uKind,1);gl.uniform1i(u.uImage,this.samplers.cast);
    for(const s of poses.stones){
      if(Math.abs(s.pos[0]-this.cameraX)-s.worldW*.53>this.extent[0]*.5)continue;
      gl.uniform3fv(u.uRoot,s.pos);gl.uniform4f(u.uShape,s.worldW,s.worldH,s.flip,.976);
      const key=s.key&&ART_LAYOUT.rects[s.key]?s.key:'stone';
      gl.uniform1i(u.uKind,key==='outcrop'?2:1);
      gl.uniform4fv(u.uRegion,ART_LAYOUT.rects[key]);gl.uniform3fv(u.uPigment,s.pigment);this.mesh(this[key],shadow?0:1);
    }
  }
  sprites(items,reflect=false,texture=this.samplers.cast){
    const gl=this.gl;let n=0;
    for(const s of items){
      if(Math.abs(s.pos[0]-this.cameraX)-s.w*.65>this.extent[0]/2)continue;
      const k=n++*20,c=s.tint;
      this.cardData.set([...s.pos,1,s.w,s.h,s.angle,s.flip,
        c[0]*(reflect?.32:1),c[1]*(reflect?.64:1),c[2]*(reflect?.68:1),s.alpha*(reflect?.37:1),
        ...(s.rect||ART_LAYOUT.rects[s.key]),s.mode,s.phase,s.anchor??.50,reflect?1:0],k);
    }
    if(!n)return;
    gl.uniform1i(this.use(this.pass.cast).uCast,texture);gl.bindVertexArray(this.cards.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.instanceBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.cardData,0,n*20);
    gl.drawElementsInstanced(gl.TRIANGLES,this.cards.count,gl.UNSIGNED_SHORT,0,n);
    this.add(this.cards.count/3*n,reflect?0:n);
  }
  strokes(){
    const gl=this.gl,ink=this.ink;this.use(this.pass.stroke);gl.bindVertexArray(this.inkVao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.inkBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,ink.data,0,ink.count*7);
    gl.drawArrays(gl.TRIANGLES,0,ink.count);this.add(ink.count/3,ink.objects);
  }
  render(t,profile,pose,cameraX=0){
    this.cameraX=cameraX;
    const gl=this.gl,p=this.pass;this.t=t;this.profile=profile;this.stats={calls:0,triangles:0,objects:0};
    pose.detail=profile.finish;
    const poses=characters(this.scene,t,this.extent,pose);
    this.gpu.begin(++this.frame);gl.depthMask(true);gl.clearColor(.026,.40,.40,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    this.use(p.bed);this.mesh(this.bed,1);
    gl.enable(gl.BLEND);gl.depthMask(false);this.forms(poses,true);
    gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
    if(pose.a.ground<1)this.playHero.draw(this,pose.a,true);
    this.playProps.draw(this,pose,1);
    gl.disable(gl.STENCIL_TEST);
    this.forms(poses,2);this.playProps.draw(this,pose,2);
    this.sprites(poses.underwater);this.sprites(poses.surfaceCast,true);
    this.use(p.water);this.mesh(this.water,1);
    gl.disable(gl.DEPTH_TEST);
    this.screen(p.bank,0,0,1,FILM.bankTop+FILM.bankHeight,1);
    if(pose.wake.k>.008){
      const wake=this.use(p.wake),trail=pose.wake;
      gl.uniform2fv(wake.uBow,trail.bow);gl.uniform2fv(wake.uMid,trail.mid);gl.uniform2fv(wake.uStern,trail.stern);
      gl.uniform1f(wake.uStrength,trail.k);this.mesh(this.wake,1);
    }
    waterMarks(this.ink,poses,t,profile.finish);swimmerWaterMarks(this.ink,pose,t);
    propWaterMarks(this.ink,pose,t);this.strokes();
    this.screen(p.beach,...BEACH_RECT,1);
    this.ink.reset();gameWater(this.ink,pose,t,profile.finish);
    beachPropShadows(this.ink,pose,cameraX,this.extent[0]);
    if(this.ink.count)this.strokes();
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);this.forms(poses,false);
    this.playHero.contactShadow(this,pose.a);
    this.playProps.draw(this,pose,0);this.playHero.draw(this,pose.a,false);
    this.sprites(pose.beachProps.filter(b=>b.kind==='coconut').map(coconutCard),false,this.samplers.coconuts);
    gl.depthMask(false);
    gl.enable(gl.DEPTH_TEST);this.sprites(poses.surfaceCast);this.sprites(poses.air);
    this.sprites(poses.landCast,false,this.samplers.shoreCast);
    gl.disable(gl.DEPTH_TEST);
    // Retain the foreground in a narrow camera gate. The clear middle needs no fragment work.
    const segment=foliageSegment(pose.a);
    gl.uniform4fv(this.use(p.frame).uSwimmerSegment,segment);
    this.screen(p.frame,0,0,.52,1,1);this.screen(p.frame,.52,.86,.15,.14,0);this.screen(p.frame,.67,.49,.33,.51,1);
    this.gpu.end();return this.stats;
  }
}
