// All walking and route checks use the same swept disc in the XZ plane.
export function createNavigation(bounds, blocks, radius = .29) {
  const r = radius, eps = 1e-8;
  const left = bounds[0]+r, top = bounds[1]+r, right = bounds[2]-r, bottom = bounds[3]-r;
  const clamp = (v,a,b) => Math.max(a, Math.min(b,v));
  const distance = ([x,z],[u,v]) => Math.hypot(x-u,z-v);

  function valid(x,z) {
    if (!(x >= left-eps && x <= right+eps && z >= top-eps && z <= bottom+eps)) return false;
    return !blocks.some(([a,b,c,d]) => {
      const dx = x-clamp(x,a,c), dz = z-clamp(z,b,d);
      return dx*dx + dz*dz < r*r-eps;
    });
  }

  // Earliest contact with the inset boundary, a straight face, or a circular corner.
  function sweep(x,z,dx,dz) {
    let time = 1, nx = 0, nz = 0;
    function hit(t,u,v) {
      if (t >= -eps && t < time) { time = Math.max(0,t); nx = u; nz = v; }
    }
    const sx = Math.sign(dx), sz = Math.sign(dz), len2 = dx*dx+dz*dz;
    if (sx) hit(((sx > 0 ? right : left)-x)/dx, -sx,0);
    if (sz) hit(((sz > 0 ? bottom : top)-z)/dz, 0,-sz);
    for (const [a,b,c,d] of blocks) {
      if (Math.max(x,x+dx) < a-r || Math.min(x,x+dx) > c+r ||
          Math.max(z,z+dz) < b-r || Math.min(z,z+dz) > d+r) continue;
      if (sx) {
        const t = ((sx > 0 ? a-r : c+r)-x)/dx, v = z+t*dz;
        if (v >= b && v <= d) hit(t,-sx,0);
      }
      if (sz) {
        const t = ((sz > 0 ? b-r : d+r)-z)/dz, u = x+t*dx;
        if (u >= a && u <= c) hit(t,0,-sz);
      }
      for (const u of [a,c]) for (const v of [b,d]) {
        const px = u-x, pz = v-z, dot = px*dx+pz*dz;
        const discriminant = r*r*len2 - (px*dz-pz*dx)**2;
        if (dot <= 0 || discriminant <= eps*len2) continue;
        const t = (dot-Math.sqrt(discriminant))/len2;
        hit(t, (t*dx-px)/r, (t*dz-pz)/r);
      }
    }
    return [time,nx,nz];
  }

  function move(x,z,dx,dz) {
    for (let i = 0; i < 4 && Math.hypot(dx,dz) > eps; i++) {
      const [t,nx,nz] = sweep(x,z,dx,dz);
      const u = x+t*dx, v = z+t*dz;
      if (!valid(u,v)) break;
      x = u; z = v;
      if (t === 1) break;
      const normal = dx*nx+dz*nz;
      dx = (dx-normal*nx)*(1-t);
      dz = (dz-normal*nz)*(1-t);
    }
    return [x,z];
  }

  // Bevel each obstacle's four corners. Slight clearance leaves room for steering.
  const turns = [];
  for (const [a,b,c,d] of blocks) {
    for (const i of [-1,1]) for (const j of [-1,1]) {
      const x = i < 0 ? a : c, z = j < 0 ? b : d;
      for (const [u,v] of [[1,.42],[.42,1]]) {
        for (const margin of [.04,0]) {
          const point = [x+i*u*(r+margin),z+j*v*(r+margin)];
          if (valid(...point)) { turns.push(point); break; }
        }
      }
    }
  }

  function destination(start,gx,gz) {
    const x = clamp(gx,left,right), z = clamp(gz,top,bottom);
    if (valid(x,z)) return [x,z];
    let best, score = Infinity;
    function consider(u,v) {
      if (Math.abs(u-gx) > score || Math.abs(v-gz) > score) return;
      const cost = Math.hypot(u-gx,v-gz) + eps*distance(start,[u,v]);
      if (cost < score && valid(u,v)) { score = cost; best = [u,v]; }
    }
    const xs = [left,right], zs = [top,bottom], corners = [];
    for (const [a,b,c,d] of blocks) {
      const u = clamp(gx,a,c), v = clamp(gz,b,d), len = Math.hypot(gx-u,gz-v);
      if (len) consider(u+r*(gx-u)/len, v+r*(gz-v)/len);
      consider(a-r,v); consider(c+r,v); consider(u,b-r); consider(u,d+r);
      xs.push(a-r,c+r); zs.push(b-r,d+r);
      corners.push([a,b],[a,d],[c,b],[c,d]);
    }
    // For overlapping blocks, the nearest exposed point may be a boundary intersection.
    for (const u of xs) for (const v of zs) consider(u,v);
    for (const [a,b] of corners) {
      if (Math.hypot(gx-a,gz-b) > score+r) continue;
      for (const u of xs) if (Math.abs(u-a) <= r) {
        const h = Math.sqrt(r*r-(u-a)**2);
        consider(u,b+h); consider(u,b-h);
      }
      for (const v of zs) if (Math.abs(v-b) <= r) {
        const h = Math.sqrt(r*r-(v-b)**2);
        consider(a+h,v); consider(a-h,v);
      }
      for (const [c,d] of corners) {
        const len2 = (c-a)**2+(d-b)**2;
        if (len2 > 0 && len2 <= 4*r*r) {
          const h = Math.sqrt(r*r/len2-.25);
          consider((a+c)/2+h*(d-b), (b+d)/2-h*(c-a));
        }
      }
    }
    return best;
  }

  const clear = ([x,z],[u,v]) => sweep(x,z,u-x,v-z)[0] >= 1-eps;

  // A* over visible corners. Direct connections naturally skip redundant turns.
  function route(x,z,gx,gz) {
    const start = [x,z], goal = destination(start,gx,gz);
    if (!valid(x,z) || !goal || distance(start,goal) < eps) return [];
    if (clear(start,goal)) return [goal];
    const nodes = [start,goal,...turns], cost = nodes.map(() => Infinity);
    const previous = [], closed = new Set(), estimate = nodes.map(p => distance(p,goal));
    cost[0] = 0;
    while (true) {
      let i = -1, min = Infinity;
      for (let j = 0; j < nodes.length; j++) {
        const score = cost[j]+estimate[j];
        if (!closed.has(j) && score < min) { i = j; min = score; }
      }
      if (i === -1) return [];
      if (i === 1) {
        const path = [];
        for (; i; i = previous[i]) path.unshift(nodes[i]);
        return path;
      }
      closed.add(i);
      for (let j = 1; j < nodes.length; j++) {
        if (closed.has(j)) continue;
        const next = cost[i]+distance(nodes[i],nodes[j]);
        if (next < cost[j]-eps && clear(nodes[i],nodes[j])) {
          cost[j] = next; previous[j] = i;
        }
      }
    }
  }
  return { valid, move, route };
}
