/* World coordinates stay fixed as one or two cameras track the players. */
(() => {
  let viewWidth = 1000;
  const worldWidth = 2800;
  const bound = (x,w) => Math.max(0, Math.min(worldWidth-w,x));
  let origin = 0, split = false, following = false, halves = [0,0];
  const camera = {
    worldWidth,
    setWidth(width){
      viewWidth=width;origin=bound(origin,width);
      halves=halves.map(x=>bound(x,width/2));
    },
    reset() { origin=0; split=false; following=false; halves=[0,0]; },
    update(players, bindings, dt) {
      const two=bindings.every(Boolean);
      const gap=Math.abs(players[0].x-players[1].x);
      const separate=two && gap>viewWidth*(split ? .61 : .82);
      const focus=two ? (players[0].x+players[1].x)/2 : players[bindings[1]?1:0].x;
      const approach=1-Math.exp(-7*dt);
      // Keep the original clearing framed until departure, then follow the flight.
      // Hysteresis prevents bobbing between the two frames near the same flower.
      if(focus>835)following=true;
      if(focus<635)following=false;
      const target=following || viewWidth<990 ? bound(focus-viewWidth*.5,viewWidth) : 0;
      const shared=two ? bound(Math.max(Math.max(...players.map(p=>p.x))-viewWidth+55,
        Math.min(target,Math.min(...players.map(p=>p.x))-55)),viewWidth) : target;
      origin+=(shared-origin)*approach;
      if(separate && !split) halves=players.map(p=>bound(p.x-viewWidth/4,viewWidth/2));
      split=separate;
      if(split) players.forEach((p,i)=>{halves[i]+=(bound(p.x-viewWidth/4,viewWidth/2)-halves[i])*approach;});
    },
    views() {
      if(!split)return [{left:0, origin, width:viewWidth, seat:null}];
      return halves.map((x,i)=>({left:viewWidth*i/2, origin:x, width:viewWidth/2, seat:i}));
    },
    at(x,seat) {
      const pane=this.views().find(v=>x>=v.left && x<=v.left+v.width && (v.seat===null || v.seat===seat));
      return pane ? pane.origin + x-pane.left : null;
    }
  };
  window.GardenCamera=camera;
})();
