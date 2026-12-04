const HEADER = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
const CAMERA = `
uniform vec2 uExtent;
uniform float uCameraX;
uniform float uTime;
const float S=.55,C=.83516465;
vec4 project(vec3 p){
  return vec4(2.*(p.x-uCameraX)/uExtent.x,2.*(p.y*C-p.z*S)/uExtent.y,-(p.z*C+p.y*S)/27.,1.);
}
vec2 filmUV(vec3 p){return vec2(.5+p.x/16.,.5+(p.z*S-p.y*C)/9.);}
float lagoonU(float x){return 1.-abs(1.-clamp(x,0.,2.));}
float depthAt(vec2 xz){
  float v=.5+xz.y*S/9.;
  return max(.16,.26+.52*smoothstep(.05,.29,v)+.28*sin(.57*xz.x+.35*xz.y)+.13*cos(.81*xz.y-.28*xz.x));
}
vec3 submergedShadow(vec3 p){
  p.xz+=vec2(-.10,.20)*(max(0.,p.y)+depthAt(p.xz));
  p.y=-depthAt(p.xz)*.56+.035;
  return p;
}
`;
const SCREEN_VS=HEADER+`
layout(location=0) in vec2 aUV;
uniform vec4 uRect;
uniform float uCameraX;
out vec2 vUV;
void main(){vUV=uRect.xy+aUV*uRect.zw;gl_Position=vec4(vUV.x*2.-1.-uCameraX/8.,1.-vUV.y*2.,.995,1.);}
`;
const BED_VS=HEADER+CAMERA+`
layout(location=0) in vec3 aXYZ;
out vec3 vWorld;
void main(){vWorld=aXYZ;gl_Position=project(aXYZ);}
`;
const BEACH_FS=HEADER+`
uniform sampler2D uBeach;uniform vec4 uRect;
in vec2 vUV;out vec4 frag;
void main(){frag=texture(uBeach,(vUV-uRect.xy)/uRect.zw);}
`;
const BED_FS=HEADER+CAMERA+`
uniform sampler2D uFloor,uField;
uniform int uFinish;
in vec3 vWorld;out vec4 frag;
void main(){
  vec2 uv=filmUV(vWorld), w=vWorld.xz;
  vec2 flow=texture(uField,w*vec2(.081,.113)+vec2(.010,-.008)*uTime).rg-.5;
  vec2 offset=vec2(.0027,.0036)*flow;
  vec2 painted=vec2(lagoonU(uv.x),clamp((uv.y-.205)/.84,0.,1.));
  vec3 col=texture(uFloor,clamp(painted+offset,0.,1.)).rgb;
  float warm=smoothstep(.08,.32,col.r-col.b*.75);
  col=mix(col,vec3(col.r*.57,col.g*.97,min(1.,col.b*.88+.25)),.62+.28*warm);
  if(uFinish>0){
    vec2 caustUV=w*vec2(.092,.147)+vec2(.011,-.009)*uTime+flow*.105;
    float shaft=texture(uField,caustUV).b;
    float light=smoothstep(.26,.69,col.g)*(.32+.68*flow.x+.35*col.r);
    col+=vec3(.31,.31,.10)*shaft*light;
  }
  frag=vec4(col,1.);
}
`;
const WATER_FS=HEADER+CAMERA+`
uniform sampler2D uBank,uField,uShore;
uniform int uFinish;
uniform vec3 uBankRange;
in vec3 vWorld;out vec4 frag;
void main(){
  vec2 uv=filmUV(vWorld), w=vWorld.xz;
  float edge=texture(uShore,vec2(lagoonU(uv.x),.5)).r;
  float level=uBankRange.x+uBankRange.y*edge;
  float d=max(0.,uv.y-level);
  vec4 flow=texture(uField,w*vec2(.10,.15)+vec2(.012,-.008)*uTime);
  vec4 brush=texture(uField,w*vec2(.134,.54)+vec2(-.018,.014)*uTime+(flow.rg-.5)*.14);
  float strips=brush.g;
  float chop=(flow.r-.5)*.018+(strips-.5)*(.0027+.0065*smoothstep(0.,.15,d));
  vec2 mirror=vec2(lagoonU(uv.x)+chop*1.7,edge-d*(3.4+strips*.72)-(brush.r-.5)*.17);
  vec4 ink=texture(uBank,clamp(mirror,vec2(.002),vec2(.998)));
  vec3 base=mix(vec3(.005,.382,.421),vec3(.020,.626,.583),smoothstep(.0,.50,d));
  vec3 reflection=mix(ink.rgb*vec3(.59,.83,.81),vec3(.020,.50,.53),.35);
  float reflectAmount=(1.-smoothstep(.018,.41,d))*(.35+.62*smoothstep(.12,.87,strips))*ink.a;
  vec3 c=mix(base,reflection,reflectAmount);
  float glaze=mix(.83,.115,smoothstep(.018,.48,d))*(.83+.17*brush.r);
  float footprint=exp(-abs(uv.x-.606)*14.-d*8.7);
  float pale=footprint*smoothstep(.54,.88,strips)*(.34+.66*smoothstep(.32,.67,brush.r));
  c=mix(c,vec3(.52,.92,.86),pale*.78);
  float line=1.-smoothstep(.0008,.0031,abs(uv.y-level-.0012-chop*.32));
  float glint=smoothstep(.953,.996,brush.g)*smoothstep(.49,.69,flow.r);
  if(uFinish==0) glint*=.53;
  float mark=max(line*(.28+.72*brush.r),glint*(.33+.35*footprint));
  c=mix(c,vec3(.80,.97,.85),mark);
  frag=vec4(c,clamp(glaze+mark*.38+pale*.20,0.,.95));
}
`;
const BANK_FS=HEADER+`
uniform sampler2D uBank;
uniform vec2 uExtent;
uniform vec3 uBankRange;
uniform float uTime;
in vec2 vUV;out vec4 frag;
void main(){
  vec2 uv=vec2(.5+(vUV.x-.5)*uExtent.x/16.,(vUV.y-uBankRange.x)/uBankRange.y);
  if(uv.y>1.)discard;
  uv.y=abs(uv.y);
  vec4 base=texture(uBank,uv);
  if(base.a<.02)discard;
  float cool=smoothstep(.06,.36,base.b-base.r*.7)*smoothstep(.51,.84,base.g);
  float mask=cool*smoothstep(.515,.552,uv.x)*(1.-smoothstep(.680,.707,uv.x))*smoothstep(.025,.13,uv.y);
  if(mask>.002){
    float ph=fract(uTime*.70),other=fract(ph+.5);
    vec2 slope=vec2(.014,.125)*smoothstep(.02,.35,uv.y);
    vec3 a=texture(uBank,clamp(uv-slope*ph,0.,1.)).rgb;
    vec3 b=texture(uBank,clamp(uv-slope*other,0.,1.)).rgb;
    vec3 stream=mix(a,b,abs(ph-.5)*2.);
    base.rgb=mix(base.rgb,stream,mask*.94);
    float filament=smoothstep(.67,.94,sin(uv.y*42.-uTime*8.+uv.x*89.))*
                   smoothstep(.38,.94,sin(uv.x*473.+sin(uv.y*7.-uTime*2.)));
    base.rgb+=vec3(.047,.066,.052)*filament*mask;
  }
  float shade=1.-smoothstep(.12,.57,dot(base.rgb,vec3(.23,.65,.12)));
  base.rgb=mix(base.rgb,base.rgb*vec3(.80,.96,1.06)+vec3(.006,.016,.030),shade*.80);
  frag=base;
}
`;
const FRAME_FS=HEADER+`
uniform sampler2D uFrame;uniform float uTime;
uniform vec4 uSwimmerSegment;
in vec2 vUV;out vec4 frag;
void main(){
  float influence=(.31+.69*sin(3.14159*vUV.y))*(.6+.4*sin(8.*vUV.x));
  vec2 shift=vec2(.00125*sin(.79*uTime+vUV.y*6.)+.0006*sin(1.47*uTime-vUV.x*13.),
                  .0012*sin(.71*uTime+vUV.x*9.))*influence;
  vec4 c=texture(uFrame,clamp(vUV+shift,.0001,.9999));
  vec2 direction=(uSwimmerSegment.zw-uSwimmerSegment.xy)*vec2(16.,9.);
  vec2 offset=(vUV-uSwimmerSegment.xy)*vec2(16.,9.);
  float k=clamp(dot(offset,direction)/max(.001,dot(direction,direction)),0.,1.);
  float distanceToBody=length(offset-k*direction);
  c.a*=mix(.09,1.,smoothstep(.18,.88,distanceToBody));
  if(c.a<.008)discard;frag=c;
}
`;

const RELIEF_VS=HEADER+CAMERA+`
layout(location=0) in vec3 aRelief;
uniform vec3 uRoot;
uniform vec4 uShape;
uniform vec4 uRegion;
uniform int uKind,uShadow;
out vec2 vUV,vLocal;out float vRelief,vHeight;
void main(){
  vec2 uv=aRelief.xy;
  float w=uShape.x,h=uShape.y,yaw=uShape.z;
  float lateral=(uv.x-.5)*w, up=(uShape.w-uv.y)*h;
  float relief=aRelief.z*(uKind==0?.48:.70);
  float along=0.,lift=0.;
  if(uKind==0){
    float tail=pow(1.-smoothstep(.0,.59,uv.x),1.12);
    along+=tail*(.41*sin(uTime*3.45+uv.x*8.)+.115*sin(uTime*2.05+uv.x*12.));
    lift+=tail*.038*sin(uTime*3.45+uv.x*8.+1.2);
    float front=(1.-smoothstep(.065,.152,abs(uv.x-.581)))*smoothstep(.60,.94,uv.y);
    float back=(1.-smoothstep(.035,.124,abs(uv.x-.352)))*smoothstep(.60,.87,uv.y);
    lateral+=.21*front*sin(uTime*3.04)+.14*back*sin(uTime*3.04+2.35);
    along+=.19*front*cos(uTime*3.04)+.13*back*cos(uTime*3.04+2.35);
    float head=smoothstep(.66,.90,uv.x);
    lift+=head*(.046*sin(1.64*uTime)+.031*sin(.78*uTime));
    float jaw=smoothstep(.77,.94,uv.x)*smoothstep(.34,.56,uv.y);
    lift-=jaw*.065*(.5+.5*sin(2.20*uTime));
  } else {
    if(uKind==2)lateral+=.36*(1.-uv.x)*(1.-smoothstep(.06,.96,uv.y));
    lateral*=yaw; yaw=0.;
  }
  vec3 v=vec3(lateral,up*C+relief*S,-up*S+relief*C+along);
  vec2 xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*v.xz;
  vec3 p=uRoot+vec3(xz.x,v.y+lift,xz.y);
  if(uShadow==1){
    float bed=depthAt(p.xz),drop=max(.03,p.y+bed);
    if(uKind==0){p.x=uRoot.x+.95*xz.x-.34;p.z=uRoot.z+1.05-up*.98+along*.72+.52*sin(yaw)*lateral;}
    else {p.x+=.23*drop;p.z+=.66*drop+.21;}
    p.y=-depthAt(p.xz)+.035;
  }else if(uShadow==2){
    p.y=-max(0.,p.y)*.82-.022;p.z+=.12;
    p.x+=.071*sin(p.z*6.3+uv.y*9.+uTime*2.1);
  }
  vUV=uRegion.xy+uv*uRegion.zw;vLocal=uv;vHeight=p.y;
  vRelief=aRelief.z; gl_Position=project(p);
}
`;
const RELIEF_FS=HEADER+`
uniform sampler2D uImage;
uniform vec4 uRegion;
uniform vec3 uPigment;
uniform float uTime;
uniform int uKind,uShadow;
in vec2 vUV,vLocal;in float vRelief,vHeight;out vec4 frag;
void main(){
  vec4 c=texture(uImage,vUV);
  if(c.a<.09)discard;
  if(uShadow==1){frag=vec4(.013,.217,.219,c.a*(uKind==0?.61:.46));return;}
  if(uShadow==2){
    float broken=.53+.47*smoothstep(-.48,.76,sin(vLocal.y*53.+vLocal.x*3.6+uTime*1.9));
    frag=vec4(mix(c.rgb*vec3(.54,.72,.70),vec3(.015,.34,.36),.30),c.a*.67*broken);return;
  }
  c.rgb*=uPigment;
  if(uKind==0){
    float front=smoothstep(.35,.92,vRelief);
    c.rgb*=.968+.049*front+.010*sin(uTime*1.07+vLocal.x*3.);
    float blink=max(0.,1.-abs(mod(uTime+2.40,5.87)-.115)/.115);
    vec2 eye=(vLocal-vec2(.813,.144))/vec2(.029,.085);
    float eyeRegion=1.-smoothstep(.92,1.02,dot(eye,eye));
    float lid=1.-smoothstep(-1.+blink*2.15,-.92+blink*2.15,eye.y);
    c.rgb=mix(c.rgb,vec3(.43,.57,.10),eyeRegion*lid*smoothstep(.0,.12,blink));
    // Painted tips of the paddles pick up the water colour below the surface.
    float wet=(1.-smoothstep(-.23,.07,vHeight))*smoothstep(.50,.79,vLocal.y);
    float line=.734-.068*sin(3.14159*vLocal.x)+.024*sin(vLocal.x*19.-uTime*2.);
    float body=(1.-smoothstep(.56,.79,vLocal.x));
    float dip=smoothstep(line-.018,line+.059,vLocal.y)*body;
    c.rgb=mix(c.rgb,vec3(.065,.57,.46),max(wet*.40,dip*.47));
    float nib=(1.-smoothstep(.004,.022,abs(vLocal.y-line)))*body*
          smoothstep(-.25,.68,sin(vLocal.x*42.-uTime*1.61)+.36*sin(vLocal.x*91.+uTime));
    c.rgb=mix(c.rgb,vec3(.84,.969,.78),nib*.72);
  }else{
    c.rgb*=.94+.069*smoothstep(.11,.87,vRelief);
  }
  frag=c;
}
`;
const CAST_VS=HEADER+CAMERA+`
layout(location=0) in vec2 aUV;
layout(location=1) in vec4 aRoot;
layout(location=2) in vec4 aShape;
layout(location=3) in vec4 aInk;
layout(location=4) in vec4 aRect;
layout(location=5) in vec4 aParam;
out vec2 vUV;out vec4 vInk;
void main(){
  vec2 uv=aUV;float kind=aParam.x,phase=aParam.y,anchor=aParam.z;
  vec2 q=vec2((uv.x-.5)*aShape.x*aShape.w,(anchor-uv.y)*aShape.y);
  if(kind==1.)q.y+=.041*aShape.x*sin(uTime*5.5+phase+uv.x*4.)*pow(1.-uv.x,2.);
  if(kind==3.)q.y*=1.+.025*sin(3.1*uTime+phase)*smoothstep(.90,.05+1.,1.-uv.y);
  if(kind==4.)q.y+=.037*aShape.y*sin(3.*uTime+phase+uv.x*5.)*abs(uv.x-.5)*2.;
  if(kind==5.)q.y*=.64+.36*abs(sin(uTime*22.+phase));
  float an=aShape.z;
  q=mat2(cos(an),sin(an),-sin(an),cos(an))*q;
  vec3 p=aRoot.xyz+vec3(q.x,q.y*C,-q.y*S);
  if(aParam.w>0.){
    p.z+=.18; p.y=-abs(p.y)*.67-.04; p.x+=.040*sin(uTime*2.1+uv.y*14.);
  }
  vUV=aRect.xy+uv*aRect.zw;vInk=aInk;gl_Position=project(p);
}
`;
const CAST_FS=HEADER+`
uniform sampler2D uCast;
in vec2 vUV;in vec4 vInk;out vec4 frag;
void main(){vec4 c=texture(uCast,vUV);if(c.a<.035)discard;frag=vec4(c.rgb*vInk.rgb,c.a*vInk.a);}
`;
const STROKE_VS=HEADER+CAMERA+`
layout(location=0) in vec3 aXYZ; layout(location=1) in vec4 aInk;
out vec4 vInk;void main(){gl_Position=project(aXYZ);vInk=aInk;}
`;
const STROKE_FS=HEADER+`in vec4 vInk;out vec4 frag;void main(){frag=vInk;}`;
const WAKE_VS=HEADER+CAMERA+`
layout(location=0) in vec2 aUV;
uniform vec2 uBow,uMid,uStern;
uniform float uStrength;
out vec2 vUV;
void main(){
  vec2 uv=aUV;
  float age=1.-uv.x;
  vec2 a=mix(uStern,uMid,uv.x),b=mix(uMid,uBow,uv.x);
  vec2 center=mix(a,b,uv.x);
  vec2 tangent=(b-a)/max(.001,length(b-a)),side=vec2(-tangent.y,tangent.x);
  float bend=.047*sin(9.*uv.x-uTime*1.85)+.022*sin(21.*uv.x+uTime*2.51);
  center+=side*((uv.y-.5)*(.99+.51*uStrength)+bend*(.25+.75*age));
  vec3 p=vec3(center.x,.040,center.y);
  vUV=uv;gl_Position=project(p);
}
`;
const WAKE_FS=HEADER+`
uniform sampler2D uWake,uField;uniform float uTime,uStrength;uniform int uFinish;
in vec2 vUV;out vec4 frag;
void main(){
  vec2 uv=vUV;
  float e=sin(3.14159*uv.x);
  uv.x+=.0095*e*sin(uv.x*14.-uTime*2.5+uv.y*5.);
  uv.y+=.018*e*sin(uv.x*19.-uTime*2.90+uv.y*6.);
  vec4 cel=texture(uWake,clamp(uv,0.,1.));
  if(cel.a<.018)discard;
  float wet=.68+.26*sin(uv.x*16.+uv.y*6.-uTime*2.06);
  if(uFinish>0){
    vec4 fleck=texture(uField,uv*vec2(3.9,1.75)+vec2(.069,-.043)*uTime);
    wet+=.27*smoothstep(.26,.69,fleck.r)-.13;
  }
  frag=vec4(mix(cel.rgb,vec3(.90,.994,.90),.20),uStrength*cel.a*clamp(wet+.09,.32,.98));
}
`;
