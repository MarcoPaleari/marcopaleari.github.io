(function(root){
 'use strict';
 const prefix='lego-race-journal-v1:';
 const copy=x=>JSON.parse(JSON.stringify(x));
 function readJournal(id){
   const raw=localStorage.getItem(prefix+id);
   if(!raw)throw Error('Registro locale non trovato');
   return JSON.parse(raw);
 }
 const syncKey=id=>'lego-race-sync-v1:'+id;
 function write(id,record){
   record.revision=(record.revision||0)+1;
   localStorage.setItem(prefix+id,JSON.stringify(record));
 }
 function syncedRevision(id){
   try{return JSON.parse(localStorage.getItem(syncKey(id))||'null')}catch(_){return null}
 }
 function markSynced(id,revision){
   if(Number.isInteger(revision))localStorage.setItem(syncKey(id),JSON.stringify(revision));
 }
 const listeners=new Map();
 function notify(id){for(const fn of listeners.get(id)||[])queueMicrotask(fn)}
 function adapter(){
   const uid='local';
   async function create(config,vehicle,id,token,started=false){
     if(localStorage.getItem(prefix+id))throw Error('Codice locale già utilizzato');
     localStorage.removeItem(syncKey(id));
     const options=Object.fromEntries(['solo','singleModel','draft','finishHuman'].map(k=>[k,!!config[k]]));
     write(id,{token,room:{version:1,localJournal:true,track:config.track===4?18:config.track===5?19:config.track,doorLayout:config.track===4?'fuori-4':undefined,brotherLayout:config.track===6?'fratello-v4':config.track===7?'fratello-v3':undefined,voloLayout:config.track===0?'volo-3':undefined,laps:config.laps,capacity:config.capacity,
       difficulty:config.difficulty,creator:uid,players:[uid],vehicles:[vehicle],phase:started?'race':'lobby',turn:1,stage:'gear',order:[],...options},actions:{}});
     notify(id);return id;
   }
   async function read(id){return readJournal(id).room}
   async function start(id){const j=readJournal(id);j.room.phase='race';write(id,j);notify(id)}
   async function submit(id,turn,kind,data){
     const j=readJournal(id),key=turn+'/'+kind,old=j.actions[key];
     if(old&&!Object.keys(data).every(k=>old[k]===data[k]))throw Error('Scelta già confermata');
     if(!old){j.actions[key]={version:1,...data};write(id,j);notify(id)}
   }
   // Save the first declaration in one storage write, even if the page closes immediately.
   async function declare(id,turn,gear,distance,offset){
     const j=readJournal(id),r=j.room;
     if(r.phase!=='race'||r.turn!==turn)throw Error('Turno non valido');
     const entries=[[turn+'/gears',{version:1,gear}],[turn+'/moves',{version:1,distance,offset}]];
     for(const [key,value] of entries){
       const old=j.actions[key];
       if(old&&Object.keys(value).some(k=>old[k]!==value[k]))throw Error('Scelta già confermata');
     }
     for(const [key,value] of entries)j.actions[key]=value;
     write(id,j);notify(id);
   }
   async function load(id,turn,kind){
     const a=readJournal(id).actions[turn+'/'+kind];return a?{[uid]:a}:{};
   }
   async function advance(id,expected,patch){
     const j=readJournal(id);
     if(j.room.turn===expected.turn&&j.room.stage===expected.stage&&j.room.phase==='race'){
       Object.assign(j.room,patch);write(id,j);notify(id);
     }
   }
   function watch(id,turn,fn){
     if(!listeners.has(id))listeners.set(id,new Set());
     listeners.get(id).add(fn);return ()=>listeners.get(id)?.delete(fn);
   }
   return {uid,local:true,create,read,start,submit,declare,load,advance,watch};
 }
 function resume(id,token){
   if(readJournal(id).token!==token)throw Error('Codice privato non valido');
   return adapter();
 }
 // Copy a synchronized single-human room into the local journal on a new device.
 async function importRoom(id,token,remote){
   const room=await remote.read(id);
   if(room.players.length!==1||room.players[0]!==remote.uid)throw Error('Gara condivisa non importabile');
   const actions={};
   for(let turn=1;turn<=room.turn;turn++){
     for(const kind of ['gears','moves']){
       const value=(await remote.load(id,turn,kind))[remote.uid];
       if(value)actions[turn+'/'+kind]=value;
     }
   }
   const localRoom={...room,creator:'local',players:['local'],
     order:room.order.map(uid=>uid===remote.uid?'local':uid)};
   delete localRoom.recoveryHashes;
   if(localStorage.getItem(prefix+id))throw Error('Registro locale già presente');
   localStorage.removeItem(syncKey(id));
   write(id,{token,room:localRoom,actions});
   return adapter();
 }
 // Replay only confirmed commands, retaining their original turn and order.
 async function upload(id,token,remote,snapshot,checkpoint){
   const j=snapshot||readJournal(id),r=j.room,config={...r,track:r.track===19?5:r.track,legacyDoor:r.track===4};
   if(r.doorLayout&&remote.newDoorLayout&&r.doorLayout!==remote.newDoorLayout())
     throw Error('Questa versione del percorso non può essere sincronizzata. Il registro locale è conservato.');
   if([6,7].includes(r.track)&&remote.newBrotherLayout&&
     (r.brotherLayout||'fratello-v1')!==remote.newBrotherLayout(r.track))
     throw Error('Questa versione del percorso non può essere sincronizzata. Il registro locale è conservato.');
   if(r.track===0&&remote.newVoloLayout&&(r.voloLayout||'volo-2-turns')!==remote.newVoloLayout())
     throw Error('Questa versione del percorso non può essere sincronizzata. Il registro locale è conservato.');
   let target=remote;
   if(!checkpoint){
     try{await target.create(config,r.vehicles[0],id,token)}
     catch(e){if(e.code!=='code-collision')throw e;target=await target.resume(id,token)}
   }
   const first=checkpoint?.turn||1;
   let state=await target.read(id);
   if(r.doorLayout&&state.doorLayout!==r.doorLayout)
     throw Error('Il percorso online ha una versione diversa. Il registro locale è conservato.');
   if([6,7].includes(r.track)&&(state.brotherLayout||'fratello-v1')!==(r.brotherLayout||'fratello-v1'))
     throw Error('Il percorso online ha una versione diversa. Il registro locale è conservato.');
   if(r.track===0&&(state.voloLayout||'volo-2-turns')!==(r.voloLayout||'volo-2-turns'))
     throw Error('Il percorso online ha una versione diversa. Il registro locale è conservato.');
   // A second device may have advanced the room. Check its immutable commands
   // before writing anything, so divergent local histories cannot extend it.
   if(state.turn>r.turn)throw Error('La gara online è più avanti. Il registro locale è conservato.');
   for(let turn=first;turn<=state.turn;turn++)for(const kind of ['gears','moves']){
     const actual=(await target.load(id,turn,kind))[target.uid];
     const expected=j.actions[turn+'/'+kind];
     if(actual&&(!expected||Object.keys(actual).some(k=>actual[k]!==expected[k])))
       throw Error('La gara online contiene una scelta diversa. Il registro locale è conservato.');
   }
   if(state.phase==='lobby'){await target.start(id);state=await target.read(id)}
   for(let turn=state.turn;turn<=r.turn;turn++){
     const gear=j.actions[turn+'/gears'],move=j.actions[turn+'/moves'];
     if(!gear)break;
     if(state.stage==='gear'){
       await target.submit(id,turn,'gears',{gear:gear.gear});
       await target.advance(id,state,{stage:'path',order:[target.uid]});
       state=await target.read(id);
     }
     if(!move||state.turn!==turn)break;
     await target.submit(id,turn,'moves',{distance:move.distance,offset:move.offset});
     const finished=turn===r.turn-1&&r.phase==='finished';
     await target.advance(id,state,{stage:'gear',order:[],turn:turn+1,phase:finished?'finished':'race'});
     state=await target.read(id);
   }
   state=await target.read(id);
   if(state.turn!==r.turn||state.stage!==r.stage||state.phase!==r.phase)
     throw Error('Sincronizzazione incompleta. Il registro locale è conservato.');
   for(const [key,expected] of Object.entries(j.actions)){
     const [turn,kind]=key.split('/');
     if(Number(turn)<first)continue;
     const actual=(await target.load(id,Number(turn),kind))[target.uid];
     if(!actual||Object.keys(expected).some(k=>actual[k]!==expected[k]))
       throw Error('Azioni non sincronizzate. Il registro locale è conservato.');
   }
   return target;
 }
 function remove(id){localStorage.removeItem(prefix+id);localStorage.removeItem(syncKey(id))}
 function auditKey(id,turn){return 'lego-race-audit-v1:'+id+':'+turn}
 function readAudit(id,turn){
   try{return JSON.parse(localStorage.getItem(auditKey(id,turn))||'null')}catch(_){return null}
 }
 function recordAudit(id,turn,frame,live,partial=false){
   const previous=readAudit(id,turn);
   if(previous&&(!previous.partial||partial))return;
   const cars=frame.grid.cars;
   const moves=frame.steps.flatMap(step=>{
     const ids=step.id===null?cars.map(c=>c.id):[step.id];
     return ids.flatMap(id=>{
       const path=step.paths[id];
       if(!path||path.waiting)return [];
       return [{id,gear:cars[id].gear,distance:path.distance,offset:path.offset,
         hit:!!path.hit,impact:path.impact||null,end:path.end,lap:path.lap,next:path.next}];
     });
   });
   localStorage.setItem(auditKey(id,turn),JSON.stringify({turn,live,partial,moves,
     cars:cars.map(c=>({id:c.id,state:c.state,lap:c.lap,next:c.next,finish:c.finish}))}));
 }
 const api={adapter,resume,importRoom,upload,readJournal,syncedRevision,markSynced,remove,copy,readAudit,recordAudit};
 root.RaceJournal=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
