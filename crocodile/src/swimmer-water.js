/* A deposited crest widens and fades in the coordinates it had at birth.
   The slight counter-curve and irregular width keep each stroke legible at
   the lagoon camera's actual scale. */
function swimmerWaterMarks(ink, pose, t) {
  // Immediate water contact stays just outside the submerged flank. Each
  // slender crease follows the same spine hinges as the illustrated body.
  const a = pose.a;
  for (const side of [-1,1]) {
    if(a.ground>=1)break;
    for (const [start,end,shade,width,alpha] of [
      [-1.28,-.76,FOAM.blue,.020,.65],
      [-.67,.05,FOAM.mint,.022,.83],
      [.13,.57,FOAM.blue,.018,.78]
    ]) {
      ink.stroke(14,width,shade,alpha*(1-a.ground),k => {
        const x = start + (end-start)*k;
        const halfWidth = .081 + .244*smooth(-1.38,.16,x) - .070*smooth(.28,.62,x);
        const z = side*(halfWidth + .045 + .016*Math.sin(k*Math.PI));
        const [wx,wz]=swimmerPoint(a,x,z,a.tailLag,a.headLead,a.swim);
        return [wx,.018,wz,taper(k)*(.77+.23*Math.sin(k*5.2+side)),1];
      });
    }
  }
  for (const mark of pose.ripples) {
    const age = Math.max(0, t - mark.born);
    const life = Math.min(1,age / RIPPLE_LIFE);
    const alpha = Math.min(1,age * 8) * (1 - life) * mark.strength;
    if (alpha < .015) continue;
    const co = Math.cos(mark.yaw), si = Math.sin(mark.yaw);
    const length = .19 + .31 * life;
    const pigment = mark.id % 3 === 0 ? FOAM.milk : FOAM.mint;
    ink.stroke(12,.021 - .004 * life,pigment,alpha,k => {
      const l = length * (2*k - 1) - .088 * age;
      const r = mark.side * (.035 + .15 * age + (.060 + .085 * life) * Math.sin(Math.PI*k));
      return [mark.x + mark.flow.x*age + co*l - si*r,.027,mark.z + mark.flow.z*age + si*l + co*r,
        taper(k) * (.84 + .15*Math.sin(k*9 + mark.id)),1];
    });
  }
}
