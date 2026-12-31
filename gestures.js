import { host, standTop, standWidth, standBottom } from './priest.js';
import { visitors as guests, feet, frame, drawVisitor } from './visitors.js';

// Each mouth position is measured on the uploaded atlas or priest portrait.
const lips=[[114,94],[383,125],[627,95],[910,104],[329,242]];
const actors=[...guests,host];
export function shrineVisitors(gl,pipeline,buffer,texture,ready,current=()=>true) {
  let started=false, bind, vao, count=0;
  async function load() {
    const images=await Promise.all(guests.map(async spec=>{
      const img=new Image();
      img.src=frame(spec).src;
      try { await img.decode(); return img; } catch { return null; }
    }));
    if(gl.isContextLost() || !current() || !images.some(Boolean)) return;
    // Keep the original eyes in all poses. The atlas only needs the four portraits.
    const atlas=document.createElement('canvas');
    atlas.width=1024; atlas.height=640;
    const ctx=atlas.getContext('2d');
    if(!ctx) return;
    // Sample the original silhouettes once. Keep the translucent edges.
    ctx.imageSmoothingQuality='high';
    const vertices=[],breath=[];
    function add(i,top,width,height,crop=1) {
      const {x,z}=actors[i];
      const [mx,my]=lips[i];
      const u=i===4 ? mx/640 : (mx-i*256-4)/248;
      const v=i===4 ? my/960 : (my-4)/632;
      for(const [a,b] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]]) {
        vertices.push(x,top,z,width,height,i,u,v,a,b*crop,0);
        breath.push(x,top,z,width,height,i,u,v,a,b,1);
      }
    }
    add(4,standTop,standWidth,standWidth*1.5,(standTop-standBottom)/(standWidth*1.5));
    guests.forEach((g,i)=>{
      if(!images[i]) return;
      const {span}=frame(g);
      drawVisitor(ctx,images[i],g,i*256+4,4,248,632);
      add(i,feet+g.h,span,g.h);
    });
    bind=pipeline(visitorVertex,visitorFragment);
    vao=buffer(new Float32Array(vertices.concat(breath)),[4,4,3]);
    texture(4,0,atlas);
    atlas.width=atlas.height=1;
    count=vertices.length/11;
    ready();
  }
  function nearby(eye,basis,fov,reduce) {
    const visible=actors.some(({x,z})=>{
      const dx=x-eye.x,dz=z-eye.z;
      if(dx*dx+dz*dz>(started ? 6.1**2 : 132)) return false;
      const depth=dx*basis[2]+(.9-eye.y)*basis[5]+dz*basis[8];
      return depth>-.9 && Math.abs(dx*basis[0]+dz*basis[6])<=depth*fov[0]+1.6;
    });
    if(visible && !started) {
      started=true;
      load().catch(()=>{}); // Optional scenery must not interrupt a visit.
    }
    return !!count && !reduce && visible;
  }
  function draw(eye,basis,fov,time) {
    if(!count) return false; // Use the original priest while the atlas loads.
    bind(eye,basis,fov,time,0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES,0,count);
    if(time>=0) {
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES,count,count);
      gl.depthMask(true);
    }
    return true;
  }
  return {nearby,draw};
}

// One batch for the figures and a second, depth-read-only batch for breath.
const visitorVertex=`
layout(location=0) in vec4 person; // x, top, z, span
layout(location=1) in vec4 pose;   // texture height in metres, index, mouth x/y
layout(location=2) in vec3 corner;
uniform vec4 stand;
out vec2 st;
flat out vec3 gesture;
flat out vec3 mist;
void main(){
  float id=pose.y;
  vec2 delta=eye.xz-person.xz;
  float distanceXZ=length(delta);
  vec2 toward=delta/max(.001,distanceXZ);
  float awake=clock<0. ? 0. : 1.-smoothstep(4.9,6.1,distanceXZ);
  float interest=1.-smoothstep(1.65,4.6,distanceXZ);
  float side=id==3. ? 1. : -1.;
  // A few degrees off square at a distance. Turn to meet the player's
  // eyes as they come close. Keep the centre of the shoes stationary.
  float angle=side*.255*(1.-interest);
  vec2 axis=id==4. ? stand.zw : person.w*(vec2(toward.y,-toward.x)*cos(angle)+toward*sin(angle));
  float t=clock+id*1.791;
  float cycle=mod(t,3.77+id*.16);
  float inhale=cos(cycle*6.28318/(3.77+id*.16));
  gesture=vec3(id,awake*(.76*sin(t*1.63)+.24*sin(t*2.79)),awake*inhale);
  mist=vec3(0.);
  st=corner.xy;
  vec3 p=person.xyz;
  if(corner.z>0.){
    if(awake==0. || cycle>1.85){gl_Position=vec4(2.,2.,2.,1.);return;}
    float age=cycle/1.85;
    float drift=(.015+.305*age-.047*age*age)*side;
    p.xz+=axis*(pose.z-.5)+toward*(.035+.11*age);
    p.y-=pose.w*pose.x;
    p.y+=-.045*age+.20*age*age;
    vec2 quad=(st-.5)*(.099+.38*age);
    p.xz+=vec2(toward.y,-toward.x)*(drift+quad.x);
    p.y-=.72*quad.y;
    mist=vec3(side,age,awake*.49*smoothstep(.0,.16,age)*(1.-smoothstep(.22,1.,age)));
  } else {
    p.xz+=axis*(st.x-.5);
    p.y-=st.y*pose.x;
  }
  gl_Position=project(p);
}`;

const visitorFragment=`
in vec2 st;
flat in vec3 gesture;
flat in vec3 mist;
uniform sampler2D guests;
uniform sampler2D priest;
out vec4 frag;
float cloud(vec2 p,float width) {
  return 1.-smoothstep(.05,width,length(p));
}
void main(){
  if(mist.x!=0.){
    vec2 q=st-.5;
    q.x*=mist.x;
    // Two loose curls separate from the warmer centre and dissolve.
    float a=cloud(q-vec2(.06,-.01),.42);
    a=max(a,.82*cloud(q-vec2(.12,-.12-.086*mist.y),.27));
    a=max(a,.80*cloud(q+vec2(.20,.09-.12*mist.y),.26));
    a=max(a,.59*cloud(q+vec2(.29,.01-.23*mist.y),.19));
    a*=mist.z;
    frag=vec4(vec3(.89,.958,1.)*a,a);
    return;
  }
  int i=int(gesture.x);
  bool host=i==4;
  vec2 uv=st;
  float upper=1.-smoothstep(.23,.61,st.y);
  // A rigid shift over the face, falling away to zero before the feet.
  // Flutter only the loose edges of the sleeves and trailing hair.
  float edge=smoothstep(.18,.40,abs(st.x-.5))*smoothstep(.16,.34,st.y);
  uv.x-=gesture.y*upper*(.003+.012*edge);
  uv.y-=gesture.z*upper*(host ? .0019 : .0026);
  vec2 px=host ? uv*vec2(640,960) : vec2(4.+256.*gesture.x,4.)+uv*vec2(248,632);
  vec4 face=host ? texture(priest,uv,-.62) : texture(guests,px/vec2(1024,640),-.48);
  if(face.a<.04) discard;
  if(host) {
    vec3 paint=gl_FrontFacing ? (face.rgb-.42*face.a)*vec3(1.085,1.074,1.068)+.416*face.a : vec3(.15,.085,.16)*face.a;
    frag=vec4(paint*(1.-.24*smoothstep(.37,.53,st.y)),face.a);
  } else {
    vec3 bounce=mix(vec3(1.055,1.009,.971),vec3(.91,.945,1.068),smoothstep(.40,.97,st.y));
    frag=vec4(face.rgb*bounce,face.a);
  }
}`;
