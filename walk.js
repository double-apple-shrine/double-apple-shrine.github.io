import { dayNumber } from './fortunes.js';
import { goldenHunt, goldKey, totalGold, projectApple } from './hunt.js';
import { snowplay, snowKittens } from './snowplay.js';
import { host, touchesPriest, shopSign } from './priest.js';
import { pointToGuest, placeNames, resident } from './visitors.js';
import { catPlaces } from './cats.js';
import { makeMesh } from './mesh.js';
import { buildGrounds, groundsBounds, stations } from './grounds.js';
import { createNavigation } from './navigation.js';
import { makeRenderer, viewBasis, fieldOfView } from './renderer.js';

export function openGrounds(reduced, hasPrayed, hasTicket, sound) {
  const el=id=>document.getElementById(id);
  const main=document.querySelector('main'), canvas=el('world'), map=el('map'), stick=el('stick');
  const priest=el('priest'), wish=el('wish'), guestChat=el('guestChat');
  const paused=()=>map.open || priest.open || wish.open || guestChat.open;
  const keyNames=['KeyW','KeyS','KeyD','KeyA','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const keys=new Set();
  const glimpse=snowplay();
  let turned=false;
  const camera={...stations.entry, y:1.63};
  // Ask for a packed depth/stencil buffer so a compatible browser can
  // restore the static scene directly. Other devices can use two passes.
  const options={antialias:false,alpha:false,depth:true,powerPreference:'low-power'};
  const gl=canvas.getContext('webgl2',{...options,stencil:true}) ||
    canvas.getContext('webgl2',options);
  if(!gl) return null;
  const mesh=makeMesh();
  const blocks=buildGrounds(mesh);
  const nav=createNavigation(groundsBounds,blocks);
  const hunt=goldenHunt(mesh.positions);
  const distance=p=>Math.hypot(camera.x-p.x,camera.z-p.z);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let renderer, enabled=true, active=false, ready=false, intro=true;
  let look=null, drag=null, joyX=0, joyZ=0, route=[], goal=null, landing=null;
  let last=0, raf, time=0, gait=0, messageEnd=0, gestureStart=-10;
  // The last tier is reserved for persistent stalls on slower renderers.
  // Manual input and a camera stop always have independent time budgets.
  const walkScales=[.46,.56,.8,1];
  let moved=false, dirty=true, tier=2, lastResize=0, lowFrames=0, fastFrames=0;
  let lastBusy=0, preview=false, present=0, pendingSize=false;
  let shown='';
  const moving=()=>route.length>0;
  const current=()=>!hasPrayed() ? 'hall' : !hasTicket() ? 'slips' : null;
  // Follow the very same world-space poses that were last drawn. Keep audio
  // independent of the frame rate, including the static reduced-motion view.
  let catDistance=0, catTimer, calling=-1, nextVoice=0, voiceEnds=0, blurred=false;
  let requested=-1, requestEnds=0;
  function listen() {
    clearTimeout(catTimer);
    const now=performance.now();
    const away=!active || blurred || document.hidden || paused();
    if(away || !sound.enabled) {
      // The first tap can also unlock audio. Wait only for that activation,
      // never carry a tap over a mute, a dialog or a change of tab.
      if(away || el('sound').dataset.state!=='loading') requested=-1;
      sound.hush(); calling=-1; nextVoice=0; return;
    }
    const reply=now<requestEnds ? requested : -1;
    requested=-1;
    if(!nextVoice) nextVoice=now+3000+Math.random()*2000;
    if(now>=voiceEnds) calling=-1;
    const poses=catPlaces(catDistance);
    poses.push(snowKittens[camera.snowStage??0].face);
    function locate(i) {
      const dx=poses[i][0]-camera.x, dz=poses[i][1]-camera.z;
      const d=Math.max(.25,Math.hypot(dx,dz));
      if(d>7.6 || (i===2 && camera.z < -3.1)) return null;
      const right=(dx*Math.cos(camera.yaw)+dz*Math.sin(camera.yaw))/d;
      const front=(dx*Math.sin(camera.yaw)-dz*Math.cos(camera.yaw))/d;
      return {pan:clamp(right*1.3,-.91,.91), level:clamp((7-d)*.19,.09,.92)*(.9+.1*front)};
    }
    if(calling>=0) {
      const source=locate(calling);
      if(source) sound.aim(source.pan,source.level);
      else { sound.hush(); calling=-1; }
    } else {
      let i=reply;
      if(i<0 && now>=nextVoice && time-gestureStart>2.25) {
        // Keep spontaneous calls at the original three locations.
        const nearby=[0,1,2].filter(index=>locate(index)?.level>.09);
        if(nearby.length) i=nearby[Math.floor(Math.random()*nearby.length)];
      }
      const source=i>=0 && locate(i);
      if(source && sound.meow(source.pan,source.level)) {
        calling=i; voiceEnds=now+1000; nextVoice=now+15000+Math.random()*13000;
      }
    }
    catTimer=setTimeout(listen,calling>=0 ? 55 : 350);
  }
  // Complete synchronous setup before attaching any persistent input listeners.
  // A failed first build can then be retried without duplicating controls.
  renderer=makeRenderer(canvas,gl,mesh,wake);
  const audioState=new MutationObserver(listen);
  audioState.observe(el('sound'),{attributes:true,attributeFilter:['aria-pressed']});
  for(const modal of [map,priest,wish,guestChat]) audioState.observe(modal,{attributes:true,attributeFilter:['open']});
  window.addEventListener('blur',()=>{ blurred=true; listen(); });
  window.addEventListener('focus',()=>{ blurred=false; listen(); });

  function note(text,duration=3) {
    el('notice').textContent=text;
    el('notice').hidden=!text;
    messageEnd=time+duration;
  }

  function cancelRoute() {
    route=[]; goal=landing=null;
  }
  function resetInput() {
    turned=false;
    keys.clear(); look=drag=null; joyX=joyZ=0;
    stick.classList.remove('active');
    stick.lastElementChild.style.transform='';
  }
  const hintKey='suien.double-apple-shrine.walk-hint.v1';
  let firstWalk=true;
  try { firstWalk=localStorage.getItem(hintKey)!=='1'; } catch {}
  function rememberWalk() {
    if(!firstWalk) return;
    firstWalk=false;
    try { localStorage.setItem(hintKey,'1'); } catch {}
  }
  function manual() {
    if(!active) return;
    if(!moving() && keys.size===0 && drag===null && !look) last=0;
    if(intro) rememberWalk();
    intro=false;
    cancelRoute();
    dirty=true;
  }
  function label(id,text) {
    const item=el(id);
    if(item.textContent!==text) item.textContent=text;
  }
  function byBox() {
    return camera.z>-6.07 && camera.z<.75 && Math.abs(camera.x)<2.6;
  }
  // A second prompt would cover a face or the inscription on a short screen.
  // Anchor the same accessible button to the actual sign when it is visible.
  function labelSign(button,near,sign) {
    const W=canvas.clientWidth,H=canvas.clientHeight;
    let attached=false;
    if(near && H<808) {
      const [u,v]=fieldOfView(W,H),m=viewBasis(camera);
      function project(x,y) {
        const dx=sign.x+x-camera.x,dy=sign.y+y-camera.y,dz=sign.z-camera.z;
        const coord=i=>m[i]*dx+m[i+3]*dy+m[i+6]*dz;
        const d=coord(2);
        return [.5*W*(1+coord(0)/(d*u)),.5*H*(1-coord(1)/(d*v)),d];
      }
      const [x,y,d]=project(0,0);
      const w=clamp(Math.abs(project(sign.hw,0)[0]-project(-sign.hw,0)[0]),50,.83*W);
      const h=clamp(Math.abs(project(0,sign.hh)[1]-project(0,-sign.hh)[1]),44,83);
      const soundBox=el('soundQuick').getBoundingClientRect();
      const floor=W>H && H<=530 && x-w/2>W*.38 && x+w/2<soundBox.left ?
        soundBox.top : Math.max(46,soundBox.bottom+2);
      const top=Math.max(floor,y-h*.5);
      if(d>1.9 && y>floor-1 &&
          y+h*.5<H*.71 && x>w*.5 && x<W-w*.5) {
        const set=(k,t)=>button.style.setProperty('--sign-'+k,Math.round(t)+'px');
        set('x',x);set('y',top);set('w',w);set('h',h);
        attached=true;
        button.classList.toggle('tight',top<floor+37);
      }
    }
    button.classList.toggle('on-board',attached);
  }
  function visibleGold(tap) {
    if(!hunt.remaining.length) return null;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const m=viewBasis(camera),f=fieldOfView(w,h);
    const box=tap && canvas.getBoundingClientRect();
    const x=tap ? tap.clientX-box.left : w/2;
    const y=tap ? tap.clientY-box.top : h/2;
    // A tap chooses the nearest hit. The keyboard favours the centre of view.
    let best=null,score=Infinity;
    for(const p of hunt.remaining) {
      const hit=projectApple(p,camera,m,f,w,h);
      if(!hit) continue;
      const d=Math.hypot(x-hit.x,y-hit.y);
      if(d<score && (!tap || d<=hit.radius)) {best=p;score=d;}
    }
    return best;
  }
  function collect(tap) {
    const apple=visibleGold(tap);
    if(!apple) return false;
    const fresh=hunt.take(apple,time,reduced.matches);
    resetInput(); manual(); goldStatus(); hud(); wake();
    const seventh=fresh && hunt.count===totalGold;
    if(seventh) celebrateGold(complete());
    if(fresh==='unsaved') note('金のりんごは保存できませんでした。',5);
    else if(fresh && !seventh) note('金のりんご、見つけた！　'+hunt.count+'/'+totalGold,3.2);
    return true;
  }
  // Only a new local achievement queues a reward. Restoring stamps is silent.
  function complete() { return hunt.count===totalGold && hasPrayed() && hasTicket(); }
  // The last stamp may be earned inside a dialog. Keep just the unseen
  // sunrise in this tab if the player reloads the slip before returning.
  const dawnKey='suien.double-apple-shrine.pending-dawn.v1';
  let pendingDawn=false, celebration=null, endCelebration;
  function queueDawn(pending) {
    pendingDawn=pending;
    try {
      if(pending) sessionStorage.setItem(dawnKey,String(dayNumber()));
      else sessionStorage.removeItem(dawnKey);
    } catch {} // In-memory completion still works if storage is blocked.
  }
  try {
    const unseen=sessionStorage.getItem(dawnKey);
    if(unseen!==null) {
      if(complete() && unseen===String(dayNumber())) pendingDawn=true;
      else queueDawn(false);
    }
  } catch {}
  function refreshStamps(fresh) {
    goldStatus();
    if(!complete() && pendingDawn) queueDawn(false);
    else if(complete() && fresh) queueDawn(true);
    wake();
  }
  function celebrateGold(dawn) {
    // An older document can still be walking during a Pages update.
    if (!el('goldStamp')) return;
    // A stale page can lack the new template during a version change.
    dawn=!!(dawn && el('dawnTemplate')?.content);
    const shower=document.createElement('div');
    shower.id='goldShower';
    shower.setAttribute('aria-hidden','true');
    clearTimeout(endCelebration);
    celebration?.remove();
    celebration=shower;
    if(dawn) {
      shower.className='miracle';
      shower.append(el('dawnTemplate').content.cloneNode(true));
      note('');
    } else note('金のりんご、七つそろった！',3.2);
    const gold=el('goldStamp').querySelector('svg').cloneNode(true);
    gold.querySelector('defs').remove();
    const pair=document.createElementNS('http://www.w3.org/2000/svg','svg');
    pair.setAttribute('viewBox','-56 -35 112 70');
    const use=document.createElementNS(pair.namespaceURI,'use');
    use.setAttribute('href','#dawnPair');
    pair.append(use);
    const still=reduced.matches, count=still ? 7 : 28;
    for(let i=0;i<count;i++) {
      const double=dawn && !still && i%2===1;
      const fruit=(double ? pair : gold).cloneNode(true);
      fruit.classList.add('fallingFruit');
      if(!still) {
        fruit.style.left=(3+94*((i*11)%count)/(count-1))+'%';
        fruit.style.width=(double ? 34+(i*7)%18 : 18+(i*7)%17)+'px';
        fruit.style.animationDelay=(3800*i/(count-1))+'ms';
      }
      shower.append(fruit);
    }
    el('visit').before(shower);
    endCelebration=setTimeout(()=>{
      shower.remove();
      celebration=null;
      wake();
    },7000);
  }
  function goldStatus() {
    const stamp=el('goldStamp'),done=hunt.count===totalGold;
    if(stamp) {
      const number=stamp.querySelector('b'),fraction=hunt.count+'/'+totalGold;
      if(number.textContent!==fraction) number.textContent=fraction;
      stamp.classList.toggle('done',done);
    }
    const hint=el('miracleHint');
    if(hint) {
      hint.classList.toggle('fulfilled',complete());
      let text='すべて達成すると、奇跡が起こる';
      if(complete()) text='すべて達成！　ダブルアップルの日の出';
      else if(done) text=hasPrayed() ? 'おみくじを引くと、奇跡が起こる' :
        hasTicket() ? '参拝すると、奇跡が起こる' : '参拝とおみくじで、奇跡が起こる';
      else if(hasPrayed() && hasTicket()) text='金のりんご、あと'+(totalGold-hunt.count)+'個で奇跡が起こる';
      label('miracleHint',text);
    }
    el('goldHint')?.classList.toggle('goldSeal',done);
    if(el('goldHint')) label('goldHint',done ? '金のりんご　七つ揃い' :
      hunt.count>=5 ? hunt.remaining[0].clue : '金のりんごは物陰や高いところにも');
  }
  function refreshHunt() {
    hunt.refresh(); goldStatus(); wake();
  }
  goldStatus();
  function hud() {
    main.classList.toggle('intro',intro);
    el('inspect').hidden=moving() || distance(stations.eden)>1.18;
    // Keep the encounter optional. Show the prompt while facing the counter.
    const npcX=host.x-camera.x, npcZ=camera.z-host.z;
    const depth=npcX*Math.sin(camera.yaw)+npcZ*Math.cos(camera.yaw);
    const lateral=npcX*Math.cos(camera.yaw)-npcZ*Math.sin(camera.yaw);
    const canTalk=!moving() && depth>.68 && depth<6.15 && Math.abs(npcX)<2.2 &&
      Math.abs(lateral)<.4*depth && camera.z>-3.1 && Math.abs(camera.pitch)<.58;
    el('talk').classList.toggle('nearby',canTalk);
    const sin=Math.sin(camera.yaw), cos=Math.cos(camera.yaw);
    const boxDepth=-camera.x*sin+(camera.z+6.1)*cos;
    const boxSide=-camera.x*cos-(camera.z+6.1)*sin;
    const canWish=!moving() && !canTalk && byBox() && boxDepth>.1 &&
      Math.abs(boxSide)<.76*boxDepth && camera.pitch<.54;
    el('wishButton').classList.toggle('nearby',canWish);
    labelSign(el('talk'),canTalk,shopSign);
    labelSign(el('wishButton'),canWish,{x:1.18,y:1.94,z:-6.549,hw:.563,hh:.241});
    const byGuest=placeNames(canvas,camera,!intro && !moving() && !canTalk && !canWish,
      fieldOfView,viewBasis,blocks);
    const markers=[];
    const fov=fieldOfView(canvas.clientWidth,canvas.clientHeight)[0];
    function point(id,depth,lateral,limit) {
      const marker=el(id);
      marker.hidden=intro || byGuest || canTalk || canWish || !el('inspect').hidden ||
        moving() || Math.abs(camera.pitch)>.54 || depth<2.3 || depth>limit || Math.abs(lateral)>depth*fov*1.22;
      if(!marker.hidden) {
        const x=clamp((.5+.5*lateral/(depth*fov))*canvas.clientWidth,54,canvas.clientWidth-54);
        markers.push({marker,x});
      }
    }
    point('hallMarker',boxDepth,boxSide,17);
    point('slipsMarker',depth,lateral,15);
    // Separate the two labels if the sight lines meet on a phone.
    if(markers.length===2 && Math.abs(markers[0].x-markers[1].x)<100) {
      markers.sort((a,b)=>a.x-b.x);
      markers[0].x=clamp((markers[0].x+markers[1].x)*.5-50,54,canvas.clientWidth-154);
      markers[1].x=markers[0].x+100;
    }
    for(const {marker,x} of markers) marker.style.left=Math.round(x)+'px';
    const routeName=stations[goal]?.name;
    // Only offer a local action when facing its destination, or stop an active route.
    el('advance').hidden=!moving() && !canWish;
    label('advance',moving()?'立ち止まる':'参拝する');
    el('toSlips').hidden=!canTalk;
    if(!el('visit').inert) label('guide',moving()?(routeName||'選んだ場所')+'へ移動中':
      !(intro && firstWalk) && visibleGold() ?
        (matchMedia('(pointer:coarse)').matches ? '金のりんごをタップ' : '金のりんごをクリック・G で拾う') :
      byGuest?'名前か姿を押して話す':
      intro && firstWalk ? (matchMedia('(pointer:coarse)').matches ?
        '左の輪で移動　・　画面をなぞって見回す' : 'WASD で移動　・　矢印キーで見回す') : '');
  }

  function go(id,point=stations[id]) {
    manual();
    note('');
    const {x,z}=camera;
    if(id==='gate') {
      // Approach from the south even after walking around the gate.
      route=nav.route(x,z,0,10.12).concat([[0,9.1],[0,point.z]]);
    } else route=nav.route(x,z,point.x,point.z);
    goal=id;
    if(reduced.matches && id) {
      // A single jump needs only a settled image. Resizing the canvas twice
      // here briefly exposed an empty back buffer in WebKit.
      Object.assign(camera,point);
      arrive(); landing=null; lastBusy=0;
    } else if(!route.length) arrive();
    hud();
  }
  function arrive() {
    const id=goal;
    goal=null; route=[];
    landing=stations[id];
    if(id==='eden') shown='eden';
    if(id==='grove') shown='grove';
    if(id==='back') note('台座の裏には、EDEN の文字。',4);
    dirty=true;
  }

  function advance(id) {
    if(moving()) { cancelRoute(); hud(); return; }
    const target=el(id==='hall'?'wishButton':'talk');
    if(target.classList.contains('nearby')) target.click();
  }
  function bow() {
    resetInput(); cancelRoute();
    sound.hush(); calling=-1;
    gestureStart=time;
    dirty=true; wake();
  }

  function walk(dt) {
    const oldZ=camera.z, oldX=camera.x;
    let yaw=camera.yaw,pitch=camera.pitch;
    const turn=(to,rate)=>Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw))*Math.min(1,rate*dt);
    if (moving()) {
      const [tx,tz]=route[0], dx=tx-camera.x,dz=tz-camera.z;
      const len=Math.hypot(dx,dz), amount=Math.min(1,dt*3.65/Math.max(.001,len));
      [camera.x,camera.z]=nav.move(camera.x,camera.z,dx*amount,dz*amount);
      if(len>.05) {
        const face=Math.atan2(dx,-dz);
        const final=stations[goal];
        if(final && route.length===1 && len<1.45) yaw+=turn(final.yaw,6);
        else yaw+=turn(face,5.2);
      }
      pitch+=((stations[goal]?.pitch ?? .005)-pitch)*Math.min(1,dt*3);
      if(Math.hypot(tx-camera.x,tz-camera.z)<.002) {
        route.shift();
        if(!route.length) arrive();
      } else if(dt>0 && Math.hypot(oldX-camera.x,oldZ-camera.z)<.00001) {
        cancelRoute(); note('行き先をもう一度選んでください。');
      }
    } else if (landing) {
      const rate=reduced.matches?10000:7;
      yaw+=turn(landing.yaw,rate);
      pitch+=(landing.pitch-pitch)*Math.min(1,dt*rate);
      if(Math.abs(turn(landing.yaw,10000))<.001 && Math.abs(pitch-landing.pitch)<.001) {
        yaw=landing.yaw; pitch=landing.pitch; landing=null;
      }
    } else {
      const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
      if(axis('ArrowRight','ArrowLeft')) turned=true;
      yaw+=axis('ArrowRight','ArrowLeft')*1.87*dt;
      pitch=clamp(pitch+axis('ArrowUp','ArrowDown')*1.28*dt,-1.09,1.09);
      const u=axis('KeyD','KeyA')+joyX, v=axis('KeyW','KeyS')-joyZ;
      if (u||v) {
        const speed=3.54*dt/Math.max(1,Math.hypot(u,v));
        [camera.x,camera.z]=nav.move(camera.x,camera.z,
          speed*(Math.cos(yaw)*u+Math.sin(yaw)*v),
          speed*(Math.sin(yaw)*u-Math.cos(yaw)*v));
      }
    }
    camera.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw)); camera.pitch=pitch;
    const walked=Math.hypot(camera.x-oldX,camera.z-oldZ);
    if(walked>.0001) {
      gait+=walked*3.24;
      const area=distance(stations.eden)<1.13?'eden':distance(stations.grove)<1.28?'grove':
        Math.cos(camera.yaw)<-.35 && Math.hypot(camera.x-4.7,camera.z-.42)<.92?'back':'';
      if(!goal && area!==shown && area) {
        if(area==='eden') note('');
        if(area==='back') note('台座の裏には、EDEN の文字。',4);
      }
      shown=area;
    }
    moved=walked>.0001;
    camera.y=moved && !reduced.matches ? 1.63+.026*Math.sin(gait) : 1.63;
  }

  function draw(still=false) {
    const t=time-gestureStart;
    const bow=!reduced.matches && t<.82 ? .31*Math.sin(t*Math.PI/.82)**2 : 0;
    if(reduced.matches || !hasTicket()) litAt=-Infinity;
    const age=hasTicket() ? Math.min(5,time-litAt) : -1;
    catDistance=renderer.draw({...camera,pitch:camera.pitch-bow},reduced.matches?0:time,0,
      still,reduced.matches,main.classList.contains('apples'),hasPrayed(),age,great,hunt.frame(time,reduced.matches),!!celebration?.classList.contains('miracle')) ?? 0;
  }
  // This is the grounds' visible clock. Reading the slip, switching tabs or
  // opening a map must not consume the one-time light on the way back.
  let litAt=-Infinity, great=false;
  function afterDraw(fresh,lucky) {
    litAt=fresh && enabled && !reduced.matches ? time : -Infinity;
    great=lucky && fresh;
  }
  let pausedResize;
  function resize() {
    if(!ready || !enabled || !active) return;
    pendingSize=true;
    dirty=true;
    // Dialogs suspend the animation loop. Redraw once after a rotation so
    // the frozen scene keeps its projection even before the dialog closes.
    if(paused() && !pausedResize) {
      pausedResize=requestAnimationFrame(()=>{
        pausedResize=0;
        if(!ready || !active || !enabled || !paused() || document.hidden) return;
        try { renderer.resize(1); draw(); }
        catch(error) { pauseRender(error); }
      });
    }
  }
  function tick(now) {
    try { renderFrame(now); }
    catch(error) { pauseRender(error); }
  }
  function renderFrame(now) {
    if(!active || !ready || document.hidden || paused()) { raf=0; return; }
    raf=requestAnimationFrame(tick);
    // Wait for the wish dialog or result to close, whichever came last.
    if(pendingDawn) {
      queueDawn(false);
      if(complete()) celebrateGold(true);
    }
    const elapsed=last?now-last:16;
    const busy=!!(moving()||keys.size||joyX||joyZ||landing||look||(!reduced.matches && time-gestureStart<.9));
    if(busy) lastBusy=now;
    const action=busy || (lastBusy>0 && now-lastBusy<340);
    // Movement resolution is independent of the settled snow pass. At 60 Hz
    // allow two refreshes per update, tolerating small timestamp variations.
    const idleInterval=reduced.matches || !renderer.canCache ? 100 : 32;
    if(!dirty && !action && !present && elapsed<idleInterval) return;
    if(preview!==action) {
      preview=action;
      // Only the moving buffer is adaptive. Resuming after a menu, an idle
      // pause or a long background tab must not be counted as a dropped frame.
      lowFrames=fastFrames=0;
      lastResize=now;
      resize();
    }
    // Canvas dimensions clear the back buffer. Always paint a fresh frame
    // in the same animation callback, including on adaptive resolution changes.
    if(pendingSize) {
      renderer.resize(preview ? walkScales[tier] : 1);
      pendingSize=false;
    }
    last=now;
    const dt=Math.min(.17,elapsed/1000);
    time+=elapsed/1000;
    if(!el('notice').hidden && time>=messageEnd) note('');
    walk(dt);
    if(dirty || busy || moved) {
      camera.snowStage=glimpse(camera,viewBasis(camera),fieldOfView(canvas.clientWidth,canvas.clientHeight),turned);
      turned=false;
    }
    // Some WebKit compositors present the previous WebGL frame if drawing
    // stops immediately. Flush the final pose on two further animation frames.
    if(dirty || busy || moved) hud();
    if(dirty || busy || moved || !reduced.matches) {
      draw(!preview && !reduced.matches);
      present=reduced.matches ? 2 : 0;
    } else if(present>0) {
      draw();
      present--;
    }
    dirty=false;
    // Step down after sustained stutter, and recover detail while walking
    // when the device has headroom. The two thresholds prevent oscillation.
    if(preview && busy && now-lastResize>360 && elapsed<600) {
      lowFrames=elapsed>(tier===1 ? 64 : 43) ? lowFrames+1 : Math.max(0,lowFrames-1);
      fastFrames=elapsed<(tier===0 ? 33 : 24) ? fastFrames+1 : 0;
      if((lowFrames>=3 && tier>0) || (fastFrames>=30 && tier<walkScales.length-1)) {
        tier+=lowFrames>=3 ? -1 : 1;
        lowFrames=fastFrames=0;
        lastResize=now;
        resize();
      }
    }
  }
  function wake() {
    dirty=true;
    if(!raf && ready && active && !document.hidden && !paused()) {
      last=0; raf=requestAnimationFrame(tick);
    }
  }
  // A reduced-motion frame may be presented late after a dialog closes
  // in WebKit. Repaint once after compositing settles, then remain static.
  let settledFrame;
  function reveal() {
    wake();
    clearTimeout(settledFrame);
    if(reduced.matches) settledFrame=setTimeout(wake,300);
  }
  let rebuild=false;
  function pauseRender(error) {
    if(!enabled) return;
    if(error) console.warn('境内の描画を一時停止しました。',error.message);
    // Keep the camera and any open conversation. Do not wait on a blank canvas
    // if a mobile browser never sends webglcontextrestored.
    rebuild=true;
    ready=enabled=false;
    cancelAnimationFrame(pausedResize); pausedResize=0;
    setView(false);
    el('advance').hidden=el('toSlips').hidden=el('inspect').hidden=true;
    label('guide','');
    document.dispatchEvent(new Event('shrine-retry'));
  }
  function retry() {
    if(gl.isContextLost()) return false;
    if(rebuild) {
      renderer=makeRenderer(canvas,gl,mesh,wake);
      rebuild=false;
    }
    ready=enabled=true;
    preview=false; lastBusy=last=0;
    setView(!el('visit').hidden);
    return true;
  }
  function setView(show) {
    active=enabled && show;
    listen();
    main.classList.toggle('walking',active);
    canvas.hidden=el('tour').hidden=!active;
    if(!active) {
      map.close();
      if(enabled) { wish.close(); guestChat.close(); }
      resetInput(); cancelRoute(); clearTimeout(settledFrame);
      el('hallMarker').hidden=el('slipsMarker').hidden=true;
      cancelAnimationFrame(raf); raf=0;
    } else {
      resize(); hud(); reveal();
    }
  }
  function reset() {
    hunt.refresh(); goldStatus();
    if(!enabled) return;
    if(map.open) map.close();
    Object.assign(camera,stations.entry);
    intro=true; cancelRoute(); resetInput(); note('');
    gestureStart=-10; dirty=true;
  }

  function stickInput(e) {
    const b=stick.getBoundingClientRect(),r=b.width*.31;
    const u=(e.clientX-b.x-b.width/2)/r, v=(e.clientY-b.y-b.height/2)/r;
    // Ignore a resting thumb and keep a continuous speed curve outside the dead zone.
    const length=Math.hypot(u,v);
    const speed=clamp((length-.18)/.82,0,1)/Math.max(.18,length);
    // Keep the first hint until the thumb leaves the stick's dead zone.
    if(intro && firstWalk && speed>0) manual();
    joyX=u*speed; joyZ=v*speed;
    stick.lastElementChild.style.transform='translate('+joyX*r+'px,'+joyZ*r+'px)';
  }
  stick.onpointerdown=e=>{
    if(!active || paused() || el('visit').inert || drag!==null || e.button!==0) return;
    if(!intro || !firstWalk) manual();
    stick.classList.add('active');
    stickInput(e);
    drag=e.pointerId; stick.setPointerCapture(drag);
  };
  stick.onpointermove=e=>{ if(drag===e.pointerId) stickInput(e); };
  stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
    if(e.pointerId===drag) { drag=null; joyX=joyZ=0; stick.classList.remove('active'); stick.lastElementChild.style.transform=''; dirty=true; }
  };
  // Use the same world positions as the last rendered frame, including the
  // approaching cat. Project only on demand. No permanent marker or camera cut.
  function petCat(tap) {
    const box=canvas.getBoundingClientRect(), [u,v]=fieldOfView(box.width,box.height);
    const m=viewBasis(camera);
    let best=-1, score=Infinity;
    const kitten=snowKittens[camera.snowStage??0];
    const poses=catPlaces(catDistance);
    poses.push(kitten.face);
    poses.forEach(([x,z],i)=>{
      const dx=x-camera.x,dz=z-camera.z;
      const distance=Math.hypot(dx,dz);
      if(distance>7.6 || (i===2 && (camera.z< -3.1 || camera.x<2))) return;
      const dy=i===3 ? kitten.perch+.46*kitten.size-camera.y : (i===2 ? .586 : 0)+(i===1 ? .32 : .43)-camera.y;
      const axis=k=>m[k]*dx+m[k+3]*dy+m[k+6]*dz;
      const depth=axis(2);
      if(depth<.28) return;
      const cx=box.left+box.width*.5*(1+axis(0)/(depth*u));
      const cy=box.top+box.height*.5*(1-axis(1)/(depth*v));
      if(cx<box.left || cx>box.right || cy<box.top || cy>box.bottom) return;
      const scale=box.height*.5/(depth*v);
      const halfHeight=i===3 ? (kitten.peek ? .19 : .39) : (i===1 ? .36 : .46);
      const sx=Math.max(22,scale*(i===3 ? .21 : .29)), sy=Math.max(23,scale*halfHeight);
      // When several cats are close, C favours the one we're facing.
      // Count lateral distance in world units, independent of screen width.
      const delta=tap ? Math.hypot((tap.clientX-cx)/sx,(tap.clientY-cy)/sy)
        : distance+.8*Math.abs(axis(0));
      if((!tap || delta<=1) && delta<score) {best=i; score=delta;}
    });
    if(best<0) return false;
    requested=best;
    requestEnds=performance.now()+1000;
    listen();
    return true;
  }

  // Picking runs on pointerup. On iOS a later synthetic click can otherwise
  // hit a control in the newly opened dialog at the same screen location.
  canvas.addEventListener('touchend',e=>{if(e.cancelable) e.preventDefault();},{passive:false});
  canvas.onpointerdown=e=>{
    if(!active || el('visit').inert || look || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    look={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:camera.yaw,pitch:camera.pitch,turn:false};
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==look?.id) return;
    const dx=e.clientX-look.x, dy=e.clientY-look.y;
    if(!look.turn && Math.hypot(dx,dy)<6) return;
    manual(); look.turn=true;
    const yaw=look.yaw-dx*2.95/canvas.clientWidth;
    if(yaw!==camera.yaw) turned=true;
    camera.yaw=yaw;
    camera.pitch=clamp(look.pitch+dy*2.13/canvas.clientHeight,-1.09,1.09);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{ if(look?.id===e.pointerId) look=null; };
  canvas.onpointerup=e=>{
    if(e.pointerId!==look?.id) return;
    const pointer=look; look=null;
    if(pointer.turn || drag!==null) return;
    const b=canvas.getBoundingClientRect(), f=fieldOfView(b.width,b.height);
    const x=((e.clientX-b.x)/b.width*2-1)*f[0], y=(1-(e.clientY-b.y)/b.height*2)*f[1];
    const m=viewBasis(camera);
    const ray=i=>m[i]*x+m[i+1]*y+m[i+2];
    if(collect(e) || petCat(e)) return;
    if(touchesPriest(camera,ray(0),ray(3),ray(6))) {
      if(el('talk').classList.contains('nearby')) return el('talk').click();
      if(!moving() && distance(host)<13) return go('slips');
    }
    // Ray against the water plane and the bell/offerings at the front of the hall.
    if(!moving()) {
      const guest=pointToGuest(camera,ray(0),ray(3),ray(6),blocks);
      if(guest) return guest.click();
      const hit=(axis,value)=>(value-(axis===3?camera.y:camera.z))/ray(axis);
      const X=t=>camera.x+t*ray(0), Y=t=>camera.y+t*ray(3), Z=t=>camera.z+t*ray(6);
      const box=hit(6,-6.09), lid=hit(3,1.29), sign=hit(6,-6.549);
      if(byBox() && ((box>0 && Math.abs(X(box))<.84 && Y(box)>=.32 && Y(box)<=1.31) ||
          (lid>0 && Math.abs(X(lid))<.84 && Z(lid)>-6.92 && Z(lid)<-6.07) ||
          (sign>0 && Math.abs(X(sign)-1.18)<.58 && Math.abs(Y(sign)-1.94)<.27))) {
        el('wishButton').classList.add('nearby');
        return el('wishButton').click();
      }
      const panel=hit(6,shopSign.z);
      if(panel>0 && panel<13 && Math.abs(X(panel)-shopSign.x)<shopSign.hw && Math.abs(Y(panel)-shopSign.y)<shopSign.hh)
        return el('talk').classList.contains('nearby') ? el('talk').click() : go('slips');
    }
    if(ray(3)<-.055) {
      const d=Math.min(16,-camera.y/ray(3));
      go(null,{x:camera.x+d*ray(0),z:camera.z+d*ray(6)});
    } else note('足元の地面をタップすると、そこまで歩けます。',2);
  };

  window.addEventListener('keydown',e=>{
    if(!active || el('visit').inert || paused() || e.metaKey || e.ctrlKey || e.altKey) return;
    if(e.code==='KeyG' && !e.repeat) {
      if(!collect()) note(hunt.count===totalGold ? '金のりんごは全部見つけたよ。' : '金のりんごを見つけて、近くで G キー。',2);
    } else if(e.code==='KeyC' && !e.repeat) {
      petCat();
    } else if(keyNames.includes(e.code)) {
      e.preventDefault(); manual(); keys.add(e.code);
    } else if(e.key==='Escape') { cancelRoute(); resetInput(); dirty=true; }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',resetInput);
  window.addEventListener('storage',e=>{ if(e.key?.startsWith(goldKey)) refreshHunt(); });
  window.addEventListener('pageshow',refreshHunt);
  window.addEventListener('focus',refreshHunt);
  window.addEventListener('resize',()=>{
    resetInput(); resize();
    if(active && enabled && ready && !paused()) hud();
  });
  reduced.addEventListener('change',wake);
  document.addEventListener('visibilitychange',()=>{resetInput();wake();});
  el('inspect').onclick=()=>go('back');
  for(const [id,place] of Object.entries(stations)) {
    if(id==='back') continue;
    const button=document.createElement('button');
    const guest=resident(id);
    const purpose=guest || (id==='slips'?'神主':id==='hall'?'参拝':'');
    button.dataset.place=id;
    button.textContent=place.name+(purpose?'\n'+purpose:'');
    if(guest) {
      button.className='meet';
      const tag=el('guests').querySelector('[data-guest-place="'+id+'"]');
      tag.dataset.where=place.name;
    }
    const coords={gate:[50,65],basin:[18,39],hall:[50,13],slips:[83,21],eden:[82,45],grove:[17,16],entry:[50,89]};
    button.style.left=coords[id][0]+'%';
    button.style.top=coords[id][1]+'%';
    button.onclick=()=>{map.close(); go(id);};
    el('plan').append(button);
  }
  el('mapButton').onclick=()=>{
    resetInput(); cancelRoute(); hud();
    for(const button of map.querySelectorAll('[data-place]')) button.classList.toggle('next',button.dataset.place===current());
    const marker=el('here');
    marker.style.left=(50+camera.x*4.75)+'%';
    marker.style.top=clamp(35+camera.z*3.36,4,96)+'%';
    marker.style.transform='translate(-50%,-50%) rotate('+camera.yaw+'rad)';
    hunt.refresh(); goldStatus();
    map.showModal();
  };
  map.onclose=reveal;
  el('talk').addEventListener('click',()=>{resetInput();cancelRoute();});
  priest.addEventListener('close',reveal);
  el('guests').addEventListener('click',()=>{resetInput();cancelRoute();},true);
  guestChat.addEventListener('close',reveal);
  el('wishButton').addEventListener('click',()=>{resetInput();cancelRoute();});
  el('hallMarker').onclick=()=>{resetInput();go('hall');};
  el('slipsMarker').onclick=()=>{resetInput();go('slips');};
  wish.addEventListener('close',reveal);
  el('photo').onclick=()=>{
    try { renderer.resize(1); draw(); }
    catch(error) { pauseRender(error); return; }
    canvas.toBlob(blob=>{
      if(!blob) { note('風景を保存できませんでした。'); return; }
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob); a.download='double-apple-shrine.png'; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    });
    resize();
    map.close();
  };
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    pauseRender();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!gl.isContextLost()) document.dispatchEvent(new Event('shrine-restored'));
  });
  ready=true;
  return {setView,reset,advance,bow,retry,afterDraw,newDay(){map.close();note('');refreshHunt();},refresh:refreshStamps,get enabled(){return enabled;},get ready(){return ready;}};
}
