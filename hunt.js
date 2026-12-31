export const hidingPlaces=[
  {x:1.39,y:0.199,z:10.65,r:0.198,clue:'大きな赤い実を振り返って'},
  {x:-4.91,y:0.167,z:11.26,r:0.194,clue:'雪だるまの背中は見た？'},
  {x:-7.38,y:2.2585,z:2.77,r:0.193,clue:'絵馬のそばで見上げて'},
  {x:-6.61,y:0.154,z:-3.88,r:0.181,clue:'願いの木の柵を回って'},
  {x:-2.39,y:0.159,z:-5.65,r:0.186,clue:'拝殿の左の灯りをたどって'},
  {x:5.74,y:0.178,z:-4.96,r:0.205,clue:'神主のうしろをのぞいて'},
  {x:4.48,y:0.173,z:1.29,r:0.2,clue:'林檎の碑の文字を探して'}
];

// These seven finds are permanent, separate from the dated seals and
// the earlier daily prototype. Independent keys avoid cross-tab lost updates.
export const goldKey='suien.double-apple-shrine.gold-seven.v1.';
export const totalGold=hidingPlaces.length;
const reach=3.35;

// Cull once per location, retaining just the indices of nearby solid faces.
// The walking obstacles are too coarse for this: one can look over a low
// fence, but shouldn't get a pickup prompt through the back of a building.
function sightLine(data,apple) {
  const faces=[];
  const {x,y,z}=apple;
  for(let i=0;i<data.length;i+=36) {
    const mat=data[i+9];
    if(mat===8 || mat===9 || mat===10 || mat===19) continue; // cutouts
    if(Math.min(data[i+1],data[i+13],data[i+25])>Math.max(y,1.67) ||
       Math.max(data[i+1],data[i+13],data[i+25])<Math.min(y,1.59)) continue;
    if(Math.max(data[i],data[i+12],data[i+24])<x-reach ||
       Math.min(data[i],data[i+12],data[i+24])>x+reach ||
       Math.max(data[i+2],data[i+14],data[i+26])<z-reach ||
       Math.min(data[i+2],data[i+14],data[i+26])>z+reach) continue;
    faces.push(i);
  }
  // Segment from the fruit centre to the eye, tested against both sides.
  return camera=>{
    const dx=camera.x-x,dy=camera.y-y,dz=camera.z-z;
    for(let k=0;k<faces.length;k++) {
      const i=faces[k];
      const ax=data[i],ay=data[i+1],az=data[i+2];
      const ex=data[i+12]-ax,ey=data[i+13]-ay,ez=data[i+14]-az;
      const fx=data[i+24]-ax,fy=data[i+25]-ay,fz=data[i+26]-az;
      const px=dy*fz-dz*fy,py=dz*fx-dx*fz,pz=dx*fy-dy*fx;
      const det=ex*px+ey*py+ez*pz;
      if(Math.abs(det)<1e-8) continue;
      const tx=x-ax,ty=y-ay,tz=z-az;
      const u=(tx*px+ty*py+tz*pz)/det;
      if(u<0 || u>1) continue;
      const qx=ty*ez-tz*ey,qy=tz*ex-tx*ez,qz=tx*ey-ty*ex;
      const v=(dx*qx+dy*qy+dz*qz)/det;
      if(v<0 || u+v>1) continue;
      const t=(fx*qx+fy*qy+fz*qz)/det;
      if(t>0 && t<1) return false;
    }
    return true;
  };
}

export function projectApple(apple,camera,m,[u,v],width,height) {
  const dx=apple.x-camera.x,dy=apple.y-camera.y,dz=apple.z-camera.z;
  if(!width || !height || dx*dx+dz*dz>reach*reach) return null;
  const view=k=>m[k]*dx+m[k+3]*dy+m[k+6]*dz;
  const depth=view(2);
  if(depth<=.18 || Math.abs(view(0))>=depth*u || Math.abs(view(1))>=depth*v ||
      !apple.visible(camera)) return null;
  return {apple,x:width*.5*(1+view(0)/(depth*u)),y:height*.5*(1-view(1)/(depth*v)),
    radius:Math.max(24,1.17*apple.r*height/(2*depth*v))};
}

export function goldenHunt(data) {
  const state={remaining:hidingPlaces.map((p,id)=>({...p,id,age:-1,visible:sightLine(data,p)})),
    mask:0,effects:[]};
  function remove(apple) {
    state.mask|=1<<apple.id;
    state.remaining.splice(state.remaining.indexOf(apple),1);
  }
  function refresh() {
    try {
      for(const p of [...state.remaining]) {
        if(localStorage.getItem(goldKey+p.id)==='1') remove(p);
      }
    } catch {} // Keep in-memory progress if storage is unavailable.
  }
  refresh();
  return {
    refresh,
    get remaining(){return state.remaining;},
    get count(){return totalGold-state.remaining.length;},
    frame(time,reduce) {
      for(let i=state.effects.length-1;i>=0;i--) {
        const p=state.effects[i];
        p.age=time-p.picked;
        if(reduce || p.age>=.95) state.effects.splice(i,1);
      }
      return state;
    },
    take(apple,time,reduce) {
      refresh();
      if(!state.remaining.includes(apple)) return false;
      remove(apple);
      if(!reduce) state.effects.push({...apple,picked:time,age:0});
      try { localStorage.setItem(goldKey+apple.id,'1'); }
      catch { return 'unsaved'; }
      return true;
    }
  };
}
