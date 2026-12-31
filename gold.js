import { makeMesh } from './mesh.js';

// The feet of the lobes touch y=-1. Keep the apple separate from the
// permanent offerings so moving it never changes the baked shadows.
export function goldenApple(gl,pipeline,buffer) {
  const program=pipeline(vertex,fragment);
  const g=makeMesh(27000);
  g.patch([-1.28,-.989,-1.28],[-1.28,-.989,1.28],[1.28,-.989,1.28],[1.28,-.989,-1.28],'#1e0c21',1);
  g.ell(0,0,0,.966,1.274,.966,'#ffc128',6,20,12,true);
  const joint=[-.046,1.174,.03],tip=[-.208,1.517,.056];
  g.beam([0,.82,0],joint,.084,'#733612');
  g.beam(joint,tip,.073,'#904622');
  g.cyl(...tip,.075,.073,.021,'#ffc268',0,7);
  // A folded leaf with a fine gold midrib. The darker half faces down.
  function leaf(t,side=0) {
    const arch=Math.sin(Math.PI*t), width=.285*arch*side;
    return [-.08+1.035*t,1.22+.255*t+.126*arch+.68*width-.28*Math.abs(width),.038-.12*t-.81*width];
  }
  for(let i=0;i<6;i++) {
    const u=i/6,v=(i+1)/6;
    for(const s of [-1,1]) {
      const a=leaf(u),b=leaf(v),c=leaf(v,s),d=leaf(u,s);
      if(i) g.tri(a,b,d,s<0?'#438248':'#b5da47');
      if(i<5) g.tri(b,c,d,s<0?'#639f35':'#deec65');
    }
    if(i>0 && i<5) for(const s of [-1,1]) {
      g.beam(leaf(u),leaf((i+1.18)/6,s*.89),.006,'#d8e65e',0,3);
    }
    g.beam(leaf(u),leaf(v),.012,'#fff399',0,3);
  }
  const end=g.positions.length/12;
  // Each patch is a camera-facing glint, with an offset and size in radii.
  function star(x,y,size,kind=2) {
    const p=[x,y,size];
    // The vertex shader expands each corner from UVs.
    g.patch(p,p,p,p,'#fff7b9',kind);
  }
  star(-1.12,.83,.37); star(1.18,.42,.265); star(-.72,1.43,.16);
  const idle=g.positions.length/12;
  for(let i=0;i<7;i++) {
    const a=i*2.4;
    star(1.48*Math.cos(a),1.45*Math.sin(a),.21+.066*(i%3),3);
  }
  const vao=buffer(g.positions,[3,3,4,2]), count=g.positions.length/12;
  return (camera,basis,fov,time,{x,y,z,r,age},sparks=false)=>{
    // Reject off-screen fruit, with room for the rising sparks on pickup.
    const dx=x-camera.x,dy=y-camera.y,dz=z-camera.z;
    if(sparks && age<0 && dx*dx+dz*dz>3.35**2) return;
    const depth=basis[2]*dx+basis[5]*dy+basis[8]*dz;
    const margin=r*(age<0?2:6);
    if(depth < -margin ||
       Math.abs(dx*basis[0]+dz*basis[6])>depth*fov[0]+margin*(1+fov[0]) ||
       Math.abs(dx*basis[1]+dy*basis[4]+dz*basis[7])>depth*fov[1]+margin*(1+fov[1])) return;
    program(camera,basis,fov,time,0);
    gl.uniform1f(program.lotAge,age);
    gl.bindVertexArray(vao);
    gl.vertexAttrib4f(4,x,y,z,r);
    if(sparks) {
      gl.drawArrays(gl.TRIANGLES,end,(age<0?idle:count)-end);
    } else {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES,0,6);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.drawArrays(gl.TRIANGLES,6,end-6);
    }
  };
}

const vertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
layout(location=3) in vec2 uv;
layout(location=4) in vec4 apple;
uniform float lotAge;
out vec3 point, n, tint;
out float height;
out vec2 st;
flat out float light;
flat out int kind;
void main() {
  kind=int(color.a);
  st=uv*2.-1.;
  n=normal;
  tint=color.rgb;
  height=pos.y;
  vec3 p=pos;
  float lift=smoothstep(.0,.44,lotAge);
  light=1.-lift;
  if(kind==2 || kind==3) {
    float t=clamp(lotAge/.95,0.,1.);
    float drift=1.-(1.-t)*(1.-t);
    float shimmer=.89+.11*sin(1.73*clock+pos.x*4.);
    vec2 offset=pos.xy*(1.+.65*drift);
    offset.y+=2.78*drift;
    float size=pos.z*shimmer;
    if(lotAge>=0.) {
      size*=1.-smoothstep(.5,1.,t);
      light=1.-smoothstep(.33,1.,t);
      if(kind==3) light*=smoothstep(0.,.17,t);
    } else light=shimmer*(1.-smoothstep(2.45,3.35,length(apple.xz-eye.xz)));
    p=vec3(offset+st*size,0.)*view;
  } else if(kind!=1) {
    p*=light;
    p.y+=lift*1.64;
  }
  point=apple.xyz+apple.w*p;
  gl_Position=project(point);
}`;

const fragment=`
in vec3 point, n, tint;
in float height;
in vec2 st;
flat in float light;
flat in int kind;
out vec4 frag;
void main() {
  if(kind==1) {
    float d=dot(st,st);
    frag=vec4(tint,light*(.42*(1.-smoothstep(.09,.99,d))+.48*(1.-smoothstep(.02,.36,d))));
    return;
  }
  if(kind==2 || kind==3) {
    vec2 p=abs(st)*vec2(1.34,1.);
    float k=p.x+p.y+7.*p.x*p.y;
    float edge=clamp(fwidth(k)*.51,.04,.83);
    float star=1.-smoothstep(.78-edge,.78+edge,k);
    float halo=max(0.,1.-length(st));
    frag=vec4(tint*star+vec3(1.,.49,.043)*halo*halo,.94*light);
    return;
  }
  vec3 v=normalize(eye-point), N=normalize(n);
  if(kind==6) {
    // Soft facets catch a pale sky, a dark band at the horizon and
    // warm reflected light from the snow below the fruit.
    vec3 facet=normalize(cross(dFdx(point),dFdy(point)));
    N=normalize(mix(N,facet,.14));
    vec3 r=reflect(-v,N);
    float h=r.y+.18*r.x+.12*r.x*r.z;
    float edge=1.-clamp(dot(v,N),0.,1.);
    vec3 gold=mix(vec3(.723,.31,.035),vec3(1.,.727,.086),smoothstep(-.17,.19,h));
    gold+=vec3(.317,.42,.072)*(1.-smoothstep(-.83,-.19,h));
    float lantern=max(0.,dot(r,vec3(.613,-.757,.218)));
    gold+=vec3(.24,.27,.24)*pow(lantern,13.);
    gold+=vec3(.03,.16,.231)*smoothstep(.29,.98,h);
    float key=max(0.,dot(r,vec3(-.599,.754,.269)));
    float fill=max(0.,dot(r,vec3(.88,.47,-.067)));
    gold+=vec3(.26,.31,.56)*(pow(key,17.)+.63*pow(fill,31.));
    gold+=vec3(1.,.88,.51)*smoothstep(.969,.997,key);
    gold+=vec3(.54,.47,.36)*edge*edge;
    gold*=mix(vec3(.61,.38,.27),vec3(1.),smoothstep(-1.,-.36,height));
    frag=vec4(gold,1.);
  } else {
    frag=vec4(tint*(.72+.34*abs(dot(N,vec3(-.46,.83,.31)))),1.);
  }
}`;
