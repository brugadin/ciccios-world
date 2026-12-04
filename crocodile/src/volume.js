// The longitudinal weights act on the same geometry at every viewing angle.
const CROCODILE_VERTEX = HEADER + CAMERA + `
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aPigment;
layout(location=3) in float aMaterial;
layout(location=4) in float aJoint;
uniform vec4 uGrowth; // scale, age, jaw, throat
uniform float uBlink;
uniform vec4 uPose; // world X, Y, Z, continuous heading
uniform vec4 uBend; // delayed tail angle, anticipated head angle, phase, swimming effort
uniform float uHeadPitch;
uniform float uGround;
uniform vec3 uPaddles[4];
uniform int uShadow;
out vec3 vRest,vRestN,vWorldN,vPigment;
out float vHeight,vMaterial;
mat2 yawMatrix(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
${BODY_SHAPE_GLSL}
void main(){
  vec3 p=grownPoint(aPosition,aJoint,uGrowth.y,uGrowth.z,uGrowth.w,uBlink),n=aNormal;
  if(aJoint==1.||aJoint==4.)n.xy=yawMatrix(uGrowth.z)*n.xy;
  float tail=1.-smoothstep(-1.51,-.26,p.x);
  float head=smoothstep(.26,.62,p.x);
  float tailAngle=tail*(uBend.x+.14*uBend.w*sin(uBend.z+3.6*p.x));
  float headAngle=head*uBend.y;
  float angle=tailAngle+headAngle;
  float hinge=p.x<0.?-.26:.33;
  mat2 dip=yawMatrix(head*uHeadPitch);
  p.xy=dip*(p.xy-vec2(.33,.14))+vec2(.33,.14);
  n.xy=dip*n.xy;
  p.xz=yawMatrix(angle)*(p.xz-vec2(hinge,0.))+vec2(hinge,0.);
  if(aJoint>=6.){
    int limb=int(aJoint)-6;
    float reach=mix(.55,limb<2?.53:.42,uGround);
    float foot=smoothstep(.24,reach,abs(aPosition.z))*(1.-smoothstep(.08,.24,aPosition.y));
    p+=foot*uPaddles[limb];
  }
  p.y-=.15*tail*uGround;
  p*=uGrowth.x;
  p.xz=yawMatrix(uPose.w)*p.xz+uPose.xz;p.y+=uPose.y;
  n.xz=yawMatrix(angle+uPose.w)*n.xz;
  vRest=aPosition;vRestN=aNormal;vWorldN=n;vPigment=aPigment;vMaterial=aMaterial;vHeight=p.y;
  if(uShadow==1)p=submergedShadow(p);
  if(uShadow==2){p.xz+=vec2(-.10,.17)*max(.025,p.y);p.y=.005;}
  gl_Position=project(p);
}`;

const CROCODILE_FRAGMENT=HEADER+CROCODILE_PAINT+`
in vec3 vRest,vRestN,vWorldN,vPigment;
in float vHeight,vMaterial;
uniform int uShadow;
uniform float uGround;
out vec4 frag;
void main(){
  if(uShadow==1){frag=vec4(.018,.29,.265,.34);return;}
  if(uShadow==2){frag=vec4(.23,.16,.075,.36*uGround);return;}
  vec3 n=normalize(vWorldN);
  vec3 paint=paintedSkin(vRest,normalize(vRestN),vPigment,vMaterial);
  float sun=dot(n,normalize(vec3(-.42,.83,.36)));
  float shade=1.-smoothstep(-.33,.22,sun);
  float untreated=step(2.55,vMaterial)*step(vMaterial,3.45);
  vec3 lit=mix(paint,paint*vec3(.74,.83,.77)+vec3(.015,.021,.027),shade*(1.-.85*untreated));
  lit+=vec3(.033,.025,.005)*smoothstep(.63,.92,sun)*(1.-untreated);
  float edge=1.-smoothstep(.02,.21,abs(dot(n,vec3(0.,.55,.835165))));
  lit=mix(lit,lit*vec3(.46,.56,.41),edge*(.72-.45*untreated));
  float submerged=1.-smoothstep(-.105,.015,vHeight);
  lit=mix(lit,vec3(.052,.57,.49),submerged*.56*(1.-uGround));
  frag=vec4(lit,1.);
}`;

class VolumeCroc {
  constructor(gl){
    this.program=compilePipeline(gl,'Painted crocodile volume',CROCODILE_VERTEX,CROCODILE_FRAGMENT);
    const data=makeCrocSculpt(), vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    makeBuffer(gl,gl.ARRAY_BUFFER,new Float32Array(data.vertices));
    attribute(gl,0,3,40,0);attribute(gl,1,3,40,12);attribute(gl,2,3,40,24);attribute(gl,3,1,40,36);
    makeBuffer(gl,gl.ARRAY_BUFFER,new Float32Array(data.joints));attribute(gl,4,1,4,0);
    if(data.vertices.length/10>=65536)throw Error('Crocodile exceeds the indexed mesh budget');
    makeBuffer(gl,gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(data.indices));
    this.mesh={vao,count:data.indices.length};
  }
  draw(renderer,a,shadow){
    const gl=renderer.gl,u=renderer.use(this.program);
    gl.uniform4f(u.uPose,a.x,a.y,a.z,a.yaw);
    gl.uniform4f(u.uBend,a.tailLag,a.headLead,a.phase,a.swim);
    gl.uniform1f(u.uHeadPitch,a.headPitch);
    gl.uniform1f(u.uGround,a.ground);
    gl.uniform4f(u.uGrowth,a.size,a.age,a.jaw,a.throat);gl.uniform1f(u.uBlink,a.blink);
    gl.uniform3fv(u['uPaddles[0]'],a.paddles);
    gl.uniform1i(u.uShadow,Number(shadow));
    renderer.mesh(this.mesh,shadow?0:1);
  }
  contactShadow(renderer,a){
    if(a.ground<=0)return;
    const gl=renderer.gl;
    gl.depthMask(false);gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.NOTEQUAL,2,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    this.draw(renderer,a,2);
    gl.disable(gl.STENCIL_TEST);gl.depthMask(true);
  }
}
