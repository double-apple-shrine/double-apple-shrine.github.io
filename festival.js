// Shared fittings for the torii and the sanctuary. Coordinates are in metres.
const brass='#e6a03c', bronze='#975226', cap='#241d2c', ricePaper='#fff8e8';
const circle=Math.PI*2;

export function sacredRope(g,x,y,z,half,sag,sheets,knots) {
  const top=u=>y+sag*u*u;
  const at=(u,v)=>{
    const r=.096-.042*u*u;
    return [x+half*u,top(u)+r*Math.cos(circle*v),z+r*Math.sin(circle*v)];
  };
  // Tapered shimenawa. Strand turns are evaluated in the local UVs so they
  // stay attached to the braid in profile, including the back of the gate.
  for(let i=-10;i<10;i++) for(let j=0;j<8;j++) {
    const a=i/10,b=(i+1)/10,s=j/8,t=(j+1)/8;
    g.patch(at(a,s),at(b,s),at(b,t),at(a,t),'#e8b964',11,half*a*7.8,s,half*b*7.8,t);
  }
  for(const u of sheets) {
    const xx=x+u*half, h=top(u), scale=half>1.83?1.13:1;
    // One folded zigzag strip (shide), with the returning flaps in shadow.
    const p=(a,b,d)=>[xx+scale*a,h-b*scale,z+d];
    g.quad(p(-.044,0,0),p(.025,0,0),p(.026,.096,.068),p(-.044,.096,.068),ricePaper,14);
    for(let j=0;j<4;j++) {
      const a=.063-j*.035,b=.074+j*.114,d=.068+.029*j;
      // Return folds run the other way. The paper has stepped edges,
      // including at a distance where shading alone cannot convey the folds.
      if(j) g.quad(p(a-.169,b-.008,d-.03),p(a-.022,b-.008,d-.03),
        p(a+.076,b+.016,d),p(a-.059,b+.055,d),'#acadc6',14);
      g.quad(p(a-.067,b,d),p(a+.088,b,d),p(a-.025,b+.142,d+.019),
        p(a-.191,b+.142,d+.019),j%2?'#fefffe':'#e4e7f1',14);
    }
  }
  for(const u of knots) {
    const xx=x+u*half,h=top(u);
    g.cyl(xx,h-.123,z,.052,.031,.147,'#d59034',1,8);
    g.cyl(xx,h-.271,z,.099,.04,.218,'#f8bd54',15,8);
    g.cyl(xx,h-.167,z,.058,.058,.043,'#993318',1,8);
    g.cyl(xx,h-.148,z,.059,.059,.012,brass,3,8);
    for(let j=-2;j<=2;j++) {
      const dx=j*.032;
      g.tri([xx+dx-.014,h-.363,z+.065],[xx+dx+.012,h-.363,z+.065],
        [xx+dx,h-.408-.016*(j%2),z+.082],'#e8a041',15);
    }
  }
}

export function paperLamp(g,x,y,z,r,h,color) {
  const cols=12;
  const rim=[[-.5,.52],[-.438,.81],[-.31,.973],[0,1.018],[.31,.973],[.438,.81],[.5,.52]];
  const at=(i,j)=>{
    const a=i*circle/cols,[v,rad]=rim[j];
    return [x+r*rad*Math.sin(a),y+h*v,z+r*rad*Math.cos(a)];
  };
  for(let j=0;j<rim.length-1;j++) for(let i=0;i<cols;i++) {
    g.patch(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),color,13,
      i/cols,.5-rim[j][0],(i+1)/cols,.5-rim[j+1][0]);
  }
  for(const s of [-1,1]){
    g.cyl(x,y+s*h*.502,z,r*.67,r*.67,.07,cap,1,10);
    g.cyl(x,y+s*(h*.502+.023),z,r*.684,r*.684,.011,brass,3,10);
  }
  g.cyl(x,y-h*.5-.081,z,.039,.018,.094,'#a3291d',15,6);
}

export function sanctuaryDrape(g) {
  // Cloth hangs behind the rope. Each panel has a double-apple mon and
  // a curved gold hem. Leave the centre and the bell clear.
  g.box(0,3.328,-7.193,3.29,.085,.086,cap,1);
  for(let i=-2;i<2;i++) {
    function at(u,v) {
      const fold=Math.cos(u*circle*4);
      return [(i+.5)*.776+(u-.5)*(.757-.032*v),
        3.32-v*(.864+.064*Math.sin(u*Math.PI)+.012*fold-.056*Math.abs(i+.5)),
        -7.17+.033*fold+.052*v*v-.01*Math.sin(u*circle*2)];
    }
    for(let j=0;j<18;j++) {
      const a=j/18,b=(j+1)/18;
      g.patch(at(a,0),at(b,0),at(b,1),at(a,1),i===-1||i===0?'#44316d':'#352b5e',12,a,0,b,1);
    }
    for(const u of [.1,.5,.9]) {
      const [x,y,z]=at(u,0);
      g.box(x,y,z+.043,.056,.174,.083,'#543767',1);
    }
  }
}

export function kadomatsu(g,x,y,z) {
  // Three diagonally cut bamboo culms with hollow mouths. The shorter
  // culms flank a taller one. Straw binding, pine sprays and a folding fan.
  g.cyl(x,y+.06,z,.269,.246,.12,cap,1,10);
  g.cyl(x,y+.297,z,.21,.237,.46,'#d8a96b',15,12);
  for(const h of [.155,.192,.372,.46])g.cyl(x,y+h,z,.236,.236,.025,h>.2?'#a12321':bronze,1,12);
  for(let i=-1;i<=1;i++) {
    const bx=x+i*.139, bz=z+(i?.045:-.081);
    const h=y+(i===0?1.486:i*x<0?1.202:1.342);
    function at(j,r,top) {
      const a=circle*j/9,d=r*Math.cos(a);
      return [bx+r*Math.sin(a),top?h-d*.98:y+.49,bz+d];
    }
    for(let j=0;j<9;j++) {
      g.quad(at(j,.082,false),at(j+1,.082,false),at(j+1,.082,true),at(j,.082,true),j%3===0?'#649956':'#4a9c4b',15);
      g.quad(at(j,.082,true),at(j+1,.082,true),at(j+1,.053,true),at(j,.053,true),'#fbf0b5',14);
      g.tri(at(j,.053,true),at(j+1,.053,true),[bx,h,bz],'#21291b',0);
    }
    for(const n of [.71,.979])g.cyl(bx,y+n,bz,.092,.085,.035,'#b6c563',15,9);
  }
  for(let k=0;k<13;k++){
    const a=circle*k/13,dx=Math.cos(a), dz=Math.sin(a);
    const len=.32+.11*Math.sin(k*8),height=y+.61+.285*(1-Math.abs(dx))+.048*(k%4);
    const p=t=>[x+dx*t*len,y+.426+(height-y-.426)*t,z+dz*t*len];
    for(let j=1;j<=4;j++) {
      const t=.23*j,w=.145-.017*j;
      const [a,b,c]=p(t);
      g.tri([a-w*dz,b,c+w*dx],[a+w*dz,b,c-w*dx],p(t+.38),j%2?'#245c4b':'#498345',0);
    }
  }
  const fan=i=>[x+.273*Math.sin(i*.2),y+.432+.279*Math.cos(i*.2),z+.292];
  for(let i=-6;i<6;i++)g.tri([x,y+.432,z+.258],fan(i),fan(i+1),i%2?'#ffd475':'#e99934',3);
  g.ell(x,y+.48,z+.29,.068,.053,.032,'#cf1626',6,8,5);
}

export function stoneLantern(g,x,z) {
  // Pagoda roof with four raised corners, snow, a stepped neck and hōju.
  const stone='#747385', tile='#354154', dark='#292534';
  g.cyl(x,.083,z,.396,.366,.16,stone,2,8);
  g.cyl(x,.193,z,.366,.26,.079,'#9892a0',2,8);
  g.cyl(x,.256,z,.257,.178,.068,tile,2,8);
  g.cyl(x,.536,z,.159,.118,.52,stone,2,8);
  g.cyl(x,.819,z,.16,.227,.067,tile,2,8);
  g.cyl(x,.908,z,.204,.364,.122,stone,2,8);
  g.box(x,.997,z,.619,.089,.619,tile,2);
  g.box(x,1.068,z,.514,.062,.514,stone,2);
  g.box(x,1.309,z,.404,.431,.404,'#ffd487',4);
  for(const s of [-1,1]) {
    for(const t of [-1,1])g.box(x+s*.213,1.309,z+t*.213,.066,.46,.066,dark,2);
    for(const d of [-1,1]){
      g.box(x+d*.084,1.309,z+s*.209,.018,.434,.017,'#572d23',1);
      g.box(x+s*.209,1.309,z+d*.084,.017,.434,.018,'#572d23',1);
    }
    for(const h of [1.17,1.448]){
      g.box(x,h,z+s*.219,.421,.02,.016,'#572d23',1);
      g.box(x+s*.219,h,z,.016,.02,.421,'#572d23',1);
    }
  }
  g.box(x,1.548,z,.577,.079,.577,stone,2);
  function edge(i,r,h) {
    const a=i*Math.PI/4,f=r/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
    return [x+f*Math.cos(a),h+(i%2)*r*.125,z+f*Math.sin(a)];
  }
  const layers=[[.249,1.572],[.407,1.568],[.421,1.631],[.385,1.671],[.223,1.743],[.106,1.845]];
  for(let j=1;j<layers.length;j++)for(let i=0;i<8;i++) {
    const v=(a,b)=>edge(i+a,...layers[j-1+b]);
    g.quad(v(0,0),v(1,0),v(1,1),v(0,1),j<3?tile:'#dfedff',j<3?2:5);
  }
  g.cyl(x,1.867,z,.129,.107,.062,tile,2,8);
  g.cyl(x,1.918,z,.097,.121,.049,brass,3,8);
  g.cyl(x,1.983,z,.12,.072,.081,stone,2,8);
  g.cyl(x,2.063,z,.076,.016,.091,'#e4efff',5,8);
}
