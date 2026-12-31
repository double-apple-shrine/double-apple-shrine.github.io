// The standing illustration stays upright. Only the part visible
// above the solid counter is built, including a margin for a diagonal view.
export const standWidth=1.846, standTop=2.565, standBottom=.842;
export const host={x:4.66,z:-3.764};
export const shopSign={x:4.65,y:2.91,z:-2.71,hw:.987,hh:.303};
export function placePriest(g,x,z) {
  const w=standWidth/2, bottom=standBottom;
  const crop=(standTop-bottom)/(standWidth*1.5);
  const a=[x-w,bottom,z], b=[x+w,bottom,z], c=[x+w,standTop,z], d=[x-w,standTop,z];
  g.cloth(a,b,c,[0,crop],[1,crop],[1,0]);
  g.cloth(a,c,d,[0,crop],[1,0],[0,0]);
}

// A small standing cutout turns with the visitor. Limit the swept width so
// the shoulders never pass through the screen or the lacquered counter.
export function standAxis(eye) {
  const angle=Math.atan2(eye.x-host.x,Math.max(.39,eye.z-host.z));
  // A quieter stance when the visitor is still across the courtyard.
  const greeting=Math.max(0,Math.min(1,(6-Math.hypot(eye.x-host.x,eye.z-host.z))*.29));
  const a=(.29+.202*greeting)*Math.tanh(1.77*angle);
  return [Math.cos(a)*standWidth,-Math.sin(a)*standWidth];
}

export function touchesPriest(eye,dx,dy,dz) {
  const [x,z]=standAxis(eye);
  const denom=dx*z-dz*x;
  if(denom<.001) return false;
  const t=((host.x-eye.x)*z-(host.z-eye.z)*x)/denom;
  if(t<=0) return false;
  const y=eye.y+t*dy;
  const u=.5+((eye.x+t*dx-host.x)*x+(eye.z+t*dz-host.z)*z)/(standWidth*standWidth);
  const v=(standTop-y)/(standWidth*1.5);
  if(y<1.18 || v<0 || u<0 || u>1) return false;
  if(v<.1) return Math.abs(u-.505)<.11;
  return (v>.28 && u>.045 && u<.94) || (u>.33 && u<.71) || (v>.15 && u>.06 && u<.32);
}

// A folding screen in midnight blue with a foil sun, plum blossoms and
// mist. It sits behind the cutout at the fortune counter.
export function goldScreen() {
  const sheet=document.createElement('canvas');
  sheet.width=896;sheet.height=640;sheet.setAttribute('aria-hidden','true');
  const ctx=sheet.getContext('2d');
  function disk(x,y,r,c) {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  }
  function line(d,c,w) {
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke(new Path2D(d));
  }
  const silk=ctx.createLinearGradient(0,0,0,640);
  for(const [y,col] of [[0,'#100f2a'],[.35,'#34305b'],[.77,'#451c37'],[1,'#140d29']])silk.addColorStop(y,col);
  ctx.fillStyle=silk;ctx.fillRect(0,0,896,640);
  ctx.strokeStyle='#cd9f762c';ctx.lineWidth=1;
  for(let y=0;y<680;y+=45)for(let x=-39;x<980;x+=78) {
    ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x+39,y+22.5);ctx.lineTo(x+78,y);
    ctx.lineTo(x,y);ctx.lineTo(x+39,y-22.5);ctx.lineTo(x+78,y);
    ctx.moveTo(x+39,y-22.5);ctx.lineTo(x+39,y+22.5);ctx.stroke();
  }
  const gold=ctx.createLinearGradient(0,62,0,502);
  for(const [y,col] of [[0,'#b36a38'],[.28,'#f7c980'],[.71,'#b06436'],[1,'#6e222c']])gold.addColorStop(y,col);
  const bloom=ctx.createRadialGradient(448,278,88,448,278,408);
  bloom.addColorStop(0,'#f4a249a8');bloom.addColorStop(1,'#c05e2100');
  disk(448,278,408,bloom);
  disk(448,269,191,gold);
  ctx.strokeStyle='#fce0a2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(448,269,200,0,Math.PI*2);ctx.stroke();
  for(let j=0;j<2000;j++){
    const x=(.5+.5*Math.sin(j*312.317))*895, y=(j*271.021)%640;
    ctx.fillStyle=j%3?'#ffdc9030':'#2a10331c';
    ctx.fillRect(x,y,j%7+1,1+(j%3));
  }
  for(const s of [-1,1]){
    ctx.save();if(s<0){ctx.translate(896,0);ctx.scale(-1,1)}
    ctx.lineCap='round';ctx.translate(0,s<0?128:0);
    const cloud=s<0?105:140;
    for(const [x,y,w,h] of [[53,0,102,8],[0,17,240,14],[17,33,69,12],[66,47,106,10],[20,59,136,8],[137,77,64,5],[164,59,71,8],[0,3,32,8]]) {
      const high=cloud+y;
      line('M'+x+' '+high+'h'+w,'#d9a565a8',h);
    }
    line('M-5 530 L56 450 86 420 111 359 156 329 172 278 237 215','#c19055',6);
    line('M87 419 L134 402 164 363 223 350 M155 329 L138 276 96 243 91 196 M173 284 L220 259 234 261 272 217 M110 357 L86 314 43 280 13 221','#d3a76a',3);
    for(const [x,y,r] of [[95,242,20],[103,188,11],[121,266,12],[158,328,17],[179,354,9],
      [212,348,17],[44,284,17],[24,242,10],[91,400,16],[201,248,16],[238,212,12],[256,240,18],[61,357,6]]) {
      for(let j=0;j<5;j++) {
        const a=j*1.256+.124*x;
        disk(x+r*.66*Math.cos(a),y+r*.66*Math.sin(a),r*.54,j%2?'#ffedb5':'#f6d599');
      }
      disk(x,y,r*.286,'#a85535');
    }
    ctx.restore();
  }
  return sheet;
}
