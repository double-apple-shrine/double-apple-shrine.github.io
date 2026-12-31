import { smoke } from './shisha.js';
import { lacquerVertex, lacquerFragment } from "./lacquer.js";
import { ornamentMap } from './joinery.js';
import { grainMap, cedarMap, gardenMap } from './winter.js';
import { host, standAxis, goldScreen } from './priest.js';
import { goldenApple } from './gold.js';
import { shrineCats } from './cats.js';
import { visitors as people } from './visitors.js';
import { shrineVisitors } from './gestures.js';
import { cameraGL, skyVertex, skyFragment, sceneVertex, sceneFragment, motionFragment, cutoutFragment, dustVertex, dustFragment, bowVertex, bowFragment, appleVertex, appleFragment } from './shaders.js';

// Bake ground shadows and warm light pools once. Cost per pixel is independent of lamp count.
function lightField(mesh) {
  const size=512;
  const pixels=new Uint8Array(size*size*4);
  function stamp(x,z,rx,rz,intensity,channel) {
    const mx=(x/48+.5)*size-.5, mz=(z/48+.5)*size-.5;
    const w=rx/48*size,h=rz/48*size;
    for(let j=Math.max(0,Math.floor(mz-h));j<Math.min(size,mz+h);j++){
      for(let i=Math.max(0,Math.floor(mx-w));i<Math.min(size,mx+w);i++){
        const v=(1-((i-mx)/w)**2-((j-mz)/h)**2);
        if(v<=0) continue;
        const k=(i+j*size)*4+channel;
        pixels[k]=Math.min(255,pixels[k]+intensity*v*v*255);
      }
    }
  }
  // Blue stores a blurred virtual image of the lamp positions. Reflect
  // that single field on the wet stones instead of mirroring the scene.
  for(const [x,y,z,r,s] of mesh.lights) {
    // A wide low-intensity falloff warms the snow beyond the stone plinth.
    const lantern=y<2.9 && s>.43;
    stamp(x,z,r,r,lantern ? .88*s : s,0);
    if(lantern) stamp(x,z,r*1.36,r*1.36,.25*s,0);
    if (y>3 || s<.43) continue;
    stamp(x,z,1.28,1.28,.37*s,2);
    stamp(x,z,.49,.49,.69*s,2);
  }
  for(const [x,z,w,h,s] of mesh.shadows) stamp(x,z,w,h,s,1);
  // The broad moonlit shadow extends beyond the two baked shoe contacts.
  for(const {x,z} of people) {
    stamp(x+.08,z-.11,.45,.34,.18,1);
    stamp(x+.22,z-.26,.49,.44,.11,1);
  }
  return pixels;
}

export function viewBasis({yaw,pitch}) {
  const s=Math.sin(yaw),c=Math.cos(yaw),m=Math.sin(pitch),n=Math.cos(pitch);
  return [c,-s*m,s*n, 0,n,m, s,c*m,-c*n];
}
export function fieldOfView(width,height) {
  const ratio=width/height;
  const y=Math.max(.82,.37/ratio);
  return [y*ratio,y];
}

// Keep nearby triangles contiguous. Test each cell against the five planes of the
// camera before submitting it, including cell geometry crossing a grid boundary.
function spatialBatches(data,field) {
  // Fixed walls can look up the lamp and shadow field just once.
  // Pack both in the UV slot, retaining the negative closed-face flag.
  function sample(pixels,index,fx,fz) {
    const low=pixels[index]*(1-fx)+pixels[index+4]*fx;
    const high=pixels[index+2048]*(1-fx)+pixels[index+2052]*fx;
    return (low*(1-fz)+high*fz)/255;
  }
  const bins=new Map();
  for(let i=0;i<data.length;i+=36) {
    const mat=data[i+9];
    const transparent=mat===8||mat===9||mat===10||mat===19;
    const baked=!transparent && (mat===0 || mat===1 || mat===3 || mat===4 || mat===14 || mat===15 || mat===17 || mat===18 ||
       ((mat===2 || mat===5) && data[i+1]>.04 && data[i+13]>.04 && data[i+25]>.04));
    const paving=!baked && (mat===2 || mat===5 || mat===7);
    const size=transparent?5.75:4.24;
    const key=mat===20 ? 'paper' : (mat===9?40000:transparent?10000:baked?20000:paving?30000:0)+Math.floor(data[i]/size)*100+Math.floor(data[i+2]/size);
    if(!bins.has(key)) bins.set(key,{actor:mat===9,transparent,baked,paving,idx:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
    const {idx,lo,hi}=bins.get(key);
    idx.push(i);
    for(let j=i;j<i+36;j+=12) for(let k=0;k<3;k++){
      lo[k]=Math.min(lo[k],data[j+k]); hi[k]=Math.max(hi[k],data[j+k]);
    }
  }
  // Positions and UVs retain full precision. Compact unit vectors and
  // 8-bit paint keep the GPU upload smaller than the old 48-byte format.
  const bytes=new ArrayBuffer(data.length/12*28);
  const vertices=new Float32Array(bytes),norms=new Int8Array(bytes),paint=new Uint8Array(bytes);
  const cells=[],cutouts=[],water=[];
  let cursor=0;
  let paper;
  for(const [key,{idx,lo,hi,actor,transparent,baked,paving}] of bins) {
    const cell={first:cursor/12,count:idx.length*3,lo,hi,actor,baked,paving};
    if(key==='paper') paper=cell;
    else (transparent?cutouts:cells).push(cell);
    for(const start of idx) {
      // Material 7 alone changes colour with time. Its depth stays fixed.
      if(data[start+9]===7) {
        const previous=water[water.length-1], first=cursor/12;
        if(previous && previous.first+previous.count===first) previous.count+=3;
        else water.push({first,count:3});
      }
      for(let v=start;v<start+36;v+=12) {
        const base=(cursor+v-start)/12*7;
        for(let k=0;k<3;k++) {
          vertices[base+k]=data[v+k];
          norms[4*base+12+k]=Math.round(127*data[v+3+k]);
          paint[4*base+16+k]=Math.round(255*data[v+6+k]);
        }
        paint[4*base+19]=data[v+9];
        if(baked && data[v+9]<17) {
          const x=Math.min(510.99,Math.max(0,data[v]*512/48+255.5));
          const z=Math.min(510.99,Math.max(0,data[v+2]*512/48+255.5));
          const ix=x|0,iz=z|0,j=(iz*512+ix)*4;
          vertices[base+5]=(1+sample(field,j,x-ix,z-iz))*(data[v+10]===-1?-1:1);
          vertices[base+6]=sample(field,j+1,x-ix,z-iz);
        } else {
          vertices[base+5]=data[v+10];vertices[base+6]=data[v+11];
        }
      }
      cursor+=36;
    }
  }
  // The same roof edges, curves and joins share many corners. Reuse
  // only byte-identical vertices, preserving hard edges, UVs and shading.
  const indices=new Uint32Array(data.length/12), words=new Uint32Array(bytes);
  const table=new Uint32Array(1<<18);
  let unique=0;
  for(let i=0;i<indices.length;i++) {
    const src=i*7;
    let h=2166136261;
    for(let t=0;t<7;t++)h=Math.imul(h^words[src+t],16777619);
    const k=(h^(h>>>16))&(table.length-1);
    let ix=table[k]-1;
    if(ix>=0)for(let t=0;t<7;t++){
      if(words[ix*7+t]!==words[src+t]){ix=-1;break}
    }
    // A collision only misses a reuse. This pass runs once on creation.
    if(ix<0){
      ix=unique++;
      for(let t=0;t<7;t++)words[ix*7+t]=words[src+t];
      table[k]=ix+1;
    }
    indices[i]=ix;
  }
  return {vertices:paint.subarray(0,unique*28),indices,cells,cutouts,water,paper};
}

function within(cell,planes) {
  const {lo,hi}=cell;
  return planes.every(([u,v,w,d])=>u*(u<0?lo:hi)[0]+v*(v<0?lo:hi)[1]+w*(w<0?lo:hi)[2]>=d);
}
function frustum(eye,m,fov) {
  function plane(x,y,z) {
    const u=x*m[0]+y*m[1]+z*m[2],v=x*m[3]+y*m[4]+z*m[5],w=x*m[6]+y*m[7]+z*m[8];
    return [u,v,w,u*eye.x+v*eye.y+w*eye.z-.22];
  }
  return [plane(0,0,1),plane(1,0,fov[0]),plane(-1,0,fov[0]),plane(0,1,fov[1]),plane(0,-1,fov[1])];
}

// The base depth stays untouched so a walking cat cannot leave a trail or
// walk through a lantern. The animated layer gets its own depth buffer.
function stillFrames(gl,width,height,direct) {
  const storage=[], targets=[];
  function attachment(format) {
    const buffer=gl.createRenderbuffer();
    storage.push(buffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
    gl.renderbufferStorage(gl.RENDERBUFFER,format,width,height);
    return buffer;
  }
  function dispose() {
    for(const f of targets) gl.deleteFramebuffer(f);
    for(const b of storage) gl.deleteRenderbuffer(b);
  }
  // A compatible canvas acts as the moving layer. Otherwise we share
  // depth between two surfaces until a cat needs to write its own.
  const depth=attachment(direct ? gl.DEPTH24_STENCIL8 : gl.DEPTH_COMPONENT24);
  let movingDepth=null,active=depth;
  function attachDepth(buffer) {
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,direct?gl.DEPTH_STENCIL_ATTACHMENT:gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,buffer);
  }
  for(let i=0;i<(direct?1:2);i++) {
    const frame=gl.createFramebuffer();
    targets.push(frame);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    attachDepth(depth);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,attachment(gl.RGBA8));
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    if(!ok) { dispose(); return direct ? stillFrames(gl,width,height,false) : null; }
  }
  function prepare(live) {
    if(direct) return true;
    if(live && !movingDepth) movingDepth=attachment(gl.DEPTH_COMPONENT24);
    const buffer=live?movingDepth:depth;
    if(buffer===active)return true;
    gl.bindFramebuffer(gl.FRAMEBUFFER,targets[1]);
    attachDepth(buffer);active=buffer;
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    return ok;
  }
  function copy(from,to) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to);
    // A non-preserved canvas clears on the first drawing command after
    // presentation. Trigger it before blitting so it cannot erase the
    // restored scene when water, cats or snow are drawn.
    if(direct) gl.clear(gl.COLOR_BUFFER_BIT);
    const copyDepth=direct || (to && active!==depth);
    const bits=gl.COLOR_BUFFER_BIT | (copyDepth ? gl.DEPTH_BUFFER_BIT : 0);
    gl.blitFramebuffer(0,0,width,height,0,0,width,height,bits,gl.NEAREST);
  }
  return {base:targets[0],overlay:targets[1]||null,width,height,copy,dispose,prepare};
}

export function makeRenderer(canvas,gl,mesh,wake) {
  // Depth blits require identical source and destination formats. Test
  // the default buffer once, before binding any of our own framebuffers.
  const direct=!!gl.getContextAttributes()?.stencil &&
    gl.getParameter(gl.DEPTH_BITS)===24 && gl.getParameter(gl.STENCIL_BITS)===8 &&
    gl.getParameter(gl.SAMPLES)===0;
  function pipeline(vs,fs) {
    const program=gl.createProgram();
    for(const [source,kind] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+cameraGL+source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const uniform=name=>gl.getUniformLocation(program,name);
    gl.useProgram(program);
    for(const [i,key] of ['surface','field','writing','priest','guests','cedars','muzzle','byobu','ornaments','botany'].entries()) gl.uniform1i(uniform(key),i);
    const pointScale=uniform('pointScale'), stand=uniform('stand');
    const locations=['eye','view','lens','clock','ring'].map(uniform);
    const bind=(camera,basis,fov,time,ring)=>{
      gl.useProgram(program);
      if(stand) {
        const [dx,dz]=standAxis(camera);
        gl.uniform4f(stand,host.x,host.z,dx,dz);
      }
      if(pointScale) gl.uniform1f(pointScale,canvas.height*.5/fov[1]);
      gl.uniform3f(locations[0],camera.x,camera.y,camera.z);
      gl.uniformMatrix3fv(locations[1],false,basis);
      gl.uniform2fv(locations[2],fov);
      gl.uniform1f(locations[3],time);
      gl.uniform1f(locations[4],ring);
    };
    bind.prayer=uniform('prayer');
    bind.lotAge=uniform('lotAge');
    bind.pet=uniform('pet');
    bind.gait=uniform('gait');
    bind.glance=uniform('glance');
    return bind;
  }
  const sky=pipeline(skyVertex,skyFragment);
  const lacquer=pipeline(lacquerVertex,lacquerFragment);
  const world=pipeline(sceneVertex,sceneFragment);
  // Large areas of paving and snow need neither the woven crests nor
  // fruit highlights. Keep the same grain and reflection calculations.
  const pavement=pipeline(sceneVertex,'#define COURTYARD\n'+sceneFragment);
  const motion=pipeline(sceneVertex,motionFragment);
  let previewLighting=false;
  const decals=pipeline(sceneVertex,cutoutFragment);
  const effects=pipeline(dustVertex,dustFragment);
  const fruit=pipeline(appleVertex,appleFragment);
  const arc=pipeline(bowVertex,bowFragment);
  const plume=smoke(gl,pipeline);
  function buffer(data,sizes) {
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const stride=sizes.reduce((a,b)=>a+b,0)*4;
    let offset=0;
    sizes.forEach((size,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,offset);
      offset+=size*4;
    });
    gl.bindVertexArray(null);
    return vao;
  }
  const points=mesh.positions,field=lightField(mesh);
  const {vertices,indices,cells,cutouts,water,paper}=spatialBatches(points,field);
  const solids=gl.createVertexArray();
  gl.bindVertexArray(solids);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(const index of [0,1,2,3])gl.enableVertexAttribArray(index);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
  gl.vertexAttribPointer(1,3,gl.BYTE,true,28,12);
  gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,false,28,16);
  gl.vertexAttribPointer(3,2,gl.FLOAT,false,28,20);
  gl.bindVertexArray(null);
  const particles=[];
  for(const [x,y,z,,s,delay] of mesh.lights) particles.push(x,y,z,s,delay);
  const lanterns=mesh.lights.length;
  let random=6325;
  const rand=()=>((random=Math.imul(random,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<1120;i++) particles.push(rand()*26-13,rand()*10,rand()*33-12,-.57-rand(),-1);
  const flakes=buffer(new Float32Array(particles),[4,1]);

  function texture(i,size,source) {
    gl.activeTexture(gl.TEXTURE0+i);
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    if(size) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    else if(i===3 || i===4) {
      // Preserve partial pixel coverage through mip filtering on the five sprites.
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      try { gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source); }
      finally { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); }
    } else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,edge,i?gl.CLAMP_TO_EDGE:gl.REPEAT);
    return tex;
  }
  texture(0,256,grainMap(256));
  texture(5,0,cedarMap());
  texture(1,512,field);
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=1024;
  const ctx=atlas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='700 106px Shrine, serif';
  // Leave a hair of space between brush strokes on the small plaques.
  if ('letterSpacing' in ctx) ctx.letterSpacing='4px';
  if(mesh.labels.length>16) throw Error('Sign texture is full');
  mesh.labels.forEach((label,i)=>{
    ctx.save();
    ctx.translate((i%2+.5)*512,(Math.floor(i/2)+.5)*128);
    ctx.scale(487/ctx.measureText(label).width,1);
    ctx.fillText(label,0,0);
    ctx.restore();
  });
  texture(2,0,atlas);
  const screen=goldScreen();
  texture(7,0,screen);
  texture(8,0,ornamentMap());
  texture(9,0,gardenMap());
  const portrait=document.getElementById('portrait');
  let fov, frames, stillPose, allowCache=true;
  function uploadPortrait() {
    if(!portrait?.complete || !portrait.naturalWidth || !gl.isVertexArray(solids)) return;
    // Reuse the conversation sprite. Drop the scratch buffer at once.
    const paper=document.createElement('canvas');
    paper.width=640; paper.height=960;
    const brush=paper.getContext('2d');
    if(brush) {
      // Preserve the sprite's aspect. Frame the hat, apple and breast at the
      // existing cutout scale. The counter hides the lower part of the robe.
      const height=paper.height*1.24, width=height*portrait.naturalWidth/portrait.naturalHeight;
      brush.imageSmoothingQuality='high';
      brush.drawImage(portrait,(paper.width-width)/2,4,width,height);
    }
    texture(3,0,brush ? paper : portrait);
    paper.width=paper.height=1;
    stillPose=null;
    wake?.();
  }
  if(portrait?.complete && portrait.naturalWidth) uploadPortrait();
  else {
    texture(3,1,new Uint8Array([0,0,0,0]));
    portrait?.addEventListener('load',uploadPortrait,{once:true});
  }

  const treasure=goldenApple(gl,pipeline,buffer);
  const cats=portrait && shrineCats(gl,pipeline,buffer,texture);
  const guests=portrait && shrineVisitors(gl,pipeline,buffer,texture,()=>{
    stillPose=null;
    wake?.();
  },()=>gl.isVertexArray(solids));
  function resize(scale=1) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    // Keep the 2D controls at native size. Still frames and photographs get
    // the full budget. A slow device can step below one physical pixel
    // per CSS pixel until movement ends.
    previewLighting=scale<.7;
    const limit=Math.min(1.9,Math.sqrt(1080000/(w*h)));
    const desired=scale===1 ? Math.max(1.18,devicePixelRatio) : devicePixelRatio;
    const ratio=Math.min(desired,limit*scale);
    const width=Math.max(1,Math.round(w*ratio)), height=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==width) canvas.width=width;
    if(canvas.height!==height) canvas.height=height;
    gl.viewport(0,0,canvas.width,canvas.height);
    fov=fieldOfView(w,h);
    stillPose=null;
  }
  let restingBodies=false,flutter=false;
  function draw(camera,time,ring,still=false,reduce=false,apples=false,prayed=false,age=-1,great=false,gold=null,dawn=false) {
    const basis=viewBasis(camera);
    if(still && allowCache && (frames?.width!==canvas.width || frames.height!==canvas.height)) {
      frames?.dispose();
      frames=stillFrames(gl,canvas.width,canvas.height,direct);
      allowCache=!!frames;
      stillPose=null;
    }
    const visitors=cats?.update(camera,time,reduce,basis,fov,apples);
    const nearby=!!guests?.nearby(camera,basis,fov,reduce);
    const live=!!visitors?.live;
    const waiting=gold?.remaining || [];
    const collecting=gold && !reduce ? gold.effects : [];
    const lifting=collecting.some(p=>p.age<.44);
    function drawPeople() {
      gl.depthMask(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      if(!guests?.draw(camera,basis,fov,nearby ? time : -1)) {
        decals(camera,basis,fov,time,ring);
        gl.bindVertexArray(solids); // The fruit pass uses a non-indexed mesh.
        for(const group of cutouts) if(group.actor) gl.drawElements(gl.TRIANGLES,group.count,gl.UNSIGNED_INT,group.first*4);
      }
      gl.disable(gl.BLEND);
    }
    const cacheKey=still && frames && [camera.x,camera.y,camera.z,camera.yaw,camera.pitch,camera.snowStage,ring,live,nearby,apples,prayed,gold?.mask].join('/');
    const visible=(!cacheKey || cacheKey!==stillPose) ? frustum(camera,basis,fov) : null;
    if(visible) flutter=paper && within(paper,visible);
    if(still && frames && !frames.prepare(live || nearby || flutter || lifting)) {
      frames.dispose();frames=null;allowCache=false;stillPose=null;
    }
    const cache=still && frames;
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    if(!cache || visible) {
      if(cache) gl.bindFramebuffer(gl.FRAMEBUFFER,frames.base);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      lacquer(camera,basis,fov,time,ring);
      gl.uniform1f(lacquer.prayer,prayed ? 1 : 0);
      gl.bindVertexArray(solids);
      // Opaque surfaces have no fragment discards, allowing early depth
      // rejection of much of the roof, walls and pavement. Only the signs,
      // paper cutout and distant cedars need opacity testing.
      const planes=visible || frustum(camera,basis,fov);
      const queue=[];
      for(const cell of cells) if(within(cell,planes)) {
        const [x,y,z]=cell.lo, [u,v,w]=cell.hi;
        cell.dist=(x+u)*basis[2]+(y+v)*basis[5]+(z+w)*basis[8];
        queue.push(cell);
      }
      queue.sort((a,b)=>a.dist-b.dist);
      for(const cell of queue) if(cell.baked) gl.drawElements(gl.TRIANGLES,cell.count,gl.UNSIGNED_INT,cell.first*4);
      (previewLighting ? motion : world)(camera,basis,fov,time,ring);
      for(const cell of queue) if(!cell.baked && !cell.paving) gl.drawElements(gl.TRIANGLES,cell.count,gl.UNSIGNED_INT,cell.first*4);
      if(!previewLighting)pavement(camera,basis,fov,time,ring);
      for(const cell of queue) if(cell.paving) gl.drawElements(gl.TRIANGLES,cell.count,gl.UNSIGNED_INT,cell.first*4);
      decals(camera,basis,fov,time,ring);
      for(const group of cutouts) if(!group.actor && within(group,planes)) gl.drawElements(gl.TRIANGLES,group.count,gl.UNSIGNED_INT,group.first*4);
      for(const p of waiting) treasure(camera,basis,fov,time,p);
      // Draw the expensive procedural sky only through gaps in the scene.
      gl.depthMask(false);
      gl.depthFunc(gl.LEQUAL);
      sky(camera,basis,fov,time,ring);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.depthFunc(gl.LESS);
      // The sky and scenery must already be behind each fractional edge.
      if(!nearby) drawPeople();
      if(cache && !live) {
        gl.depthMask(true);
        cats?.draw(camera,basis,fov,time,visitors);
      }
      stillPose=cache && cacheKey;
      restingBodies=false;
    }
    if(cache) {
      // At rest only the head and tail move. Once all paws have stopped,
      // add the body and its contact shadow to the cached shrine exactly
      // once. The next movement invalidates the base along with the pose.
      if(!restingBodies && visitors?.cacheBody) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,frames.base);
        gl.depthMask(true);
        cats.draw(camera,basis,fov,time,visitors,'body');
        restingBodies=true;
      }
      frames.copy(frames.base,frames.overlay);
      gl.depthMask(false);
      gl.depthFunc(gl.LEQUAL);
      pavement(camera,basis,fov,time,ring);
      gl.bindVertexArray(solids);
      for(const batch of water) gl.drawElements(gl.TRIANGLES,batch.count,gl.UNSIGNED_INT,batch.first*4);
      gl.depthFunc(gl.LESS);
    }
    for(const p of collecting) if(p.age<.44) treasure(camera,basis,fov,time,p);
    if(nearby) drawPeople();
    if(!cache || live) {
      gl.depthMask(true);
      cats?.draw(camera,basis,fov,time,visitors,cache && restingBodies?'gesture':'all');
    }
    // The tied paper moves over the cached depth, just like the cats.
    if(flutter) {
      gl.depthMask(true);
      world(camera,basis,fov,reduce?0:time,ring);
      gl.bindVertexArray(solids);
      gl.drawElements(gl.TRIANGLES,paper.count,gl.UNSIGNED_INT,paper.first*4);
    }
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    plume?.(camera,basis,fov,reduce?0:time);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    for(const p of waiting) treasure(camera,basis,fov,reduce?0:time,p,true);
    for(const p of collecting) treasure(camera,basis,fov,time,p,true);
    // The glow moves independently, without throwing away the static scene.
    if(great && !reduce && age>=0 && age<3.8) {
      arc(camera,basis,fov,time,ring);
      gl.uniform1f(arc.lotAge,age);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,98);
    }
    effects(camera,basis,fov,time,ring);
    gl.uniform1f(effects.lotAge,age);
    gl.bindVertexArray(flakes);
    // Keep the additive lanterns. The larger fruit uses just a subset of the
    // same snow positions and regular alpha so both colours survive bright sky.
    gl.drawArrays(gl.POINTS,0,apples || dawn ? lanterns : particles.length/5);
    if(apples && !dawn) {
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      fruit(camera,basis,fov,reduce?0:time,ring);
      gl.drawArrays(gl.POINTS,lanterns,144);
    }
    gl.bindVertexArray(null);
    if(cache) {
      if(frames.overlay) frames.copy(frames.overlay,null);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
    }
    return visitors?.distance??0;
  }
  resize();
  return { draw, resize, get canCache(){ return allowCache; } };
}
