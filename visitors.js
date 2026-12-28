// The station uses the same four poses for rendering, collision and taps.
// Each rectangle is measured against its own transparent WebP, in source pixels.
export const viewingRail={x:-5.59,z:-3.25};
export const visitors=[
  {name:'naru', x:-7.19,z:-2.24,h:1.84, angle:.12, ink:'#ffd089',
    poses:[['naru_smile',326,46,826,1409],['naru_excited',285,56,806,1437],['naru_serious',332,44,806,1427]]},
  {name:'ageha',x:-6.42,z:-2.46,h:1.57, angle:.04, ink:'#ffb6b9',
    poses:[['ageha_normal',405,279,1004,1673],['ageha_smile',400,276,979,1619],['ageha_surprise',400,276,971,1624]]},
  {name:'minto',x:-5.63,z:-2.42,h:1.67, angle:-.04, ink:'#adecce',
    poses:[['minto_wink',291,41,813,1414],['minto_smile',296,43,836,1450],['minto_normal',305,40,841,1442]]},
  {name:'hajime',x:-4.86,z:-2.21,h:1.79, angle:-.13, ink:'#b2d6ff',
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
layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
out vec2 st;
void main(){
  st=uv;
  gl_Position=project(pos);
}`;
const fragment=`
in vec2 st;
uniform sampler2D guests;
out vec4 frag;
void main(){
  vec4 face=texture(guests,st);
  if(face.a<.44) discard;
  frag=vec4(gl_FrontFacing ? face.rgb*vec3(1.,.98,.98) : vec3(.24,.13,.17),1.);
}`;

export function shrineVisitors(gl,pipeline,buffer,texture,ready) {
  const {x,z}=viewingRail;
  let started=false, bind, vao, count=0;
  async function load() {
    const images=await Promise.all(guests.map(async spec=>{
      const img=new Image();
      img.src=frame(spec).src;
      try { await img.decode(); return img; } catch { return null; }
    }));
    if(gl.isContextLost() || !images.some(Boolean)) return;
    // One mipmapped atlas, one draw, eight triangles in the existing depth pass.
    const atlas=document.createElement('canvas');
    atlas.width=1024; atlas.height=640;
    const ctx=atlas.getContext('2d');
    if(!ctx) return;
    const vertices=[];
    guests.forEach((g,i)=>{
      if(!images[i]) return;
      const {left,top,width,height,span}=frame(g);
      const {x,z,angle,h}=g;
      ctx.drawImage(images[i],left,top,width,height,i*256+4,4,248,632);
      for(const [u,v] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]]) {
        const dx=(u-.5)*span;
        vertices.push(x+dx*Math.cos(angle),feet+(1-v)*h,
          z-dx*Math.sin(angle),(i*256+4+248*u)/1024,(4+632*v)/640);
      }
    });
    bind=pipeline(vertex,fragment);
    vao=buffer(new Float32Array(vertices),[3,2]);
    texture(4,0,atlas);
    atlas.width=atlas.height=1;
    count=vertices.length/5;
    ready();
  }
  return (eye,basis,fov)=>{
    const dx=x-eye.x, dz=z-eye.z;
    if(dx*dx+dz*dz>132) return;
    if(!started) {
      started=true;
      load().catch(()=>{}); // Optional scenery must not interrupt a visit.
    }
    if(!count) return;
    const depth=dx*basis[2]+(1.55-eye.y)*basis[5]+dz*basis[8];
    if(depth< -1.4 || Math.abs(dx*basis[0]+dz*basis[6])>depth*fov[0]+3.4) return;
    bind(eye,basis,fov,0,0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES,0,count);
  };
}

// Short, optional shrine conversations. Both answers can be tried in any order.
const chats=[
  {
    who:'なる', shop:'KEMURIYA', ink:'#ffd089',
    hello:'パンが気になるんだろ。\n中身を当てたら、ひとつやるよ。',
    lines:[
      ['バニラクリーム！','当たりだ。よくわかったな。\nほら、焼きたてだぞ。'],
      ['りんご、かな？','その木につられたな。正解はバニラだ。\n……半分なら、やるよ。']
    ]
  },
  {
    who:'あげは', shop:'MELTY PUFF', ink:'#ffb6b9',
    hello:'じゃーん！　クマのグミも紅白だよ。\nどっちからいく？',
    lines:[
      ['赤いほう！','じゃ、白はもーらいっ。\nふたりそろって、おめでたいねっ！'],
      ['白いほう！','雪に落としたら見つかんないよ〜？\nはいっ、手のひら出して！']
    ]
  },
  {
    who:'みんと', shop:'PEPPERMINT', ink:'#adecce',
    hello:'この木の下、チェキにぴったり。\nねえ、どんなポーズにする？',
    lines:[
      ['一緒にピース！','ふふっ、指の間に林檎がひとつずつ。\nふたりでダブルアップルだね。'],
      ['指切りしよう','じゃあ、来年もここで。約束だよ。\n……小指まで、ちゃんと写るかな。']
    ]
  },
  {
    who:'はじめ', shop:'tonari', ink:'#b2d6ff',
    hello:'赤と青、半分ずつで……。\nあ、ごめん。配合のこと考えてた。',
    lines:[
      ['ここでも勝負？','今日は初詣。……でも、みんなの顔を\n見ると、ちょっと燃えてくるな。'],
      ['何をお願いしたの？','次の一台が、今日よりうまくなるように。\n……って、言っちゃったな。']
    ]
  }
];

const tags=[];
const get=id=>document.getElementById(id);
let pose=0;
async function portrait(i,j=0) {
  const turn=++pose, art=get('guestArt');
  const {src,left,top,width,height}=frame(guests[i],j);
  if(!j) art.hidden=true;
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
    if(turn===pose && !j) art.hidden=true;
  }
}
export function setupGuests(canVisit) {
  const dialog=get('guestChat'), words=get('guestWords');
  const choices=Array.from(get('guestChoices').children);
  get('guestClose').onclick=()=>dialog.close();
  chats.forEach(({who,shop,ink,hello,lines},i)=>{
    const tag=document.createElement('button');
    tag.className='guestTag'; tag.type='button'; tag.textContent=who;
    tag.setAttribute('aria-haspopup','dialog');
    tag.setAttribute('aria-label',who+'と話す');
    tag.style.setProperty('--ink',ink);
    tag.onclick=()=>{
      if(dialog.open || !canVisit()) return;
      dialog.style.setProperty('--ink',ink);
      dialog.dataset.person=guests[i].name;
      get('guestName').textContent=who;
      get('guestShop').textContent=shop;
      words.textContent=hello;
      portrait(i);
      choices.forEach((choice,j)=>{
        choice.textContent=lines[j][0];
        choice.setAttribute('aria-pressed','false');
        choice.onclick=()=>{
          for(const other of choices) other.setAttribute('aria-pressed',String(other===choice));
          words.textContent=lines[j][1];
          portrait(i,j+1);
        };
      });
      tag.focus({preventScroll:true});
      dialog.showModal();
      dialog.scrollTop=0;
    };
    get('guests').append(tag);
    tags.push(tag);
  });
}
function inFront(camera) {
  const dz=camera.z+2.30;
  return dz>.35 && dz<6.1 && Math.abs(camera.x+6.03)<2.45;
}
// Map the name buttons to the same camera and rail as the rendered portraits.
// Keep a usable hit area even in a short landscape viewport.
export function placeNames(canvas,cam,available,fieldOfView,viewBasis) {
  const group=get('guests');
  if(!available || !inFront(cam)) {
    group.classList.remove('inSight'); return false;
  }
  const W=canvas.clientWidth,H=canvas.clientHeight;
  const [u,v]=fieldOfView(W,H), m=viewBasis(cam);
  const list=[];
  for(const [i,button] of tags.entries()) {
    const dx=guests[i].x-cam.x,dz=guests[i].z-cam.z;
    const project=y=>{
      const c=k=>m[k]*dx+m[k+3]*(y-cam.y)+m[k+6]*dz;
      return [W*.5*(1+c(0)/(c(2)*u)),H*.5*(1-c(1)/(c(2)*v)),c(2)];
    };
    const [x,y,d]=project(1.32);
    const [,top]=project(1.88);
    const visible=d>.2 && x>=0 && x<=W && y>H*.17 && y<H*.80;
    button.classList.toggle('out',!visible);
    if(visible) list.push({button,x,top});
  }
  group.classList.toggle('inSight',list.length>0);
  if(!list.length) return false;
  const gap=Math.min(W>=740?94:84,(W-12)/list.length);
  const pivot=(list.length-1)*.5;
  const center=Math.max(gap*list.length/2+6,Math.min(W-gap*list.length/2-6,
    list.reduce((n,item)=>n+item.x,0)/list.length));
  const y=Math.max(get('soundQuick').getBoundingClientRect().bottom-canvas.getBoundingClientRect().top+6,
    Math.min(H*.50-48,...list.map(item=>item.top-54)));
  list.sort((a,b)=>a.x-b.x);
  // Reserve space for every button first, and never stack two touch targets.
  const xs=list.map(({x},i)=>Math.min(W-gap*(list.length-i-.5)-6,Math.max(gap*(i+.5)+6,x)));
  for(let i=1;i<xs.length;i++) xs[i]=Math.max(xs[i],xs[i-1]+gap);
  if(list.length>1 && list[list.length-1].x-list[0].x<gap*(list.length-1)) {
    xs.forEach((_,i)=>xs[i]=center+(i-pivot)*gap);
  }
  list.forEach(({button},i)=>{
    button.style.left=Math.round(xs[i])+'px';
    button.style.top=Math.round(y)+'px';
    button.style.width=Math.floor(gap-6)+'px';
  });
  return true;
}
// Direct taps use the plane, orientation and dimensions of the four quads.
export function pointToGuest(cam,rx,ry,rz) {
  if(!inFront(cam)) return null;
  let best=null,nearest=Infinity;
  guests.forEach(({angle,x,z,h},i)=>{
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
