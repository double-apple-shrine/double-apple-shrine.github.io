// The grounds use the same four locations for rendering, collision and taps.
// Each rectangle is measured against its own transparent WebP, in source pixels.
export const viewingRail={x:-5.59,z:-3.25};
export const visitors=[
  {name:'naru',place:'basin',x:-5.3,z:4.03,h:1.84,ink:'#ffd089',pose:['naru_smile-2cb4805c88',167,38,409,713]},
  {name:'ageha',place:'gate',x:1.10,z:3.92,h:1.57,ink:'#ffb6b9',pose:['ageha_smile-6edf6c9457',179,126,440,735]},
  {name:'minto',place:'grove',x:-5.63,z:-2.42,h:1.67,ink:'#adecce',pose:['shiori_normal-227d24ac87',274,86,633,1141],grid:375},
  {name:'hajime',place:'eden',x:6.22,z:4.32,h:1.79,ink:'#b2d6ff',pose:['hajime_smile-b765c8fe20',176,37,389,713]},
];
const guests=visitors;
export const feet=-.038;
function dotPath(key){return 'assets/vs/dot/'+key+'.webp';}
export const frame=g=>{
  const [key,l,t,r,b]=g.pose,width=r-l+16,height=b-t+16;
  return {src:dotPath(key),left:l-8,top:t-8,width,height,span:g.h*width/height};
};

// Render the private outfit at the same pixel scale as the VS portraits.
export function drawVisitor(ctx,img,g,x,y,w,h) {
  const {left,top,width,height}=frame(g);
  if (!g.grid) {
    ctx.drawImage(img,left,top,width,height,x,y,w,h);
    return;
  }
  const small=document.createElement('canvas'), scale=g.grid/img.naturalHeight;
  small.width=Math.round(width*scale);
  small.height=Math.round(height*scale);
  const brush=small.getContext('2d');
  brush.imageSmoothingQuality='high';
  brush.drawImage(img,left,top,width,height,0,0,small.width,small.height);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(small,x,y,w,h);
  ctx.restore();
}

const chats=[
  {who:'なる',ink:'#ffd089',line:'ダブルアップル神社か。\nダブルアップルとジンジャーエールのミックス、うまそうだな。\n甘口と辛口、両方試すか。'},
  {who:'あげは',ink:'#ffb6b9',line:'はいっカイロ\nおみくじでおすすめフレーバー何が出るかな？'},
  {who:'栞',ink:'#adecce',line:'……ここ、静かだね。\n雪が枝から落ちる音まで聞こえる。'},
  {who:'はじめ',ink:'#b2d6ff',line:'この匂い……\n誰かダブルアップル吸ってる？'}
];

export const resident=place=>chats[guests.findIndex(g=>g.place===place)]?.who;
const tags=[];
const get=id=>document.getElementById(id);
let pose=0;
async function portrait(i) {
  const turn=++pose, art=get('guestArt');
  const {src,width,height}=frame(guests[i]);
  art.hidden=true;
  const img=new Image();
  img.src=src;
  try {
    await img.decode();
    if(turn!==pose) return;
    // The conversation brings the upper body closer, with room for the hands.
    const ctx=art.getContext('2d');
    art.width=width; art.height=Math.round(height*.56);
    drawVisitor(ctx,img,guests[i],0,0,width,height);
    art.dataset.pose=guests[i].pose[0];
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
  chats.forEach(({who,ink,line},i)=>{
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
      words.textContent=line;
      portrait(i);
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
export function reachable(cam,guest,blocks) {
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
    // Match the small perspective turn in visitorVertex.
    const t0=Math.max(0,Math.min(1,(Math.hypot(cam.x-x,cam.z-z)-1.65)/2.95));
    const turn=(i===3 ? 1 : -1)*.255*t0*t0*(3-2*t0);
    const angle=Math.atan2(cam.x-x,cam.z-z)-turn;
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
