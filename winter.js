// Draw the static patterns once on a surface suitable for a single WebGL upload.
// Make these tiny material maps once at start-up. No downloads, animation
// callbacks, or random changes in the appearance of the shrine on reload.
function winterRandom(seed) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

export function grainMap(size) {
  const random=winterRandom(305);
  const tex=new Uint8Array(size*size*4);
  // Independent flecks, timber fibres and mineral mottling. All fields tile.
  function noise(n) {
    const grid=Float32Array.from({length:n*n},()=>random()-.5);
    return (x,y)=>{
      const i=Math.floor(x), j=Math.floor(y);
      const a=(i&n-1), b=(i+1&n-1), c=(j&n-1)*n, d=(j+1&n-1)*n;
      const u=x-i,v=y-j;
      return (1-v)*((1-u)*grid[c+a]+u*grid[c+b])+v*((1-u)*grid[d+a]+u*grid[d+b]);
    };
  }
  const slow=noise(8), grain=noise(128),medium=noise(32);
  // Soft tileable noise in the spare alpha channel for the cloud bands.
  const mist=winterRandom(10116);
  const octaves=[4,8,16,32,64].map(n=>{
    const grid=Float32Array.from({length:n*n},()=>mist());
    return (x,y)=>{
      const i=Math.floor(x*n),j=Math.floor(y*n);
      const ease=t=>t*t*(3-2*t),u=ease(x*n-i),v=ease(y*n-j);
      const a=(j%n)*n,b=((j+1)%n)*n,c=i%n,d=(i+1)%n;
      return (1-v)*((1-u)*grid[a+c]+u*grid[a+d])+v*((1-u)*grid[b+c]+u*grid[b+d]);
    };
  });
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=i/size,y=j/size,k=4*(j*size+i);
    const wave=slow(x*8,y*8),strands=grain(x*128,y*128);
    const phase=y*18+wave*.64+.29*Math.sin(2*Math.PI*x+y*2*Math.PI);
    const fibre=Math.cos(phase*6.283)*.35+grain(x*16,y*128+wave*3);
    tex[k]=random()*255;
    tex[k+1]=Math.min(255,Math.max(0,135+100*fibre-65*Math.max(0,Math.cos(phase*12.566))**5));
    tex[k+2]=Math.min(255,Math.max(0,128+wave*89+medium(32*x,32*y)*106+strands*99));
    tex[k+3]=Math.round(255*(.403*octaves[0](x,y)+.274*octaves[1](x,y)
      +.171*octaves[2](x,y)+.1*octaves[3](x,y)+.052*octaves[4](x,y)));
  }
  return tex;
}

// Two independently drawn, crossed snow cedars beyond the fence. Separate
// drooping branches and snow caps keep the outline airy as the viewer turns.
export function cedarMap() {
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=1024;
  const ctx=sheet.getContext('2d',{willReadFrequently:true}),random=winterRandom(15121);
  for(let variant=0;variant<2;variant++) {
    ctx.save();
    ctx.translate(256+512*variant,0);
    ctx.beginPath();ctx.rect(-248,4,496,1016);ctx.clip();
    const trunk=ctx.createLinearGradient(-11,0,16,0);
    for(const [p,c] of [[0,'#17253c'],[.5,'#413049'],[1,'#141e35']])trunk.addColorStop(p,c);
    ctx.fillStyle=trunk;
    ctx.beginPath();ctx.moveTo(-12,1024);ctx.lineTo(-3,112);
    ctx.lineTo(3,90);ctx.lineTo(15,1024);ctx.fill();

    function bough(x,y,dx,dy,w,scale,side,shade) {
      ctx.save();ctx.translate(x,y);
      ctx.scale(side,1);
      // Curved centre line, sharply cut clumps of needles.
      const yy=t=>dy*(t*(1.19+.23*scale)-(.19+.23*scale)*t*t)+w*.14*Math.sin(t*5);
      ctx.beginPath(); ctx.moveTo(-4,0);
      ctx.quadraticCurveTo(dx*.58,dy*.62-w*.24,dx,dy);
      for(let i=13;i>=0;i--) {
        const t=i/14,k=1-t;
        ctx.lineTo(t*dx+w*(.1+random()*.21),yy(t)+w*(.46+.48*random())*(.45+.7*k));
        ctx.lineTo(t*dx-w*.12,yy(t)+w*.28*k);
      }
      ctx.closePath();ctx.fillStyle=shade?'#122338':'#0e1b31';ctx.fill();
      ctx.fillStyle=shade?'#224056':'#162d43';
      for(let i=0;i<7;i++){
        const t=(i+.1)*.127, u=yy(t);
        ctx.beginPath();ctx.moveTo(t*dx,u-w*.11);
        ctx.lineTo(t*dx+w*.39,u+w*(.39+random()*.29));
        ctx.lineTo(t*dx+w*.34,u+w*.21);
        ctx.lineTo(t*dx+w*.65,u+w*.55);
        ctx.lineTo(t*dx+w*.43,u);ctx.fill();
      }
      // Broken banks of snow. Warm and cool variations follow depth.
      let start=-.01;
      for(let i=0;i<7 && start<.92;i++) {
        const span=Math.min(.99-start,.15+.3*random()), end=start+span;
        const cap=w*(.24+random()*.26)*(1-.41*start);
        const x0=dx*start,y0=yy(start),x1=dx*end,y1=yy(end);
        ctx.fillStyle=shade?'#526f9d':'#3e5982';
        ctx.beginPath();
        ctx.moveTo(x0,y0-cap*.31);
        ctx.bezierCurveTo(x0+cap,y0-cap*1.5,x1-cap*.43,y1-cap*1.36,x1+cap*.5,y1+cap*.5);
        ctx.quadraticCurveTo(x1+cap*.08,y1+cap*.77,x1-cap*.28,y1+cap*.51);
        ctx.quadraticCurveTo((x0+x1)*.5,(y0+y1)*.5+cap*.02,x0,y0+cap*.1);
        ctx.fill();
        ctx.fillStyle=shade?'#859cc4':'#637fa9';
        ctx.beginPath();ctx.moveTo(x0,y0-cap*.18);
        ctx.bezierCurveTo(x0+cap*.47,y0-1.24*cap,x1-cap*.46,y1-1.81*cap,x1+.41*cap,y1+.18*cap);
        ctx.bezierCurveTo(x1-.69*cap,y1-.6*cap,x0+.75*cap,y0+.41*cap,x0,y0-cap*.18);ctx.fill();
        start=end-.035+random()*.076;
      }
      ctx.restore();
    }
    const n=variant?20:17;
    for(let i=n;i>=0;i--) {
      const t=i/n, y=25+t*714;
      const r=17+Math.pow(t,.84)*(variant?173:206);
      for(const side of [-1,1]) {
        const w=(9+40*Math.sqrt(t))*(.76+random()*.36);
        const x=side*r*(.74+random()*.26),dy=w*(.85+random()*.81);
        const by=y+(random()-.5)*33;
        bough(0,by,Math.abs(x),dy,w,1,side,i%3===0);
        bough(-side*7,by+w*.1,Math.abs(x)*(.45+random()*.27),dy+w*.45,w*.87,.62,side,random()>.4);
      }
      bough(0,y,9+r*random()*.25,r*.28+34,19+28*t,.1,random()>.5?1:-1,random()>.26);
    }
    ctx.restore();
  }
  return sheet;
}

// One 768² atlas. Top half, an apple bough with leaves and snow. Below,
// nanten berries and a flowering plum branch. Edges have transparent gutters.
export function gardenMap() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=768;
  const c=canvas.getContext('2d',{willReadFrequently:true}),rand=winterRandom(863);
  const TAU=Math.PI*2;
  function segment(x,y,x1,y1,width,color) {
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
  }
  function blob(x,y,rx,ry,a,col) {
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fill();
  }
  function leaf(x,y,rotation,length,colour,edge) {
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(length,length);
    c.fillStyle=colour;c.beginPath();c.moveTo(-.15,0);
    c.quadraticCurveTo(.34,-.412,1,.045);c.quadraticCurveTo(.32,.295,-.15,0);c.fill();
    c.fillStyle=edge;c.beginPath();c.moveTo(-.15,0);c.quadraticCurveTo(.34,-.412,1,.045);c.quadraticCurveTo(.37,-.062,-.15,0);c.fill();
    c.restore();
  }
  // Small silhouette variations between the clumps and broken snow edges
  // let the night sky show through when looking up between the fruit.
  c.save();c.beginPath();c.rect(7,8,754,364);c.clip();
  function twig(x,y,heading,len,depth) {
    const dx=x+Math.cos(heading)*len,dy=y+Math.sin(heading)*len;
    segment(x,y,dx,dy,2+depth*3,'#40212a');
    segment(x-2,y-2,dx-2,dy-2,1+depth,'#805341');
    if(depth>0) {
      for(let i=-1;i<=1;i++)twig(dx,dy,heading+i*(.4+rand()*.59),len*(.56+.19*rand()),depth-1);
    } else {
      for(let i=0;i<7;i++) {
        const a=rand()*TAU,d=rand()*25;
        leaf(dx+Math.sin(a)*d,dy+Math.cos(a)*d,a,22+rand()*33,
          rand()<.6?'#183341':'#234549',rand()<.6?'#427066':'#315653');
      }
    }
  }
  for(let j=-2;j<=2;j++)twig(378+j*16,329,-Math.PI/2+j*.708,100+Math.abs(j)*11,3);
  for(let i=0;i<17;i++) {
    const x=68+636*rand(),y=85+rand()*75+(Math.abs(x-384)/315)**2*52;
    // Small, irregular drifts with a blue lower rim.
    for(const [y0,colour] of [[14,'#364064'],[6,'#879dca'],[0,'#c5d5f2']]) {
      blob(x,y+y0,59,20,.1*Math.sin(x),colour);
      blob(x+17,y+y0-8,43,27,0,colour);
      blob(x-33,y+y0+3,54,16,-.11,colour);
    }
    blob(x+5,y-23,27,10,-.13,'#ecedfa');
  }
  c.restore();
  // Nandina sprays at ground level.
  c.save();c.beginPath();c.rect(6,394,368,366);c.clip();
  for(let j=0;j<13;j++){
    const x=42+rand()*276,y=518+rand()*139;
    segment(184,768,x,y,4,'#472526');
    for(let n=0;n<6;n++){
      const u=n/6,xx=x+(184-x)*u,h=y+(754-y)*u;
      const a=(n%2?.09:Math.PI)+(u-.58)*(n%2?1:-1);
      leaf(xx,h,a,48+rand()*48,'#203843',rand()>.4?'#426854':'#506639');
      if(n===2 && j%2===0)blob(xx+(n%2?20:-41),h-9,37,9,.1,'#bfcfe4');
    }
    if(j%2===0)for(let i=0;i<14;i++){
      const a=rand()*TAU,d=rand()*47;
      const l=x+Math.cos(a)*d,m=y-21+Math.sin(a)*d;
      blob(l,m,10,11,0,'#941033');blob(l-1,m-1,9,9,0,'#e53739');blob(l-4,m-6,3,3,0,'#ffbc7c');
    }
  }
  c.restore();
  // Plum blossoms on higher, bare branches.
  c.save();c.translate(384,384);c.beginPath();c.rect(10,10,364,364);c.clip();
  function bud(x,y,r) {
    const red=rand()>.42;
    for(let i=0;i<5;i++){
      const a=TAU*i/5+x*.16,b=x+r*.62*Math.sin(a),d=y+r*.62*Math.cos(a);
      blob(b,d,r*.61,r*.56,-a,red?'#b42040':'#eaa7a2');
      blob(b,d-2,r*.56,r*.54,-a,red?'#f54757':'#fff2de');
    }
    blob(x,y,r*.36,r*.36,0,red?'#7f2030':'#e48a67');
    for(let i=0;i<9;i++) {
      const a=i*TAU/9;
      blob(x+r*.34*Math.sin(a),y+r*.34*Math.cos(a),r*.089,r*.089,0,'#ffdc78');
    }
  }
  const path=[[4,289],[77,241],[123,229],[172,176],[229,154],[257,104],[348,73]];
  for(let i=0;i<6;i++) {
    const [x,y]=path[i],[a,b]=path[i+1];
    segment(x,y,a,b,26-i*3,'#251831');segment(x,y-6,a,b-6,12-i,'#69393d');
    segment(x,y-12,a,b-12,14-i,'#ccd7ed');
    for(const side of [-1,1]) {
      const xx=a+16+rand()*34,yy=b+side*(41+rand()*59);
      segment(a,b,xx,yy,7-i*.63,'#321d31');
      for(let j=0;j<5;j++){
        const u=j/5,m=xx+(a-xx)*u+(rand()-.5)*34,h=yy+(b-yy)*u+(rand()-.5)*24;
        segment(xx+(a-xx)*u,yy+(b-yy)*u,m,h,3,'#432331');
        if(rand()>.42) bud(m,h,8+rand()*9);
        else blob(m,h,6,6,0,'#dc4050');
      }
    }
  }
  c.restore();
  return canvas;
}

export function foliage(g,x,y,z,w,h,a,type=0,slope=0,tint='#ffffff') {
  const dx=Math.cos(a)*w*.5, dz=Math.sin(a)*w*.5;
  const ox=Math.sin(a)*slope,oz=-Math.cos(a)*slope;
  const pt=(s,t)=>[x+s*dx+t*ox,y+t*h*.5,z+s*dz+t*oz];
  const l=type===2?.5:0,top=type?.5:0;
  const corners=[pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)];
  if(!type)return g.patch(...corners,tint,19,.006,.495,.994,.005);
  // Keep the asymmetric fan of the flowering twig and the low berry spray.
  const shape=type===2 ?
    [[.055,0,.58],[.318,0,.665],[.44,.033,.834],[.66,.151,1],[.735,.403,1],[1,.586,1]] :
    [[0,.113,.872],[.36,0,.991],[.676,0,.99],[.839,.102,.585],[.911,.091,.54]];
  g.frond(...corners,tint,19,l+.006,top+.495,l+.494,top+.005,shape);
}

// Plum boughs originate beyond the railing. All tips are attached to an
// actual woody fork, so turning around or passing below never reveals a
// branch suspended by itself. The blossoms share the garden sheet.
export function winterPlum(g,side,z,seed,span) {
  const rnd=winterRandom(seed);
  const x=side*(10.86+rnd()*.65),brown='#512e32',snow='#dbe5fa';
  const a=[x,-.13,z],b=[x+.35*side,1.53,z-.22],c=[x-.36*side,2.74,z+.31];
  g.beam(a,b,.303,brown,15,7);g.beam(b,c,.249,brown,15,7);
  const snowCap=(point,h)=>[point[0],point[1]+h,point[2]];
  for(let k=0;k<7;k++) {
    const angle=k*2.394;
    const w=(.87+.18*rnd())*span;
    const dir=-side*Math.cos(angle);
    const dz=Math.sin(angle);
    const p=[c[0]+dir*w*.184,3.278+.068*k,c[2]+dz*w*.175];
    const q=[c[0]+dir*w*.426,3.656+.277*k+.22*rnd(),c[2]+dz*w*.42];
    const r=[c[0]+dir*w*.668,q[1]+.32+.314*rnd(),c[2]+dz*w*.669];
    g.beam(c,p,.124,brown,15,6);g.beam(p,q,.089,brown,15,6);
    g.beam(snowCap(p,.084),snowCap(q,.082),.058,snow,5,5);
    g.beam(q,r,.061,brown,15,5);
    g.beam(snowCap(q,.061),snowCap(r,.058),.048,snow,5,5);
    const theta=Math.atan2(dz,dir);
    for(let j=0;j<5;j++) {
      const root=j<2?q:r;
      const t=theta+(j===4?.13:(j%2?1:-1)*(.71+.74*rnd()));
      const size=w*(.26+.179*rnd()),h=size*(.818+.582*rnd());
      foliage(g,root[0]+Math.cos(t)*size*.476,root[1]+h*.263,
        root[2]+Math.sin(t)*size*.476,size,h,t,2,0,j===0?'#bccfee':'#ffffff');
    }
  }
}
