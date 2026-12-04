/* A small software framebuffer covers the animal only. The opaque depth test
   lets the muzzle hide the far eye at continuous angles even without WebGL. */
class SoftwareCroc {
  constructor() {
    const mesh=makeCrocSculpt();
    this.vertices=mesh.vertices;this.joints=mesh.joints;
    this.indices=mesh.indices;
    this.canvas=document.createElement('canvas');
    this.ctx=this.canvas.getContext('2d');
    const count=this.vertices.length/10;
    this.projected=new Float32Array(count*6);
    this.pigment=new Float32Array(count*3);
    this.weights=new Float32Array(count*5);
    for(let i=0;i<count;i++) {
      const v=i*10,d=this.vertices;
      const base=bakedCrocPigment([d[v],d[v+1],d[v+2]],[d[v+3],d[v+4],d[v+5]],
        [d[v+6],d[v+7],d[v+8]],d[v+9]);
      this.pigment.set(base,i*3);
      const x=d[v],y=d[v+1],z=d[v+2];
      const joint=this.joints[i],limb=joint>=6?joint-6:0;
      const pad=joint>=6?1-smooth(.08,.24,y):0;
      this.weights.set([1-smooth(-1.51,-.26,x),smooth(.26,.62,x),
        pad*smooth(.24,.55,Math.abs(z)),pad*smooth(.24,limb<2?.53:.42,Math.abs(z)),3*limb],i*5);
    }
    this.lastKey='';
  }

  buffer(scale) {
    const w=Math.ceil(4.2*scale),h=Math.ceil(3.15*scale);
    if(this.canvas.width===w&&this.canvas.height===h&&this.image)return;
    this.canvas.width=w;this.canvas.height=h;
    this.image=this.ctx.createImageData(w,h);
    this.depth=new Float32Array(w*h);this.lastKey='';
  }

  projectVertices(a,scale) {
    const v=this.vertices,p=this.projected,color=this.pigment;
    const co=Math.cos(a.yaw),si=Math.sin(a.yaw);
    const cx=this.canvas.width*.5,cy=this.canvas.height*.58;
    const c=FILM.cosine,s=FILM.sine,weights=this.weights;
    const paddles=a.paddles;
    for(let i=0,j=0,k=0,q=0;i<v.length;i+=10,j+=6,k+=3,q+=5) {
      const [x,y,z]=grownPoint(v[i],v[i+1],v[i+2],this.joints[i/10],a.age,a.jaw,a.throat,a.blink);
      const localAngle=weights[q]*(a.tailLag+.14*a.swim*Math.sin(a.phase+3.6*x))+weights[q+1]*a.headLead;
      const ca=Math.cos(localAngle),sa=Math.sin(localAngle);
      const pitch=weights[q+1]*a.headPitch,cp=Math.cos(pitch),sp=Math.sin(pitch);
      const bentX=.33+(x-.33)*cp-(y-.14)*sp;
      const pivot=x<0?-.26:.33,foot=blendTo(weights[q+2],weights[q+3],a.ground),limb=weights[q+4];
      const lx=pivot+(bentX-pivot)*ca-z*sa+paddles[limb]*foot;
      const lz=(bentX-pivot)*sa+z*ca+paddles[limb+2]*foot;
      const wx=lx*co-lz*si,wz=lx*si+lz*co;
      const wy=.14+(x-.33)*sp+(y-.14)*cp+paddles[limb+1]*foot-.15*weights[q]*a.ground;
      p[j]=cx+wx*scale;p[j+1]=cy+(wz*s-wy*c)*scale;p[j+2]=wz*c+wy*s;
      const nx=v[i+3]*cp-v[i+4]*sp,ny=v[i+3]*sp+v[i+4]*cp,nz=v[i+5];
      const nx1=nx*ca-nz*sa,nz1=nx*sa+nz*ca;
      const wnx=nx1*co-nz1*si,wnz=nx1*si+nz1*co,eye=v[i+9]===3?1:0;
      const sun=(-.42*wnx+.83*ny+.36*wnz)/.99745;
      const shade=(1-smooth(-.33,.22,sun))*(1-.85*eye);
      const highlight=smooth(.63,.92,sun)*(1-eye);
      const edge=(1-smooth(.02,.21,Math.abs(ny*s+wnz*c)))*(.72-.45*eye);
      const wet=(1-smooth(-.105,.015,wy*a.size+a.y))*.56*(1-a.ground);
      for(let n=0;n<3;n++) {
        const raw=color[k+n];
        let channel=raw+((n===0?.74:n===1?.83:.77)*raw+(n===0?.015:n===1?.021:.027)-raw)*shade;
        channel+=(n===0?.033:n===1?.025:.005)*highlight;
        channel*=1-edge*(n===0?.54:n===1?.44:.59);
        const water=n===0?.052:n===1?.57:.49;
        p[j+3+n]=255*(channel+(water-channel)*wet);
      }
    }
  }

  rasterize() {
    const p=this.projected,idx=this.indices,zbuf=this.depth,out=this.image.data;
    const w=this.canvas.width,h=this.canvas.height;
    out.fill(0);zbuf.fill(-Infinity);
    for(let t=0;t<idx.length;t+=3) {
      const a=idx[t]*6,b=idx[t+1]*6,c=idx[t+2]*6;
      const x=p[a],y=p[a+1],ux=p[b]-x,uy=p[b+1]-y,vx=p[c]-x,vy=p[c+1]-y;
      const area=ux*vy-uy*vx;
      if(Math.abs(area)<.035)continue;
      const left=Math.max(0,Math.ceil(Math.min(x,p[b],p[c])-.5));
      const right=Math.min(w-1,Math.floor(Math.max(x,p[b],p[c])-.5));
      const top=Math.max(0,Math.ceil(Math.min(y,p[b+1],p[c+1])-.5));
      const bottom=Math.min(h-1,Math.floor(Math.max(y,p[b+1],p[c+1])-.5));
      const du=vy/area,dv=-uy/area,z0=p[a+2],zu=p[b+2]-z0,zv=p[c+2]-z0;
      for(let iy=top;iy<=bottom;iy++) {
        const dy=iy+.5-y;
        let u=((left+.5-x)*vy-dy*vx)/area,v=(ux*dy-uy*(left+.5-x))/area;
        for(let ix=left,pix=iy*w+left;ix<=right;ix++,pix++,u+=du,v+=dv) {
          if(u<0||v<0||u+v>1)continue;
          const d=z0+u*zu+v*zv;
          if(d<=zbuf[pix])continue;
          zbuf[pix]=d;
          const dst=pix*4;
          for(let ch=0;ch<3;ch++) {
            const j=ch+3;
            out[dst+ch]=p[a+j]+u*(p[b+j]-p[a+j])+v*(p[c+j]-p[a+j]);
          }
          out[dst+3]=255;
        }
      }
    }
    this.ctx.putImageData(this.image,0,0);
  }

  draw(ctx,a,x,y,screenScale) {
    const displayScale=screenScale*a.w/3.05;
    const scale=Math.max(28,Math.min(68,displayScale));
    this.buffer(scale);
    const key=[a.yaw,a.phase,a.walkPhase,a.walkEffort,a.ground,a.headLead,a.tailLag,a.y,a.braceLoad,a.braceSide,a.swim,a.age,a.jaw,a.throat,a.blink].join(',');
    if(this.lastKey!==key){
      this.projectVertices(a,scale);this.rasterize();this.lastKey=key;
    }
    const k=displayScale/scale,w=this.canvas.width*k,h=this.canvas.height*k;
    ctx.drawImage(this.canvas,x-.5*w,y-.58*h,w,h);
  }
}

class LagoonCanvas {
  constructor(canvas,art,scene) {
    this.ctx=canvas.getContext('2d',{alpha:false});
    if(!this.ctx)throw Error('Canvas 2D is unavailable.');
    this.canvas=canvas;this.art=art;this.scene=scene;
    this.backend='Canvas 2D';this.gpu={ext:null,ms:null};this.textureBytes=null;this.shaderPrograms=[];
    this.swimmer=new SoftwareCroc();
  }
  resize(w,h,extent){this.canvas.width=w;this.canvas.height=h;this.extent=extent;}
  point(p){
    const uv=film(p);
    return [(.5+(p[0]-this.cameraX)/this.extent[0])*this.canvas.width,uv[1]*this.canvas.height];
  }
  card(s){
    if(Math.abs(s.pos[0]-this.cameraX)>this.extent[0]/2+s.w*.65)return;
    const ctx=this.ctx,im=s.shoreArt?this.art.shoreCast:this.art.cast,rect=s.rect||ART_LAYOUT.rects[s.key],[x,y]=this.point(s.pos);
    const w=s.w/this.extent[0]*this.canvas.width,h=s.h/9*this.canvas.height;
    const part=rect.map((v,i)=>v*(i%2?im.height:im.width));
    ctx.save();ctx.translate(x,y);ctx.rotate(-s.angle);ctx.scale(s.flip,1);ctx.globalAlpha=s.alpha;
    ctx.drawImage(im,...part,-w*.5,-h*(s.anchor??.5),w,h);ctx.restore();
  }
  // Same world anchors as the ink ribbons in the GPU renderer. Keeping the
  // established stroke endpoints preserves trails when the body reverses.
  stroke(n,width,color,alpha,point){
    const c=this.ctx,scale=this.canvas.width/this.extent[0];
    c.beginPath();
    for(let i=0;i<=n;i++){const p=this.point(point(i/n));i?c.lineTo(...p):c.moveTo(...p);}
    c.lineWidth=Math.max(.56,1.30*width*scale);
    c.strokeStyle='rgba('+color.map(v=>Math.round(v*255)).join(',')+','+alpha+')';c.stroke();
  }
  dot(x,y,z,rx,rz,up,color,alpha){
    const c=this.ctx,p=this.point([x,y,z]),scale=this.canvas.width/this.extent[0];
    c.fillStyle='rgba('+color.map(v=>Math.round(v*255)).join(',')+','+alpha+')';
    c.beginPath();c.ellipse(...p,Math.max(.5,rx*scale),Math.max(.5,(rz*.55+up*.84)*scale),0,0,Math.PI*2);c.fill();
  }
  shadowPoint(wx,wy,wz){
    const drop=Math.max(.16,bedDepth(wx,wz))+Math.max(0,wy);
    wx-=.10*drop;wz+=.20*drop;
    return this.point([wx,-Math.max(.16,bedDepth(wx,wz))*.56+.035,wz]);
  }
  logShadow(log){
    const c=this.ctx,co=Math.cos(log.yaw),si=Math.sin(log.yaw);
    const half=log.length*.5-log.radius;
    c.beginPath();
    for(let i=0;i<=24;i++){
      const angle=i*TAU/24;
      const x=Math.sign(Math.cos(angle))*half+log.radius*Math.cos(angle),z=log.radius*Math.sin(angle);
      const point=this.shadowPoint(log.x+co*x-si*z,.12,log.z+si*x+co*z);
      if(i)c.lineTo(...point);else c.moveTo(...point);
    }
    c.closePath();c.fillStyle='rgba(5,74,68,.34)';c.fill();
  }
  shadow(a,ground=false){
    // A shallow bed projection needs only the swimmer's planform silhouette.
    const footprint=[[-1.55,.004],[-1.01,.075],[-.73,.13],[-.48,.21],
      [-.70,.48],[-.67,.53],[-.54,.50],[-.27,.29],[-.09,.30],[.18,.28],
      [.10,.48],[.20,.55],[.38,.48],[.42,.26],[.64,.27],[.77,.24],[1.18,.14],[1.44,.14],[1.53,.044]];
    const c=this.ctx,co=Math.cos(a.yaw),si=Math.sin(a.yaw);
    c.beginPath();
    for(let i=0;i<footprint.length*2;i++){
      const side=i<footprint.length?1:-1;
      const [x,width]=footprint[side>0?i:footprint.length*2-i-1];
      const angle=(1-smooth(-1.51,-.26,x))*(a.tailLag+.14*a.swim*Math.sin(a.phase+3.6*x))+smooth(.26,.62,x)*a.headLead;
      const hinge=x<0?-.26:.33,ca=Math.cos(angle),sa=Math.sin(angle),z=side*width;
      const lx=hinge+(x-hinge)*ca-z*sa,lz=(x-hinge)*sa+z*ca;
      let wx=a.x+(co*lx-si*lz)*a.size,wz=a.z+(si*lx+co*lz)*a.size;
      const point=ground?this.point([wx-.025,.005,wz+.04]):this.shadowPoint(wx,.15,wz);
      if(!i)c.moveTo(...point);else c.lineTo(...point);
    }
    c.closePath();c.fillStyle=ground?'rgba(59,41,19,'+.36*a.ground+')':'rgba(5,74,68,.34)';c.fill();
  }
  render(t,profile,pose,cameraX=0){
    this.cameraX=cameraX;
    const c=this.ctx,w=this.canvas.width,h=this.canvas.height,f=this.extent[0]/16;
    const habitat=characters(this.scene,t,this.extent,pose),a=pose.a;
    const sw=w/f,left=w*.5-sw*(.5+cameraX/16);
    c.fillStyle='#087a80';c.fillRect(0,0,w,h);c.drawImage(this.art.floor,left,.16*h,sw,.90*h);
    if(cameraX>0){
      c.save();c.translate(left+2*sw,0);c.scale(-1,1);
      c.drawImage(this.art.floor,0,.16*h,sw,.90*h);c.restore();
    }
    const g=c.createLinearGradient(0,.20*h,0,.90*h);
    g.addColorStop(0,'rgba(0,100,108,.83)');g.addColorStop(.53,'rgba(0,160,155,.21)');g.addColorStop(1,'rgba(4,180,175,.22)');
    c.fillStyle=g;c.fillRect(0,.16*h,w,.85*h);
    c.drawImage(this.art.bank,left,FILM.bankTop*h,sw,FILM.bankHeight*h);
    const [fx,fy]=this.point(surface(WATERFALL.u,WATERFALL.v));
    c.save();c.beginPath();c.rect(fx-.065*sw,.022*h,.130*sw,fy-.020*h);c.clip();
    c.strokeStyle='rgba(219,255,248,.43)';c.lineWidth=h*.002;
    for(let i=0;i<13;i++){
      const phase=(t*.83+i*.618)%1,x=fx+(i/13-.46)*sw*.137,y=fy*.13+phase*fy*.84;
      c.beginPath();c.moveTo(x,y);c.lineTo(x-.002*sw,y+.019*h);c.stroke();
    }
    c.restore();
    for(const s of habitat.underwater)this.card(s);
    const [cx,cy]=this.point([a.x,a.y,a.z]),px=w/this.extent[0];
    if(a.ground<1)this.shadow(a);
    this.logShadow(pose.log);if(pose.heavy)this.logShadow(pose.heavy);
    const circles=[[fx,fy,.078*sw,.016*h]];
    for(const p of habitat.pads){const [x,y]=this.point(p.card.pos);circles.push([x,y,p.w*sw*.55,p.h*h*.25]);}
    for(const [i,[x,y,rx,ry]] of circles.entries())for(let j=0;j<(i<2?4:1);j++){
      const age=(t*.31+j*.253+i*.743)%1;c.strokeStyle='rgba(216,255,227,'+(.72-.47*age)+')';
      c.lineWidth=h*(i<2?.003:.0018);c.beginPath();c.ellipse(x,y,rx*(1+age*.23),ry*(1+age*.49),0,i*2+j,4.8+j+i*2);c.stroke();
    }
    swimmerWaterMarks(this,pose,t);
    propWaterMarks(this,pose,t);
    const [bu,bv,bw,bh]=BEACH_RECT;
    c.drawImage(this.art.beach,left+bu*sw,bv*h,bw*sw,bh*h);
    gameWater(this,pose,t,profile.finish);
    for(const s of habitat.stones)this.card({key:s.key||'stone',pos:s.pos,w:s.worldW,h:s.worldH,flip:s.flip,angle:0,alpha:1,anchor:.976});
    if(a.ground>0)this.shadow(a,true);
    for(const s of habitat.landCast)if(s.pos[2]<a.z)this.card(s);
    drawProps2D(this,pose,()=>this.swimmer.draw(c,a,cx,cy,px));
    for(const s of habitat.landCast)if(s.pos[2]>=a.z)this.card(s);
    for(const s of habitat.surfaceCast)this.card(s);
    for(const s of habitat.air)this.card(s);
    if((a.x<-2.35||(a.x>3.15&&a.x<9.5))&&a.z>1.45){
      if(!this.leaves){this.leaves=document.createElement('canvas');this.leaves.width=640;this.leaves.height=360;this.leafCtx=this.leaves.getContext('2d');}
      const g=this.leafCtx,[sx,sy,ex,ey]=foliageSegment(a);g.clearRect(0,0,640,360);g.drawImage(this.art.frame,0,0,640,360);
      g.globalCompositeOperation='destination-out';g.lineCap='round';
      for(const [width,alpha] of [[62,.18],[46,.27],[32,.48],[22,.72]]){
        g.lineWidth=width;g.strokeStyle='rgba(0,0,0,'+alpha+')';g.beginPath();g.moveTo(sx*640,sy*360);g.lineTo(ex*640,ey*360);g.stroke();
      }
      g.globalCompositeOperation='source-over';c.drawImage(this.leaves,left,0,sw,h);
    }else c.drawImage(this.art.frame,left-.001*sw+Math.sin(t*.75)*.0009*sw,0,sw*1.002,h);
    return {calls:null,triangles:null,objects:habitat.stones.length+habitat.surfaceCast.length+habitat.air.length+habitat.underwater.length+habitat.landCast.length+10};
  }
}
