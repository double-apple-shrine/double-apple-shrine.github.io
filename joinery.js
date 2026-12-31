// Draw the static patterns once on a surface suitable for a single WebGL upload.
// Architectural decoration shared by the roof, gate and courtyard.
// Source for the painted parts is drawn once. The windows stay warm at night.
// Left square = paper screen. Right column = three carved rails and a tile.
export function ornamentMap() {
  const map=document.createElement('canvas');
  map.width=1024;map.height=512;
  const c=map.getContext('2d',{willReadFrequently:true});
  function fill(d,colour){c.fillStyle=colour;c.fill(new Path2D(d))}
  function line(d,colour,w){c.strokeStyle=colour;c.lineWidth=w;c.stroke(new Path2D(d))}
  function disk(x,y,r,colour){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=colour;c.fill()}
  function grad(x,y,xx,yy,...colors){
    const g=c.createLinearGradient(x,y,xx,yy);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  c.save();c.beginPath();c.rect(0,0,512,512);c.clip();
  const paper=c.createRadialGradient(230,292,7,242,306,385);
  for(const [u,v] of [[0,'#fff8d4'],[.33,'#ffe9a7'],[.65,'#eaa058'],[.91,'#ae482d'],[1,'#672235']])paper.addColorStop(u,v);
  rect(0,0,512,512,paper);
  const rnd=(()=>{let s=479;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})();
  for(let j=0;j<4500;j++)rect(rnd()*512,rnd()*512,2+rnd()*10,1+rnd()*3,rnd()>.5?'#f8edd426':'#92382213');
  // The suggestion of winter plum branches through the washi.
  c.lineCap='round';
  line('M-23 469 Q44 386 33 324T82 203L113 144 101 108 138 42 187 -12','#7c251868',16);
  line('M35 323L120 271 164 219 202 211 256 134 308 117 339 60 M111 147L152 141 189 108 202 63 M65 236L30 197 43 164 14 121','#7e25175e',7);
  line('M122 279 L208 262 222 242 268 255 308 229 M252 145 L279 65 344 3 M173 110 L257 84 M85 201L76 152 49 88 61 53','#832c1c48',4);
  for(const [x,y,r] of [[33,180,24],[83,138,19],[93,206,28],[167,207,23],[183,117,20],[197,64,12],[220,195,17],[256,132,22],[275,256,16],[308,226,9],[255,85,13],[343,61,19],[116,275,21],[38,359,26],[175,33,14]]){
    for(let i=0;i<5;i++){
      const a=i*1.2566+x*.26;
      disk(x+r*.69*Math.cos(a),y+r*.69*Math.sin(a),r*.57,'#9935224b');
    }
    disk(x,y,r*.42,'#55262b42');
  }
  rect(0,0,512,512,grad(0,0,0,512,'#40213c80','#45122b00','#fff5ae04','#f56d4000','#6e272870'));
  c.restore();c.translate(512,0);
  const gild=grad(0,0,0,128,'#ffecaa','#ffbd56','#ffe194','#ad5823','#f7ac4e');
  rect(0,0,512,128,grad(0,0,0,128,'#23172b','#573127','#721d17','#31192c'));
  const scroll='M-9 94 Q46 87 52 51 Q56 15 27 21 C1 27 19 62 32 43 C36 37 25 35 26 42 M15 95 C115 116 101 26 174 72 C205 94 169 123 151 103 C134 84 163 71 165 89 M61 85 C115 8 153 7 175 28 C143 14 86 69 135 55 Q204 33 212 86 Q245 44 222 31 C211 21 192 41 203 52';
  for(let j=0;j<2;j++){
    c.save();c.translate(j?512:0,0);c.scale(j?-1:1,1);
    line(scroll,'#200f1e',14);line(scroll,gild,9);
    fill('M2 113 Q68 91 109 80 Q99 112 57 111 L84 99 Q63 102 48 116Z M101 13Q59 14 60 57 Q71 30 101 13 M220 102 Q246 72 255 25L256 111Z',gild);
    c.restore();
  }
  rect(0,3,512,5,'#eaa64a');rect(0,119,512,6,'#d4832d');
  // Kumiko and hemp-leaf transom in shadow with gilt faces.
  rect(0,128,512,128,grad(0,128,0,256,'#140f1c','#421a1d','#1d1218'));
  for(let i=0;i<8;i++){
    const x=i*64;
    c.save();c.translate(x,192);
    const d='M0 -54L32 0 0 55 -32 0Z M0 -54V55M-32 0H32 M-32 0L0 18 32 0 0 -18Z';
    line(d,'#682a1c',9);line(d,'#da8742',3);disk(0,0,5,'#fcce7b');
    c.restore();
  }
  for(const y of [132,247])rect(0,y,512,5,'#d49c55');
  // Carved bronze scales on the torii, gate pedestals and offering box.
  rect(0,256,512,128,grad(0,256,0,384,'#090d1a','#303242','#131423'));
  for(let j=0;j<4;j++) {
    for(let i=0;i<10;i++) {
      const x=64*i-32*(j%2);
      for(let n=0;n<4;n++) {
        c.beginPath();c.arc(x,296+j*24,32-n*8,Math.PI,Math.PI*2);
        c.lineWidth=n?2:3.4;c.strokeStyle=n?'#bf8148':'#efc482';c.stroke();
      }
    }
  }
  rect(0,256,512,6,'#eaba68');rect(0,378,512,6,'#c17d44');
  // Round end tile. Alternating veins, gold frame, five petals.
  rect(0,384,512,128,'#131624');
  for(let j=0;j<4;j++) {
    const x=64+128*j,y=448;
    disk(x,y,61,'#2b2031');disk(x,y,53,'#e6a354');disk(x,y,47,'#352237');
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4-1.57;
      disk(x+22*Math.cos(a),y+22*Math.sin(a),16,'#ffd87c');
    }
    disk(x,y,11,'#9a4d24');disk(x,y,6,'#ffe688');
  }
  return map;
}

// A strip from one of the four bands in the atlas.
export function inlay(g,a,b,c,d,band=0,u=0,v=1) {
  g.patch(a,b,c,d,'#ffffff',18,(516+504*u)/1024,(124+128*band)/512,
    (516+504*v)/1024,(4+128*band)/512);
}

// Short forked chigi at the ends of the ridge and gilded katsuogi across it.
// Each end grain is capped independently of the side surface.
export function ridgeOrnaments(g,z) {
  const blue='#263148',black='#15182b',sun='#ffce69',snow='#edf5ff',red='#752b21';
  for(const sign of [-1,1]){
    const x=3.091*sign;
    for(const s of [-1,1]){
      const beam=(t,u,v)=>[x+sign*.107*s+.086*u,6.65+t*1.67+.061*v,z+s*(t*1.453-.091*v)];
      for(const [t,q,col,mat] of [[-.414,.523,blue,0],[.523,.58,sun,3],[.58,.634,red,1],[.634,.91,black,3],[.91,.953,sun,3],[.953,1,'#fece5f',3]]){
        const row=[[1,1],[-1,1],[-1,-1],[1,-1]];
        for(let j=0;j<4;j++){
          const a=row[j],b=row[(j+1)%4];
          g.quad(beam(t,...a),beam(t,...b),beam(q,...b),beam(q,...a),j===0 && t<.5?snow:col,j===0 && t<.5?5:mat);
        }
      }
      g.quad(beam(1,-1,-1),beam(1,-1,1),beam(1,1,1),beam(1,1,-1),sun,3);
      for(let j=0;j<3;j++){
        const f=.69+j*.078;
        g.quad(beam(f,-.73,-1.04),beam(f+.033,-.73,-1.04),beam(f+.033,.73,-1.04),beam(f,.73,-1.04),sun,3);
      }
    }
  }
  g.box(0,6.556,z,6.45,.095,.321,red,1);
  g.box(0,6.632,z,6.36,.069,.338,sun,3);
  for(let i=-2;i<=2;i++){
    const x=i*1.019;
    g.beam([x,6.772,z-.846],[x,6.772,z+.846],.144,blue,0,10);
    g.beam([x,6.888,z-.869],[x,6.888,z+.869],.074,snow,5,6);
    for(const s of [-1,1]){
      g.beam([x,6.772,z+.582*s],[x,6.772,z+.641*s],.154,sun,3,10);
      g.beam([x,6.772,z+.706*s],[x,6.772,z+.885*s],.15,sun,3,10);
      g.beam([x,6.772,z+.883*s],[x,6.772,z+.892*s],.114,black,3,10);
      const p=(u,v)=>[x+.097*u,6.772+.097*v,z+.895*s];
      inlay(g,p(-1,-1),p(1,-1),p(1,1),p(-1,1),3,0,.243);
    }
  }
}

// Octagonal offerings face the centre of the approach. There is no loose
// text in front of a round column. The plaque rests on the flat front facet.
export function appleOffering(g,x,z,green) {
  const coal='#251b2a',metal='#efaf55',stone='#797586',red='#b52917';
  const verts=(i,h,r)=>[x+r*Math.sin((i-.5)*Math.PI*.25),h,z+r*Math.cos((i-.5)*Math.PI*.25)];
  const rim=[
    [-.031,.574],[.097,.574,stone,2],[.152,.52,'#948999',2],[.184,.518,coal,1],
    [.199,.52,metal,3],[.245,.444,'#454254',2],[.28,.448,metal,3],[.302,.411,coal,1],
    [.736,.411,'#6c251f',15],[.758,.46,coal,1],[.782,.46,metal,3],[.849,.524,red,1],
    [.866,.596,metal,3],[.977,.596,null],[1.01,.62,metal,3],[1.041,.614,'#ae2d1a',1],
    [1.073,.598,'#e2edff',5],[1.089,.474,'#edf6ff',5],[1.089,.31,coal,1],[1.067,0,coal,1]
  ];
  for(let i=0;i<8;i++) {
    for(let k=1;k<rim.length;k++){
      const [h,r,c,mat]=rim[k], [lo,rad]=rim[k-1];
      const corners=[verts(i,lo,rad),verts(i+1,lo,rad),verts(i+1,h,r),verts(i,h,r)];
      if(!c) inlay(g,...corners,2);
      else if(!r) g.tri(...corners.slice(0,3),c,mat);
      else g.quad(...corners,c,mat);
    }
    const [a,,b]=verts(i,0,.419);
    g.box(a,.514,b,.036,.443,.025,metal,3,(i-.5)*Math.PI*.25);
    if(i%2===1) {
      const tile=(u,v)=>verts(i+u,.514+v*.12,.427);
      inlay(g,tile(.14,-1),tile(.86,-1),tile(.86,1),tile(.14,1),3,0,.244);
    }
  }
  const y=.518;
  g.box(x,y,z+.389,.349,.419,.05,metal,3);
  g.box(x,y,z+.413,.307,.39,.022,green?'#093b3b':'#571229',1);
  g.sign(green?'翠':'紅',x,y,z+.427,.226,.285,'#fff2c8');
  for(const k of [-1,1]) for(const j of [-1,1]){
    const a=x+k*.123,b=y+j*.162,c=z+.426;
    g.quad([a-.017,b,c],[a,b+.021,c],[a+.017,b,c],[a,b-.021,c],metal,3);
  }
  g.apple(x,1.537,z,.516,green);
  // A contact ring in the gilded tray under the fruit.
  g.cyl(x,1.103,z,.423,.427,.058,metal,3,16);
  g.cyl(x,1.137,z,.418,.395,.032,red,1,16);
  g.light(x,1.85,z+.78,2.16,.39);
}

// Compact, scalloped paper lanterns above the approach. One light per
// alternate fitting. No extra shader, material texture or draw submission.
export function festivalLine(g,side) {
  const x=side*9.89,z=13.28,cap='#231928',gold='#f8b859';
  g.cyl(x,2.325,z,.083,.058,4.65,'#951b11',15,7);
  g.cyl(x,4.586,z,.093,.093,.078,gold,3,7);
  g.cyl(x,4.68,z,.101,.033,.168,cap,0,7);
  const curve=t=>[side*(2.802+t*(9.89-2.802)),4.395+.115*t-3.87*t*(1-t),8.9+4.38*t];
  const nodes=[[0,.076],[.008,.139],[.104,.191],[.363,.191],[.459,.139],[.467,.076]];
  for(let i=0;i<10;i++) {
    g.beam(curve(i/10),curve((i+1)/10),.018,'#382436',0,4);
    if(i===0)continue;
    const [cx,cy,cz]=curve(i/10);
    const col=i%2?'#ffce75':side<0?'#a9e37d':'#ff5633';
    const at=(j,k)=>{
      const a=j*Math.PI*.25;
      return [cx+nodes[k][1]*Math.sin(a),cy-.137-nodes[k][0],cz+nodes[k][1]*Math.cos(a)];
    };
    g.beam([cx,cy,cz],[cx,cy-.151,cz],.017,cap,0,4);
    for(let j=0;j<8;j++){
      const u=(j+1)/8;
      for(let k=0;k<nodes.length-1;k++) {
        const a=at(j,k),b=at(j+1,k),c=at(j+1,k+1),d=at(j,k+1);
        if(k===0||k===4) g.quad(a,b,c,d,cap);
        else g.patch(a,b,c,d,col,13,j/8,nodes[k][0]/.467,u,nodes[k+1][0]/.467);
      }
      g.tri([cx,cy-.604,cz],at(j,5),at(j+1,5),cap);
    }
    if(i%2) g.light(cx,cy-.372,cz,1.42,.46,1.63+i*.106);
  }
}
