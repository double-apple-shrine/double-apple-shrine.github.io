// World units are metres. Camera starts at the south (+Z) end, looking north.
const TAU = Math.PI * 2;
const delta = (a,b) => a.map((v,i) => v-b[i]);
const unit = a => { const length = Math.hypot(...a) || 1; return a.map(v => v/length); };
const cross = ([a,b,c],[d,e,f]) => [b*f-c*e, c*d-a*f, a*e-b*d];
const normal = (a,b,c) => unit(cross(delta(b,a),delta(c,a)));

export function makeMesh(initial=3*1024*1024) {
  let positions = new Float32Array(initial), end = 0;
  const lights = [], shadows = [], labels = [], colors = new Map();
  function vertex(p,n,color,mat,u=0,v=0) {
    if (!colors.has(color)) {
      const rgb = parseInt(color.slice(1),16);
      colors.set(color, [(rgb>>16)/255, (rgb>>8&255)/255, (rgb&255)/255]);
    }
    if (end+12>positions.length) {
      const bigger=new Float32Array(positions.length*2);
      bigger.set(positions);
      positions=bigger;
    }
    const tint=colors.get(color);
    for (let i=0;i<3;i++) {
      positions[end+i]=p[i];
      positions[end+i+3]=n[i];
      positions[end+i+6]=tint[i];
    }
    positions[end+9]=mat;
    positions[end+10]=u;
    positions[end+11]=v;
    end+=12;
  }
  function tri(a,b,c,color,mat=0,closed=0) {
    const n = normal(a,b,c);
    for (const p of [a,b,c]) vertex(p,n,color,mat,closed);
  }
  // Two textured triangles form the priest’s illustrated cutout.
  function cloth(a,b,c,uvA,uvB,uvC) {
    const n=normal(a,b,c);
    vertex(a,n,'#ffffff',9,...uvA);
    vertex(b,n,'#ffffff',9,...uvB);
    vertex(c,n,'#ffffff',9,...uvC);
  }
  function quad(a,b,c,d,color,mat=0,closed=0) {
    const n = normal(a,b,d);
    for (const p of [a,b,c,a,c,d]) vertex(p,n,color,mat,closed);
  }
  // A pair of textured triangles with local coordinates independent of
  // their world position. Used by trees, the woven rope and the shrine curtain.
  function patch(a,b,c,d,color,mat,u0=0,v0=0,u1=1,v1=1) {
    const n=normal(a,b,d);
    vertex(a,n,color,mat,u0,v0);vertex(b,n,color,mat,u1,v0);vertex(c,n,color,mat,u1,v1);
    vertex(a,n,color,mat,u0,v0);vertex(c,n,color,mat,u1,v1);vertex(d,n,color,mat,u0,v1);
  }
  // Trim transparent corners from a textured quadrilateral. Each profile
  // row gives its height, then the left and right edges in local UV space.
  function frond(a,b,c,d,color,mat,u0,v0,u1,v1,profile) {
    const n=normal(a,b,d);
    function point(t,u){
      const q=a.map((x,j)=>x+t*(d[j]-x)+u*(b[j]-x));
      return [q,n,color,mat,u0+(u1-u0)*u,v0+(v1-v0)*t];
    }
    let l,r;
    for(const [t,x,y] of profile) {
      const left=point(t,x),right=point(t,y);
      if(l) {
        vertex(...l);vertex(...r);vertex(...right);
        vertex(...l);vertex(...right);vertex(...left);
      }
      l=left;r=right;
    }
  }
  function box(x,y,z,w,h,d,color,mat=0,yaw=0) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const points = [];
    for (const dz of [-d/2,d/2]) for (const dy of [-h/2,h/2]) for (const dx of [-w/2,w/2]) {
      points.push([x+dx*c+dz*s,y+dy,z+dz*c-dx*s]);
    }
    for (const [a,b,k,l] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]]) {
      // The visitor eye is always between the kneeling and standing heights.
      if((a===0 && b===1 && y-h/2<.80) || (a===6 && y+h/2>1.7)) continue;
      quad(points[a],points[b],points[k],points[l],color,mat,-1);
    }
  }
  function rod(a,b,ra,rb,color,mat,count) {
    if(Math.max(ra,rb)<.075) count = Math.min(count,6);
    const axis = unit(delta(b,a));
    const u = unit(cross(axis, Math.abs(axis[1])>.95 ? [0,0,1] : [0,1,0]));
    const v = cross(axis,u);
    let pa,pb;
    for (let i=0;i<=count;i++) {
      const t = TAU*i/count;
      const r = u.map((k,j) => k*Math.cos(t)+v[j]*Math.sin(t));
      const ca = r.map((k,j) => a[j]+ra*k), cb = r.map((k,j) => b[j]+rb*k);
      if (i) {
        if (ra && (axis[1]<.999 || a[1]>.80)) tri(a,ca,pa,color,mat,-1);
        if (rb && (axis[1]<.999 || b[1]<1.7)) tri(b,pb,cb,color,mat,-1);
        if (ra && rb) quad(pa,ca,cb,pb,color,mat,-1);
        else tri(ra ? pa : pb,ra ? ca : a,cb,color,mat,-1);
      }
      pa = ca; pb = cb;
    }
  }
  function cyl(x,y,z,rBottom,rTop,height,color,mat=0,sides=9) {
    rod([x,y-height/2,z],[x,y+height/2,z],rBottom,rTop,color,mat,sides);
  }
  function beam(a,b,r,color,mat=0,sides=8) {
    rod(a,b,r,r,color,mat,sides);
  }
  function ell(x,y,z,rx,ry,rz,color,mat=0,segments=12,rings=8,fruit=false) {
    let prev;
    for (let i=0;i<=rings;i++) {
      const phi = (i/rings-.5)*Math.PI;
      const h = Math.sin(phi), r = Math.cos(phi);
      const row = [];
      for (let j=0;j<=segments;j++) {
        const t = j*TAU/segments;
        const flute=fruit ? .038*Math.cos(5*t) : 0;
        const rr = fruit ? r*(1+.219*h+flute) : r;
        const k = Math.cos(t)*rr, l = Math.sin(t)*rr;
        const level = fruit ? h-.297*Math.pow(h,9) : h;
        const p = [x+rx*k,y+level*ry,z+rz*l];
        // Differentiate the apple profile through the dimples so the
        // highlight bends around the stalk instead of running over it.
        const sy=fruit?r*(1-2.673*h**8):r;
        const sx=fruit?h*(1+.219*h+flute)-.219*r*r:h;
        const n = unit([sy*Math.cos(t)/rx,sx/ry,sy*Math.sin(t)/rz]);
        row.push([p,n]);
        if (i && j) {
          const a=prev[j-1], b=row[j-1], c=row[j], d=prev[j];
          const emit = ([pos,norm]) => vertex(pos,norm,color,mat);
          if (i<rings) { emit(a); emit(b); emit(c); }
          if (i>1) { emit(a); emit(c); emit(d); }
        }
      }
      prev = row;
    }
  }
  function apple(x,y,z,r,green=false,side=green ? -1 : 1) {
    const big = r>.19;
    ell(x,y,z,r,1.08*r,r,green?'#88c632':'#ec1539',6,r>.42?28:big?16:8,r>.42?18:big?11:6,true);
    if(r>.42) {
      const root=[x,y+r*.67,z],bend=[x+side*r*.058,y+r*.982,z+r*.044];
      const top=[x+side*r*.238,y+r*1.346,z+r*.046];
      beam(root,bend,.044,'#4a241b',15,8);
      beam(bend,top,.035,'#612d17',15,8);
      cyl(top[0],top[1],top[2],.034,.031,.01,'#ddaf65',0,7);
      // Folded leaves with a curved ridge and side veins.
      for(const flip of [1,-1]){
        const shape=(u,v=0)=>{
          const curve=Math.sin(u*Math.PI),w=v*(.212*curve);
          return [x+r*(side*.107+side*flip*u*(flip>0?.907:.638)),
            y+r*((flip>0?1.095:1.017)+u*(flip===1?.227:.104)+curve*.17+w*.71-Math.abs(w)*.46),
            z+r*(.061+u*(flip===1?.298:-.244)-w*.97)];
        };
        for(let j=0;j<6;j++) {
          const u=j/6,v=(j+1)/6;
          for(const f of [-1,1]) {
            const a=shape(u),b=shape(v),c=shape(v,f),d=shape(u,f);
            if(j)tri(a,b,d,f<0?'#478d32':'#b1d83a',14);
            if(j<5)tri(b,c,d,f<0?'#519939':'#a0ce47',14);
            if(j>0&&j<5)beam(shape(u),shape((j+.92)/6,f*.91),.003,'#addc5d',0,3);
          }
          beam(shape(u),shape(v),.006,'#c5ea72',0,4);
        }
      }
      return;
    }
    beam([x,y+r*.68,z],[x+side*r*.21,y+r*1.35,z],r*.066,'#633723',1,5);
    const a=[x+side*r*.15,y+r*1.16,z], b=[x+side*r*.88,y+r*1.4,z+.04*r];
    const mid=[x+side*r*.49,y+1.32*r,z+.09*r];
    tri(a,b,[mid[0],mid[1]+.16*r,mid[2]-.2*r],'#6fa520',0);
    tri(b,a,[mid[0],mid[1]-.14*r,mid[2]+.15*r],'#44952d',0);
  }
  // Face each crest with green on the viewer's left, even on the back of the torii.
  function pair(x,y,z,r,facing=1) {
    apple(x-facing*r*.98,y,z,r,true,-facing);
    apple(x+facing*r*.98,y,z,r,false,facing);
  }
  function sign(text,x,y,z,w,h,color='#ffda91',yaw=0) {
    const i = labels.length;
    labels.push(text);
    const dx=Math.cos(yaw)*w/2, dz=-Math.sin(yaw)*w/2;
    for (const [u,v] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]]) {
      vertex([x+dx*(u*2-1),y+h*(.5-v),z+dz*(u*2-1)], [Math.sin(yaw),0,Math.cos(yaw)],
        color,8, (i%2+u)/2, (Math.floor(i/2)+v)/8);
    }
  }
  // Closed curves following a centreline, with a continuous normal across
  // the seam. Each row is a ring, with no duplicate final point.
  function loft(rows,color,mat) {
    const n=rows[0].length;
    const normals=rows.map((line,i)=>line.map((p,j)=>{
      const left=line[(j+n-1)%n],right=line[(j+1)%n];
      const lower=rows[Math.max(0,i-1)][j],upper=rows[Math.min(rows.length-1,i+1)][j];
      return unit(cross(delta(right,left),delta(upper,lower)));
    }));
    const emit=(i,j)=>vertex(rows[i][j%n],normals[i][j%n],color,mat);
    for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++) {
      emit(i-1,j);emit(i-1,j+1);emit(i,j+1);
      emit(i-1,j);emit(i,j+1);emit(i,j);
    }
  }
  return { loft, get positions() { return positions.subarray(0,end); }, lights, shadows, labels, tri, cloth, quad, patch, frond, box, cyl, beam, ell, apple, pair, sign,
    light:(x,y,z,range,strength=1)=>lights.push([x,y,z,range,strength]),
    shadow:(x,z,rx,rz,opacity=.6)=>shadows.push([x,z,rx,rz,opacity]) };
}
