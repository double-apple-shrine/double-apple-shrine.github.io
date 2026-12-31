// Wait for the sound button unless the browser accepts ambient mixing.
// An explicit mute takes priority, including on the first tap.
// Original procedural cat voice. No recordings, imported samples or remote assets.
function catVoice(context,output,pan,level) {
  const duration=.76+.21*Math.random(), peak=562+Math.random()*120;
  const rate=24000, buffer=context.createBuffer(1,Math.ceil(rate*duration),rate);
  const samples=buffer.getChannelData(0);
  const pitch=[.55,.62,.71,.9,.99,1,.975,.94,.925,.88,.875,.78,.66,.61,.57,.44];
  // A differentiated glottal pulse supplies the harmonics. Vary the period
  // from cycle to cycle, opening into a long vowel and a breathy falling tail.
  let phase=0, drift=0, alternate=1;
  for(let i=0;i<samples.length;i++) {
    const t=i/rate, u=i/samples.length, x=u*(pitch.length-1), j=Math.floor(x);
    const contour=pitch[j]+(pitch[j+1]-pitch[j])*(x-j);
    const flutter=.012*Math.sin(t*42)+.006*Math.sin(t*103);
    phase+=peak*contour*(1+drift+flutter)/rate;
    if(phase>=1) {
      phase-=1;
      alternate*=-1;
      drift=(Math.random()-.5)*(.026+.095*u*u);
    }
    const pulse=phase<.48 ? .17/.48*Math.sin(Math.PI*phase/.48) :
      phase<.65 ? -Math.sin(Math.PI*(phase-.48)/.17) : 0;
    const air=(Math.random()*2-1)*(.026+.18*u**5);
    samples[i]=pulse*(1+alternate*(.025+.26*u**4))+air;
  }

  const source=context.createBufferSource(), volume=context.createGain();
  const stereo=context.createStereoPanner?.();
  source.buffer=buffer;
  const start=context.currentTime+.008;
  function curve(param,points) {
    param.setValueAtTime(points[0][1],start);
    for(const [time,value] of points.slice(1)) param.linearRampToValueAtTime(value,start+time*duration);
  }
  // Parallel moving resonances follow the mouth opening and rounding closed.
  function formant(q,weight,frequencies,nasal=false) {
    const band=context.createBiquadFilter(), gain=context.createGain();
    band.type='bandpass';
    band.Q.value=q;
    // The closed nasal onset has little upper-register energy.
    if(nasal) gain.gain.value=weight;
    else curve(gain.gain,[[0,.02],[.13,.08],[.24,weight]]);
    curve(band.frequency,frequencies);
    source.connect(band).connect(gain).connect(volume);
  }
  formant(1.6,.83,[[0,410],[.16,540],[.35,875],[.56,810],[.8,540],[1,430]],true);
  formant(2.6,.84,[[0,1380],[.17,2210],[.32,1990],[.58,1510],[.76,1080],[1,820]]);
  formant(3.5,.32,[[0,2920],[.26,3890],[.54,3350],[.8,2850],[1,2480]]);
  const envelope=context.createGain();
  envelope.gain.value=0;
  curve(envelope.gain,[[0,0],[.03,.09],[.1,.23],[.145,.21],[.26,.42],[.42,.45],
    [.56,.38],[.66,.34],[.81,.23],[.94,.075],[1,0]]);
  volume.gain.value=level;
  volume.connect(envelope);
  if(stereo) {
    stereo.pan.value=pan;
    envelope.connect(stereo).connect(output);
  } else envelope.connect(output);
  source.start(start);
  return {source,volume,stereo};
}

export function ritualEffects(button) {
  const Context=window.AudioContext || window.webkitAudioContext;
  const buttons=[button,document.getElementById('soundQuick')].filter(Boolean);
  const hint=document.getElementById('soundHint');
  const labels={
    off: ['音をオン','音楽と効果音を再生します。'],
    waiting: ['音オン','操作すると音が出ます。押すと消音します。'],
    loading: ['読込中','もう一度押すと音をオフにします。'],
    on: ['音オン','小さめの音で再生中。押すと消音します。'],
    paused: ['再開','音が中断されました。押して再開できます。'],
    error: ['再試行','音楽を読み込めませんでした。もう一度お試しください。'],
    unsupported: ['音非対応','このブラウザでは音を再生できません。'],
  };
  let context, output, noise, voice, track, music;
  const muteKey='suien.double-apple-shrine.muted.v1';
  let wanted=!!Context, away=false, state, generation=0, watchdog;
  try { if(localStorage.getItem(muteKey)==='1') wanted=false; } catch {}
  // A browser cannot reliably report what other apps are playing.
  // Keep the whole shrine mix low, including short effects and cat calls.
  const quietGain=.184;
  let blurred=false;
  let session;
  try { session=window.navigator?.audioSession; } catch {}
  function preferAmbient() {
    if(!session) return false;
    try {
      if(session.type!=='ambient') session.type='ambient';
      return session.type==='ambient';
    } catch { return false; }
  }
  // No new stored preference. Unsupported browsers start with the speaker off.
  if(wanted && !preferAmbient()) wanted=false;
  function interrupted() {
    try { return session?.state==='interrupted'; } catch { return false; }
  }
  function level() { return blurred ? quietGain*.25 : quietGain; }
  function focusChanged(awayFromWindow) {
    blurred=awayFromWindow;
    if(output) output.gain.setTargetAtTime(level(),context.currentTime,blurred ? .06 : .25);
  }
  let position=0, started=0;
  const visible=()=>!document.hidden && !away;
  const enabled=()=>state==='on' && context.state==='running' && visible();

  function display(next) {
    state=next;
    const [text,description]=labels[state];
    for(const control of buttons) {
      control.textContent=text;
      control.dataset.state=state;
      control.disabled=state==='unsupported';
      const selected=state==='waiting' || state==='on' || state==='loading';
      control.setAttribute('aria-pressed',String(selected));
      control.title=selected?'音を消す':text;
      control.setAttribute('aria-label',text+'。'+description);
    }
    if(hint) hint.textContent=description;
  }
  const balance=pan=>Number.isFinite(pan) ? Math.max(-1,Math.min(1,pan)) : 0;
  const loudness=level=>Number.isFinite(level) ? Math.max(0,Math.min(1,level)) : 0;

  function meow(pan=0,level=1) {
    if(!enabled() || voice || !loudness(level)) return false;
    try {
      const next=catVoice(context,output,balance(pan),loudness(level));
      next.source.onended=()=>{ if(voice===next) voice=null; };
      voice=next;
      return true;
    } catch { return false; }
  }

  function aim(pan,level) {
    if(!voice || !enabled()) return;
    const now=context.currentTime;
    voice.stereo?.pan.setTargetAtTime(balance(pan),now,.025);
    voice.volume.gain.setTargetAtTime(loudness(level),now,.025);
  }

  function hush() {
    if(!voice) return;
    const now=context.currentTime;
    voice.volume.gain.cancelScheduledValues(now);
    voice.volume.gain.setTargetAtTime(0,now,.003);
    voice.source.stop(now+.016);
    voice=null;
  }

  function burst(start,span,level,frequency) {
    const source=context.createBufferSource();
    source.buffer=noise;
    const filter=context.createBiquadFilter();
    filter.type='bandpass';
    filter.frequency.value=frequency;
    filter.Q.value=.66;
    const gain=context.createGain();
    gain.gain.setValueAtTime(level,start);
    gain.gain.exponentialRampToValueAtTime(.0001,start+span);
    source.connect(filter).connect(gain).connect(output);
    source.start(start,Math.random()*.45,span);
  }

  function resonance(start,span,level,hz,end=hz) {
    const source=context.createOscillator();
    source.frequency.setValueAtTime(hz,start);
    source.frequency.exponentialRampToValueAtTime(end,start+span);
    const gain=context.createGain();
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,start+span);
    source.connect(gain).connect(output);
    source.start(start); source.stop(start+span);
  }

  function play(index) {
    if(!enabled()) return;
    const t=context.currentTime+.012;
    if(index===1) {
      burst(t,.84,.17,1850);
      for(let i=0;i<8;i++) {
        const f=530+Math.random()*450;
        resonance(t+.12+i*.075,.12,.035,f,f*2.14);
      }
    } else if(index===2) {
      for(const strike of [t,t+.19]) {
        burst(strike,.075,.22,3020);
        for(const [hz,vol] of [[866,.066],[919,.048],[1688,.028],[2420,.013],[3380,.009]])
          resonance(strike,1.37,vol,hz);
      }
    } else if(index===3) {
      for(const hit of [t+.99,t+1.28]) {
        burst(hit,.105,.61,1570);
        burst(hit+.008,.127,.36,940);
        burst(hit+.072,.205,.12,2010);
      }
    }
  }

  // All taps share one fetch/decode. A late completion can warm the cache,
  // but only the current activation is allowed to connect or start a loop.
  function loadTrack(ctx) {
    if(track) return track;
    const controller=new AbortController();
    let timer;
    const limit=new Promise((_,reject)=>{
      timer=setTimeout(()=>{ controller.abort(); reject(new Error('Audio timeout')); },15000);
    });
    const data=fetch('shrine-bgm.mp3',{signal:controller.signal}).then(response=>{
      if(!response.ok) throw new Error('Audio unavailable');
      return response.arrayBuffer();
    }).then(bytes=>ctx.decodeAudioData(bytes));
    track=Promise.race([data,limit]).finally(()=>clearTimeout(timer)).catch(error=>{
      track=null;
      throw error;
    });
    return track;
  }

  function stamp(delay=.12) {
    if(!enabled()) return;
    const t=context.currentTime+delay;
    burst(t,.09,.24,760);
    resonance(t,.18,.15,305,95);
    resonance(t,.09,.042,1180,460);
  }
  function coin(fresh) {
    if(!enabled()) return;
    const t=context.currentTime+.006;
    for(const [delay,vol] of [[0,.066],[.071,.04],[.145,.022]]) {
      resonance(t+delay,.22,vol,2250,2110);
      resonance(t+delay,.16,vol*.56,3620,3580);
      burst(t+delay,.049,.22,3200);
    }
    burst(t+.18,.1,.29,560);
    if(fresh) stamp(.28);
  }
  function lot() {
    if(!enabled()) return;
    const t=context.currentTime;
    for(let i=0;i<4;i++) {
      burst(t+i*.116,.087,.21,1290);
      resonance(t+i*.116,.074,.046,620+i*39,405);
    }
    burst(t+.45,.19,.14,2500);
  }

  function silence(next) {
    ++generation;
    clearTimeout(watchdog);
    if(music) {
      position=(position+Math.max(0,context.currentTime-started))%music.buffer.duration;
      music.stop();
      music=null;
    }
    hush();
    output?.disconnect();
    output=null;
    if(next!=='paused') {
      position=0;
      wanted=false;
    }
    display(next);
    releaseAudio(context);
  }
  function off() {
    silence('off');
    try { localStorage.setItem(muteKey,'1'); } catch {}
  }

  function releaseAudio(ctx) {
    // Disconnecting the mix alone can leave an active audio session.
    if(!ctx || ctx.state==='closed' || ctx.state==='suspended') return;
    try { ctx.suspend().catch(()=>{}); } catch {}
  }

  function watchContext(ctx) {
    ctx.addEventListener('statechange',()=>{
      if(context!==ctx) return;
      if(state!=='loading' && state!=='on') {
        // A delayed resume may arrive after the user muted the game.
        if(ctx.state==='running') releaseAudio(ctx);
        return;
      }
      if(ctx.state==='interrupted' || ctx.state==='closed' ||
          (state==='on' && ctx.state!=='running')) silence('paused');
    });
  }

  async function activate(tapped) {
    if(!visible()) return;
    if(!preferAmbient() && !tapped) return silence('off');
    if(interrupted()) return silence('paused');
    const chime=tapped && state==='off';
    wanted=true;
    const id=++generation;
    const current=()=>id===generation && visible();
    display('loading');
    try {
      if(!context || context.state==='closed') {
        context=new Context();
        watchContext(context);
      }
      const ctx=context;
      // Keep resume in the gesture. Only a direct unmute plays a chime. A
      // blocked resume can stay pending; give the next tap a fresh chance.
      const resume=ctx.resume();
      watchdog=setTimeout(()=>{ if(current()) silence('paused'); },2000);
      if(!noise) {
        noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.5),ctx.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      }
      output=ctx.createGain();
      output.gain.value=level();
      output.connect(ctx.destination);
      if(chime) {
        burst(ctx.currentTime,.12,.18,1100);
        resonance(ctx.currentTime,.18,.12,1080,960);
      }
      await resume;
      if(!current()) return;
      clearTimeout(watchdog);
      if(ctx.state!=='running' || interrupted()) return silence('paused');
      let buffer;
      try { buffer=await loadTrack(ctx); }
      catch {
        if(current()) silence('error');
        return;
      }
      if(!current()) return;
      if(ctx.state!=='running' || interrupted()) return silence('paused');
      const source=ctx.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      const bed=ctx.createGain();
      // This particular MP3 peaks at -14.9 dBFS. Leave headroom for effects.
      // Ease in the loop without changing the balance of music and effects.
      bed.gain.setValueAtTime(0,ctx.currentTime);
      bed.gain.linearRampToValueAtTime(1.35,ctx.currentTime+1.8);
      source.connect(bed).connect(output);
      started=ctx.currentTime;
      source.start(0,position);
      music=source;
      display('on');
      // Some resumed WebKit contexts report running while their clock is frozen.
      watchdog=setTimeout(()=>{
        if(!current() || ctx.currentTime>started) return;
        silence('paused');
        context=null;
        ctx.close().catch(()=>{});
      },1600);
    } catch {
      if(current()) silence('paused');
    }
  }

  for(const control of buttons) {
    control.onclick=()=>{
      if(state==='waiting' || state==='on' || state==='loading') off();
      else if(Context) {
        try { localStorage.removeItem(muteKey); } catch {}
        activate(true);
      }
    };
  }
  function unlock(event) {
    if(!event.isTrusted || !wanted || !visible() || state!=='waiting') return;
    // Wait for the grounds, where the visitor can mute the sound again.
    if(!document.querySelector('main.walking #visit:not([hidden]):not([inert]) #soundQuick')) return;
    // Movement keys still walk when the sound button has keyboard focus.
    const toggling=event.type!=='keydown' || event.code==='Space' || event.code==='Enter';
    if(toggling && buttons.some(control=>control.contains(event.target))) return;
    if(event.type==='keydown' && (event.repeat || event.metaKey || event.altKey || event.ctrlKey ||
       !/^(Key[WASDC]|Arrow(Up|Down|Left|Right)|Enter|Space)$/.test(event.code))) return;
    if(event.type==='pointerdown' && (event.pointerType!=='mouse' || event.button!==0)) return;
    if(event.type==='pointerup' && (event.pointerType==='mouse' || event.button!==0)) return;
    activate(false);
  }
  // Touch release counts even if a drag of the stick suppresses the click.
  const gestures=window.PointerEvent ? ['pointerdown','pointerup','click','keydown'] : ['touchend','click','keydown'];
  for(const name of gestures) document.addEventListener(name,unlock,{capture:true,passive:true});
  display(!Context?'unsupported':wanted?'waiting':'off');
  // Do not compete for audio focus on return. Only the sound controls
  // may restart a paused session, even if the OS reports running again.
  function pause() {
    if(state==='on' || state==='loading') silence('paused');
  }
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });
  window.addEventListener('pagehide',()=>{ away=true; pause(); });
  window.addEventListener('pageshow',()=>{ away=false; });
  window.addEventListener('blur',()=>focusChanged(true));
  window.addEventListener('focus',()=>focusChanged(false));
  if(session) {
    try {
      session.addEventListener('statechange',()=>{ if(interrupted()) pause(); });
    } catch {}
  }
  return {play,off,meow,aim,hush,stamp,coin,lot,get enabled(){return enabled();}};
}
