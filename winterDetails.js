import { snowmanAt } from './snowplay.js';
import { inlay } from './joinery.js';

const red='#bb3525', wood='#7d3624', gold='#fac264', dark='#2c2031', snow='#f4faff';
const sides=[-1,1];

// A small roof and a pair of cedar uprights, clear of both shop counters.
function rack(g,block,x,z,half,height) {
  block(x,z,2*half+.14,.39);
  g.shadow(x,z,half+.46,.62,.42);
  for(const s of sides) {
    const u=x+s*half;
    g.box(u,height*.5,z,.114,height,.12,red,15);
    g.box(u,.105,z,.224,.224,.36,'#716575',2);
    g.box(u,.249,z,.131,.087,.136,dark,1);
    g.box(u,.296,z,.137,.022,.143,gold,3);
    g.shadow(u,z,.39,.38,.82);
  }
  const w=2*half+.41;
  g.box(x,height-.045,z,w-.13,.108,.135,wood,1);
  g.box(x,height+.02,z,w,.089,.44,dark,1);
  g.box(x,height+.085,z,w-.024,.049,.419,snow,5);
  for(const s of sides) {
    const a=x+s*(half+.1),b=z+.071;
    inlay(g,[x,height-.099,b],[a,height-.099,b],[a,height,b],[x,height,b]);
  }
}

function ema(g,block) {
  const x=-6.86,z=2.77;
  rack(g,block,x,z,.91,1.956);
  g.light(x,1.68,z+.29,1.65,.64);
  // Cut a notched outline in cedar, then paint a band around the face.
  const outline=[[0,.654],[.38,.84],[.77,.78],[1,.42],[.99,.01],[.76,-.59],
    [.44,-.87],[.21,-.899],[0,-.82]];
  for(let row=0;row<2;row++) {
    const h=1.77-row*.593;
    g.box(x,h,z,1.84,.076,.08,wood,1);
    for(let j=0;j<4;j++) {
      const i=j+row*4, cx=x+(j-1.5)*.417, cy=h-.313+.026*Math.sin(i*5), cz=z+.116;
      const paint=[red,'#7ca532','#d62d30','#9db631'][j^row];
      const at=(u,v,t=0)=>[cx+.184*u,cy+.193*v,cz+t];
      for(const s of sides) {
        for(let k=1;k<outline.length;k++) {
          const [a,b]=outline[k-1], [c,d]=outline[k];
          const A=at(a*s,b),B=at(c*s,d),C=at(.82*c*s,.82*d),D=at(.82*a*s,.82*b);
          g.quad(A,B,C,D,paint,14);
          g.tri(at(0,0),D,C,'#ffcc85',1);
          g.quad(A,B,at(c*s,d,-.031),at(a*s,b,-.031),'#ad5b31',1);
          g.tri(at(0,0,-.031),at(c*s,d,-.031),at(a*s,b,-.031),'#e6ad67',1);
        }
        // A vermilion cord is looped over the peg through two eyelets.
        const peg=[cx,h,z+.097],hole=at(.18*s,.57,.004);
        g.beam(peg,hole,.009,'#d3212f',14,4);
      }
      g.box(cx,h,z+.093,.046,.047,.114,gold,3);
      g.quad(at(.04,.81,.004),at(.21,1.07,.004),at(.73,1.13,.004),at(.49,.87,.004),'#9ad353',14);
      if((j+row)%2===0) g.sign(['福','縁','夢','勝'][i>>1],cx,cy-.01,cz+.004,.184,.187,'#771d18');
      else {
        const face=(u,v)=>at(u,v-.048,.004);
        inlay(g,face(-.486,-.486),face(.486,-.486),face(.486,.486),face(-.486,.486),3,0,.244);
      }
    }
  }
}

function omikuji(g,block) {
  const x=7.298,z=-3.757;
  rack(g,block,x,z,.762,1.782);
  for(let row=0;row<3;row++) {
    const y=1.473-row*.392;
    g.box(x,y,z,1.525,.022,.022,'#f3cb8c',1);
    for(let j=0;j<8;j++) {
      if((j+3*row)%8===3)continue;
      const phase=4.13*j+2.3*row;
      const a=x+(j-3.5)*.171+.014*Math.cos(phase);
      // Fold the strip over the line and back through itself. Both loose
      // ends move with the breeze. The short central knots stay fixed.
      const p=(u,v,w)=>[a+u,y+v,z+w];
      g.quad(p(-.048,-.022,.029),p(.029,-.041,.021),p(.041,.035,.028),p(-.042,.024,.026),'#d7bfd0',14);
      g.quad(p(-.046,.008,.046),p(.007,.043,.038),p(.046,-.009,.041),p(-.017,-.038,.042),'#fff9e9',14);
      if(j%3===row)g.quad(p(-.022,.017,.048),p(-.013,.025,.048),p(.024,-.012,.048),p(.015,-.019,.048),'#bd4238',14);
      for(const s of sides) {
        const dx=s*(.046+.023*Math.sin(phase)),dh=.113+.032*Math.cos(phase+s);
        const corner=(u,t)=>p(t*dx+u*.026,t*dh*s-u*.013,(.014+.026*t)*s);
        const fold=(u)=>p(.46*dx+u*.023,.53*dh*s-u*.018,.059*s);
        g.patch(corner(-1,0),corner(1,0),fold(1),fold(-1),'#cecad6',20,phase,0,phase,.26);
        g.patch(fold(-1),fold(1),corner(1,1),corner(-1,1),'#fffbf0',20,phase,.26,phase,1);
      }
    }
  }
}

function snowman(g,block) {
  const at=snowmanAt;
  const [x,,z]=at(0,0,0);
  block(x,z,.81,.81);
  g.shadow(x,z,.86,.74,.81);
  g.ell(x,.316,z,.429,.435,.428,snow,5,14,9);
  g.ell(x,.911,z,.328,.314,.325,snow,5,14,9);
  g.apple(x,1.337,z,.161);
  g.quad(at(.033,1.509,0),at(-.065,1.506,0),at(-.136,1.578,0),at(-.034,1.562,.02),'#9ec83e',14);
  for(const y of [.294,.468]) {
    const depth=Math.sqrt(.429**2-(y-.316)**2-.072**2);
    g.ell(...at(-.072,y,depth),.035,.035,.031,dark,1,7,4);
  }
  for(const s of sides) {
    g.ell(...at(.119*s,.942,.301),.034,.041,.034,dark,1,7,4);
    g.ell(...at(.187*s,.859,.263),.046,.027,.033,'#ff9890',14,7,4);
    const elbow=at(.528*s,.538,0);
    g.beam(at(.31*s,.387,0),elbow,.021,wood,1,5);
    g.beam(elbow,at(.655*s,.753,0),.017,wood,1,5);
    g.beam(elbow,at(.703*s,.603,0),.014,wood,1,5);
    g.beam(at(0,.809,.314),at(.056*s,.842,.32),.012,dark,1,5);
  }
  g.cyl(x,.688,z,.287,.281,.113,'#d42933',14,14);
  g.cyl(x,.703,z,.289,.286,.018,gold,3,14);
  // The scarf ends curve over the large snowball.
  for(const s of sides) {
    const tail=(u,t)=>{
      const offset=.103+s*.059+.051*u+.063*t,y=.674-t*(.319-s*.056);
      const depth=Math.max(.285**2,.44**2-(y-.316)**2);
      return at(offset,y,Math.sqrt(depth-offset**2)+.008);
    };
    for(const [a,b,color] of [[0,.21,'#cf1726'],[.21,.49,'#dc1c30'],[.49,.8,'#e42a33'],[.8,.87,gold],[.87,1,'#c52430']])
      g.quad(tail(-1,a),tail(1,a),tail(1,b),tail(-1,b),color,14);
  }
  g.light(x+.33,.95,z+.45,1.29,.36);
}

// Bamboo lattice infill fastened to the existing red boundary rails.
function bamboo(g) {
  for(const s of sides) for(let i=0;i<4;i++) {
    const x=9.784*s,z=(i+(s<0?1:-2))*1.66;
    for(let j=0;j<5;j++) {
      const q=z+j*.332;
      for(const t of sides) {
        const u=x+t*.024,a=q+(t<0?.332:0),b=q+(t>0?.332:0);
        g.quad([u,.44,a-.035],[u,.44,a+.035],[u,1.075,b+.035],[u,1.075,b-.035],
          t<0?'#bbb069':'#8f9855',1);
      }
      g.box(x,.754,q+.166,.089,.051,.061,dark,1);
    }
    for(const y of [.481,1.075]) {
      g.box(x,y,z+.83,.063,.079,1.66,'#afab61',1);
      for(const n of [.256,.896,1.483]) g.box(x,y,z+n,.072,.088,.023,'#6e6b3e',1);
    }
  }
}

function footprints(g) {
  // The snow is 28 mm below the paving. Stop at its edge so no shoe
  // prints sit on stone. Leave the little pawprints by the cat intact.
  const trails=[
    [-5.56,4.17,3.03,5], [6.22,4.201,-1.461,4], [-5.96,-2.265,3.09,4], [2.01,4.09,.13,4]
  ];
  for(const [x,z,angle,count] of trails) {
    for(let i=0;i<count;i++) {
      const s=i%2?1:-1, c=Math.cos(angle),d=Math.sin(angle);
      const cx=x+i*.306*c-.093*s*d,cz=z+i*.306*d+.093*s*c;
      const at=(u,v)=>[cx+c*u-d*v,-.025,cz+d*u+c*v];
      for(const [a,b,r] of [[-.146,.013,.058],[.033,.125,.052]]) {
        const edge=[at(a,.61*r),at(a+.028,r),at(b-.015,.91*r),at(b,.57*r),at(b,-.57*r),at(b-.015,-.91*r),at(a+.028,-r),at(a,-.61*r)];
        for(let j=2;j<edge.length;j++)g.tri(edge[0],edge[j-1],edge[j],i===count-1?'#b2c3dd':'#91a2cc',5);
      }
    }
  }
}

export function winterDetails(g,block) {
  ema(g,block);
  omikuji(g,block);
  snowman(g,block);
  bamboo(g);
  footprints(g);
}
