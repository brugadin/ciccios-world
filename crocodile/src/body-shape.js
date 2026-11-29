/* Shape controls shared by both renderers. Joint IDs are attached to the
   anatomical parts at sculpt construction, including both rows of teeth. */
function grownPoint(x,y,z,joint,age,jaw,throat,blink){
  if(joint===1||joint===4){
    const c=Math.cos(jaw),s=Math.sin(jaw),rx=x-.77,ry=y-.18;
    x=.77+c*rx-s*ry;y=.18+s*rx+c*ry;
  }
  if(joint===2)y=.51+(y-.51)*(1-.86*blink);
  if(joint===3||joint===4)y+=(y-.30)*(.13*age-.06);
  const head=smooth(.57,.96,x),tail=1-smooth(-1.42,-.26,x);
  x+=head*(x-.65)*(-.085+.19*age)+tail*(x+.26)*(-.05+.15*age);
  y*=.91+.20*age+head*(.18-.21*age);
  z*=.87+.29*age+head*(.28-.26*age)+tail*(.12*age);
  if(joint===5)y+=.078*(age-.27);
  const neck=(1-smooth(.14,.50,Math.abs(x-.65)))*throat;
  y-=.040*neck;z*=1+.15*neck;
  return [x,y,z];
}
const BODY_SHAPE_GLSL=`
vec3 grownPoint(vec3 p,float joint,float age,float jaw,float throat,float blink){
  if(joint==1.||joint==4.)p.xy=yawMatrix(jaw)*(p.xy-vec2(.77,.18))+vec2(.77,.18);
  if(joint==2.)p.y=.51+(p.y-.51)*(1.-.86*blink);
  if(joint==3.||joint==4.)p.y+=(p.y-.30)*(.13*age-.06);
  float head=smoothstep(.57,.96,p.x),tail=1.-smoothstep(-1.42,-.26,p.x);
  p.x+=head*(p.x-.65)*(-.085+.19*age)+tail*(p.x+.26)*(-.05+.15*age);
  p.y*=.91+.20*age+head*(.18-.21*age);
  p.z*=.87+.29*age+head*(.28-.26*age)+tail*(.12*age);
  if(joint==5.)p.y+=.078*(age-.27);
  float neck=(1.-smoothstep(.14,.50,abs(p.x-.65)))*throat;
  p.y-=.040*neck;p.z*=1.+.15*neck;return p;
}`;
