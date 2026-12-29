// The grounds use the same four locations for rendering, collision and taps.
// Each rectangle is measured against its own transparent WebP, in source pixels.
export const viewingRail={x:-5.59,z:-3.25};
export const visitors=[
  {name:'naru', place:'basin', x:-5.3,z:4.03,h:1.84, ink:'#ffd089',
    poses:[['naru_smile',326,46,826,1409],['naru_excited',285,56,806,1437],['naru_serious',332,44,806,1427]]},
  {name:'ageha',place:'gate', x:1.10,z:3.92,h:1.57, ink:'#ffb6b9',
    poses:[['ageha_normal',405,279,1004,1673],['ageha_smile',400,276,979,1619],['ageha_surprise',400,276,971,1624]]},
  {name:'minto',place:'grove', x:-5.63,z:-2.42,h:1.67, ink:'#adecce',
    poses:[['minto_wink',291,41,813,1414],['minto_smile',296,43,836,1450],['minto_normal',305,40,841,1442]]},
  {name:'hajime',place:'eden', x:6.22,z:4.32,h:1.79, ink:'#b2d6ff',
    poses:[['hajime_serious',336,41,787,1400],['hajime_excited',298,33,812,1411],['hajime_smile',346,36,795,1406]]},
];
const guests=visitors;
const feet=-.038;
function dotPath(key){return 'assets/vs/dot/'+key+'.webp';}
const frame=(g,j=0)=>{
  const [key,l,t,r,b]=g.poses[j],width=r-l+16,height=b-t+16;
  return {src:dotPath(key),left:l-8,top:t-8,width,height,span:g.h*width/height};
};

const vertex=`
layout(location=0) in vec4 pos;
layout(location=1) in vec2 uv;
out vec2 st;
void main(){
  st=uv;
  // Face the visitor even when they circle around the monument.
  vec2 toward=normalize(eye.xz-pos.xz);
  gl_Position=project(pos.xyz+vec3(toward.y,0.,-toward.x)*pos.w);
}`;
const fragment=`
in vec2 st;
uniform sampler2D guests;
out vec4 frag;
void main(){
  vec4 face=texture(guests,st,-.48);
  if(face.a<.04) discard;
  // Warm lantern light on the faces, cool reflected snow at the shoes.
  vec3 bounce=mix(vec3(1.055,1.009,.971),vec3(.91,.945,1.068),smoothstep(.40,.97,st.y));
  frag=vec4(gl_FrontFacing ? face.rgb*bounce : vec3(.24,.13,.17)*face.a,face.a);
}`;

export function shrineVisitors(gl,pipeline,buffer,texture,ready,current=()=>true) {
  let started=false, bind, vao, count=0;
  async function load() {
    const images=await Promise.all(guests.map(async spec=>{
      const img=new Image();
      img.src=frame(spec).src;
      try { await img.decode(); return img; } catch { return null; }
    }));
    if(gl.isContextLost() || !current() || !images.some(Boolean)) return;
    // One mipmapped atlas, one draw, eight triangles in the existing depth pass.
    const atlas=document.createElement('canvas');
    atlas.width=1024; atlas.height=640;
    const ctx=atlas.getContext('2d');
    if(!ctx) return;
    // Sample the original silhouettes once. Keep the translucent edges.
    ctx.imageSmoothingQuality='high';
    const vertices=[];
    guests.forEach((g,i)=>{
      if(!images[i]) return;
      const {left,top,width,height,span}=frame(g);
      const {x,z,h}=g;
      ctx.drawImage(images[i],left,top,width,height,i*256+4,4,248,632);
      for(const [u,v] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]]) {
        const dx=(u-.5)*span;
        vertices.push(x,feet+(1-v)*h,z,dx,(i*256+4+248*u)/1024,(4+632*v)/640);
      }
    });
    bind=pipeline(vertex,fragment);
    vao=buffer(new Float32Array(vertices),[4,2]);
    texture(4,0,atlas);
    atlas.width=atlas.height=1;
    count=vertices.length/6;
    ready();
  }
  return (eye,basis,fov)=>{
    const visible=guests.some(({x,z})=>{
      const dx=x-eye.x,dz=z-eye.z;
      if(dx*dx+dz*dz>132) return false;
      const depth=dx*basis[2]+(.9-eye.y)*basis[5]+dz*basis[8];
      return depth>-.9 && Math.abs(dx*basis[0]+dz*basis[6])<=depth*fov[0]+1.6;
    });
    if(!visible) return;
    if(!started) {
      started=true;
      load().catch(()=>{}); // Optional scenery must not interrupt a visit.
    }
    if(!count) return;
    bind(eye,basis,fov,0,0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES,0,count);
  };
}

// Each greeting stands on its own. The matching pose uses the same index.
const chats=[
  {
    who:'なる', ink:'#ffd089',
    lines:[
      'クリームパン、焼けたぞ。\nでかいほう、やるよ。',
      '半分こな。……あっ、\nクリーム、全部そっちだ！',
      '口んとこ、クリームついてるぞ。\n……逆だって。'
    ]
  },
  {
    who:'あげは', ink:'#ffb6b9',
    lines:[
      'はいっ、カイロ！\nもうあっためといたよ。',
      '手、あったまった？\nあたしはもう、ぽっかぽか。',
      'あれっ、こっちのポッケからも\nカイロ出てきた！'
    ]
  },
  {
    who:'みんと', ink:'#adecce',
    lines:[
      'こっち向いて。\nりんごも一緒に撮ろ。',
      'ふふっ、頭の上のりんご、\n耳みたいでしょ？',
      'ちょっと待って。\n前髪に雪、ついてるよ。'
    ]
  },
  {
    who:'はじめ', ink:'#b2d6ff',
    lines:[
      'この匂い……\n誰か、りんご焼いてる？',
      '焼きりんごにシナモン。\n今度、店で試そう。',
      '青りんごに、ミントを少し。\nそれもいいよな。'
    ]
  }
];

export const resident=place=>chats[guests.findIndex(g=>g.place===place)]?.who;
const tags=[];
const get=id=>document.getElementById(id);
let pose=0;
async function portrait(i,j=0) {
  const turn=++pose, art=get('guestArt');
  const {src,left,top,width,height}=frame(guests[i],j);
  art.hidden=true;
  const img=new Image();
  img.src=src;
  try {
    await img.decode();
    if(turn!==pose) return;
    // The conversation brings the upper body closer, with room for the hands.
    const ctx=art.getContext('2d');
    art.width=width; art.height=Math.round(height*.56);
    ctx.drawImage(img,-left,-top);
    art.dataset.pose=guests[i].poses[j][0];
    art.hidden=false;
  } catch {
    if(turn===pose) art.hidden=true;
  }
}
export function setupGuests(canVisit) {
  const dialog=get('guestChat'), words=get('guestWords');
  // Old documents can contain both the shop line and response buttons.
  get('guestShop')?.remove();
  get('guestChoices')?.remove();
  get('guestClose').onclick=()=>dialog.close();
  chats.forEach(({who,ink,lines},i)=>{
    let next=0;
    const tag=document.createElement('button');
    tag.className='guestTag'; tag.type='button'; tag.textContent=who;
    tag.dataset.guestPlace=guests[i].place;
    tag.setAttribute('aria-haspopup','dialog');
    tag.setAttribute('aria-label',who+'と話す');
    tag.style.setProperty('--ink',ink);
    tag.onclick=()=>{
      if(dialog.open || !canVisit()) return;
      dialog.style.setProperty('--ink',ink);
      dialog.dataset.person=guests[i].name;
      get('guestName').textContent=who;
      dialog.querySelector('.guestPlace').textContent=tag.dataset.where || '境内';
      words.textContent=lines[next];
      portrait(i,next);
      next=(next+1)%lines.length;
      tag.focus({preventScroll:true});
      dialog.showModal();
      dialog.scrollTop=0;
    };
    get('guests').append(tag);
    tags.push(tag);
  });
}
// Don't let a name or tap reach through a building or the apple monument.
// Reuse the walking obstacles. Skip the guest's own footprint at the ray end.
function reachable(cam,guest,blocks) {
  const dx=guest.x-cam.x,dz=guest.z-cam.z;
  if(dx*dx+dz*dz>5.2**2) return false;
  for(const [a,b,c,d] of blocks) {
    if(guest.x>=a && guest.x<=c && guest.z>=b && guest.z<=d) continue;
    if(Math.max(cam.x,guest.x)<a || Math.min(cam.x,guest.x)>c ||
        Math.max(cam.z,guest.z)<b || Math.min(cam.z,guest.z)>d) continue;
    const tx=dx?(a-cam.x)/dx:0, ux=dx?(c-cam.x)/dx:1;
    const tz=dz?(b-cam.z)/dz:0, uz=dz?(d-cam.z)/dz:1;
    if(Math.max(Math.min(tx,ux),Math.min(tz,uz))<=Math.min(Math.max(tx,ux),Math.max(tz,uz))) return false;
  }
  return true;
}
export function placeNames(canvas,cam,available,fieldOfView,viewBasis,blocks) {
  const group=get('guests');
  if(!available) {
    group.classList.remove('inSight'); return false;
  }
  const W=canvas.clientWidth,H=canvas.clientHeight;
  const [u,v]=fieldOfView(W,H), m=viewBasis(cam);
  const list=[];
  for(const [i,button] of tags.entries()) {
    if(!reachable(cam,guests[i],blocks)) {button.classList.add('out');continue;}
    const dx=guests[i].x-cam.x,dz=guests[i].z-cam.z;
    const project=y=>{
      const c=k=>m[k]*dx+m[k+3]*(y-cam.y)+m[k+6]*dz;
      return [W*.5*(1+c(0)/(c(2)*u)),H*.5*(1-c(1)/(c(2)*v)),c(2)];
    };
    const [x,y,d]=project(1.32);
    const [,top]=project(guests[i].h+.045);
    const visible=d>.2 && x>=0 && x<=W && y>H*.17 && y<H*.80;
    button.classList.toggle('out',!visible);
    if(visible) list.push({button,x,top});
  }
  group.classList.toggle('inSight',list.length>0);
  if(!list.length) return false;
  const short=W>H && H<=530;
  const gap=Math.min(short?68:H<480?84:110,(W-12)/list.length);
  const pivot=(list.length-1)*.5;
  const center=Math.max(gap*list.length/2+6,Math.min(W-gap*list.length/2-6,
    list.reduce((n,item)=>n+item.x,0)/list.length));
  list.sort((a,b)=>a.x-b.x);
  // Reserve space for every button first, and never stack two touch targets.
  const xs=list.map(({x},i)=>Math.min(W-gap*(list.length-i-.5)-6,Math.max(gap*(i+.5)+6,x)));
  for(let i=1;i<xs.length;i++) xs[i]=Math.max(xs[i],xs[i-1]+gap);
  if(list.length>1 && list[list.length-1].x-list[0].x<gap*(list.length-1)) {
    xs.forEach((_,i)=>xs[i]=center+(i-pivot)*gap);
  }
  // Compare the final tag edge and the audio control in viewport coordinates.
  const floor=get('soundQuick').getBoundingClientRect(), view=canvas.getBoundingClientRect();
  const clear=short && xs.every(x=>view.left+x+gap/2+4<floor.left);
  const y=Math.max((clear?floor.top:floor.bottom+6)-view.top,
    Math.min(H*.50-48,...list.map(item=>item.top-54)));
  list.forEach(({button,x},i)=>{
    // When the plate stops at a screen edge the tip still tracks the guest.
    const half=Math.floor(gap-6)/2, tip=Math.min(half-10,Math.max(10-half,x-xs[i]));
    button.style.setProperty('--tip',Math.round(half-1+tip)+'px');
    button.style.left=Math.round(xs[i])+'px';
    // Safe insets can change after the last resize event, even on a still frame.
    button.style.top=clear ? Math.round(y)+'px' :
      'max('+Math.round(y)+'px, calc(var(--pad-top, 0px) + 50px))';
    button.style.width=Math.floor(gap-6)+'px';
  });
  return true;
}
// Direct taps use the plane, orientation and dimensions of the four quads.
export function pointToGuest(cam,rx,ry,rz,blocks) {
  let best=null,nearest=Infinity;
  guests.forEach(({x,z,h},i)=>{
    if(!reachable(cam,guests[i],blocks)) return;
    const angle=Math.atan2(cam.x-x,cam.z-z);
    const {span}=frame(guests[i]);
    const s=Math.sin(angle),c=Math.cos(angle),den=rx*s+rz*c;
    if(den>=-.001) return;
    const t=((x-cam.x)*s+(z-cam.z)*c)/den;
    const y=cam.y+t*ry;
    const dx=(cam.x+t*rx-x)*c-(cam.z+t*rz-z)*s;
    if(t>0 && t<nearest && Math.abs(dx)<span/2+.025 && y>feet && y<feet+h+.04) {
      nearest=t; best=tags[i];
    }
  });
  return best;
}
