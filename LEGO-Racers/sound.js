// Lightweight, entirely local Web Audio effects.
globalThis.Sfx = (() => {
  const config=globalThis.RaceAudio;
  if(!config?.engines?.[config.vehicle] || !config.finish?.voices){
    const silent=()=>false;
    return {reset:silent,unlock:silent,toggle:silent,enabled:silent,gear:silent,limit:silent,run:silent,finish:silent};
  }
  const key = 'brick-racers-sound';
  let on = true, audio, master, noise, engine = [];
  try { on = localStorage.getItem(key) !== 'off'; } catch (_) {}
  function init() {
    if (!on) return false;
    try {
      if (!audio) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return false;
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = config.master;
        master.connect(audio.destination);
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const data = noise.getChannelData(0);
        for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1;
      }
      if (audio.state === 'suspended') {
        const resume = audio.resume();
        if (resume && resume.catch) resume.catch(() => {});
      }
      return true;
    } catch (_) { return false; }
  }
  function tone(t, f, end, len, type, vol) {
    const o = audio.createOscillator(), a = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(f,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+len);
    a.gain.setValueAtTime(.0001,t);
    a.gain.exponentialRampToValueAtTime(vol,t+Math.min(.012,len/4));
    a.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(a); a.connect(master); o.start(t); o.stop(t+len+.02);
    o.onended = () => { o.disconnect(); a.disconnect(); };
  }
  function burst(t,len,f,vol) {
    const src=audio.createBufferSource(), filter=audio.createBiquadFilter(), a=audio.createGain();
    src.buffer=noise; filter.type='lowpass'; filter.frequency.value=f;
    a.gain.setValueAtTime(vol,t); a.gain.exponentialRampToValueAtTime(.0001,t+len);
    src.connect(filter);filter.connect(a);a.connect(master);
    src.start(t);src.stop(t+len+.01);
    src.onended=()=>{src.disconnect();filter.disconnect();a.disconnect();};
  }
  function stopEngine() {
    if (!audio) return;
    const t=audio.currentTime;
    for (const [o,a] of engine) {
      try {
        a.gain.cancelScheduledValues(t);
        a.gain.setTargetAtTime(.0001,t,.012);
        o.stop(t+.06);
      } catch (_) {}
    }
    engine=[];
  }
  function unlock() { return init(); }
  function toggle() {
    on=!on;
    try { localStorage.setItem(key,on?'on':'off'); } catch (_) {}
    if (!on) {
      stopEngine();
      if (master) master.gain.setTargetAtTime(0,audio.currentTime,.015);
    } else {
      init();
      if (master) master.gain.setTargetAtTime(config.master,audio.currentTime,.015);
    }
    return on;
  }
  function gear(g) {
    if (!init()) return;
    const t=audio.currentTime+.01;
    const shift=config.shift;
    burst(t,.045,1800,shift.volume);
    tone(t+.015,shift.pitch+g*shift.step,170,.07,'triangle',shift.volume*.72);
  }
  function limit() {
    if (!init()) return;
    const t=audio.currentTime+.01;
    tone(t,config.limit.pitch,config.limit.pitch*.66,.055,'sine',config.limit.volume);
  }
  let last=null;
  function reset(){stopEngine();last=null;}
  function run(g,durationMs,hit,{vehicle=config.vehicle,load=.5,turbo=0}={}) {
    const audible=init();
    const d=Math.max(.15,Math.min(15,(Number(durationMs)||800)/1000));
    const gear=Math.max(1,Math.min(6,Number(g)||1));
    const profile=config.engines[vehicle] || config.engines[config.vehicle];
    if(!profile)return;
    const previous=last?.vehicle===vehicle?last:null;
    const base=previous?.hz??profile.launch;
    const target=(profile.cruise[gear-1]+load*(profile.peak[gear-1]-profile.cruise[gear-1]))*
      (1+turbo*(profile.turboPitch-1));
    const shift=previous?Math.sign(gear-previous.gear):0;
    const brightness=profile.cutoff*(.72+.28*load+.25*turbo);
    // Pause the motor at the turn boundary, including while muted.
    last=hit?null:{vehicle,gear,hz:target,brightness};
    if(!audible)return;
    stopEngine();
    const t=audio.currentTime+.004,end=t+d*(hit ? .8 : 1);
    for (const [mult,level,type] of profile.layers) {
      const o=audio.createOscillator(), a=audio.createGain(),filter=audio.createBiquadFilter();
      const vol=level*profile.volume;
      filter.type='lowpass';
      filter.frequency.setValueAtTime(previous?.brightness??profile.cutoff*.48,t);
      filter.frequency.exponentialRampToValueAtTime(brightness,t+(end-t)*.65);
      o.type=type;
      o.frequency.setValueAtTime(base*mult,t);
      if(shift)o.frequency.exponentialRampToValueAtTime(base*mult*(shift>0?profile.upshift:profile.downshift),t+.075);
      o.frequency.exponentialRampToValueAtTime(target*mult,t+(end-t)*.94);
      // A tiny anti-click fade, without lowering pitch as time freezes.
      a.gain.setValueAtTime(0,t);
      a.gain.linearRampToValueAtTime(vol,t+(previous ? .006 : .035));
      a.gain.setValueAtTime(vol,end-.008);
      a.gain.linearRampToValueAtTime(0,end);
      o.connect(filter);filter.connect(a);a.connect(master);o.start(t);o.stop(end+.04);
      engine.push([o,a]);
      o.onended=()=>{o.disconnect();filter.disconnect();a.disconnect();};
    }
    if (hit) {
      const crash=config.crash;
      burst(end,.14,1300,crash.volume);
      tone(end,crash.pitch,55,.16,'triangle',crash.volume*.58);
      for (let i=0;i<crash.pieces;i++) {
        const at=end+.035+i*.047;
        tone(at,580+i*113,340+i*60,.048,'triangle',crash.volume*.23*.88**i);
        burst(at,.025,2400,crash.volume*.17*.9**i);
      }
    }
  }
  function finish() {
    if (!init()) return;
    const t=audio.currentTime+.02;
    const beat=60/config.finish.bpm;
    for(const voice of config.finish.voices){
      for(const [start,note,duration] of voice.notes){
        const hz=440*2**((note-69)/12);
        tone(t+start*beat,hz,hz,duration*beat,voice.wave,voice.volume);
      }
    }
  }
  return {reset,unlock,toggle,enabled:()=>on,gear,limit,run,finish};
})();
