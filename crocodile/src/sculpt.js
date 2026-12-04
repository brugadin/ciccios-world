/* Young lagoon crocodile, sculpted at rest in the water plane. X follows its
   spine, Y is height and Z is its left/right axis. The painted side drawing
   guided the jaw hinge, lifted nose, paddle sockets and asymmetric scutes. */
function makeCrocSculpt() {
  const vertices=[], indices=[], joints=[];
  let joint=0;
  const tau=2*Math.PI;
  const clamp01=x=>Math.max(0,Math.min(1,x));
  const smoother=(a,b,x)=>{let t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
  const color=(hex)=>[16,8,0].map(shift=>((hex>>shift)&255)/255);
  const mixColor=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,s)=>a.map(v=>v*s);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/Math.max(1e-10,Math.hypot(...a)));
  const ink=color(0x4d4c20),green=color(0xa2b729),cheek=color(0xb8c437);
  const warm=color(0xffdb82), gold=color(0xedba59), lip=color(0x875a26);
  const tooth=color(0xffecbd),red=color(0x863528), tongue=color(0xe8825e);
  // A three-valued patch evaluation returns position, an outward reference
  // and paint. Finite-difference normals follow the interpolated surface.
  function patch(nu,nv,evaluate,closedV=false) {
    const first=vertices.length/10, eps=.0008;
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++) {
      const u=i/nu,v=j/nv, s=evaluate(u,v);
      const du=sub(evaluate(Math.min(1,u+eps),v).p,evaluate(Math.max(0,u-eps),v).p);
      const dv=sub(evaluate(u,closedV?v+eps:Math.min(1,v+eps)).p,
                   evaluate(u,closedV?v-eps:Math.max(0,v-eps)).p);
      let n=unit(cross(dv,du)); if(dot(n,s.out)<0)n=mul(n,-1);
      if(dot(n,n)<.5)n=unit(s.out);
      vertices.push(...s.p,...n,...s.c,s.m);joints.push(joint);
      if(i&&j) {
        const k=first+i*(nv+1)+j;
        if(dot(cross(dv,du),s.out)>=0)indices.push(k-nv-2,k-nv-1,k,k-nv-2,k,k-1);
        else indices.push(k-nv-2,k,k-nv-1,k-nv-2,k-1,k);
      }
    }
  }
  // Monotone tangent interpolation prevents overshooting pointed lips and
  // meeting edges, while avoiding straight bands between the sculpted slices.
  function sample(rows,t) {
    const u=clamp01(t)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(u)),f=u-i;
    const a=rows[i],b=rows[i+1],p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)];
    function tangent(l,r){return l*r>0?2*l*r/(l+r):0;}
    return a.map((v,k)=>{
      const d=b[k]-v;
      const left=i?tangent(v-p[k],d):d;
      const right=i<rows.length-2?tangent(d,q[k]-b[k]):d;
      return v+f*(left+f*((3-2*f)*d-(2-f)*left-(1-f)*right));
    });
  }
  const signedPow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
  // Slices are X, lower edge, upper edge, half width and profile roundness.
  const spine=[
    [-1.555,.020,.032,.006,1],[-1.50,.022,.062,.034,1],[-1.35,.031,.092,.055,1],
    [-1.12,.013,.164,.093,1],[-.88,-.018,.213,.13,1],[-.62,-.055,.273,.172,.98],
    [-.39,-.10,.324,.219,.97],[-.13,-.13,.375,.265,.97],[.10,-.133,.408,.292,.94],
    [.32,-.116,.411,.298,.94],[.47,-.088,.421,.272,.87],[.59,-.04,.449,.235,.89],
    [.69,.027,.501,.242,.90],[.78,.088,.548,.266,.87],[.89,.145,.553,.273,.83],
    [.97,.248,.535,.260,.83],[1.05,.303,.48,.218,.79],[1.14,.331,.465,.170,.81],
    [1.27,.376,.494,.157,.84],[1.38,.41,.554,.18,.79],[1.455,.452,.589,.171,.77],
    [1.506,.486,.571,.116,.83],[1.532,.521,.539,.016,1],[1.534,.528,.532,.002,1]
  ];
  function lathe(rows,nu,nv,paint) {
    patch(nu,nv,(u,v)=>{
      const [x,b,t,w,p]=sample(rows,u),phi=v*tau,h=signedPow(Math.cos(phi),p),side=signedPow(Math.sin(phi),p);
      const center=(b+t)*.5, y=center+h*(t-b)*.5,z=side*w;
      const [c,m]=paint(x,h,side,y,z);
      return {p:[x,y,z],out:[0,h,side],c,m};
    },true);
  }
  lathe(spine,70,28,(x,h,s,y,z)=>{
    const head=smoother(.66,1.02,x);
    if(x>=.95&&h<-.60)return [mixColor(red,lip,.33+smoother(-1,-.60,h)*.5),4];
    const goldenBack=.10+.08*Math.sin(x*3.4)+.14*Math.max(0,h);
    return [mixColor(green,cheek,clamp01(head*.32+goldenBack)),0];
  });
  const lower=[
    [.70,.067,.131,.086,1],[.77,.028,.208,.213,.87],[.89,.024,.231,.253,.75],
    [.99,.042,.195,.239,.73],[1.11,.073,.162,.204,.71],
    [1.23,.10,.170,.172,.73],[1.34,.124,.199,.145,.74],
    [1.405,.15,.248,.118,.72],[1.443,.185,.273,.082,.86],[1.47,.218,.251,.025,.91],[1.473,.234,.24,.003,.98]
  ];
  joint=1;
  lathe(lower,36,24,(x,h)=>h>.49&&x>.84?[mixColor(red,tongue,.27+.36*smoother(1.20,.85,x)),4]:
                                  [mixColor(gold,warm,.63+.3*h),1]);

  // Smooth swept anatomy with a lateral and a vertical section axis.
  function ell(center,axes,radii,base,mat,nu=12,nv=16,texture=null) {
    patch(nu,nv,(u,v)=>{
      const phi=(u-.5)*(Math.PI-.0008),c=Math.cos(phi);
      const l=[Math.sin(phi),c*Math.cos(v*tau),c*Math.sin(v*tau)];
      let d=[0,0,0],out=[0,0,0];for(let k=0;k<3;k++){
        d=add(d,mul(axes[k],radii[k]*l[k])); out=add(out,mul(axes[k],l[k]/radii[k]));
      }
      return {p:add(center,d),out,c:texture?texture(l):base,m:mat};
    },true);
  }
  const XYZ=[[1,0,0],[0,1,0],[0,0,1]];
  function tube(rows,segments,rings,base,mat,texture=null){
    patch(segments,rings,(u,v)=>{
      const row=sample(rows,u),center=row.slice(0,3);
      const a=sample(rows,Math.max(0,u-.001)).slice(0,3),b=sample(rows,Math.min(1,u+.001)).slice(0,3);
      const tangent=unit(sub(b,a));
      const ref=Math.abs(tangent[1])>.92?[0,0,1]:[0,1,0];
      const side=unit(cross(tangent,ref)),up=unit(cross(side,tangent));
      const c=Math.cos(v*tau),s=Math.sin(v*tau);
      const out=add(mul(side,c),mul(up,s));
      const p=add(center,add(mul(side,row[3]*c),mul(up,row[4]*s)));
      return {p,out,c:texture?texture(u,c,s):base,m:mat};
    },true);
  }
  // The throat at the hinge gives the open mouth a dark interior. Its tongue
  // stays below the upper teeth from side and front three-quarter views.
  ell([.94,.222,0],XYZ,[.153,.092,.197],red,4);
  ell([1.12,.165,0],XYZ,[.216,.044,.138],tongue,4,12,20);
  for(const s of [-1,1]){
    const sym=r=>r.map(([x,y,z,w,h])=>[x,y,s*z,w,h]);
    // Plump cheek tapers into a narrow mouth corner rather than a long
    // straight seam. A partially recessed oral fold fills the back of the gape.
    joint=0;
    ell([.814,.307,s*.203],XYZ,[.164,.140,.079],cheek,2,13,18,
      l=>mixColor(cheek,warm,smoother(-.02,-.60,l[1])*.69));
    joint=1;
    tube(sym([[.935,.270,.169,.044,.053],[1.015,.252,.147,.060,.066],
      [1.105,.226,.107,.069,.064],[1.204,.206,.054,.044,.035],[1.277,.19,.026,.002,.002]]),
      14,10,red,4);
    // Curved dark corners give the cheek a stable smile line.
    joint=0;
    tube(sym([[.780,.308,.279,.003,.002],[.811,.328,.282,.009,.007],[.855,.331,.277,.008,.006],
              [.901,.313,.269,.007,.005],[.958,.287,.254,.003,.003]]),16,6,ink,5);
    // Teeth grow out of the lip so that the nearer lip occludes their roots.
    function fang(x,y,z,height,width,leans) {
      joint=height<0?3:4;
      tube(sym([[x,y,z,width*.82,width],[x+.002,y+height*.23,z,width,width*.82],
        [x+leans*.4,y+height*.66,z+.002,width*.56,width*.49],[x+leans,y+height,z+.002,.0015,.0015]]),
        7,9,tooth,3);
    }
    fang(1.028,.332,.184,-.069,.024,-.010);
    fang(1.18,.368,.135,-.079,.027,-.012);
    fang(1.344,.410,.140,-.066,.023,-.010);
    fang(1.466,.476,.128,-.081,.026,-.011);
    fang(1.267,.158,.137,.059,.023,.012);
    fang(1.413,.215,.083,.073,.022,.010);
    // Each eye is a raised brow and an inlaid curved drawing on its outward
    // face. Iris, pupil and glint live on that surface and rotate with it.
    const gaze=unit([.53,.59,s*.61]),forward=unit([.61,0,-s*.53]);
    let vertical=unit(cross(gaze,forward));if(vertical[1]<0)vertical=mul(vertical,-1);
    joint=2;
    const eyeAxes=[forward,vertical,gaze], eye=[.887,.514,s*.134];
    ell(eye,eyeAxes,[.163,.155,.112],green,2,16,22,
      l=>mixColor(green,cheek,smoother(-.4,1,l[1])*.73));
    const origin=add(eye,mul(gaze,.059));
    const ex=.143,ey=.155,ed=.102;
    // The socket facing the nape is green skin. Only the narrow lid where
    // the sclera emerges carries an ink line.
    ell(origin,eyeAxes,[ex+.009,ey+.009,ed],ink,5,20,32,
      l=>mixColor(mixColor(green,cheek,.30+.18*l[1]),ink,smoother(.42,.67,l[2])));
    ell(add(origin,mul(gaze,.007)),eyeAxes,[ex,ey,ed],color(0xffedbf),3,18,24);
    function eyeMark(cx,cy,rx,ry,col,layer) {
      patch(4,24,(u,v)=>{
        const radius=.0001+.9999*u, x=cx+rx*radius*Math.cos(v*tau),y=cy+ry*radius*Math.sin(v*tau);
        const depth=ed*Math.sqrt(Math.max(.012,1-x*x/(ex*ex)-y*y/(ey*ey)))+.007+layer;
        const p=add(origin,add(mul(forward,x),add(mul(vertical,y),mul(gaze,depth))));
        return {p,out:gaze,c:col,m:3};
      },true);
    }
    eyeMark(.044,.021,.073,.088,color(0x754829),.003);
    eyeMark(.047,.025,.059,.072,color(0x281c13),.006);
    eyeMark(.028,.056,.020,.023,color(0xfffae1),.009);
    // The upper lash wraps around the visible globe and reads from above.
    patch(18,4,(u,v)=>{
      const a=.28+u*2.60,band=.83+.093*v*Math.sin(.20+u*2.76);
      const x=ex*Math.cos(a)*band,y=ey*Math.sin(a)*band;
      const lift=ed*Math.sqrt(1-band*band)+.009;
      return {p:add(origin,add(mul(forward,x),add(mul(vertical,y),mul(gaze,lift)))),
        out:gaze,c:ink,m:5};
    });
    // Nostrils sit on the raised snout pad and open toward the nose.
    joint=0;
    const noseNormal=unit([.48,.84,s*.42]),across=unit([.83,-.49,0]),along=unit(cross(noseNormal,across));
    ell([1.447,.565,s*.101],[across,along,noseNormal],[.044,.028,.014],color(0x697c20),2,9,14);
    ell(add([1.454,.568,s*.102],mul(noseNormal,.004)),[across,along,noseNormal],[.028,.017,.014],color(0x494d1c),5,8,12);
    // Four bent paddle limbs, webbed palms and three individually tapered toes.
    for(const front of [false,true]){
      joint=6+(front?0:2)+(s>0?0:1);
      const x=front?.455:-.37;
      const limb=sym(front?[
        [x+.018,.194,.165,.061,.076],[x+.043,.171,.248,.118,.106],
        [x-.015,.098,.323,.117,.095],[x-.112,.052,.358,.091,.071],
        [x-.122,.027,.415,.069,.047],[x-.100,.013,.507,.073,.035]
      ]:[
        [x+.035,.160,.154,.065,.073],[x+.046,.112,.223,.119,.098],
        [x+.041,.094,.300,.129,.100],[x+.009,.064,.365,.087,.070],
        [x-.118,.041,.360,.070,.047],[x-.208,.031,.411,.054,.035]
      ]);
      tube(limb,17,14,green,2,(u,c,h)=>mixColor(green,color(0x64832a),
        .17+.39*(1-h)*.5+.28*smoother(.12,.34,u)*(1-smoother(.45,.67,u))*smoother(.25,.85,h)));
      const px=x+(front?-.110:-.225),pz=front?.51:.417;
      tube(sym([[px+.02,.03,pz-.048,.048,.026],[px,.026,pz,.079,.034],
                [px-.014,.022,pz+.039,.081,.030],[px-.023,.02,pz+.055,.038,.018]]),
        10,12,green,2);
      for(let i=0;i<3;i++){
        const shift=(i-1)*(front?.052:.046);
        const sweep=front?.032:-.079,length=front?.13:.084;
        tube(sym([[px-.018+shift,.023,pz+.020,.034,.021],[px-.016+shift*1.22+sweep*.20,.027,pz+.060,.029,.018],
          [px-.022+shift*1.54+sweep*.78,.021,pz+length*.92+.016*(i===1),.020,.014],
          [px-.024+shift*1.72+sweep,.020,pz+length+.017*(i===1),.004,.005]]),7,8,cheek,2);
      }
    }
  }
  // Dorsal shields are individual keeled triangular scales, broad at the
  // root, with a shorter forward edge and a long sloping rear face.
  joint=5;
  const shieldX=[-1.45,-1.31,-1.15,-1.02,-.84,-.65,-.48,-.27,-.08,.13,.34,.52,.65];
  for(let i=0;i<shieldX.length;i++) {
    const x=shieldX[i];
    const k=spine.findIndex(p=>p[0]>=x),q=spine[k-1],r=spine[k];
    const f=(x-q[0])/(r[0]-q[0]),top=q[2]+f*(r[2]-q[2]),width=q[3]+f*(r[3]-q[3]);
    const scale=.37+.63*smoother(-1.48,-.38,x);
    for(const sign of i>=5&&i<=10&&i%2===0?[0,-1,1]:[0]){
      const z=sign*width*.52+.014*Math.sin(1.81*i);
      const root=top-(sign?width*.16:.014);
      const length=(.124+.012*Math.sin(i*3.1))*scale*(sign?.65:1);
      const height=(.094+.027*Math.sin(i*2.4))*scale*(sign?.35:1);
      lathe([
        [x-length,root-.031,root+.001,.002,1],[x-length*.63,root-.034,root+height*.35,.033*scale,.72],
        [x+length*.05,root-.037,root+height,.048*scale,.67],
        [x+length*.41,root-.029,root+height*.67,.032*scale,.7],
        [x+length*.71,root-.027,root+.003,.003,1]
      ],8,10,(_,h)=>[mixColor(color(0x365222),color(0x899a35),smoother(.39,.98,h)),2]);
      const first=vertices.length/10-(8+1)*(10+1);
      for(let j=first;j<vertices.length/10;j++)vertices[j*10+2]+=z;
    }
  }
  return {vertices,indices,joints};
}
