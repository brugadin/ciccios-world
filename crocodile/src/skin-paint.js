/* Hand-placed brush impressions, registered along the animal's rest spine.
   X and brush width are in world units. Y and height are measured by the
   upward component of its flank normal, wrapping the marks over both sides. */
const SADDLE_BRUSHES=[
  [-1.45,.82,.033,.17],[-1.32,.75,.050,.24],[-1.19,.69,.061,.24],[-1.03,.73,.063,.15],
  [-.88,.70,.074,.25],[-.71,.79,.10,.19],[-.58,.61,.059,.21],[-.43,.73,.082,.22],
  [-.25,.81,.111,.21],[-.078,.74,.095,.19],[.072,.64,.128,.29],[.254,.78,.089,.16],
  [.382,.67,.062,.13],[.438,.54,.034,.075],[.006,.16,.026,.061],[.295,.38,.035,.079]
];
const SLOT_INK=[.145,.312,.091], OCHRE=[.98,.797,.315];
const vec4gl=v=>'vec4('+v.map(x=>x.toFixed(4)).join(',')+')';

const CROCODILE_PAINT=`
float skinPaper(vec3 p){
  vec3 a=sin(p*vec3(71.,97.,83.)+vec3(1.8,2.3,.3));
  return dot(a,a.yzx)*.27+sin(p.x*16.+2.5*sin(p.z*17.)+p.y*24.)*.33;
}
float brushImprint(vec3 p,vec3 n,vec4 dab,float paper){
  float across=n.y-dab.y;
  float lean=(-.24+.13*sin(dab.x*17.))*across;
  float x=p.x-dab.x+lean+.014*n.z+.021*paper*dab.w;
  float y=across+.042*sin(2.6*x/dab.z+dab.x*5.)*dab.w;
  vec2 q=vec2(x/dab.z,y/dab.w);
  return 1.-dot(q,q);
}
float plateLimit(float x){
  return -.31+.056*sin(x*6.1)+.48*smoothstep(.43,.86,x)-.66*smoothstep(.88,1.03,x);
}
vec3 paintedSkin(vec3 p,vec3 normal,vec3 pigment,float material){
  if(material>2.5)return pigment;
  vec3 n=normalize(normal);float paper=skinPaper(p);
  vec3 base=pigment+vec3(.039,.023,-.012)*paper;
  if(material>.5)return base;
  // An olive wash collects around cheek, shoulder and the tip of the snout.
  float wash=.46+.54*sin(8.*p.x-3.*p.y+3.*p.z);
  base+=vec3(.043,.020,-.028)*wash;
  float ridge=(n.y-.918-.032*sin(13.*p.x+4.*p.z)+.013*paper)*10.;
  float distanceToInk=ridge;
  const vec4 strokes[${SADDLE_BRUSHES.length}]=vec4[${SADDLE_BRUSHES.length}](${SADDLE_BRUSHES.map(vec4gl).join(',')});
  for(int i=0;i<${SADDLE_BRUSHES.length};++i){
    distanceToInk=max(distanceToInk,brushImprint(p,n,strokes[i],paper));
  }
  float aa=clamp(fwidth(distanceToInk)*.48,.035,.34);
  float mark=smoothstep(-aa,aa,distanceToInk+.075*paper)*(1.-smoothstep(.46,.62,p.x));
  vec3 ink=vec3(${SLOT_INK.join(',')})+vec3(.062,.047,.007)*(paper+.39*n.y);
  base=mix(base,ink,mark*.96);
  // The side painting uses a hooked dark-green stroke behind the smile.
  float turn=(p.x-.665)/.15;
  float arc=.25+.32*turn*turn;
  float crease=(1.-smoothstep(.013,.078,abs(n.y-arc)))*
    smoothstep(.502,.594,p.x)*(1.-smoothstep(.669,.731,p.x))*smoothstep(.54,.80,abs(n.z));
  base=mix(base,vec3(.34,.43,.088),crease*.74);
  float line=plateLimit(p.x)-n.y;
  float soft=clamp(fwidth(line)*.57,.012,.085);
  float belly=smoothstep(-soft,soft,line)*(1.-smoothstep(.91,1.02,p.x));
  float seam=abs(sin(p.x*15.6+.94*(1.+n.y)+.29*sin(4.8*p.x)));
  float divisions=(1.-smoothstep(.014,.103,seam))*smoothstep(-.86,-.32,n.y);
  vec3 warm=vec3(${OCHRE.join(',')})+vec3(.025,.020,.012)*paper;
  warm=mix(warm,vec3(.68,.485,.16),divisions*.64);
  warm=mix(warm,vec3(.71,.53,.15),(1.-smoothstep(.0,.075,line))*.38);
  return mix(base,warm,belly);
}`;

// Low-resolution vertex-baked version used by the Canvas fallback.
function bakedCrocPigment(p,n,color,material){
  if(material>.5)return color;
  const [x,y,z]=p,[,ny,nz]=n;
  const ease=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  const a=Math.sin(x*71+1.8),b=Math.sin(y*97+2.3),c=Math.sin(z*83+.3);
  const paper=(a*b+b*c+c*a)*.27+Math.sin(x*16+2.5*Math.sin(z*17)+y*24)*.33;
  let dist=(ny-.918-.032*Math.sin(x*13+4*z)+.013*paper)*10;
  for(const [cx,cy,rx,ry] of SADDLE_BRUSHES){
    const dy=ny-cy,dx=x-cx+(-.24+.13*Math.sin(cx*17))*dy+.014*nz+.021*paper*ry;
    const qy=dy/ry+.042*Math.sin(2.6*dx/rx+cx*5);
    dist=Math.max(dist,1-(dx/rx)**2-qy*qy);
  }
  const mask=ease(-.16,.16,dist+.075*paper)*(1-ease(.46,.62,x))*.96;
  const line=-.31+.056*Math.sin(x*6.1)+.48*ease(.43,.86,x)-.66*ease(.88,1.03,x)-ny;
  const belly=ease(-.055,.055,line)*(1-ease(.91,1.02,x));
  return color.map((v,i)=>{
    const skin=v+(.03*paper+.022);
    const result=skin+(SLOT_INK[i]+.035*paper-skin)*mask;
    return result+(OCHRE[i]+.012*paper-result)*belly;
  });
}
