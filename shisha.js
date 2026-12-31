// A lacquered stand opposite the kitten. The centre aisle stays open.
const x=5.57, z=-2.814, base=.397;
const brass='#efb24f', dark='#26162a', trim='#ac6136', lacquer='#481722';
const point=(u,h,v=0)=>[x+u,base+h,z+v];
const head=1.065;
export function placeShisha(g,block) {
  const {box,beam,cyl,ell}=g;
  block(x,z,.686,.568);
  g.shadow(x,z,.79,.72,.85);
  const plate=(h,w,d,t,c,m=1)=>box(x,h,z,w,t,d,c,m);
  plate(.176,.59,.47,.353,dark);
  plate(.06,.644,.502,.055,lacquer);
  plate(.086,.629,.499,.011,brass,3);
  for(const s of [-1,1]){
    box(x+s*.273,.215,z,.042,.254,.493,lacquer,15);
    box(x+s*.274,.213,z+.246,.009,.221,.006,brass,3);
  }
  plate(.327,.634,.504,.041,lacquer);
  plate(.351,.672,.545,.012,brass,3);
  plate(.372,.686,.55,.034,lacquer);
  plate(.393,.642,.512,.008,dark);
  // A narrow foot and a faceted, water-filled green carafe. Longitude
  // closes at the back so the gold crest stays centred on the front.
  const band=(h,r,t,c=brass,m=3,n=12)=>cyl(x,base+h,z,r,r,t,c,m,n);
  band(.016,.182,.032,trim,3,20);
  band(.032,.186,.012,brass,3,20);
  const profile=[[.036,.169],[.067,.196],[.105,.198],[.171,.176],[.234,.139],
    [.271,.102],[.30,.075],[.345,.065]];
  const ring=(i,u)=>{
    const [h,r]=profile[i],a=(u-.5)*2*Math.PI;
    return point(r*Math.sin(a),h,r*Math.cos(a));
  };
  for(let i=1;i<profile.length;i++) for(let j=0;j<24;j++){
    const a=j/24,b=(j+1)/24;
    g.patch(ring(i-1,a),ring(i-1,b),ring(i,b),ring(i,a),'#0dbf9c',21,
      a,profile[i-1][0],b,profile[i][0]);
  }
  // Turned brass stem and ruby enamel. Loft only the visible shell.
  function turn(rows,c,m=3,n=12) {
    g.loft(rows.map(([h,r])=>Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n;
      return point(Math.sin(a)*r,h,Math.cos(a)*r);
    })),c,m);
  }
  turn([[.31,.074],[.322,.098],[.341,.098],[.353,.073],[.412,.073],[.445,.048],
    [.454,.063],[.469,.068],[.484,.049],[.515,.034],[.627,.027],[.659,.048],
    [.681,.047],[.716,.027],[.799,.027],[.829,.056],[.851,.064]],brass);
  band(.377,.075,.039,dark,1);
  band(.503,.052,.019,trim);
  band(.57,.041,.092,lacquer);
  ell(x,base+.676,z,.068,.055,.068,'#bc102d',6,12,7);
  band(.527,.046,.015);
  band(.61,.044,.012);
  band(.624,.049,.016);
  band(.727,.047,.013);
  // Wide dish, ceramic bowl and three embers.
  turn([[.835,.043],[.846,.13],[.867,.195],[.882,.20],[.892,.196],
    [.891,.183],[.871,.125],[.868,.015]],brass,3,20);
  band(.865,.106,.021,dark,1);
  turn([[.87,.054],[.894,.065],[.923,.049],[.949,.082],[.987,.094],[1.017,.089]],'#a22926',6);
  band(.984,.098,.014,brass,3,16);
  band(1.018,.098,.022,dark,3,14);
  for(let i=0;i<3;i++) {
    const a=.3+i*2*Math.PI/3;
    const u=x+.047*Math.sin(a),v=z+.047*Math.cos(a);
    box(u,base+1.034,v,.06,.014,.055,'#ff712e',4,a);
    box(u,base+1.053,v,.058,.028,.054,'#46232b',1,a);
    box(u,base+1.068,v,.036,.003,.029,'#ed7944',4,a);
    box(u,base+1.054,v+.027,.009,.016,.009,'#e5672b',4,a);
  }
  // A soft hose in a continuous loop, with the mouthpiece resting in a fork.
  // Transport the cross section along the curve to avoid gaps at the bends.
  const path=[];
  function arc(p,q,r,s,n) {
    for(let i=path.length?1:0;i<=n;i++) {
      const t=i/n,h=1-t;
      path.push(point(...p.map((a,k)=>h**3*a+3*h*h*t*q[k]+3*h*t*t*r[k]+t**3*s[k])));
    }
  }
  arc([.105,.424,.008],[.349,.546,.066],[.42,.259,.18],[.264,.104,.219],12);
  arc([.264,.104,.219],[.108,-.024,.277],[-.26,-.006,.224],[-.284,.181,.121],12);
  arc([-.284,.181,.121],[-.29,.258,.05],[-.276,.334,.027],[-.266,.38,.013],6);
  const unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);};
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  let side=[0,0,1];
  g.loft(path.map((p,i)=>{
    const before=path[Math.max(0,i-1)],after=path[Math.min(i+1,path.length-1)];
    const dir=unit(after.map((a,k)=>a-before[k]));
    const up=unit(cross(side,dir));
    side=cross(dir,up);
    return Array.from({length:7},(_,j)=>{
      const a=j*Math.PI*2/7;
      return p.map((v,k)=>v+.023*(side[k]*Math.cos(a)+up[k]*Math.sin(a)));
    });
  }),'#ae1d37',6);
  beam(point(.044,.378),point(.143,.444,.019),.034,brass,3);
  beam(point(.116,.426,.012),point(.145,.445,.017),.041,trim,3);
  const wand=h=>point(-.266+.142*(h-.38),h,.013-.25*(h-.38));
  beam(wand(.363),wand(.729),.026,brass,3);
  beam(wand(.441),wand(.656),.031,'#182033',3);
  for(const h of [.397,.438,.619,.66])beam(wand(h),wand(h+.016),.036,brass,3);
  beam(wand(.723),wand(.784),.016,'#ffe5b6',14);
  beam(point(-.033,.598),wand(.593),.01,brass,3);
  ell(...point(-.084,.387,.01),.033,.038,.033,brass,3,7,4);
}

// A single depth-tested plume. Its centre line drifts in world space;
// the soft, uneven wisps on each side spread as the smoke rises.
export function smoke(gl,pipeline) {
  const vertex=`
  out vec2 uv;
  out float fade;
  void main(){
    vec3 origin=vec3(${x},${base+head},${z});
    float s=float(gl_VertexID%2)*2.-1.;
    float h=float(gl_VertexID/2)/24.;
    float t=clock*1.24+.51;
    vec3 centre=origin+vec3(h*(.098*sin(7.8*h-t)+.035*sin(17.*h-t*2.2)-.14),
                            .867*h,h*.082*sin(6.4*h-t*.89));
    vec3 side=vec3(1.,0.,0.)*view;
    gl_Position=project(centre+side*s*(.071+.174*h));
    uv=vec2(s,h);
    fade=1.-smoothstep(5.,8.,distance(eye,origin));
  }`;
  const fragment=`
  in vec2 uv;
  in float fade;
  out vec4 frag;
  void main(){
    float h=uv.y, a=11.*h-clock*1.72;
    float u=uv.x+.082*sin(2.67*a+h);
    float v=u-.28*sin(a);
    float w=u+.42*sin(a*.86+.9);
    float body=.26*exp(-4.5*u*u)+.44*exp(-29.*v*v)+.31*exp(-42.*w*w);
    body*=smoothstep(-.027,.09,h)*(1.-smoothstep(.24,1.,h));
    body*=.87+.13*sin(a*1.52+uv.x*4.);
    frag=vec4(mix(vec3(1.,.81,.65),vec3(.806,.886,1.),smoothstep(.0,.43,h)),body*fade);
  }`;
  let bind;
  try { bind=pipeline(vertex,fragment); }
  catch { return null; } // An optional wisp must never disable the 3D visit.
  return (camera,basis,lens,time)=>{
    const dx=x-camera.x,dz=z-camera.z,dy=base+head+.43-camera.y;
    if(dx*dx+dz*dz>64) return;
    const depth=dx*basis[2]+dy*basis[5]+dz*basis[8];
    if(depth<-.55 || Math.abs(dx*basis[0]+dz*basis[6])>Math.max(depth,0)*lens[0]+.84) return;
    bind(camera,basis,lens,time,0);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,50);
  };
}
