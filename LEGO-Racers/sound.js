// Lightweight, entirely local Web Audio effects.
globalThis.Sfx = (() => {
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
        master.gain.value = .22;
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
      if (master) master.gain.setTargetAtTime(.22,audio.currentTime,.015);
    }
    return on;
  }
  function gear(g) {
    if (!init()) return;
    const t=audio.currentTime+.01;
    burst(t,.045,1800,.28);
    tone(t+.015,310+Math.max(0,Number(g)||0)*24,170,.07,'triangle',.2);
  }
  function limit() {
    if (!init()) return;
    const t=audio.currentTime+.01;
    tone(t,700,460,.055,'sine',.18);
  }
  function run(g,durationMs,hit) {
    if (!init()) return;
    stopEngine();
    const t=audio.currentTime+.015, d=Math.max(.15,Math.min(15,(Number(durationMs)||800)/1000));
    const gear=Math.max(1,Math.min(6,Number(g)||1));
    const end=hit?t+d*.59:t+d;
    const base=64+gear*15;
    for (const [mult,vol,type] of [[1,.20,'triangle'],[2,.065,'sine'],[3,.025,'sine']]) {
      const o=audio.createOscillator(), a=audio.createGain();
      o.type=type;
      o.frequency.setValueAtTime(base*mult,t);
      o.frequency.exponentialRampToValueAtTime((base+80+gear*9)*mult,t+(end-t)*.65);
      o.frequency.exponentialRampToValueAtTime((base+34)*mult,end);
      a.gain.setValueAtTime(.0001,t);
      a.gain.exponentialRampToValueAtTime(vol,t+Math.min(.07,(end-t)*.2));
      a.gain.setValueAtTime(vol,end-Math.min(.08,(end-t)*.2));
      a.gain.exponentialRampToValueAtTime(.0001,end+.025);
      o.connect(a);a.connect(master);o.start(t);o.stop(end+.04);
      engine.push([o,a]);
      o.onended=()=>{o.disconnect();a.disconnect();};
    }
    if (hit) {
      burst(end,.14,1300,.6);
      tone(end,150,55,.16,'triangle',.35);
      for (let i=0;i<5;i++) {
        const at=end+.035+i*.047;
        tone(at,580+i*113,340+i*60,.048,'triangle',.14-i*.014);
        burst(at,.025,2400,.10-i*.009);
      }
    }
  }
  function finish() {
    if (!init()) return;
    const t=audio.currentTime+.02;
    [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
      tone(t+i*.115,f,f,.19+(i===3 ? .18 : 0),'triangle',.24);
      tone(t+i*.115,f*2,f*2,.12,'sine',.055);
    });
  }
  return {unlock,toggle,enabled:()=>on,gear,limit,run,finish};
})();
