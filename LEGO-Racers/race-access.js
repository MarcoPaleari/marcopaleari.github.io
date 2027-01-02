(function(root){
 'use strict';
 const storageKey='lego-race-access-v1';
 const activeKey='lego-race-active-v1';
 function active(code,token){try{
   if(code&&token)localStorage.setItem(activeKey,JSON.stringify({code,token}));
   else localStorage.removeItem(activeKey);
 }catch(_){}}
 const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 function entries(){
   try{return JSON.parse(localStorage.getItem(storageKey)||'[]')}catch(_){return []}
 }
 function remember(code,token,label){
   const list=entries().filter(e=>e.code!==code);
   list.unshift({code,token,label,updated:Date.now()});
   localStorage.setItem(storageKey,JSON.stringify(list));
 }
 function saved(code){return entries().find(e=>e.code===code)?.token}
 function describe(code,room){
   if(!code||!room)return;
   const list=entries(),entry=list.find(e=>e.code===code);
   if(!entry)return;
   const track=room.track===18?4:[19,20].includes(room.track)?5:room.track;
   const name=LegoOnlineView.tracks[track]?.name;
   if(!name)return;
   if(entry.trackName===name&&entry.laps===room.laps&&entry.turn===room.turn)return;
   Object.assign(entry,{trackName:name,laps:room.laps,turn:room.turn});
   try{localStorage.setItem(storageKey,JSON.stringify(list))}catch(e){console.error('Metadati gara non salvati',e)}
 }
 function parse(value){
   const [code,token,...extra]=String(value).trim().split('.');
   if(extra.length||!/^[a-f0-9]{64}$/.test(token||''))throw Error('Codice privato non valido');
   return {code:/^[a-f0-9]{64}$/.test(code)?code:OnlineCode.normalize(code),token};
 }
 const format=(code,token)=>(/^[a-f0-9]{64}$/.test(code)?code:OnlineCode.format(code))+'.'+token;
 let local=null,online=null,resumed=null,opening=null,generation=0,draft=null;
 const workers=new Map();
 function newDraft(){
   const token=secret();
   draft={token,key:localKey(token)};
 }
 async function localKey(token){
   const bytes=new TextEncoder().encode('lego-local-race-v1:'+token);
   const hash=await crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 }
 function setOnline(code,token){
   if(code&&local&&code!==local.code){local.session.close();local=null}
   online=code?{code,token}:null;active(code,token);refreshCode();
 }
 function reset(){
   generation++;local?.session.close();local=null;opening=null;newDraft();active();
   refreshCode();
 }
 function error(e){
   const tip=document.querySelector('#tip');
   if(tip)tip.textContent='Conferma da verificare · '+(e?.message||'Connessione interrotta')+
     ' · Riprova la conferma o apri CODICE per riprendere la gara salvata.';
   const status=document.querySelector('#raceAccessStatus');
   if(status)status.textContent=tip?.textContent||'Salvataggio non riuscito';
 }
 // The local journal is the source of truth for a one-human race.
 function queueSync(current){
   if(!current?.store.local||current.closed)return;
   current=workers.get(current.key)||current;
   workers.set(current.key,current);
   const snapshot=RaceJournal.readJournal(current.key),fingerprint=JSON.stringify(snapshot);
   if(Number.isInteger(snapshot.revision)&&RaceJournal.syncedRevision(current.key)===snapshot.revision)
     current.synced=fingerprint;
   if(current.synced===fingerprint)return;
   current.syncRequested=true;
   if(current.syncing||current.syncTimer||current.retryTimer)return;
   current.syncTimer=setTimeout(()=>{current.syncTimer=null;void syncJournal(current).catch(()=>{})},0);
 }
 async function ensure(){
   if(local)return local;
   if(opening)return opening;
   const gen=generation,config=LegoRace.config();
   opening=(async()=>{
     const {token}=draft;
     const key=await draft.key,code=key;
     if(gen!==generation)throw Error('Gara cambiata');
     draft.code=code;
     const store=RaceJournal.adapter();
     await store.create(config,config.vehicle,key,token,true);
     remember(code,token,config.track+' · '+config.laps+' giri');
     active(code,token);
     const current={store,code,token,key,view:null,waiters:new Set()};
     current.session=new OnlineSession.Session(store,key,LegoOnlineView.tracks,data=>{
       current.view=data;current.failure=null;
       if(data.room.phase==='finished')active();
       for(const fn of [...current.waiters])fn();
       queueSync(current);refreshCode();
     },e=>{
       current.failure=e;
       for(const fn of [...current.waiters])fn();
     });
     local=current;
     await current.session.open();
     refreshCode();queueSync(current);
     return current;
   })().finally(()=>{if(gen===generation)opening=null});
   return opening;
 }
 function waitFor(current,predicate){
   return new Promise((resolve,reject)=>{
     let timer;
     function done(){
       if(current.failure){const e=current.failure;current.failure=null;finish();reject(e)}
       else if(current.view&&predicate(current.view)){finish();resolve()}
     }
     function finish(){clearTimeout(timer);current.waiters.delete(done)}
       timer=setTimeout(()=>{finish();reject(Error('Il turno non è ancora stato confermato dal motore. Riprova o riapri la gara da CODICE'))},20000);
     current.waiters.add(done);done();
   });
 }
 async function confirm(locked,choice){
   const current=await ensure();
   const pending=current.pending||(current.pending={locked,choice:{...choice},turn:current.session.turn});
   if(pending.locked!==locked)throw Error('Conferma precedente ancora in corso');
   if(!locked){
     if(current.session.turn===pending.turn&&current.view?.room.stage!=='path')
       await current.session.gear(pending.choice.gear);
     await waitFor(current,v=>v.room.stage==='path');
   }else{
     const turn=pending.turn;
     if(current.session.turn===turn)
       await current.session.move(pending.choice.distance,pending.choice.offset);
     await waitFor(current,v=>v.turn>turn||v.room.phase==='finished');
   }
   current.pending=null;
 }
 async function confirmMove(choice){
   if(resumed?.store.local&&!local)return confirmResumedMove(choice);
   const current=await ensure(),session=current.session,turn=session.turn;
   if(!session.grid||!OnlineEngine.gearValid(session.grid.cars[session.slot],choice.gear))
     throw Error('Marcia non valida');
   OnlineEngine.validateMove(session.grid.cars[session.slot],choice.gear,choice);
   await current.store.declare(current.key,turn,choice.gear,choice.distance,choice.offset);
   queueSync(current);
   await session.sync();
   await waitFor(current,v=>v.turn>turn||v.room.phase==='finished');
 }
 async function confirmResumedMove(choice){
   const current=resumed,session=current?.session;
   if(!current?.store.local||!session?.grid)throw Error('Nessuna gara locale aperta');
   const turn=session.turn,car=session.grid.cars[session.slot],room=await current.store.read(current.key);
   if(!OnlineEngine.gearValid(car,choice.gear))throw Error('Marcia non valida');
   OnlineEngine.validateMove(car,choice.gear,choice);
   if(room.stage==='path'){
     const gear=(await current.store.load(current.key,turn,'gears'))[current.store.uid]?.gear;
     if(gear!==choice.gear)throw Error('Marcia già confermata');
   }
   await current.store.declare(current.key,turn,choice.gear,choice.distance,choice.offset);
   queueSync(current);
   await session.sync();
 }
 let dialog;
 function refreshCode(){
   if(!dialog)return;
   const field=dialog.querySelector('#racePrivateCode');
   const current=online||local;
   field.value=current?.token?format(current.code,current.token):'';
   const button=document.querySelector('#raceAccessOpen');
   if(button&&current){
     const code=/^[a-f0-9]{64}$/.test(current.code)?'CODICE':OnlineCode.format(current.code);
     const currentLocal=local?.store.local?local:resumed?.store.local?resumed:null;
     const pending=currentLocal&&workers.get(currentLocal.key)?.synced!==JSON.stringify(RaceJournal.readJournal(currentLocal.key));
     button.textContent=(pending?'Locale · ':'')+code;
     const mobile=document.querySelector('#raceMobileCode');
     if(mobile)mobile.textContent=button.textContent;
   }
   const currentLocal=local?.store.local?local:resumed?.store.local?resumed:null;
   const offline=!!currentLocal&&workers.get(currentLocal.key)?.synced!==JSON.stringify(RaceJournal.readJournal(currentLocal.key));
   dialog.querySelector('#raceAccessStatus').textContent=offline?'Salvato su questo dispositivo. Sincronizzazione online in background. '+(currentLocal?.offlineReason||''):currentLocal?'Salvato su questo dispositivo e online. ':online&&!online.token?'Gara precedente. Ripresa disponibile con il browser originale.':online||local?'Codice privato pronto. Conservalo per riprendere da un altro dispositivo.':'La gara sarà disponibile dopo la prima conferma salvata.';
   const sync=dialog.querySelector('#raceSync');if(sync)sync.hidden=!offline;
   document.body.classList.toggle('race-local-only',!!offline);
 }
 async function openJournal(key,code,token){
   const store=RaceJournal.resume(key,token);
   local?.session.close();local=null;
   resumed?.session.close();
   const current={store,key,code,token};
   current.session=new OnlineSession.Session(store,key,LegoOnlineView.tracks,data=>{
     current.view=data;queueSync(current);
     if(!data.grid)return;
     if(data.room.phase==='finished')active();
     LegoOnlineView.show({...data,localRace:true,confirm:({gear,distance,offset})=>{
       if(Number.isFinite(distance)&&Number.isFinite(offset)){
         void confirmResumedMove({gear,distance,offset}).catch(error);return;
       }
       const action=data.room.stage==='gear'?current.session.gear(gear):current.session.move(distance,offset);
       action.catch(error);
     }});
   },error);
   resumed=current;setOnline(code,token);await current.session.open();queueSync(current);refreshCode();
 }
 async function resume(key,code,token){
   try{RaceJournal.readJournal(key)}catch(_){
     if(await localKey(token)===key){
       const base=await OnlineStore.open(),remote=await base.resume(key,token);
       await RaceJournal.importRoom(key,token,remote);
       return openJournal(key,code,token);
     }
     if(window.OnlineUI)return OnlineUI.resume(key,code,token);
     const store=await (await OnlineStore.open()).resume(key,token);
     return openRemote(store,key,code,token);
   }
   return openJournal(key,code,token);
 }
 async function openRemote(store,key,code,token){
   resumed?.session.close();
   const current={store,key,code,token};
   current.session=new OnlineSession.Session(store,key,LegoOnlineView.tracks,data=>{
     if(data.room.phase==='finished')active();
     if(data.grid)LegoOnlineView.show({...data,confirm:({gear,distance,offset})=>{
       (data.room.stage==='gear'?current.session.gear(gear):current.session.move(distance,offset)).catch(error);
     }});
   },error);
   resumed=current;setOnline(code,token);await current.session.open();
 }
 async function syncJournal(current=local?.store.local?local:resumed?.store.local?resumed:null){
   if(!current)throw Error('Nessun registro locale');
   current=workers.get(current.key)||current;
   workers.set(current.key,current);
   if(current.syncing)return current.syncing;
   clearTimeout(current.retryTimer);current.retryTimer=null;
   current.syncRequested=false;
   const snapshot=RaceJournal.readJournal(current.key);
   const fingerprint=JSON.stringify(snapshot);
   current.syncing=(async()=>{
     try{
       if(!current.remote&&!await OnlineStore.recoveryAvailable())throw Error('Servizio di ripresa online da aggiornare');
       const remote=current.remote||await OnlineStore.open();
       current.remote=await RaceJournal.upload(current.key,current.token,remote,snapshot,current.checkpoint);
       current.checkpoint={turn:snapshot.room.turn};
       RaceJournal.markSynced(current.key,snapshot.revision);
       current.synced=fingerprint;current.offlineReason=null;current.retryDelay=1000;
     }catch(e){
       current.offlineReason=e.message||'Servizio online non disponibile';
       if(!current.closed){
         current.retryTimer=setTimeout(()=>{current.retryTimer=null;queueSync(current)},current.retryDelay||1000);
         current.retryDelay=Math.min(30000,(current.retryDelay||1000)*2);
       }
       throw e;
     }finally{
       current.syncing=null;
       if(!current.closed&&current.synced===fingerprint&&
         (current.syncRequested||JSON.stringify(RaceJournal.readJournal(current.key))!==fingerprint))queueSync(current);
       refreshCode();
     }
   })();
   return current.syncing;
 }
 async function audit(selectedSession){
   const session=selectedSession||local?.session||resumed?.session||window.OnlineUI?.session?.();
   if(!session)throw Error('Nessuna gara aperta');
   const room=await session.store.read(session.id),grid=OnlineEngine.start(room,session.tracks),lines=[];
   OnlineEngine.begin(grid);
   lines.push('Circuito '+(grid.circuit?.name||session.tracks[room.track]?.name||room.track)+' - '+room.laps+' giri');
   function state(label,cars){
     for(const c of cars){
       const driver=c.id<room.players.length?'P'+(c.id+1):'IA '+(c.id+1);
       const v=c.state||{},data={id:c.id,lap:c.lap,next:c.next,finish:c.finish,gear:c.gear??v.gear,
         x:v.x,y:v.y,z:v.z,a:v.a,flight:v.flight};
       lines.push(label+' '+driver+' '+JSON.stringify(data));
     }
   }
   function moves(label,frame){
     for(const step of frame.steps){
       const ids=step.id===null?frame.grid.cars.map(c=>c.id):[step.id];
       for(const id of ids){
         const path=step.paths[id];if(!path)continue;
         const driver=id<room.players.length?'P'+(id+1):'IA '+(id+1);
         const data={distance:path.distance,offset:path.offset,hit:path.hit,impact:path.impact,
           time:path.time,flightStart:path.flightStart,touchdown:path.touchdown,waiting:path.waiting};
         lines.push(label+' '+driver+' '+JSON.stringify(data));
       }
     }
   }
   let canReconstruct=true;
   for(let turn=1;turn<=room.turn;turn++){
     const {gears,moves:commands}=await session.inputs(room,turn);
     lines.push('Turno '+turn+' - ordine '+JSON.stringify(grid.order||[])+' - marce '+JSON.stringify(gears));
     state('Prima',grid.cars);
     commands.forEach((m,i)=>{if(m)lines.push('Comando P'+(i+1)+' '+JSON.stringify({distance:m.distance,offset:m.offset}))});
     const saved=RaceJournal.readAudit(session.id,turn);
     if(saved){
       lines.push('Osservato sul dispositivo'+(saved.partial?' - parziale':''));
       for(const m of saved.moves)lines.push((m.id<room.players.length?'P':'IA ')+(m.id+1)+' '+JSON.stringify(m));
       state('Stato osservato',saved.cars);
     }
     if(!commands.every(Boolean)){lines.push('Turno non ancora completo');break}
     let frame;
     if(canReconstruct)try{frame=OnlineEngine.resolve(grid,gears,commands,turn)}catch(e){
       canReconstruct=false;lines.push('Ricostruzione interrotta - '+e.message);
     }
     if(!frame){lines.push('Traiettorie non disponibili per questo turno');continue}
     moves('Mossa ricostruita',frame);
     state('Dopo',frame.grid.cars);
     if(!frame.finished)OnlineEngine.begin(grid);else canReconstruct=false;
   }
   return lines.join('\n');
 }
 function init(){
   const button=document.createElement('button');
   button.id='raceAccessOpen';button.type='button';button.textContent='CODICE';button.title='Codice privato e ripresa';
   document.querySelector('#tools').append(button);
   const mobile=document.createElement('button');
   mobile.id='raceMobileCode';mobile.type='button';mobile.title='Codice privato e ripresa';
   document.querySelector('main').append(mobile);
   dialog=document.createElement('dialog');dialog.id='raceAccessDialog';
   dialog.innerHTML='<header><strong>Riprendi gara</strong><button type="button" id="raceAccessClose" aria-label="Chiudi">×</button></header>'+
     '<section class="race-access-section"><p>Conserva il codice privato per riprendere il tuo posto. Non condividerlo con altri piloti.</p>'+
     '<label>Codice di ripresa<input id="racePrivateCode" readonly></label><div class="race-access-actions"><button type="button" id="raceCopy">Copia codice</button><button type="button" id="raceSync" hidden>Sincronizza online</button></div>'+
     '<p id="raceAccessStatus" role="status"></p></section>'+
     '<section class="race-access-section"><label>Codice da riprendere<input id="raceResumeCode" autocomplete="off" autocapitalize="off" spellcheck="false"></label>'+
     '<div class="race-access-actions"><button type="button" id="raceResume">Riprendi gara</button></div>'+
     '<h3>Gare su questo dispositivo</h3><ul id="raceSavedCodes"></ul></section>'+
     '<section class="race-access-section" id="raceAuditSection"><h3>Registro gara</h3><div class="race-access-actions"><button type="button" id="raceAudit">Consulta registro</button><button type="button" id="raceExport">Esporta registro</button></div>'+
     '<textarea id="raceAuditLog" aria-label="Registro della gara" readonly hidden></textarea><div class="race-access-actions"><button type="button" id="raceAuditCopy" hidden>Copia registro</button></div></section>'+
     '<p id="raceActionStatus" role="status" aria-live="polite"></p>';
   document.body.append(dialog);
   const q=s=>dialog.querySelector(s),status=m=>q('#raceActionStatus').textContent=m;
   let selectedAudit=null;
   async function copyField(field,success){
     try{await navigator.clipboard.writeText(field.value);status(success)}
     catch{field.hidden=false;field.focus();field.select();field.setSelectionRange?.(0,field.value.length);status('Testo selezionato. Usa Copia dal menu del dispositivo.')}
   }
   function renderSaved(){
     const list=q('#raceSavedCodes');list.replaceChildren();
     const saved=entries();
     if(!saved.length){const li=document.createElement('li');li.textContent='Nessuna gara memorizzata su questo dispositivo.';list.append(li);return}
     for(const e of saved){
       const li=document.createElement('li'),b=document.createElement('button');b.type='button';
       const match=/^(\d+) · (\d+) giri$/.exec(e.label||'');
       const name=e.trackName||(match?(LegoOnlineView.tracks[Number(match[1])]?.name||'Gara'):'Gara');
       const title=document.createElement('strong');title.textContent=name;
       const details=document.createElement('span'),parts=[];
       if(match)parts.push(match[2]+(match[2]==='1'?' giro':' giri'));
       else if(e.laps)parts.push(e.laps+(e.laps===1?' giro':' giri'));
       if(e.turn)parts.push('Turno '+e.turn);
       if(/^[A-Z0-9]{12}$/.test(e.code))parts.push('Invito '+e.code.slice(0,4)+'…'+e.code.slice(-4));
       const date=new Date(e.updated);
       if(!Number.isNaN(date.getTime()))parts.push(date.toLocaleString('it-IT'));
       const current=[local,resumed].find(c=>c?.code===e.code);
       if(current?.view?.turn)parts.push('Turno '+current.view.turn);
       details.textContent=parts.join(' · ')||'Data non disponibile';
       b.append(title,details);b.onclick=()=>{q('#raceResumeCode').value=format(e.code,e.token);status('Codice selezionato. Premi Riprendi gara.')};
       li.append(b);list.append(li);
       void (async()=>{
         try{
           const key=e.code.length===64?e.code:await OnlineCode.id(e.code);
           const room=RaceJournal.readJournal(key).room;
           const index=room.track===18?4:[19,20].includes(room.track)?5:room.track;
           title.textContent=LegoOnlineView.tracks[index]?.name||'Gara';
           const rest=parts.filter(p=>!/^\d+ g(?:iro|iri)$/.test(p)&&!/^Turno /.test(p));
           details.textContent=[room.laps+(room.laps===1?' giro':' giri'),'Turno '+room.turn,...rest].join(' · ');
           const register=document.createElement('button');register.type='button';register.textContent='Registro';
           register.onclick=async()=>{
             try{
               const store=RaceJournal.resume(key,e.token);
               const session={id:key,store,tracks:LegoOnlineView.tracks,inputs:async(room,turn)=>{
                 const [g,m]=await Promise.all([store.load(key,turn,'gears'),store.load(key,turn,'moves')]);
                 return {gears:room.players.map(uid=>g[uid]?.gear),moves:room.players.map(uid=>m[uid]&&{distance:m[uid].distance,offset:m[uid].offset})};
               }};
               await showAudit(session);q('#raceAuditSection').scrollIntoView({block:'nearest'});status('Registro locale disponibile.');
             }catch(error){status(error.message)}
           };
           li.append(register);
         }catch{}
       })();
     }
   }
   mobile.onclick=()=>button.click();
   button.onclick=()=>{refreshCode();status('');selectedAudit=null;q('#raceAuditLog').hidden=true;q('#raceAuditCopy').hidden=true;renderSaved();dialog.showModal()};
   q('#raceAccessClose').onclick=()=>dialog.close();
   q('#raceCopy').onclick=()=>copyField(q('#racePrivateCode'),'Codice copiato.');
   q('#raceResume').onclick=async()=>{
     try{
       const {code,token}=parse(q('#raceResumeCode').value);
       const key=code.length===64?code:await OnlineCode.id(code);
       await resume(key,code,token);
       remember(code,token,'Gara '+(code.length===64?'privata':OnlineCode.format(code)));
       dialog.close();
     }catch(e){status(e.message||'Ripresa non riuscita')}
   };
   q('#raceSync').onclick=async()=>{try{status('Sincronizzazione…');await syncJournal();status('Sincronizzato online.');renderSaved()}catch(e){status(e.message||'Sincronizzazione non riuscita')}};
   async function showAudit(session){
     if(session)selectedAudit=session;
     const log=q('#raceAuditLog');log.value=await audit(selectedAudit);log.hidden=false;q('#raceAuditCopy').hidden=false;return log;
   }
   q('#raceAudit').onclick=async()=>{try{await showAudit();status('Registro disponibile qui sotto.')}catch(e){status(e.message)}};
   q('#raceAuditCopy').onclick=()=>copyField(q('#raceAuditLog'),'Registro copiato.');
   q('#raceExport').onclick=async()=>{
     try{
       const log=await showAudit(),file=new File([log.value],'registro-gara.txt',{type:'text/plain'});
       if(navigator.canShare?.({files:[file]})&&navigator.share){
         try{await navigator.share({files:[file]});status('Registro condiviso.');return}
         catch(e){if(e.name==='AbortError'){status('Esportazione annullata. Puoi copiare il registro.');return}}
       }
       const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;
       document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
       status('Download richiesto. Se non parte, usa Copia registro.');
     }catch(e){status(e.message||'Esportazione non riuscita')}
   };
   refreshCode();
   // Restart pending uploads after a reload, including older local races.
   for(const entry of entries())void (async()=>{
     const key=entry.code.length===64?entry.code:await OnlineCode.id(entry.code);
     try{RaceJournal.readJournal(key)}catch(_){return}
     queueSync({key,token:entry.token,store:{local:true}});
   })().catch(()=>{});
   if(!location.hash){
     try{
       const previous=JSON.parse(localStorage.getItem(activeKey)||'null');
       if(previous)void (async()=>{
         const {code,token}=previous,key=code.length===64?code:await OnlineCode.id(code);
         await resume(key,code,token);
       })().catch(error);
     }catch(_){}
   }
 }
 const api={start:ensure,confirmMove,confirmResumedMove,secret,remember,saved,describe,format,parse,reset,confirm,error,init,setOnline,resume,audit,active,hasResumed:()=>!!resumed,
   leave(){resumed?.session.close();resumed=null;setOnline(null);LegoOnlineView.leave()}};
 root.RaceAccess=api;
 if(typeof module!=='undefined')module.exports=api;
 else {newDraft();init()}
})(globalThis);
