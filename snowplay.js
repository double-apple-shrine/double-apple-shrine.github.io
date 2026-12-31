// Metres along the snowman's right, up and forward axes.
export const snowmanAt=(u,y,v)=>[-4.446+.8*u+.6*v,y,11.91+.8*v-.6*u];
const [x,,z]=snowmanAt(0,0,0);
const size=.93;
const poses=[
  [1.29,.24,-.29],
  [.91,.29,-.86],
  [.50,.43,-.26],
  [.34,.349,Math.atan2(.6,.8)]
];
export const snowKittens=poses.map(([u,v,yaw],stage)=>{
  // The last pose only draws the head, nestled above the folded scarf.
  const peek=stage===poses.length-1;
  const [x,,z]=snowmanAt(u,0,v);
  const perch=peek?.827-size*.46:-.028;
  const dx=Math.sin(yaw)*.096*size,dz=Math.cos(yaw)*.096*size;
  const cx=peek?x-dx:x,cz=peek?z-dz:z;
  return {x:cx,z:cz,yaw,size,perch,peek,face:[cx+dx,cz+dz]};
});

// Test the complete silhouette, including the apple, sticks, shadow and
// new tracks. A single separating plane must hide all the affected parts.
function hidden(camera,m,u,stage) {
  function outside(a,b,c) {
    const plane=(x,y,z)=>a*(x-camera.x)+b*(y-camera.y)+c*(z-camera.z);
    const right=Math.abs(.8*a-.6*c),front=Math.abs(.6*a+.8*c);
    if(plane(x,.77,z)+right*.72+front*.62+Math.abs(b)*.83>=0) return false;
    for(let i=stage;i<=stage+1;i++) {
      const cat=snowKittens[i];
      if(!cat.peek && plane(cat.x,.31,cat.z)+.39*Math.hypot(a,c)+.37*Math.abs(b)>=0) return false;
    }
    return true;
  }
  for(const side of [-1,1]) {
    if(outside(m[2]*u+side*m[0],m[5]*u,m[8]*u+side*m[6])) return true;
  }
  return outside(m[2],m[5],m[8]);
}

export function snowplay() {
  let seen=null,stage=0;
  return (camera,m,[u,v],turned)=>{
    if(stage===poses.length-1) return stage;
    const dx=x-camera.x,dy=.83-camera.y,dz=z-camera.z;
    if(dx*dx+dz*dz>36) seen=null;
    else {
      const depth=m[2]*dx+m[5]*dy+m[8]*dz;
      const centered=Math.abs(m[0]*dx+m[6]*dz)<depth*Math.min(.64,u*.88) &&
        Math.abs(m[1]*dx+m[4]*dy+m[7]*dz)<depth*v*.88;
      if(centered) seen=camera.yaw;
      else if(seen!==null && turned && Math.cos(camera.yaw-seen)<.95 && hidden(camera,m,u,stage)) {
        seen=null;
        stage++;
      }
    }
    return stage;
  };
}

// A single immutable mesh. Each new stop reveals a longer prefix.
export function snowProps(g) {
  const counts=[0];
  function print(u,v) {
    function pad(x,z,w,h) {
      const ring=Array.from({length:8},(_,i)=>{
        const a=i*Math.PI/4;
        return snowmanAt(u+x+w*Math.cos(a),-.025,v+z+h*Math.sin(a));
      });
      for(let i=1;i<7;i++)g.tri(ring[0],ring[i],ring[i+1],'#677aad',16);
    }
    pad(.027,0,.043,.049);
    for(const side of [-1,1]) {
      pad(-.045,.024*side,.025,.016);
      pad(-.013,.063*side,.021,.016);
    }
  }
  for(const [u,v] of poses.slice(0,3)) {
    print(u,v+.082);
    print(u-.164,v-.053);
    counts.push(g.positions.length/12);
  }
  // Loop one end of the snowman's red-and-gold scarf into a sling.
  const red='#ee2636',gold='#ffcb61';
  function ring(u,v,y,w,d) {
    return Array.from({length:20},(_,i)=>{
      const t=i*Math.PI/10;
      return snowmanAt(u+w*Math.sin(t),y-.019*Math.cos(t),v+d*Math.cos(t));
    });
  }
  const fold=[ring(.17,.21,.43,.024,.026),ring(.24,.28,.484,.154,.118),
    ring(.301,.316,.59,.213,.162),ring(.312,.328,.644,.221,.166),
    ring(.312,.328,.663,.221,.168),ring(.316,.329,.71,.219,.169),
    ring(.316,.329,.728,.193,.153),ring(.316,.329,.687,.149,.13)];
  g.loft(fold.slice(0,4),red,17);
  g.loft(fold.slice(3,5),gold,17);
  g.loft(fold.slice(4),'#fe3a3c',17);
  g.ell(...snowmanAt(.312,.672,.328),.169,.052,.145,'#6b1826',17,12,5);
  for(const s of [-1,1]) {
    const u=.324+.088*s;
    g.ell(...snowmanAt(u,.704,.478),.063,.041,.054,'#fff0dc',17,10,6);
    for(const j of [-1,0,1])
      g.ell(...snowmanAt(u+j*.029,.693,.51),.023,.026,.028,'#fff8ed',17,8,4);
  }
  counts[3]=g.positions.length/12;
  return {data:g.positions,counts};
}
