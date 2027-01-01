'use strict';
const ReplayStore=(()=>{
 const limit=4*1024*1024,listeners=new Set();let records=[];
 const clean=value=>JSON.parse(JSON.stringify(value));
 function validate(r){
  try{
   if(!r||JSON.stringify(r).length>limit||r.version!==1||typeof r.id!=='string'||r.id.length>100||typeof r.createdAt!=='string'||typeof r.trackName!=='string'||!r.trackName||r.trackName.length>100||!Number.isInteger(r.track)||r.track<0||r.track>10||!Number.isInteger(r.laps)||r.laps<1||r.laps>20||typeof r.vehicle!=='string'||!Array.isArray(r.frames)||!r.frames.length||r.frames.length>2000)return false;
   const count=r.frames[0]?.grid?.cars?.length;
   if(!Number.isInteger(count)||count<1||count>6)return false;
   return r.frames.every(f=>f&&Number.isInteger(f.turn)&&f.turn>0&&f.grid&&Array.isArray(f.grid.cars)&&f.grid.cars.length===count&&f.grid.cars.every((c,i)=>c&&c.id===i&&Number.isInteger(c.lap)&&c.lap>=1&&c.lap<=20&&Number.isInteger(c.next)&&c.next>=0&&c.next<1000&&(c.finish===null||Number.isFinite(c.finish))&&c.state&&['x','y','a','gear','fuel','tires'].every(k=>Number.isFinite(c.state[k]))&&typeof c.state.vehicle==='string')&&(!f.samples||Array.isArray(f.samples)&&f.samples.length===count&&f.samples.every(s=>Array.isArray(s)&&s.length>=2&&s.length<=100&&s.every(p=>p&&['x','y','a'].every(k=>Number.isFinite(p[k]))))));
  }catch{return false}
 }
 function read(){return records.map(clean)}
 function notify(){for(const fn of listeners)try{fn()}catch(e){console.error(e)}}
 function save(record){if(!validate(record))throw Error('Replay non valido o troppo grande');records=read().filter(r=>r.id!==record.id);records.unshift(clean(record));notify();return clean(record)}
 return {validate,save,import:save,list:()=>read().map(({frames,...info})=>({...info,moves:frames.length-1})).sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)||b.id.localeCompare(a.id)),load:id=>read().find(r=>r.id===id)||null,remove(id){records=read().filter(r=>r.id!==id);notify()},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}};
})();
if(typeof module!=='undefined')module.exports=ReplayStore;
