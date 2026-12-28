// A bronze orchard in miniature. Coordinates below are relative to the plinth.
export function buildMonument(g) {
  const X = 4.7, Z = 2.6, tau = 2 * Math.PI;
  const brass = '#f9bd5c', bronze = '#ab6737', black = '#372c36';
  const ivory = '#f3dec2', snow = '#f1f7ff', green = '#8ebb5f', red = '#db4b32';
  const p = (x,y,z) => [X+x, y, Z+z];
  const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
  const add = (a,b,s=1) => a.map((v,i) => v + b[i]*s);
  const unit = a => a.map(v => v/Math.hypot(...a));
  const cross = ([x,y,z],[u,v,w]) => [y*w-z*v, z*u-x*w, x*v-y*u];
  const ring = (n,fn) => Array.from({length:n}, (_,i) => fn(tau*i/n));
  function join(a,b,color,mat=3) {
    a.forEach((v,i) => {
      const j = (i+1)%a.length;
      g.quad(v, a[j], b[j], b[i], color, mat);
    });
  }

  // Octagonal stone courses, capped with a little drift of snow.
  g.shadow(X,Z,1.26,1.22,.78);
  let prev;
  for (const [y,r,c,m] of [
    [-.03,1.04],[.11,1.04,'#524450',2],[.18,.95,'#8f7d79',2],
    [.19,.89,snow,5],[.22,.86,bronze],[.25,.86,brass],
    [.28,.77,black],[.54,.77,'#423842',2],[.58,.84,bronze],
    [.61,.84,brass],[.66,.87,black],[.705,.84,snow,5],[.724,.32,snow,5],
  ]) {
    const row = ring(8,t => p(r*Math.sin(t-Math.PI/8),y,r*Math.cos(t-Math.PI/8)));
    if (prev) join(prev,row,c,m);
    prev = row;
  }
  for (let i=0;i<8;i++) {
    const a = i*tau/8;
    const at = (x,y,z=.715) => p(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a));
    const diamond = (x,y,w,h,c) => {
      g.quad(at(x-w,y), at(x,y-h), at(x+w,y), at(x,y+h), c,3);
    };
    for (const s of [-1,1]) diamond(s*.231,.412,.021,.049,brass);
    if (i === 4) {
      // An inscription visible only when circling behind the monument.
      g.sign('EDEN', ...at(0,.411,.719), .337,.114,brass,a);
    } else if (!i) {
      for (const s of [-1,1]) {
        g.quad(at(0,.51),at(s*.103,.316),at(s*.061,.316),at(0,.45),brass,3);
      }
      diamond(0,.383,.072,.014,brass);
    } else {
      diamond(0,.412,.161,.074,bronze);
      g.quad(at(-.094,.412,.719),at(0,.374,.719),at(.094,.412,.719),at(0,.45,.719),brass,3);
    }
  }

  // Cast branches taper along cubic curves. A fine gilt ridge follows each bend.
  function curl(a,b,c,d,r0,r1,color,steps=10,sides=8) {
    let row,edge;
    for (let i=0;i<=steps;i++) {
      const t = i/steps;
      const mid = mix(b,c,t);
      const start = mix(mix(a,b,t),mid,t), end = mix(mid,mix(c,d,t),t);
      const center = mix(start,end,t);
      const axis = unit(add(end,start,-1));
      const right = unit(cross(axis,[0,0,1])), face = cross(right,axis);
      const r = r0 + (r1-r0)*t;
      const section = ring(sides,angle => add(add(center,right,r*Math.sin(angle)),face,r*Math.cos(angle)));
      const trim = [-1,1].map(s => add(add(center,face,r*1.015),right,s*r*.115));
      if (row) {
        join(row,section,color);
        g.quad(edge[0],edge[1],trim[1],trim[0],brass,3);
      }
      row=section;
      edge=trim;
    }
    g.beam(a,mix(a,b,.015),r0,color,3,sides);
    g.beam(mix(d,c,.015),d,r1,color,3,sides);
  }

  // Folded leaves with contrasting faces and a metal midrib.
  function leaf(base,tip,bend,width,color,shade) {
    const [dx,dy] = add(tip,base,-1);
    const side = unit([-dy,dx,.42*Math.hypot(dx,dy)]);
    let row;
    for (let i=0;i<=6;i++) {
      const t = i/6;
      const mid = add(mix(base,tip,t),bend,4*t*(1-t));
      const w = Math.max(.0001,width*Math.sin(Math.PI*t)*(1.18-.4*t));
      const next = [-1,-.07,.07,1].map(k => add(add(mid,side,k*w),[0,0,1],Math.abs(k)===1?0:w*.43));
      if (row) for (let j=0;j<3;j++) {
        g.quad(row[j],next[j],next[j+1],row[j+1],[shade,brass,color][j],3);
      }
      row = next;
    }
  }

  // The two arching boughs and the smaller red and green shoots framing them.
  g.cyl(X,.746,Z,.42,.36,.11,black,3,12);
  g.cyl(X,.807,Z,.365,.35,.02,brass,3,12);
  curl(p(0,.78,0),p(.28,1.47,-.45),p(-.31,1.56,-.04),p(-.54,2.03,0),.22,.102,bronze,14);
  curl(p(-.15,.8,.03),p(-.91,1.13,.27),p(-1,1.56,-.25),p(-.56,2.06,-.09),.105,.042,'#b34830',14);
  curl(p(.08,.8,-.08),p(.93,.97,-.5),p(1.06,1.99,-.42),p(.45,2.19,-.35),.133,.034,'#547d5e',15);
  curl(p(-.06,.83,.1),p(.08,1.07,.37),p(.25,.94,.27),p(.46,1.12,.24),.116,.073,bronze,8);
  leaf(p(.48,2.19,-.35),p(.04,2.04,-.25),[0,.09,0],.08,green,'#456b5a');
  leaf(p(.47,2.19,-.35),p(.91,2.54,-.44),[.02,.094,0],.127,green,'#50764c');
  leaf(p(.53,2.18,-.35),p(1.12,2.07,-.16),[0,.086,0],.094,red,'#923828');
  leaf(p(-.82,1.56,-.056),p(-1.19,1.33,.13),[-.02,.11,0],.08,red,'#a63329');
  leaf(p(-.81,1.55,-.056),p(-.39,1.33,.07),[.02,.08,0],.075,green,'#49795e');

  function fruit(x,y,z,r,raised) {
    // Five lobes, the dimple beneath the stem, and a warmer polished shoulder.
    const palette = raised ? ['#427653','#77aa52','#afd358'] : ['#9b3028','#dd4930','#f3713b'];
    const local = (u,v,w) => p(x+r*u,y+r*v,z+r*w);
    let last;
    for (const [h,w,k] of [
      [-.69,.001],[-.83,.35,0],[-.77,.57,0],[-.55,.74,0],[-.26,.9,1],
      [.1,1,1],[.45,.97,1],[.71,.84,1],[.86,.63,2],[.91,.42,2],[.84,.25,2],[.66,.001,0],
    ]) {
      const row = ring(20,t => {
        const lobe = Math.cos(5*t);
        const radius = w*(1+.034*lobe);
        return local(radius*Math.sin(t),h*(1+.045*lobe*w),radius*Math.cos(t));
      });
      if (last) join(last,row,palette[k]);
      last=row;
    }
    const s = raised ? 1 : -1;
    g.beam(local(0,.6,0),local(.23*s,1.31,0),.068*r,bronze,3,7);
    leaf(local(.16*s,1.11,0),local(1.05*s,1.19,.18),[0,.095,0],.095,green,'#38714d');
    leaf(local(.15*s,1.06,0),local(-.89*s,1.27,-.24),[0,.056,0],.069,brass,bronze);

    // A dark apron-like pocket cradles the lower apple. The top seam dips in front.
    const bands = raised
      ? [[-.98,.13],[-.89,.39,bronze],[-.77,.6,brass],[-.72,.61,bronze]]
      : [[-1.02,.14],[-.92,.54,bronze],[-.59,.83,black],[-.19,.99,black],[.01,1.05,black],[.067,1.055,brass],[.069,.97,bronze]];
    let prior;
    for (const [h,w,c] of bands) {
      const row=ring(20,t => local(w*Math.sin(t),h-(raised?0:.20*w*Math.cos(t)),w*Math.cos(t)));
      if (prior) join(prior,row,c);
      prior=row;
    }
    if (!raised) {
      for (const a of [-.75,.75]) {
        g.ell(...local(Math.sin(a),-.25,Math.cos(a)),.029,.029,.029,brass,3,6,4);
      }
    }
  }
  fruit(-.53,2.35,0,.48,true);
  fruit(.46,1.446,.24,.395,false);

  // Knotted enamel sash, seen against the bronze roots.
  g.cyl(X,.864,Z,.314,.268,.096,ivory,3,12);
  for (const s of [-1,1]) {
    curl(p(0,.88,.286),p(.3*s,.99,.31),p(.31*s,.85,.32),p(0,.87,.31),.04,.025,black,7,5);
    curl(p(0,.86,.327),p(.09*s,.82,.41),p(.13*s,.72,.44),p(.23*s,.75,.54),.032,.057,black,6,5);
  }
  g.ell(...p(0,.874,.325),.061,.054,.055,brass,3,8,5);
}
