import { placeShisha } from './shisha.js';
import { winterDetails } from './winterDetails.js';
import { shadeTimber } from './shadows.js';
import { foliage, winterPlum } from './winter.js';
import { inlay, appleOffering, festivalLine } from './joinery.js';
import { sacredRope, paperLamp, stoneLantern } from './festival.js';
import { host, placePriest, shopSign } from './priest.js';
import { buildHall } from './hall.js';
import { buildMonument } from './monument.js';
import { viewingRail, visitors } from './visitors.js';

export const groundsBounds = [-9.5,-10,9.5,18.6];
export const stations = {
  gate:  { name:'鳥居', x:0, z:7.2, yaw:.155, pitch:-.13 },
  basin: { name:'手水舎', x:-4.76, z:8, yaw:0, pitch:-.113 },
  hall:  { name:'拝殿', x:0, z:-1.25, yaw:0, pitch:.122 },
  slips: { name:'おみくじ処', x:4.65, z:.96, yaw:0, pitch:-.02 },
  eden:  { name:'林檎の碑', x:5.45, z:8.25, yaw:-.031, pitch:-.10 },
  back:  { name:'碑の裏', x:4.7, z:-1.43, yaw:Math.PI, pitch:-.21 },
  grove: { name:'願いの林檎', x:-5.63, z:-.55, yaw:0, pitch:-.236 },
  entry: { name:'入口', x:0, z:17.62, yaw:0, pitch:.13 },
};

export function buildGrounds(g) {
  const red='#e23c23', deep='#842511', dark='#291b27', gold='#efae47', wood='#7d3821',
    stone='#7b7883', snow='#eaf4ff', white='#fff1d1', teal='#203d49';
  let seed = 227;
  function rand() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const blocks = [];
  function block(x,z,w,d) {
    blocks.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  }
  const { box, cyl, beam, ell, tri, quad, apple, pair, light, shadow, sign } = g;
  function post(x,z,h,r) {
    cyl(x,h/2,z,r,r*.93,h,red,15,r>.18?16:8);
    cyl(x,.23,z,r*1.18,r*1.18,.46,dark,3);
    for (const y of [.08,.44,h-.21]) cyl(x,y,z,r*1.22,r*1.22,.06,gold,3);
    shadow(x,z,r*2.8,r*2.8);
  }
  function gate() {
    const z=8.9;
    for(const side of [-1,1]) {
      const x=side*2.04;
      post(x,z,4.52,.219);
      cyl(x,.08,z,.39,.37,.16,stone,2,8);
      cyl(x,.174,z,.367,.31,.05,'#50495a',2,10);
      cyl(x,.214,z,.318,.271,.057,stone,2,10);
      cyl(x,.618,z,.227,.227,.301,dark,1,12);
      for(const h of [.722,.768,3.372,3.849,4.116]) {
        cyl(x,h,z,.239,.238,.039,gold,3,12);
      }
      for(const [lo,hi,r,band] of [[.474,.699,.235,2],[3.873,4.091,.226,1]]) {
        const ring=(j,h)=>[x+r*Math.sin(j*Math.PI/6),h,z+r*Math.cos(j*Math.PI/6)];
        for(let j=0;j<12;j++)inlay(g,ring(j,lo),ring(j+1,lo),ring(j+1,hi),ring(j,hi),
          band,(j%6)/6,(j%6+1)/6);
      }
      for(const h of [.594,3.939]) {
        for(let j=0;j<8;j++) {
          const a=j*Math.PI*.25;
          box(x+.224*Math.sin(a),h,z+.224*Math.cos(a),.059,.061,.025,gold,3,a);
        }
      }
      box(x,3.798,z,.774,.106,.295,deep,1);
      box(x,3.861,z,.698,.025,.308,gold,3);
      box(x,4.25,z,.66,.19,.66,dark,1);
      box(x,4.17,z,.57,.054,.58,gold,3);
      block(x,z,.62,.62);
      light(x,2.83,z+.3,2.32,.82);
      // A votive lantern with a leaf for each of the two apples.
      const lx=side*1.668;
      beam([lx,3.48,z+.26],[lx,2.928,z+.26],.016,gold);
      ell(lx,2.73,z+.26,.182,.207,.182,side<0?'#bbf545':'#ff4b3d',16,12,6,true);
      beam([lx,2.91,z+.26],[lx+side*.156,2.972,z+.21],.041,'#478e37');
      for(const y of [2.562,2.9]) cyl(lx,y,z+.26,.099,.092,.044,dark,1,8);
      cyl(lx,2.46,z+.26,.042,.019,.17,gold,1,6);
      for(const facing of [-1,1]) {
        const u=side*2.742;
        box(u,3.602,z,.101,.301,.265,dark,1);
        box(u+side*.052,3.602,z,.019,.239,.211,gold,3);
        box(u-side*.077,3.602,z+facing*.128,.034,.267,.018,gold,3);
      }
    }
    box(0,3.6,z,5.53,.27,.24,red,1);
    box(0,3.483,z+.124,5.48,.037,.017,gold,3);
    box(0,4.07,z,.38,.87,.31,deep,1);
    for(const s of [-1,1])for(const side of [-1,1]) {
      for(let i=0;i<2;i++) {
        const a=side*(.438+i*.672),b=a+side*.672,t=z+s*.125;
        inlay(g,[a,3.51,t],[b,3.51,t],[b,3.699,t],[a,3.699,t],1);
      }
      const r=z+s*.131;
      inlay(g,[2.275*side,3.493,r],[2.49*side,3.493,r],[2.49*side,3.705,r],[2.275*side,3.705,r],3,0,.244);
    }

    // Swept kasagi, lacquer fascia and snow cap.
    for(const [bottom,top,w,depth,col,mat] of [[4.3,4.58,3.03,.48,red,1],[4.57,4.64,3.13,.54,gold,3],
      [4.63,4.79,3.18,.59,dark,1],[4.79,4.873,3.14,.56,snow,5]]) {
      const p=(i,y,s)=>{
        const drift=mat===5 ? .5+.29*Math.sin(1.14*i+.6*s)+.21*Math.cos(i*2.48+.2) : 0;
        const cap=mat===5 && y===top;
        const lip=cap ? -.022+.046*drift : .057*drift;
        return [w*i/8,y+.24*(i/8)**4+(cap?.078:-.035)*drift,z+s*(depth/2+lip)];
      };
      for(let i=-8;i<8;i++) {
        for(const s of [-1,1]) quad(p(i,bottom,s),p(i+1,bottom,s),p(i+1,top,s),p(i,top,s),col,mat);
        for(const y of [bottom,top]) quad(p(i,y,-1),p(i+1,y,-1),p(i+1,y,1),p(i,y,1),col,mat);
      }
      for(const i of [-8,8]) quad(p(i,bottom,-1),p(i,bottom,1),p(i,top,1),p(i,top,-1),col,mat);
    }
    for(const s of [-1,1]){
      const p=(i,h)=>[3.03*i/16,h+.24*(i/16)**4,z+.244*s];
      for(let j=-16;j<16;j++) {
        const k=(j+16)%4;
        inlay(g,p(j,4.345),p(j+1,4.345),p(j+1,4.531),p(j,4.531),0,k/4,(k+1)/4);
      }
      for(const side of [-1,1]) {
        const q=side*2.032;
        box(q,4.035,z+s*.221,.335,.178,.058,dark,1);
        const t=z+s*.252;
        inlay(g,[q-.114,3.917,t],[q+.114,3.917,t],[q+.114,4.146,t],[q-.114,4.146,t],3,0,.244);
      }
    }
    sacredRope(g,0,2.996,z+.261,2.067,.413,[-.576,-.188,.252,.649],[-.978,-.435,0,.452,.978]);
    for(const s of [1,-1]) {
      box(0,3.98,z+s*.32,.95,.92,.11,gold,3);
      box(0,3.98,z+s*.39,.86,.83,.06,'#202331',1);
      pair(0,3.93,z+s*.45,.182,s);
      for(const k of [-1,1]) for(const t of [-1,1]) {
        const a=k*.393,h=3.98+t*.378,c=z+s*.43;
        box(a-k*.051,h,c,.158,.027,.016,gold,3);
        box(a,h-t*.053,c,.027,.156,.016,gold,3);
        const b=a-k*.052,dy=h-t*.054;
        quad([b-.036,dy,c],[b,dy+.045,c],[b+.036,dy,c],[b,dy-.045,c],gold,3);
      }
      for(const h of [3.669,4.303])box(0,h,z+s*.429,.476,.014,.009,gold,3);
    }
    for(const s of [-1,1]) {
      const x=s*1.39, z=11.48;
      block(x,z,.94,.97);
      shadow(x,z,1,.89,.84);
      appleOffering(g,x,z,s<0);
      festivalLine(g,s);
    }
  }
  function lamp(x,z) {
    block(x,z,.49,.49);
    shadow(x,z,.76,.62);
    if(Math.abs(x)<3) {
      stoneLantern(g,x,z);
      light(x,1.31,z,3.32,1.03);
      return;
    }
    cyl(x,.104,z,.39,.33,.205,stone,2,6);
    cyl(x,.53,z,.16,.12,.72,stone,2,6);
    cyl(x,.93,z,.24,.36,.16,stone,2,6);
    box(x,1.05,z,.64,.105,.64,teal,2);
    box(x,1.305,z,.427,.42,.426,'#ffd17a',4);
    for(const s of [-1,1]) for(const t of [-1,1]) box(x+s*.21,1.307,z+t*.21,.048,.45,.048,dark);
    cyl(x,1.6,z,.55,.3,.203,teal,2,4);
    cyl(x,1.758,z,.5,.14,.21,snow,5,4);
    cyl(x,1.93,z,.128,.05,.17,gold,3,7);
    light(x,1.31,z,3.32,1.1);
  }
  function canopy(x,z,w,name,colors) {
    const stall=name==='おみくじ', rise=stall?.45:.045;
    const darkTile='#283148';
    for(const s of [-1,1]) for(const t of [-1,1]) post(x+s*(w/2-.35),z+t*.62,2.55+rise,.093);
    for(const s of [-1,1]) {
      box(x,2.4+rise,z+s*.63,w-.23,.18,.19,red,1);
      box(x,2.3+rise,z+s*.63,w-.22,.031,.2,gold,3);
      // Curved sweep, a dark copper fascia, snow, and a line of exposed
      // rafter ends below the eaves. Leave the opening above the hat clear.
      const top=(i,h,u)=>{
        const drift=h===2.695 ? (.043+.022*Math.cos(x+1.78*i)+.021*Math.sin(x+.79*i))*(1-u) : 0;
        return [x+i*w/12,h+rise+.235*(i/6)**4+u*(.41+.186*u)+drift,z+s*((1-u)*1.1+.58*drift)];
      };
      for(let i=-6;i<6;i++) {
        const span=(lo,hi,d,col,k)=>quad(top(i,lo,d),top(i+1,lo,d),top(i+1,hi,d),top(i,hi,d),col,k);
        quad(top(i,2.55,0),top(i+1,2.55,0),top(i+1,2.55,1),top(i,2.55,1),dark,1);
        for(const u of [0,.5]){
          quad(top(i,2.695,u),top(i+1,2.695,u),top(i+1,2.695,u+.5),top(i,2.695,u+.5),snow,5);
          for(const offset of [.23,.74]){
            const j=i+offset;
            quad(top(j,2.703,u),top(j+.07,2.703,u),top(j+.07,2.703,u+.5),top(j,2.703,u+.5),'#bfcee3',5);
          }
        }
        span(2.46,2.537,0,deep,1);span(2.504,2.531,-.008,gold,3);
        span(2.537,2.647,0,darkTile,2);span(2.647,2.695,0,snow,5);
        const eave=(t,h)=>top(t,h,-.013);
        for (const j of [i+.09,i+.57])inlay(g,eave(j,2.532),eave(j+.333,2.532),eave(j+.333,2.644),eave(j,2.644),3,0,.244);
        const [dx,h,dz]=top(i+.5,2.405,.263);
        box(dx,h,dz,.112,.089,.481,wood,1);
        box(dx,h,dz+s*.242,.084,.058,.019,'#fcbe6a',3);
        box(dx,h,dz+s*.255,.048,.026,.008,deep,1);
      }
      for(const i of [-6,6]) {
        beam(top(i,2.582,0),top(i,2.582,1),.09,darkTile,1,8);
        beam(top(i,2.654,0),top(i,2.654,1),.042,snow,5,6);
      }
      const lx=x+s*(w/2-.535);
      beam([lx,2.14+rise,z+.89],[lx,2.53+rise,z+.89],.021,dark);
      paperLamp(g,lx,1.938+rise,z+.89,.195,.54,colors[s<0?0:1]);
      const u=x+s*(w/2-.357);
      inlay(g,[x+s*.28,2.334+rise,z+.733],[u,2.334+rise,z+.733],[u,2.465+rise,z+.733],[x+s*.28,2.465+rise,z+.733],0);
      const hook=x+s*(w/2-.359);
      box(hook,2.226+rise,z+.641,.394,.132,.34,deep,1);
      box(hook,2.162+rise,z+.641,.289,.042,.287,gold,3);
      box(hook,2.091+rise,z+.641,.246,.09,.242,wood,1);
      box(hook,3.357+rise,z,.217,.234,.244,darkTile,2);
      box(hook,3.506+rise,z,.231,.064,.257,snow,5);
      box(hook,3.347+rise,z+.13,.121,.083,.024,gold,3);
      // Light the counter first, then the hall and the water pavilion.
      light(lx,1.968+rise,z+1.002,2.24,.73,stall ? (s<0 ? 0 : .42) : (s>0 ? 1.38 : 1.55));
    }
    for(let i=-6;i<6;i++) {
      const at=(j,h,d)=>[x+j*w/12,h+rise+.223*(j/6)**4,z+d];
      for(const t of [-1,1])quad(at(i,3.232,.089*t),at(i+1,3.232,.089*t),at(i+1,3.356,.089*t),at(i,3.356,.089*t),darkTile,2);
      quad(at(i,3.356,-.098),at(i+1,3.356,-.098),at(i+1,3.356,.098),at(i,3.356,.098),snow,5);
    }
    if(name==='おみくじ') {
      // 軒先の額。下辺を神主の烏帽子より上に保ち、左右の提灯を避ける。
      const y=shopSign.y;
      box(x,y,z+1.05,2,.596,.106,deep,1);
      box(x,y,z+1.108,1.964,.56,.018,gold,3);
      box(x,y,z+1.121,1.905,.506,.018,'#161429',1);
      for(const s of [-1,1]) {
        const dx=x+s*.866,face=z+1.134;
        quad([dx-.056,y,face],[dx,y+.096,face],[dx+.056,y,face],[dx,y-.096,face],gold,3);
        box(dx,y,face+.004,.046,.046,.009,red,1);
      }
      for(const edge of [-1,1]) {
        box(x,y+edge*.244,z+1.135,1.877,.016,.013,'#ba7635',3);
        for(const k of [-1,1]) {
          box(x+k*.873,y+edge*.215,z+1.14,.129,.045,.015,'#e8b558',3);
          box(x+k*.91,y+edge*.18,z+1.135,.042,.118,.013,'#e8b558',3);
        }
      }
      sign(name,x,y,shopSign.z,1.554,.45,'#fff3c2');
    } else {
      box(x,2.36,z+1,1.07,.42,.076,gold,3);
      box(x,2.36,z+1.05,1.012,.38,.035,dark,1);
      sign(name,x,2.36,z+1.073,.89,.291,'#fff3c2');
    }
    shadow(x,z,w*.8,1.62,.8);
    block(x,z,w-.42,1.62);
  }
  function basin() {
    const x=-4,z=2.53;
    canopy(x,z,3.44,'手水舎',['#c4ef74','#ff7353']);
    box(x,.17,z,2.34,.34,1.25,stone,2);
    box(x,.573,z,2.1,.54,1.12,'#535769',2);
    box(x,.841,z,2.03,.12,1.03,'#4aadb9',7);
    // Low carved granite foot and a wooden rail for the two ladles.
    box(x,.034,z,2.569,.126,1.453,'#444050',2);
    box(x,.128,z,2.435,.098,1.347,'#7e7d88',2);
    box(x,.333,z,2.287,.064,1.167,'#414052',2);
    box(x,.373,z,2.222,.031,1.17,'#a07b58',3);
    box(x,.724,z,2.248,.042,1.188,'#251e28',2);
    for(const side of [-1,1]){
      box(x,.969,z+side*.587,2.314,.039,.167,'#92868c',2);
      box(x+side*1.076,.969,z,.162,.039,1.01,'#92868c',2);
    }
    box(x,.535,z+.566,.33,.308,.044,'#bf8c50',3);
    box(x,.535,z+.589,.302,.289,.017,'#272637',2);
    for(const side of [-1,1]){
      const left=x+side*.19,right=x+side*1.041,m=z+.563;
      inlay(g,[left,.428,m],[right,.428,m],[right,.642,m],[left,.642,m],2);
      for(const a of [-1,1]){
        const u=x+side*1.068,v=z+a*.561;
        box(u,.818,v,.183,.174,.213,'#4c3750',2);
        box(u,.829,v,.187,.088,.217,'#bd7833',3);
      }
    }
    for(const s of [-1,1]) {
      box(x+s*1.08,.84,z,.135,.29,1.29,stone,2);
      box(x,.84,z+s*.59,2.2,.29,.136,stone,2);
      apple(x+s*.82,1.096,z+.57,.119,s<0);
      beam([x+s*.46,.981,z-.5],[x+s*.46,.982,z+.5],.026,'#cee07b');
      beam([x+s*.256,1.06,z-.07],[x+s*.73,1.023,z+.49],.027,'#ffc578');
      cyl(x+s*.26,1.068,z-.07,.12,.12,.14,'#e6af65',1);
      cyl(x+s*.26,1.14,z-.07,.102,.102,.01,'#85501d',1);
    }
    beam([x,.88,z-.5],[x,1.689,z-.5],.112,'#698f4a');
    beam([x,1.53,z-.5],[x,1.45,z+.008],.089,'#a9bc5b');
    beam([x,1.415,z+.014],[x,.906,z+.014],.031,'#9fe7fe',7);
    for(let i=1;i<=3;i++) cyl(x,.903+.003*(3-i),z,.098*i,.098*i,.004,i%2?'#8ae2ed':'#cdefff',7,20);
    cyl(x,1.65,z-.5,.12,.117,.028,'#5e8442',1,9);
    cyl(x,1.696,z-.5,.1,.095,.02,'#c3d769',0,9);
    cyl(x,1.712,z-.5,.072,.074,.018,'#231f24',0,9);
    beam([x,1.445,z+.008],[x,1.441,z+.041],.068,'#b1b269',0,9);
    beam([x,1.445,z+.041],[x,1.441,z+.046],.05,'#171a27',0,9);
    for(const s of [-1,1]){
      for(const q of [.994,1.131])cyl(x+s*.26,q,z-.07,.122,.122,.016,'#9d6028',1,9);
      box(x+s*.46,.997,z+.398,.078,.062,.081,deep,1);
      const t=z+.66,l=x+s*1.062;
      box(l,.811,t,.087,.153,.031,'#967453',3);
    }
    sign('清',x,.533,z+.604,.217,.227,white);
  }
  function stall() {
    const x=4.65,z=-3.85;
    canopy(x,z,3.75,'おみくじ',['#bbef74','#ff6241']);
    box(x,1.704,z-.59,3,1.999,.12,'#ffcc81',4);
    const L=x-.995,R=x+.995,screen=z-.47;
    g.patch([L,1.033,screen],[R,1.033,screen],[R,2.589,screen],[L,2.589,screen],
      '#ffffff',17,0,1,1,0);
    for(const s of [-1,1]) {
      box(x+s*1.002,1.8,z-.473,.054,1.853,.092,gold,3);
      box(x+s*1.048,1.8,z-.459,.061,1.853,.121,dark,1);
      for(let j=0;j<4;j++)box(x+s*(1.14+j*.105),1.794,z-.49,.024,1.87,.05,wood,1);
      for(let j=0;j<9;j++)box(x+s*1.278,1.156+j*.185,z-.49,.474,.023,.051,wood,1);
    }
    for(const y of [1.031,2.606])box(x,y,z-.449,2.05,.041,.037,gold,3);
    box(x,2.676,z-.481,3,.102,.115,deep,1);
    placePriest(g,host.x,host.z);
    // Close the stand below the work surface, also from the lane behind.
    box(x,.405,z-.59,3,.81,.144,wood,1);
    // The visitor can walk behind the counter. Frame the back of the
    // illuminated paper screen in timber instead of exposing a blank panel.
    for(let i=-6;i<=6;i++) box(x+i*.238,1.783,z-.661,.03,1.927,.036,wood,1);
    for(const h of [.83,1.18,1.53,1.88,2.23,2.58]) box(x,h,z-.672,3.01,.04,.037,wood,1);
    box(x,.82,z-.683,3.03,.016,.03,gold,3);
    // The cropped illustration slots into a low lacquered stand. From
    // the side aisles there is no visible floating hem below the artwork.
    box(x,.49,z-.08,2.91,.98,.93,wood,1);
    box(host.x,1.012,z,2.134,.064,.686,dark,1);
    box(host.x,1.045,z,2.134,.014,.694,gold,3);
    box(host.x,1.063,z,2.104,.026,.674,dark,1);
    for(const s of [-1,1]) {
      const side=x+s*1.48;
      // Kumiko side panels form a solid return when one walks round the booth.
      for(const edge of [-1,1]){
        const lp=side+edge*.027;
        g.patch([lp,1.174,z-.562],[lp,1.174,z+.438],[lp,2.657,z+.438],[lp,2.657,z-.562],'#ffffff',18,.008,.987,.487,.013);
      }
      const l=x+s*.993,r=x+s*1.47;
      g.patch([l,1.149,z-.524],[r,1.149,z-.524],[r,2.61,z-.524],[l,2.61,z-.524],'#ffffff',18,.024,.97,.293,.044);
      g.patch([r,.82,z-.657],[x, .82,z-.657],[x,2.608,z-.657],[r,2.608,z-.657],'#ffffff',18,.012,.99,.483,.009);

      box(side,1.918,z-.063,.047,1.50,1.008,'#ef9744',4);
      for(let j=-3;j<=3;j++) {
        box(side,1.907,z-.063+j*.133,.084,1.528,.031,wood,1);
        box(side,1.924+j*.196,z-.044,.092,.042,1.028,wood,1);
      }
      for(const t of [-1,1])box(side,1.889,z-.052+t*.506,.115,1.582,.083,red,15);
      box(side,2.683,z-.03,.141,.097,1.14,wood,1);
      box(side,.555,z, .085,1.11,1.17,deep,1);
      box(side,1.127,z, .133,.115,1.23,wood,1);
      box(side,1.135,z, .14,.025,1.24,gold,3);
    }
    box(x,.555,z+.455,3.05,1.11,.43,red,1);
    for(let i=-8;i<=8;i++) box(x+i*.174,.541,z+.673,.042,1.02,.025,deep,1);
    // Lower and upper rails set the split bamboo boards into the cedar face.
    for(const h of [.153,1.006]) {
      box(x,h,z+.681,3.022,.084,.061,wood,1);
      box(x,h+.034,z+.717,3.033,.018,.022,gold,3);
    }
    box(x,1.127,z+.47,3.23,.115,.54,wood,1);
    box(x,1.135,z+.749,3.23,.025,.019,gold,3);
    for(const s of [-1,1]) {
      // Dyed valances flank the open bay. The emblems follow the folds.
      for(let i=0;i<2;i++) {
        const dx=x+s*(.798+i*.397);
        const edge=(u,v)=>[dx+.384*(u-.5),2.741-v*(.377+.092*i+.019*Math.sin(u*Math.PI)),
          z+.673+.011*Math.cos(u*8*Math.PI)+v*.039];
        for(let j=0;j<12;j++){
          const a=j/12,b=(j+1)/12;
          g.patch(edge(a,0),edge(b,0),edge(b,1),edge(a,1),i?'#782239':'#252858',12,a,0,b,1);
        }
      }
      // Recessed cedar tray of folded omikuji. Each stack has a paper band.
      const dx=x+s*1.215;
      box(dx,1.214,z+.461,.469,.053,.487,deep,1);
      for(const t of [-1,1]){
        box(dx,1.269,z+.46+t*.211,.487,.096,.045,'#9d4a2b',1);
        box(dx,1.319,z+.46+t*.211,.491,.012,.054,gold,3);
        box(dx+t*.216,1.269,z+.46,.045,.097,.398,'#9d4a2b',1);
      }
      for(let j=-1;j<=1;j++){
        const y=1.286+.025*(2-Math.abs(j)),r=dx+.127*j;
        box(r,y,z+.469,.121,.121,.339,'#fff3df',14);
        box(r,y+.01,z+.508,.123,.114,.046,'#b72c25',1);
        box(r,y+.069,z+.509,.122,.006,.013,gold,3);
        tri([r-.061,y+.018,z+.64],[r+.061,y+.018,z+.64],[r,y+.053,z+.644],'#f6c6a9',14);
      }
    }
    const jar=x+.776;
    cyl(jar,1.412,z+.47,.164,.176,.432,'#a5502b',15,10);
    for(const y of [1.215,1.589,1.629])cyl(jar,y,z+.47,.181,.181,.029,gold,3,10);
    cyl(jar,1.636,z+.47,.156,.156,.018,'#391821',1,10);
    box(jar,1.414,z+.639,.254,.155,.019,gold,3);
    box(jar,1.414,z+.652,.237,.142,.011,deep,1);
    sign('御籤',jar,1.414,z+.661,.22,.133,white);
    for(let j=-3;j<=3;j++) {
      const pt=[jar+.041*j,1.754+rand()*.084,z+.49];
      beam([jar+.026*j,1.641,z+.47],pt,.016,'#ffe6af',1,5);
      cyl(pt[0],pt[1],pt[2],.016,.016,.024,red,1,6);
    }
    // Recessed gilt frame with a fine scalloped rail in front of the stall.
    box(x,.575,z+.709,1.262,.68,.041,wood,1);
    box(x,.575,z+.737,1.193,.623,.019,gold,3);
    box(x,.575,z+.751,1.139,.578,.02,'#1d1a31',1);
    pair(x,.538,z+.776,.227);
    for(const t of [-1,1]){
      for(let j=0;j<4;j++)box(x+t*(.726+.183*j),.568,z+.699,.039,.746,.038,'#cb6435',15);
      for(const u of [-1,1]) {
        box(x+t*.503,.575+u*.237,z+.773,.128,.026,.019,'#df9847',3);
        box(x+t*.539,.575+u*.202,z+.773,.026,.128,.019,'#df9847',3);
      }
      for(let i=0;i<3;i++){
        const xx=x+t*(.738+.223*i),zz=z+.753;
        quad([xx-.085,.571,zz],[xx,.656,zz],[xx+.085,.571,zz],[xx,.486,zz],gold,3);
        quad([xx-.063,.571,zz+.005],[xx,.634,zz+.005],[xx+.063,.571,zz+.005],[xx,.508,zz+.005],deep,1);
      }
    }

    // Low timber crate for the seated kitten in cats.js. Keep the route to
    // the priest clear, including the full radius of a visitor at the counter.
    const cx=3.80,cz=-2.84;
    block(cx,cz,.65,.65);
    shadow(cx,cz,.91,.85);
    box(cx,.26,cz,.58,.51,.56,wood,1);
    for(let i=0;i<4;i++) box(cx,.09+i*.116,cz,.594,.107,.576,'#cd783b',1);
    for(const side of [-1,1]) {
      box(cx+side*.256,.254,cz,.066,.5,.609,wood,1);
      for(const y of [.1,.405]) cyl(cx+side*.256,y,cz+.307,.017,.017,.03,gold,3,6);
    }
    box(cx,.51,cz,.64,.08,.63,'#b25e31',1);
    box(cx,.492,cz,.645,.016,.633,gold,3);
    box(cx,.545,cz,.615,.03,.603,'#efa058',1);
    // A quilted seat, piped in gold. The top slightly compresses under the cat.
    box(cx,.56,cz,.531,.056,.521,'#492149',1);
    box(cx,.554,cz,.539,.014,.527,gold,3);
    for(const side of [-1,1]) {
      box(cx+side*.21,.59,cz,.092,.036,.499,'#82283b',1);
      for(const edge of [-1,1]) {
        const a=cx+side*.249,b=cz+edge*.247;
        beam([a,.57,b],[a+.053*side,.557,b+.054*edge],.008,gold,1,4);
        cyl(a+.053*side,.523,b+.054*edge,.023,.01,.068,'#e8aa53',1,6);
      }
    }
  }
  const appleSnow=[];
  function wishTree() {
    const x=-5.45,z=-4.25;
    block(x,z,1.46,1.47);
    shadow(x,z,2.65,2.23);
    cyl(x,.23,z,.86,.86,.46,stone,2,8);
    cyl(x,.51,z,.88,.88,.108,snow,5,8);
    cyl(x,1.815,z,.315,.181,2.56,'#703427',15,12);
    for(let j=0;j<7;j++) {
      const a=j*6.283/7;
      beam([x+Math.cos(a)*.23,1.047,z+.23*Math.sin(a)],
           [x+Math.cos(a)*.64,.52,z+.64*Math.sin(a)],.074,'#683326',15,6);
    }
    for(let i=0;i<9;i++) {
      // Leave enough clearance for visitors below the low fruit and ribbons.
      const a=i*2.4, p=[x+Math.cos(a)*1.28,3.07+i*.105,z+Math.sin(a)*1.32];
      const bend=[x+Math.cos(a)*.647,2.54+i*.101,z+Math.sin(a)*.679];
      beam([x,1.36+i*.129,z],bend,.092,'#643127',15,7);
      beam(bend,p,.073,'#4a2725',15,6);
      beam([bend[0],bend[1]+.071,bend[2]],[p[0],p[1]+.068,p[2]],.045,snow,5,6);
      for(let k=0;k<3;k++){
        const b=a+k*2.095;
        const q=[p[0]+.536*Math.cos(b),p[1]+.47+.167*Math.cos(b),p[2]+.55*Math.sin(b)];
        beam(p,q,.032,'#543022',1,5);
        foliage(g,q[0],q[1]-.054,q[2],2.125,1.362,b+1.568,0,.332,k===0?'#dce8fe':'#ffffff');
      }
      foliage(g,p[0],p[1]+.414,p[2],2.34,.804,a+.551,0,.721);
      for(let j=0;j<3;j++) {
        const dx=p[0]+(j-1)*.55,dz=p[2]+.475;
        const y=p[1]-.446-rand()*.496;
        beam(p,[dx,p[1]+.075,dz],.031,'#602f27',1,5);
        // Stable branch indices leave the random sequence for the rest
        // of the grounds intact. Give the apples beside the wishes room.
        const id=i*3+j, r=.141+.017*Math.cos(2.4*id);
        const {cap}=g.boughApple(dx,y,dz,r,dx<x,id,.235*Math.sin(1.7*id),[dx,p[1]+.075,dz]);
        if(id%5<2) appleSnow.push(cap);
        if(j===1) {
          beam([dx,p[1]+.047,dz],[dx+.22,y+.225,dz],.01,'#b63c28',1,4);
          box(dx+.22,y+.06,dz,.13,.4,.033,i%2?red:white,1);
          box(dx+.22,y+.186,dz+.02,.131,.031,.01,gold,3);
        }
      }
    }
    sacredRope(g,x,1.32,z+.336,.431,.11,[-.5,.48],[0]);
    for(let j=0;j<5;j++){
      const a=j*1.32;
      foliage(g,x+.548*Math.cos(a),.854,z+.522*Math.sin(a),.805,.804,a+1.4,1,.02);
    }
    light(x,1.28,z+.95,3.9,1.34);
  }
  function rail() {
    const {x,z}=viewingRail;
    block(x,z,2.5,.59);
    shadow(x,z,1.82,.7);
    box(x,.117,z,2.47,.232,.55,stone,2);
    box(x,.64,z,2.35,.82,.31,deep,1);
    for(const edge of [-1,1]) {
      for(let i=-5;i<=5;i++) box(x+i*.196,.639,z+edge*.17,.044,.78,.052,red,1);
      for(const y of [.303,.844]) box(x,y,z+edge*.203,2.3,.084,.061,red,1);
      box(x,.911,z+edge*.205,2.3,.019,.059,gold,3);
    }
    for(const side of [-1,1]) {
      const az=z+.247,a=x+side*.002,b=x+side*1.09;
      inlay(g,[a,.566,az],[b,.566,az],[b,.782,az],[a,.782,az],1);
      box(x+side*.544,.56,az,1.09,.025,.031,gold,3);
      box(x+side*.544,.79,az,1.09,.025,.031,gold,3);
      box(x+side*1.16,.66,z,.14,1.18,.48,red,1);
      box(x+side*1.16,1.244,z,.162,.091,.485,dark,1);
      box(x+side*1.16,1.216,z,.17,.026,.494,gold,3);
      box(x+side*1.16,1.303,z,.16,.039,.473,snow,5);
    }
    box(x,1.079,z,2.44,.136,.538,wood,1);
    box(x,1.069,z,2.45,.022,.545,gold,3);
    box(x,1.161,z,2.4,.039,.521,snow,5);
  }
  function winterBorder() {
    const soft=(x,z,r)=> {
      shadow(x,z,r*.79,r*.71,.48);
      ell(x,.036,z,r*.659,r*.26,r*.47,snow,5,8,4);
      for(let j=0;j<3;j++){
        const a=j*1.047+z*.58;
        foliage(g,x,.332*r,z,r*1.283,r*.895,a,1,r*.065);
      }
    };
    for(const s of [-1,1]) {
      for(const [x,z,r] of [[2.659,13.681,.7],[2.999,13.482,.54],[2.538,7.16,.79],[2.613,3.587,.67],
        [2.397,-5.091,.582],[3.119,-5.616,.736],[8.66,-4.06,1.212],[8.81,3.02,.812],
        [7.94,13.39,1.24],[8.58,14.29,.91],[8.764,18,1.36],[2.38,9.024,.714],[4.43,18.94,1.371],
        [8.93,8.85,1.083],[8.493,-9.45,1.251],[7.64,-9.371,.96]])soft(s*x,z,r);
      // A low snow bank along the entry rail catches the nearest branches.
      for(let i=0;i<5;i++) {
        const u=s*(1.67+i*1.84);
        ell(u,.04,19.656,1.448,.37+.18*Math.sin(i),.64,snow,5,8,4);
      }
      // A broken, snow-capped bank follows the fence line.
      for(let i=0;i<17;i++){
        const z=-9.96+1.774*i;
        ell(9.966*s,.081,z,.523+.374*Math.sin(i*4.02)**2,.225+.209*Math.cos(i)**2,1.61,snow,5,7,3);
      }
    }
  }

  function garden() {
    // Snow, paving, double gold-edged inlays and side paths.
    box(0,-.175,4,66,.296,63,snow,5);
    quad([-1.784,-.012,-8.82],[1.784,-.012,-8.82],[1.784,-.012,20.58],[-1.784,-.012,20.58],'#383547',2);
    function paving(x,z,w,d,tone) {
      const surface=(s,t,b)=>[x+s*(w*.5-b),b-.011,z+t*(d*.5-b)];
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      const row=corners.map(([s,t])=>surface(s,t,.012));
      quad(...row,tone,2);
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        quad(row[i],row[j],surface(...corners[j],0),surface(...corners[i],0),tone,2);
      }
    }
    for(let i=-10;i<=24;i++) {
      for(let k=-1;k<=1;k++) {
        const tone=['#837e87','#6a6877','#747380','#655f70'][Math.floor(rand()*4)];
        paving(k*1.053,i*.84,1.047,.834,tone);
      }
      for(const s of [-1,1]) {
        const x=s*1.69,z=i*.84;
        box(x,-.024,z,.19,.09,.83,stone,2);
        quad([x-.012,.025,z-.397],[x+.012,.025,z-.397],[x+.012,.025,z+.397],[x-.012,.025,z+.397],'#cf9f64',3);
      }
    }
    for(const z of [-1.46,-.66,4.97,5.77]) for(const s of [-1,1]) for(let i=0;i<7;i++) {
      paving(s*(2.21+i*.86),z,.848,.795,stone);
    }
    for(const s of [-1,1]) {
      for(let i=-6;i<=12;i++) {
        const x=s*9.89, z=1.66*i;
        cyl(x,.67,z,.09,.08,1.34,red,1,6);
        cyl(x,1.37,z,.121,.095,.072,gold,3,6);
        for(const y of [.5,1.05]) box(x,y,z+.83,.11,.17,1.7,deep,1);
        box(x,1.166,z+.83,.137,.065,1.71,snow,5);
      }
      for(let i=0;i<5;i++) {
        const z=-8.8+i*5.58;
        lamp(s*8.53,z);
      }
      for(const z of [13.62,7.06,3.3,-4.82]) lamp(s*(z===13.62?2.18:2.005),z);
    }
    for(const z of [-10.43,19.37]) for(let i=-5;i<=5;i++) {
      cyl(i*1.81,.67,z,.091,.083,1.34,red,1,6);
      cyl(i*1.81,1.38,z,.122,.093,.086,gold,3,6);
      if (i<5) for (const y of [.48,1.07]) box(i*1.81+.905,y,z,1.82,.171,.12,deep,1);
    }
    for(const s of [-1,1]){
      winterPlum(g,s,11.34+s*.34,s<0?1392:3511,7.24);
      winterPlum(g,s,1.52+s*1.02,s<0?242:311,5.29);
      winterPlum(g,s,-7.67+s*.47,s<0?15:23,4.09);
    }
    // Layered snow-laden cedars outside the walkable court.
    for(let i=0;i<72;i++) {
      const a=i*2.4, x=Math.cos(a)*(12+rand()*10), z=4+Math.sin(a)*(16+rand()*9);
      const h=4.75+rand()*7.4, r=h*.248;
      const tint=['#e4f0ff','#c7d2e8','#afbfdc','#f4f6ff'][i%4];
      for(let j=0;j<2;j++) {
        const angle=a+j*Math.PI/2+.08*Math.sin(i);
        const dx=Math.sin(angle)*r, dz=-Math.cos(angle)*r;
        const left=(i+j)%2*.5;
        g.frond([x-dx,-.03,z-dz],[x+dx,-.03,z+dz],[x+dx,h,z+dz],[x-dx,h,z-dz],
          tint,10,left,1,left+.5,0,
          [[0,.41,.59],[.115,.41,.59],[.151,.004,.996],[1,.364,.636]]);
      }
    }
    for (let i=0;i<24;i++) {
      const x=(rand()>.5?1:-1)*(8.75+rand()*.96),z=rand()*26-9;
      const r=.52+rand()*.47;
      ell(x,-.065,z,r*.91,r*.47,r*1.25,snow,5,7,4);
      shadow(x,z,1.12*r,r*1.63,.42);
    }
  }
  garden();
  gate();
  basin();
  stall();
  wishTree();
  winterBorder();
  rail();
  for(const {x,z} of visitors) {
    // Soft pool on the snow and two tighter contacts under the shoes.
    shadow(x,z,.49,.25,.55);
    for(const side of [-1,1]) shadow(x+side*.10,z,.175,.136,.83);
    block(x,z,.70,.70);
  }
  block(0,-9.38,10.96,7.99);
  shadow(0,-8.11,7.5,4.8,.97);
  buildHall(g);
  block(4.7,2.6,2.45,2.45);
  buildMonument(g);
  // The baked shadows address the original mesh in triangle order. Append
  // new fittings only after shading, still in the same spatial batches.
  shadeTimber(g.positions);
  for(const cap of appleSnow) cap();
  for(const edge of [-1,1]) {
    const x=edge*1.39,z=11.48;
    // Two folded paper streamers under the tray, clear of the name plaque.
    for(const side of [-1,1]) {
      const fold=(u,v,t)=>[x+side*(.367+u),.85-v,z+.429+t];
      for(let i=0;i<3;i++){
        const u=i*.029,v=i*.087,t=i*.024;
        g.quad(fold(u-.047,v,t),fold(u+.053,v,t),fold(u+.121,v+.103,t+.026),
          fold(u+.012,v+.125,t+.026),i===1?'#dbdde8':'#fff4d8',14);
      }
      g.quad(fold(-.072,.009,.004),fold(.012,-.073,.004),fold(.096,.009,.004),
        fold(.012,.092,.004),'#b72818',1);
      g.quad(fold(-.036,.009,.01),fold(.012,-.041,.01),fold(.06,.009,.01),
        fold(.012,.059,.01),gold,3);
    }
  }
  // Snow on the exposed shoulders of the nuki.
  for(const side of [-1,1]) {
    box(side*1.086,3.752,8.9,1.52,.038,.251,snow,5);
    box(side*2.495,3.748,8.9,.451,.03,.253,snow,5);
  }
  // A short trail in the snow between the east paving and the kitten's box.
  // Keep the pads 2 mm above the snow, in the existing static snow batch.
  for (const [x,z,yaw] of [[5.48,-2.02,.54],[5.22,-2.28,.28],[4.90,-2.23,.06],
      [4.61,-2.35,-.18],[4.27,-2.18,.03],[4.01,-2.34,.68],[3.81,-2.35,1.27]]) {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const at=(u,v)=>[x-u*c+v*s,-.025,z-u*s-v*c];
    function pad(u,v,width,height) {
      const ring=Array.from({length:8},(_,i)=>{
        const angle=i*Math.PI/4;
        return at(u+height*Math.cos(angle),v+width*Math.sin(angle));
      });
      for(let i=1;i<7;i++) tri(ring[0],ring[i],ring[i+1],'#778abd',5);
    }
    pad(-.031,0,.054,.042);
    for(const side of [-1,1]) {
      pad(.048,side*.023,.017,.026);
      pad(.012,side*.063,.016,.022);
    }
  }
  // Two low boughs over the rail. From the grove stop, the fruit peeks
  // past Minto's hair. Keep the boughs on the tree side of the railing.
  for(const side of [-1,1]) {
    const x=-5.648+side*.212,y=1.559+side*.027,z=-3.22,r=.136;
    const fork=[x+side*.17,2.305,z-.634];
    const bend=[x+side*.204,2.196,z-.358];
    const tip=[x+side*.122,2.041,z-.127];
    const {tip:stem,cap}=g.boughApple(x,y,z,r,side<0,side<0?27:28,side*.098);
    if(side>0) cap();
    beam([-5.45,2.115,-4.25],fork,.033,'#643127',15,6);
    beam(fork,bend,.026,'#593123',15,5);
    beam(bend,tip,.019,'#543022',1,5);
    beam(tip,stem,.012,'#603322',1,5);
  }
  winterDetails(g,block);
  placeShisha(g,block);
  return blocks;
}
