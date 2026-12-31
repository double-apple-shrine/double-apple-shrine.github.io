import { ridgeOrnaments, inlay } from './joinery.js';
import { sacredRope, paperLamp, sanctuaryDrape, kadomatsu } from './festival.js';
// 木造の拝殿。参道側が +Z、軒と唐破風の曲面も実際の立体で組む。
export function buildHall(g) {
  const red = '#cd4024', vermilion = '#f45529', lacquer = '#7a211b';
  const wood = '#69321f', cedar = '#ac552d', dark = '#391f21';
  const bronze = '#bb6722', gold = '#ffbf46', gilt = '#ffe69d';
  const ink = '#1a1928', tile = '#35435e', snow = '#e2eeff';
  const sides = [-1, 1];
  function panel(x, y, z, w, h, color, mat = 1) {
    const l = x - w / 2, r = l + w, b = y - h / 2, t = b + h;
    g.quad([l,b,z], [r,b,z], [r,t,z], [l,t,z], color, mat);
  }
  function diamond(x, y, z, w, h, color) {
    g.quad([x,y-h,z], [x+w,y,z], [x,y+h,z], [x-w,y,z], color, 3);
  }

  // 石段・縁側と高欄
  g.shadow(0, -9.6, 6.1, 4.5, 0.8);
  g.box(0, .27, -9.76, 9.58, .54, 5.95, '#62565b', 2);
  g.box(0, .55, -9.76, 9.94, .21, 6.19, dark, 1);
  g.box(0, .68, -9.76, 10.14, .12, 6.34, cedar, 1);
  for (let i = 0; i < 4; i++) {
    const y = .18 * i, z = -5.75 - .29 * i;
    g.box(0, y/2 + .085, z, 3.94, y+.17, .31, '#817578', 2);
    g.box(0, y + .16, z, 4, .045, .345, '#b8afaa', 2);
    for (const s of sides) {
      g.box(1.94*s, y+.2, z, .27, .09, .34, snow, 5);
      g.box(2.01*s, y/2+.09, z, .25, y+.18, .3, '#595263', 2);
    }
  }
  for (const s of sides) {
    g.box(s*3.56, .75, -6.74, 2.96, .04, .28, snow, 5);
    g.box(s*3.54, .37, -6.73, 2.94, .12, .17, lacquer, 1);
    for (const y of [.92, 1.19]) g.box(s*3.5, y, -6.85, 2.92, .083, .085, red, 1);
    g.box(s*3.5, 1.36, -6.85, 3.13, .093, .14, lacquer, 1);
    g.box(s*3.5, 1.423, -6.85, 3.09, .04, .135, snow, 5);
    for (let j=0; j<=10; j++) {
      const x = s*(2.09+j*.281);
      if (j%5) {
        g.box(x, 1.05, -6.85, .047, .57, .046, red, 1);
      } else {
        g.box(x, 1.09, -6.85, .148, .74, .148, vermilion, 1);
        g.box(x, 1.46, -6.85, .18, .083, .18, ink);
        g.cyl(x, 1.54, -6.85, .078, .026, .1, gold, 3, 8);
      }
    }
  }

  // 格子戸・障子。光の奥に暗い土壁を置き、格子は前面に刻む。
  g.box(0, 2.33, -10.44, 8.98, 3.2, 4.14, wood, 1);
  for (const s of sides) {
    for (let n=0; n<2; n++) {
      const x=s*(2.065+n*1.61);
      const Y=-8.335, left=x-.786, right=x+.786;
      const reverse=n===0?s>0:s<0;
      g.patch([left,1.232,Y],[right,1.232,Y],[right,3.121,Y],[left,3.121,Y],
        '#ffe79c',18,reverse?.49:.012,.989,reverse?.012:.49,.01);
      // Timber mullion with a low carved transom behind the rail.
      g.box(x,2.198,-8.291,.052,1.926,.043,dark,1);
      inlay(g,[left,.845,-8.287],[right,.845,-8.287],[right,1.149,-8.287],[left,1.149,-8.287],1);
      inlay(g,[left,3.494,-8.254],[right,3.494,-8.254],[right,3.677,-8.254],[left,3.677,-8.254]);
      for (let j=-5; j<=5; j++) {
        panel(x+j*.141, 2.18, -8.326, j%5 ? .022 : .05, 1.97, wood);
      }
      for (let j=0; j<=8; j++) {
        panel(x, 1.243+j*.235, -8.32, 1.55, j%4 ? .025 : .05, dark);
      }
      g.box(x, 1.22, -8.28, 1.6, .1, .13, red, 1);
      g.box(x, 3.17, -8.28, 1.6, .14, .14, red, 1);
      panel(x, .99, -8.34, 1.23, .29, cedar);
    }
    const d = .623*s;
    g.box(d, 2.06, -8.29, 1.22, 2.6, .16, lacquer, 15);
    for (const y of [1.28, 2.08, 2.88]) {
      panel(d, y, -8.201, .97, .673, '#9d4223');
      panel(d, y, -8.197, .906, .608, '#5b2a20',15);
      for(let b=-2;b<=2;b++) {
        panel(d+.177*b, y, -8.191, .166, .555, b%2?'#81361e':'#733224',15);
      }
      for(const t of sides) {
        panel(d,y+t*.282,-8.188,.891,.018,bronze,3);
        panel(d+t*.443,y,-8.188,.018,.586,bronze,3);
        diamond(d+.389*t,y,-8.177,.063,.104,bronze);
      }
      for (const edge of sides) {
        panel(d+edge*.55, y+.33, -8.18, .117, .084, gold, 3);
      }
    }
    for (const i of [-1,1]) {
      g.box(d+i*.539, 2.06, -8.178, .028, 2.54, .032, bronze, 3);
    }
    for (let j=0; j<3; j++) {
      const y=1.05+j*1.025;
      panel(s*1.057,y,-8.147,.33,.087,ink,3);
      diamond(s*.886,y,-8.146,.079,.084,gold);
    }
    diamond(s*.161,1.95,-8.142,.109,.175,bronze);
    g.ell(s*.161,1.95,-8.115,.071,.076,.07,gold,3,8,4);
  }
  g.box(0,3.34,-8.18,9.37,.22,.295,red,1);
  g.box(0,3.46,-8.18,9.4,.045,.34,gold,3);
  for (let j=-2; j<=2; j++) {
    diamond(j*.465, 3.59, -8.23, .207, .1, bronze);
    diamond(j*.465, 3.59, -8.224, .126, .068, dark);
  }
  g.box(0, 3.84, -9.85, 9.72, .34, 5.72, dark, 1);
  g.box(0, 3.83, -6.95, 9.98, .19, .24, red, 1);
  g.box(0, 3.95, -6.95, 10.03, .061, .26, bronze, 3);

  function pillar(x,z,top,r) {
    g.box(x, .82, z, r*2.47, .16, r*2.47, '#96807a', 2);
    g.cyl(x, (top+.83)/2, z, r, r*.96, top-.83, red, 15, 12);
    for (const y of [1.04,top-.28]) {
      g.cyl(x, y, z, r*1.09, r*1.09, .19, '#3b2221', 3, 8);
      for (const s of sides) g.cyl(x,y+s*.089,z,r*1.12,r*1.12,.021,gold,3,8);
      diamond(x, y, z+r*1.11, r*.36, .069, gold);
    }
    // 斗栱の奥行きを段ごとに広げる
    g.box(x,top-.127,z,r*2.47,.137,r*2.47,vermilion,1);
    g.box(x,top-.023,z,r*3.82,.075,r*2.31,bronze,3);
    g.box(x,top+.055,z,r*2.9,.09,r*4.71,lacquer,1);
    g.box(x,top+.148,z,r*5.7,.123,r*2.73,red,1);
    for (const s of sides) {
      g.box(x+s*r*2.01,top+.06,z,r*.77,.102,r*2.92,vermilion,1);
      g.box(x+s*r*2.01,top+.06,z+r*1.48,r*.57,.078,.035,gilt,3);
    }
  }
  for (const s of sides) {
    for (const x of [1.264,2.87,4.5]) pillar(x*s,-8.07,3.55,.173);
    pillar(4.52*s,-7.165,3.57,.178);
    pillar(1.695*s,-6.88,3.373,.164);
  }

  // 回り込んだときに見える脇障子
  for (const s of sides) {
    for (let k=0; k<3; k++) {
      const z = -9.02-k*1.375;
      g.box(s*4.505, 2.14, z, .05, 1.79, 1.18, '#ffb95b', 4);
      const u=s*4.535,v=s*4.605;
      g.patch([u,1.244,z-.587],[u,1.244,z+.587],[u,3.037,z+.587],[u,3.037,z-.587],
        '#ffffff',18,k%2?.49:.01,.985,k%2?.01:.49,.011);
      inlay(g,[v,3.144,z-.59],[v,3.144,z+.59],[v,3.371,z+.59],[v,3.371,z-.59],0);
      inlay(g,[v,.861,z-.59],[v,.861,z+.59],[v,1.118,z+.59],[v,1.118,z-.59],1);
      g.box(s*4.526,3.225,z,.129,.25,1.24,dark,1);
      g.box(s*4.526,.99,z,.129,.25,1.24,wood,1);
      for (let j=-3; j<=3; j++) {
        const x=s*4.553, h=2.14+j*.246, d=z+j*.152;
        g.quad([x,h-.018,z-.595],[x,h-.018,z+.595],[x,h+.018,z+.595],[x,h+.018,z-.595],wood,1);
        const a=s*4.546;
        g.quad([a,1.22,d-.015],[a,1.22,d+.015],[a,3.06,d+.015],[a,3.06,d-.015],wood,1);
      }
      g.box(s*4.5, 2.18, z-.67, .24, 2.95, .19, red, 1);
    }
    // Warm light from the shoji falls on the snow at either side.
    g.light(4.917*s,1.861,-9.621,3.54,.643);
    for (const y of [1.2,3.08,3.4]) g.box(s*4.54,y,-10.45,.18,.11,4.31,red,1);
  }

  // 寄棟。軒端を反らせ、野地・瓦・雪を別の面として張る。
  const ridgeZ = -9.704;
  function hip(axis, s, u, t, dy = 0) {
    const a = 5.151 - 1.911*t, b = 3.204*(1-t);
    const y = 4.129 + 2.16*t**1.5 + .505*(1-t)*(axis ? 1 : u**6) + dy;
    return axis ? [s*a,y,ridgeZ+b*u] : [a*u,y,ridgeZ+s*b];
  }
  function surface(sample, n, color, mat, pointEnd=false) {
    for (let i=0; i<n; i++) {
      const p = i/n, q = (i+1)/n;
      if (pointEnd) g.tri(sample(p,0),sample(q,0),sample(q,1),color,mat);
      else g.quad(sample(p,0),sample(q,0),sample(q,1),sample(p,1),color,mat);
    }
  }
  for (const s of sides) {
    for (const axis of [0,1]) {
      const slope = (...args) => hip(axis, s, ...args);
      const count = axis ? 12 : (s>0 ? 26 : 12);
      // One continuous snow profile shared by the lip and all roof faces.
      const mantle=(u,t)=>{
        const [x,y,z]=slope(u,.025+.975*t,.123);
        const drift=.046+.032*Math.sin(2.78*x+.67*z)+.016*Math.cos(6.47*z-7.35*x);
        return [x,y+(1-t)*drift,z];
      };
      surface((p,v)=>{
        const [x,y,z] = slope(2*p-1,0,-.214);
        return v ? [x,y,z] : [x*.911,3.916,ridgeZ+(z-ridgeZ)*.72];
      },count,dark,1);
      for (const [low,high,color,mat] of [
        [-.214,-.147,lacquer,1],[-.147,-.116,gold,3],[-.116,.014,ink,0],[.014,.078,tile,0]
      ]) {
        surface((p,v)=>slope(2*p-1,0,v?high:low),count,color,mat);
      }
      // 片側ごとに面を折り上げ、雪の下から瓦の縁を出す。
      for (let row=0; row<6; row++) {
        const pointEnd=axis && row===5;
        surface((p,v)=>slope(2*p-1,(row+v)/6,.077),count, '#7182a1', 0, pointEnd);
        surface((p,v)=>mantle(2*p-1,(row+v)/6),count, snow, 5, pointEnd);
      }
      surface((p,v)=>v?mantle(2*p-1,0):slope(2*p-1,.025,.077),count,'#bfd2ec',5);
      if (s===1 || axis) {
        for (let i=0; i<count; i++) {
          const u = (i+.5)*2/count-1;
          const [x,y,z]=slope(u,0,-.238);
          // 軒裏の木口と瓦筋
          g.box(x-(axis?s*.36:0),y,z-(axis?0:.36),axis?.81:.124,.11,axis?.124:.81,cedar,1);
          g.box(x+(axis?s*.046:0),y,z+(axis?0:.046),axis?.019:.084,.069,axis?.084:.019,gilt,3);
          if (!axis) {
            surface((p,v)=>slope(u+(v-.5)*.012,p,.133),6,'#b6cae6',5);
          }
        }
      }
    }
    for (const d of sides) {
      for (let i=0; i<6; i++) {
        g.beam(hip(0,s,d,i/6,.117),hip(0,s,d,(i+1)/6,.117),.087,tile,0,6);
      }
    }
    g.box(s*3.26,6.508,ridgeZ,.275,.48,.42,ink);
    g.box(s*3.26,6.76,ridgeZ,.33,.068,.427,snow,5);
    diamond(s*3.26,6.516,ridgeZ+.218,.104,.139,gold);
  }
  g.box(0,6.427,ridgeZ,6.797,.234,.324,tile);
  g.box(0,6.574,ridgeZ,6.771,.083,.338,snow,5);
  ridgeOrnaments(g,ridgeZ);
  // Separate swept lower eaves in front of the primary eaves. Their profile
  // remains visible from the gate, while the bracket sets show up close.
  for(const side of sides) {
    const pt=(u,y,z)=>[side*(2.18+3.21*u),y+.508*u**3.77,z+.046*u];
    for(let i=0;i<15;i++){
      const u=i/15,v=(i+1)/15;
      for(const [y,h,z,col,k] of [[3.646,.109,-6.733,red,1],[3.755,.038,-6.705,gold,3],
        [3.793,.119,-6.675,ink,0],[3.912,.053,-6.659,tile,0]]) {
        g.quad(pt(u,y,z),pt(v,y,z),pt(v,y+h,z),pt(u,y+h,z),col,k);
      }
      g.quad(pt(u,3.964,-6.66),pt(v,3.964,-6.66),pt(v,4.05,-7.181),pt(u,4.05,-7.181),tile);
      g.quad(pt(u,3.649,-6.748),pt(v,3.649,-6.748),pt(v,3.615,-7.49),pt(u,3.615,-7.49),dark,1);
      const x=(u+v)*.5;
      const [a,b,c]=pt(x,3.618,-6.935);
      g.box(a,b,c,.091,.094,.496,lacquer,1);
      g.box(a,b,c+.249,.074,.074,.031,gold,3);
      g.box(a,b,c+.266,.039,.039,.01,ink,3);
      inlay(g,pt(x-.019,3.811,-6.662),pt(x+.019,3.811,-6.662),pt(x+.019,3.895,-6.662),pt(x-.019,3.895,-6.662),3,0,.242);
    }
    g.quad(pt(1,3.646,-6.736),pt(1,3.968,-6.66),pt(1,4.043,-7.182),pt(1,3.62,-7.49),lacquer,1);
    // A suspended hexagonal lantern with cut corner rails.
    const x=3.42*side,z=-7.037;
    g.cyl(x,3.428,z,.016,.016,.484,bronze,3,7);
    g.cyl(x,3.171,z,.239,.047,.179,'#19353b',3,6);
    g.cyl(x,3.099,z,.236,.258,.04,gold,3,6);
    g.cyl(x,2.914,z,.153,.168,.329,'#ffd794',4,6);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      g.cyl(x+.163*Math.cos(a),2.921,z+.163*Math.sin(a),.013,.016,.368,ink,3,4);
    }
    for(const y of [2.812,3.022])g.cyl(x,y,z,.17,.17,.021,bronze,3,6);
    g.cyl(x,2.755,z,.188,.157,.055,gold,3,6);
    g.cyl(x,2.689,z,.042,.197,.089,'#17353c',3,6);
    g.cyl(x,2.574,z,.026,.04,.148,gold,3,6);
    g.light(x,2.926,z+.21,2.69,.54);
  }

  // 唐破風。拝殿正面の軒先を手前に張り出す。
  function curve(u) {
    return 4.073 + 1.009*(1+Math.cos(Math.PI*u))*.5 + .285*u**8;
  }
  function arch(p,dy,z) {
    const u=p*2-1;
    const drift=dy>.04 ? .048+.031*Math.cos(7.78*u+.81)+.022*Math.cos(22.07*u-.32) : 0;
    return [u*2.373,curve(u)+dy+drift,z];
  }
  // 地垂木と妻の鏡板
  surface((p,v)=>v ? arch(p,-.253,-6.267) : [(2*p-1)*2.373,3.547,-6.267],28,wood,1);
  surface((p,v)=>arch(p,-.272,v?-6.2:-8.12),28,dark,1);
  surface((p,v)=>arch(p,.047,v?-6.041:-8.12),28,snow,5);
  for(const [y,z1,z2,col,k] of [
    [-.348,-6.281,-6.184,wood,1],[-.306,-6.184,-6.179,gold,3],
    [-.129,-6.179,-6.167,bronze,3],[-.098,-6.167,-6.131,ink,0],
    [-.01,-6.131,-6.037,tile,0]
  ])surface((p,v)=>arch(p,y,v?z1:z2),28,col,k);
  for (const [a,b,z,color,mat] of [
    [-.349,-.306,-6.184,gold,3],[-.306,-.129,-6.179,lacquer,1],
    [-.129,-.098,-6.167,gold,3],[-.098,-.01,-6.131,ink,0],[-.01,.049,-6.037,snow,5]
  ]) {
    surface((p,v)=>arch(p,v?b:a,z),28,color,mat);
  }
  for (const s of sides) {
    g.quad(arch(s<0?0:1,-.348,-6.18), arch(s<0?0:1,-.348,-8.12),
      arch(s<0?0:1,.049,-8.12), arch(s<0?0:1,.049,-6.038),ink);
    for (let i=0; i<3; i++) {
      const x=s*(1.959+i*.123);
      diamond(x,curve(x/2.373)-.213,-6.156,.054,.081,gold);
    }
  }
  g.box(0, 3.565, -6.824, 4.649, .247, .996, lacquer, 1);
  g.box(0, 3.643, -6.791, 4.734, .062, 1.083, vermilion, 1);
  g.box(0, 3.476, -6.78, 4.746, .041, 1.114, gold, 3);
  // Vine scrolls on the red arch, staggered plaques below.
  for(let j=0;j<40;j++) {
    const a=j/40,b=(j+1)/40,lo=j%5*.2;
    inlay(g,arch(a,-.294,-6.16),arch(b,-.294,-6.16),
      arch(b,-.14,-6.16),arch(a,-.14,-6.16),0,lo,lo+.2);
  }
  for(const side of sides){
    const sidePoint=(u,y)=>[side*(.211+u),y,-6.242];
    inlay(g,sidePoint(0,3.474),sidePoint(1.385,3.474),sidePoint(1.385,3.611),sidePoint(0,3.611),1);
    for(const k of [2.246,1.851]) {
      g.box(k*side,3.435,-6.371,.181,.113,.287,lacquer,1);
      g.box(k*side,3.443,-6.173,.203,.075,.191,red,1);
      g.box(k*side,3.443,-6.071,.156,.056,.023,gilt,3);
    }
    // Brackets cut back from the sign to preserve the readable centre.
    const curl=(x,y,z)=>[side*x,y,z];
    for(let n=0;n<14;n++){
      const at=(a,b)=>{
        const t=a/14,ang=t*5.31-1.13,r=.141*(1-t*.68)+b*.035;
        return curl(1.464+Math.cos(ang)*r,3.878+Math.sin(ang)*r,-6.119);
      };
      g.quad(at(n,0),at(n+1,0),at(n+1,1),at(n,1),gold,3);
    }
  }
  // 金物と神額
  for (const s of sides) {
    for (let i=0; i<6; i++) {
      const x=s*(.224+i*.265);
      const y=curve(x/2.373)-.438;
      diamond(x,y,-6.188,.136,.085,bronze);
      diamond(x,y,-6.18,.086,.053,gold);
    }
    g.box(s*1.959,3.558,-6.212,.572,.184,.058,bronze,3);
    diamond(s*1.959,3.555,-6.179,.096,.086,gilt);
  }
  // 深い色の蟇股と縁取り。軒の影に稜線が見えるようにする。
  for(const s of sides) {
    for(let i=0;i<6;i++) {
      const x=s*(1.249+.153*i);
      g.box(x,3.795,-6.284,.074,.227,.246,ink,1);
      diamond(x,3.801,-6.15,.041,.061,gilt);
    }
  }
  for(let i=-7;i<=7;i++) {
    const a=i*Math.PI/8;
    const pt=(u,v)=>[Math.sin(u)*v,4.644+Math.cos(u)*v*.84,-6.13];
    g.quad(pt(a,.076),pt(a-.151,.179),pt(a,.222),pt(a+.15,.18),i%2?gold:bronze,3);
  }
  diamond(0,4.639,-6.116,.141,.142,gold);
  diamond(0,4.639,-6.11,.119,.115,lacquer);
  diamond(0,4.639,-6.107,.074,.073,gilt);
  g.box(0,3.928,-6.141,2.319,.593,.132,dark,1);
  g.box(0,3.928,-6.063,2.254,.534,.048,gold,3);
  g.box(0,3.928,-6.031,2.198,.484,.038,ink);
  for (const s of sides) {
    diamond(s*.94,3.928,-6,.071,.096,gold);
    diamond(s*.94,3.928,-5.996,.035,.054,lacquer);
  }
  g.sign('双亜布留神社',0,3.929,-5.997,1.753,.357,'#fff3c2');

  // Layered diamond and flower ornaments, separate from the sign glyphs.
  for(const s of sides) {
    g.box(1.121*s,3.965,-5.996,.025,.458,.016,'#edb75f',3);
    for(const t of sides){
      g.box(1.036*s,3.928+.243*t,-5.987,.19,.039,.028,gilt,3);
      diamond(1.085*s,3.928+.207*t,-5.965,.047,.046,bronze);
      diamond(1.085*s,3.928+.207*t,-5.958,.027,.027,gilt);
    }
    for(const i of [1,2]) {
      const xx=s*(.11+i*.228);
      const y=4.286+(i===1?.131:0);
      diamond(xx,y,-6.137,.081,.084,bronze);
      diamond(xx,y,-6.126,.038,.046,gilt);
    }
    for(const j of [0,1]){
      const xx=s*(2.783+1.403*j),zz=-6.783;
      inlay(g,[xx-.584,.936,zz],[xx+.584,.936,zz],[xx+.584,1.153,zz],[xx-.584,1.153,zz],1);
    }
    // A pair of climbing handrails set just outside the approach to the box.
    const xx=s*1.791;
    for(let j=0;j<3;j++) {
      const h=.269+j*.236,z=-5.769-j*.405;
      g.box(xx,h+.29,z,.104,.678,.115,red,15);
      for(const dy of [.028,.491]) g.box(xx,h+dy,z,.134,.091,.137,ink,1);
      g.box(xx,h+.562,z,.132,.045,.141,gold,3);
      if(!j) {
        g.cyl(xx,h+.76,z,.091,.075,.206,ink,3,10);
        g.cyl(xx,h+.799,z,.111,.109,.042,gold,3,10);
        g.ell(xx,h+.91,z,.095,.111,.095,bronze,3,12,6);
        g.cyl(xx,h+.994,z,.044,.012,.063,gilt,3,8);
      }
    }
    for(const dy of [.394,.857]) {
      g.beam([xx,dy,-5.715],[xx,dy+.574,-6.741],.058,red,1,8);
      g.beam([xx,dy+.058,-5.713],[xx,dy+.632,-6.747],.022,dy>.6?snow:gold,dy>.6?5:3,6);
    }
  }

  // 正月飾りと、双つ林檎の紋を染めた神前幕
  sanctuaryDrape(g);
  for(const s of sides) {
    const x=s*2.088,z=-6.448;
    g.cyl(x,3.311,z,.02,.02,.411,dark,3,6);
    paperLamp(g,x,2.767,z,.219,.674,'#ffcd72');
    g.light(x,2.77,z+.141,3.13,.91,s>0 ? .8 : 1.09);
    g.box(s*1.969,.677,-6.372,.586,.141,.59,wood,1);
    g.box(s*1.969,.758,-6.372,.615,.037,.601,snow,5);
    kadomatsu(g,s*1.969,.782,-6.372);
  }
  sacredRope(g,0,3.174,-6.332,1.709,.25,[-.688,-.296,.345,.727],[-.92,-.483,.523,.927]);

  // 本坪鈴と紅白の鈴緒
  const bellZ = -6.357;
  g.cyl(0,3.185,bellZ,.047,.047,.598,bronze,3,8);
  g.cyl(0,3.061,bellZ,.093,.066,.119,gold,3);
  g.ell(0,2.78,bellZ,.279,.275,.279,'#d19a42',3,16,10);
  g.cyl(0,2.795,bellZ,.289,.289,.081,bronze,3,16);
  g.cyl(0,2.801,bellZ,.303,.303,.04,gilt,3,16);
  g.ell(0,2.662,bellZ+.251,.042,.043,.012,ink,0,8,5);
  // Bend the slit along the bell. Keep the 24 faces of the old straight rod
  // so the baked corner colours of the cord and offering box still align.
  const lip=(dx,a)=>[dx,2.78-.278*Math.sin(a),bellZ+.282*Math.cos(a)];
  for(let i=0;i<12;i++){
    const a=.445+i*.093,b=a+.093;
    g.quad(lip(-.011,a),lip(.011,a),lip(.011,b),lip(-.011,b),ink);
  }
  // 紅白の縄は表面ごとひねり、斜めから見ても縞が続く。
  for (let j=0; j<10; j++) {
    surface((u,v)=>{
      const a = (u*3.7+(v+j)/10)*Math.PI*2;
      return [.056*Math.cos(a),1.716+u*.846,bellZ+.056*Math.sin(a)];
    },30,j<4 ? '#d41c15' : '#fff2d5',1);
  }
  g.cyl(0,1.7,bellZ,.07,.07,.092,gold,3);
  g.box(0,1.614,bellZ,.19,.124,.185,cedar,1);
  diamond(0,1.616,bellZ+.096,.059,.043,gilt);
  g.cyl(0,1.462,bellZ,.091,.066,.196,'#e7a33b',1,10);
  g.light(0,2.07,-5.69,3.07,.67);

  // 賽銭箱と、左右の三方に供えた緑と赤のりんご
  g.box(0,.656,-6.436,1.332,.598,.519,wood,1);
  g.box(0,.827,-6.436,1.5,.226,.659,dark,1);
  g.box(0,1.045,-6.436,1.387,.344,.594,cedar,1);
  g.box(0,1.18,-6.436,1.481,.065,.648,wood,1);
  g.box(0,1.219,-6.436,1.424,.022,.595,ink);
  for (let j=-6; j<=6; j++) {
    g.box(j*.102,1.24,-6.436,.052,.057,.61,cedar,1);
  }
  for (const s of sides) {
    g.box(0,1.237,-6.436+s*.323,1.539,.102,.082,'#cd793e',1);
    g.box(.728*s,1.237,-6.436,.082,.102,.655,'#cd793e',1);
    g.box(.656*s,1.049,-6.115,.086,.324,.074,bronze,3);
    g.box(.701*s,1.237,-6.067,.132,.107,.027,gold,3);
    diamond(.429*s,1.041,-6.127,.084,.081,gold);
    const x = s*1.122;
    g.box(x,.929,-6.876,.441,.381,.426,cedar,1);
    g.ell(x,.936,-6.658,.085,.06,.009,dark,0,8,4);
    g.box(x,1.152,-6.876,.753,.109,.588,'#e8974e',1);
    g.box(x,1.212,-6.876,.669,.02,.52,'#fff3de');
    g.pair(x,1.363,-6.876,.164);
  }
  panel(0,1.043,-6.135,1.202,.281,'#9d4624',1);
  for(const s of sides) {
    panel(0,1.043+s*.122,-6.13,1.168,.013,bronze,3);
    panel(0,.829+s*.073,-6.101,1.425,.012,bronze,3);
    for(const t of sides) {
      diamond(s*.661,1.043+t*.106,-6.065,.024,.024,gilt);
      diamond(s*.522,1.043+t*.094,-6.115,.036,.021,gilt);
    }
    diamond(s*.429,1.041,-6.121,.053,.05,lacquer);
    diamond(s*.429,1.041,-6.118,.026,.026,gilt);
  }
  for(const s of sides){
    const x=.578*s;
    g.box(x,.671,-6.147,.183,.149,.092,ink,1);
    g.box(x,.743,-6.116,.204,.035,.056,gold,3);
    for(const k of [0,1]) {
      const left=k?.047:.348;
      inlay(g,[s*left,.773,-6.098],[s*(left+.294),.773,-6.098],[s*(left+.294),.873,-6.098],[s*left,.873,-6.098],2,0,.718);
    }
  }
  g.sign('奉 納',0,1.043,-6.119,.586,.259,'#fff2c4');

  // 右の三方を挟む二本の柱に、小さな雪よけの付いた立札を掛ける。
  // 柱は縁側に立て、中央の鈴緒と賽銭箱の前は空ける。
  const boardX=1.18, boardY=1.94, boardZ=-6.68;
  for(const s of sides) {
    const x=boardX+s*.432;
    g.box(x,1.446,boardZ,.062,1.412,.074,wood,1);
    g.box(x,1.605,boardZ,.074,.042,.085,gold,3);
    g.box(x,.829,boardZ,.096,.178,.106,lacquer,1);
  }
  g.box(boardX,boardY,boardZ+.066,1.132,.484,.095,lacquer,1);
  panel(boardX,boardY,boardZ+.119,1.095,.45,gold,3);
  panel(boardX,boardY,boardZ+.125,1.042,.405,ink);
  for(const s of sides)diamond(boardX+s*.418,boardY,boardZ+.132,.039,.058,gold);
  g.sign('参拝',boardX,boardY,boardZ+.131,.684,.372,'#fff3c2');
  g.box(boardX,2.192,boardZ+.058,1.248,.059,.218,wood,1);
  g.box(boardX,2.235,boardZ+.055,1.264,.037,.231,snow,5);
}
