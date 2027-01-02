// Only play recorded samples. No oscillator or synthesized fallback.
globalThis.Sfx=(()=>{
 const key='brick-racers-sound',cfg=globalThis.RaceAudio;
 let on=true,ctx,master,last=null,epoch=0;
 const buffers={},sources=new Set();
 try{on=localStorage.getItem(key)!=='off'}catch{}
 function unlock(){
   if(!on)return false;
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)();
       master=ctx.createGain();master.gain.value=cfg.master;master.connect(ctx.destination);
       for(const [id,data] of Object.entries(RaceSamples)){
         const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
         buffers[id]=ctx.decodeAudioData(bytes.buffer).catch(()=>null);
       }
       buffers.mustang=buffers.monoposto;
       buffers.porsche964=buffers.monoposto;
       buffers.ferrari288gto=buffers.monoposto;
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{});
     return true;
   }catch{return false}
 }
 function stop(){
   epoch++;
   for(const src of sources){try{src.stop()}catch{}}
   sources.clear();
 }
 function play(id,volume,rate=1,seconds=0,delay=0,target=rate,offset=0){
   if(!unlock()||!buffers[id])return;
   const stamp=epoch,when=ctx.currentTime+delay;
   buffers[id].then(buffer=>{
     if(!buffer||stamp!==epoch||!on)return;
     const motor=!!cfg.engines[id];
     const t=Math.max(when,ctx.currentTime),d=(seconds||buffer.duration/rate)-(t-when);
     if(d<.015)return;
     const src=ctx.createBufferSource(),gain=ctx.createGain();
     src.buffer=buffer;src.loop=motor;
     src.playbackRate.setValueAtTime(rate,t);
     src.playbackRate.linearRampToValueAtTime(target,t+d);
     gain.gain.setValueAtTime(0,t);
     gain.gain.linearRampToValueAtTime(volume,t+Math.min(d/4,motor?.018:.002));
     gain.gain.setValueAtTime(volume,t+d-Math.min(d/3,.025));
     gain.gain.linearRampToValueAtTime(0,t+d);
     src.connect(gain);gain.connect(master);sources.add(src);
     src.onended=()=>{sources.delete(src);src.disconnect();gain.disconnect()};
     src.start(t,offset%buffer.duration);src.stop(t+d);
   }).catch(()=>{});
 }
 function run(gear,ms,hit,{vehicle,load,turbo,contact=1}){
   stop();
   const profile=cfg.engines[vehicle],prior=last?.vehicle===vehicle?last:null;
   const d=ms/1000*contact;
   const target=profile.base+profile.range*load+.08*turbo+.012*(gear-1);
   const from=prior?prior.rate*(gear>prior.gear?.8:gear<prior.gear?1.12:1):profile.base*.78;
   const offset=prior?.offset||0;
   play(vehicle,profile.volume,from,Math.max(.02,d),0,target,offset);
   last=hit?null:{vehicle,gear,rate:target,offset:offset+d*(from+target)/2};
   if(hit)play('impact',cfg.impact,1,0,d);
 }
 function toggle(){
   on=!on;
   try{localStorage.setItem(key,on?'on':'off')}catch{}
   if(on)unlock();else stop();
   return on;
 }
 return {unlock,toggle,enabled:()=>on,run,reset(){stop();last=null},
   bump:delay=>play('impact',cfg.impact,1,0,delay),
   gear:()=>play('impact',cfg.shift,1.08,.085),
   limit:()=>play('impact',cfg.limit,.85,.055),
   finish:()=>play('finish',cfg.finish)};
})();

