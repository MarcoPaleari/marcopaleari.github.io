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
   localStorage.setItem(storageKey,JSON.stringify(list.slice(0,30)));
 }
 function saved(code){return entries().find(e=>e.code===code)?.token}
 function parse(value){
   const [code,token,...extra]=String(value).trim().split('.');
   if(extra.length||!/^[a-f0-9]{64}$/.test(token||''))throw Error('Codice privato non valido');
   return {code:/^[a-f0-9]{64}$/.test(code)?code:OnlineCode.normalize(code),token};
 }
 const format=(code,token)=>(/^[a-f0-9]{64}$/.test(code)?code:OnlineCode.format(code))+'.'+token;
 let local=null,online=null,resumed=null,opening=null,generation=0,draft=null;
 function newDraft(){draft={code:OnlineCode.generate(),token:secret()}}
 function setOnline(code,token){online=code?{code,token}:null;active(code,token);refreshCode()}
 function reset(){
   generation++;local?.session.close();local=null;opening=null;newDraft();active();
   refreshCode();
 }
 function error(e){
   const tip=document.querySelector('#tip');
   if(tip)tip.textContent='Salvataggio non riuscito · '+(e?.message||'Controlla la connessione e riprova');
   const status=document.querySelector('#raceAccessStatus');
   if(status)status.textContent=tip?.textContent||'Salvataggio non riuscito';
 }
 async function ensure(){
   if(local)return local;
   if(opening)return opening;
   const gen=generation,config=LegoRace.config();
   opening=(async()=>{
     const {code,token}=draft;
     const key=await OnlineCode.id(code);
     let store,offlineReason;
     try{
       if(!await OnlineStore.recoveryAvailable())throw Error('Servizio di ripresa online da aggiornare');
       store=await OnlineStore.open();
       await store.create(config,config.vehicle,key,token);
     }catch(e){
       if(e.code==='code-collision')throw e;
       offlineReason=e.message||'Servizio online non disponibile';
       store=RaceJournal.adapter();
       await store.create(config,config.vehicle,key,token);
     }
     await store.start(key);
     if(gen!==generation)throw Error('Gara cambiata');
     remember(code,token,config.track+' · '+config.laps+' giri');
     active(code,token);
     const current={store,code,token,key,offlineReason,view:null,waiters:new Set()};
     current.session=new OnlineSession.Session(store,key,LegoOnlineView.tracks,data=>{
       current.view=data;
       if(data.room.phase==='finished')active();
       for(const fn of [...current.waiters])fn();
     },e=>{
       current.failure=e;
       for(const fn of [...current.waiters])fn();
     });
     local=current;
     await current.session.open();
     refreshCode();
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
     timer=setTimeout(()=>{finish();reject(Error('Connessione lenta, riprova'))},20000);
     current.waiters.add(done);done();
   });
 }
 async function confirm(locked,choice){
   const current=await ensure();
   if(!locked){
     await current.session.gear(choice.gear);
     await waitFor(current,v=>v.room.stage==='path');
   }else{
     const turn=current.session.turn;
     await current.session.move(choice.distance,choice.offset);
     await waitFor(current,v=>v.turn>turn||v.room.phase==='finished');
   }
 }
 let dialog;
 function refreshCode(){
   if(!dialog)return;
   const field=dialog.querySelector('#racePrivateCode');
   const current=online||local||draft;
   field.value=current?.token?format(current.code,current.token):'';
   const button=document.querySelector('#raceAccessOpen');
   if(button&&current){
     const code=/^[a-f0-9]{64}$/.test(current.code)?'CODICE':OnlineCode.format(current.code);
     button.textContent=(local?.store.local||resumed?.store.local?'Locale · ':'')+code;
     const mobile=document.querySelector('#raceMobileCode');
     if(mobile)mobile.textContent=button.textContent;
   }
   const offline=local?.store.local||resumed?.store.local;
   dialog.querySelector('#raceAccessStatus').textContent=offline?'Salvataggio solo su questo dispositivo. Sincronizza per riprendere altrove. '+(local?.offlineReason||''):online&&!online.token?'Gara precedente. Ripresa disponibile con il browser originale.':online||local?'Codice privato pronto. Conservalo per riprendere da un altro dispositivo.':'La gara sarà disponibile dopo la prima conferma salvata.';
   const sync=dialog.querySelector('#raceSync');if(sync)sync.hidden=!offline;
   document.body.classList.toggle('race-local-only',!!offline);
 }
 async function openJournal(key,code,token){
   const store=RaceJournal.resume(key,token);
   resumed?.session.close();
   const current={store,key,code,token};
   current.session=new OnlineSession.Session(store,key,LegoOnlineView.tracks,data=>{
     if(!data.grid)return;
     if(data.room.phase==='finished')active();
     LegoOnlineView.show({...data,confirm:({gear,distance,offset})=>{
       const action=data.room.stage==='gear'?current.session.gear(gear):current.session.move(distance,offset);
       action.catch(error);
     }});
   },error);
   resumed=current;setOnline(code,token);await current.session.open();refreshCode();
 }
 async function resume(key,code,token){
   try{RaceJournal.readJournal(key)}catch(_){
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
 async function syncJournal(){
   const current=local?.store.local?local:resumed?.store.local?resumed:null;
   if(!current)throw Error('Nessun registro locale');
   if(!await OnlineStore.recoveryAvailable())throw Error('Servizio di ripresa online da aggiornare');
   const before=JSON.stringify(RaceJournal.readJournal(current.key));
   const remote=await RaceJournal.upload(current.key,current.token,await OnlineStore.open());
   if(before!==JSON.stringify(RaceJournal.readJournal(current.key)))throw Error('Gara cambiata durante la sincronizzazione, riprova');
   RaceJournal.remove(current.key);
   const wasLocal=current===local;
   current.session.close();current.store=remote;current.view=null;current.failure=null;
   if(wasLocal){
     current.session=new OnlineSession.Session(remote,current.key,LegoOnlineView.tracks,data=>{
       current.view=data;for(const fn of [...current.waiters])fn();
     },e=>{current.failure=e;for(const fn of [...current.waiters])fn()});
     await current.session.open();
   }else await openRemote(remote,current.key,current.code,current.token);
   refreshCode();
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
 async function audit(){
   const session=local?.session||resumed?.session||window.OnlineUI?.session?.();
   if(!session)throw Error('Nessuna gara aperta');
   const room=await session.store.read(session.id),grid=OnlineEngine.start(room,session.tracks),lines=[];
   OnlineEngine.begin(grid);
   let canReconstruct=true;
   function observed(saved){
     for(const move of saved.moves){
       const pilot=(move.id<room.players.length?'P':'IA ')+(move.id+1);
       lines.push(pilot+' · marcia '+move.gear+' · '+move.distance+' lung. · '+move.offset+' rad'+(move.impact?' · '+move.impact:''));
     }
     if(!saved.partial)for(const car of saved.cars)
       lines.push('Stato P'+(car.id+1)+' · '+JSON.stringify(car));
   }
   for(let turn=1;turn<=room.turn;turn++){
     const {gears,moves}=await session.inputs(room,turn);
     lines.push('Turno '+turn+' · marce '+gears.map((g,i)=>'P'+(i+1)+' '+(g??'—')).join(', '));
     moves.forEach((m,i)=>{if(m)lines.push('P'+(i+1)+' · '+m.distance+' lung. · '+m.offset+' rad')});
     const saved=RaceJournal.readAudit(session.id,turn);
     if(!moves.every(Boolean)){if(saved)observed(saved);break}
     let frame;
     if(canReconstruct)try{frame=OnlineEngine.resolve(grid,gears,moves,turn)}catch(_){canReconstruct=false}
     if(saved&&!saved.partial)observed(saved);
     else if(frame){
       for(const step of frame.steps){
         const ids=step.id===null?Array.from({length:room.capacity},(_,i)=>i):[step.id];
         for(const id of ids){
           if(id<room.players.length)continue;
           const path=step.paths[id];
           if(path&&!path.waiting)lines.push('IA '+(id+1)+' · ricostruita · marcia '+grid.cars[id].gear+' · '+path.distance+' lung. · '+path.offset+' rad');
         }
       }
     }else lines.push('Traiettorie IA non disponibili per questo turno');
     if(frame&&!frame.finished)OnlineEngine.begin(grid);
     else canReconstruct=false;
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
   dialog.innerHTML='<header><strong>CODICE GARA</strong><button type="button" id="raceAccessClose">×</button></header>'+
     '<p>Il codice privato consente di riprendere il tuo posto. Non condividerlo con altri piloti.</p>'+
     '<label>Codice di ripresa<input id="racePrivateCode" readonly></label><button id="raceCopy">Copia codice</button>'+
     '<label>Codice da riprendere<input id="raceResumeCode" autocomplete="off"></label><button id="raceResume">Riprendi gara</button>'+
     '<button id="raceSync" hidden>Sincronizza online</button><button id="raceAudit">Consulta registro</button><button id="raceExport">Esporta registro</button><pre id="raceAuditLog" hidden></pre>'+
     '<ul id="raceSavedCodes"></ul><p id="raceAccessStatus" role="status"></p>';
   document.body.append(dialog);
   const q=s=>dialog.querySelector(s),status=m=>q('#raceAccessStatus').textContent=m;
   mobile.onclick=()=>button.click();
   button.onclick=()=>{
     refreshCode();
     const list=q('#raceSavedCodes');list.replaceChildren();
     for(const e of entries()){
       const li=document.createElement('li'),b=document.createElement('button');
       b.textContent=e.label||OnlineCode.format(e.code);
       b.onclick=()=>{q('#raceResumeCode').value=format(e.code,e.token)};
       li.append(b);list.append(li);
     }
     dialog.showModal();
   };
   q('#raceAccessClose').onclick=()=>dialog.close();
   q('#raceCopy').onclick=async()=>{
     try{
       const field=q('#racePrivateCode');
       try{await navigator.clipboard.writeText(field.value);status('Codice copiato')}
       catch{field.focus();field.select();status('Seleziona e copia il codice')}
     }catch(e){status(e.message)}
   };
   q('#raceResume').onclick=async()=>{
     try{
       const {code,token}=parse(q('#raceResumeCode').value);
       const key=code.length===64?code:await OnlineCode.id(code);
       await resume(key,code,token);
       remember(code,token,'Gara '+(code.length===64?'privata':OnlineCode.format(code)));
       dialog.close();
     }catch(e){status(e.message||'Ripresa non riuscita')}
   };
   q('#raceSync').onclick=async()=>{try{status('Sincronizzazione…');await syncJournal();status('Sincronizzato online')}catch(e){status(e.message)}};
   q('#raceAudit').onclick=async()=>{
     const log=q('#raceAuditLog');log.hidden=!log.hidden;if(log.hidden)return;
     try{log.textContent=await audit()}catch(e){log.textContent=e.message}
   };
   q('#raceExport').onclick=async()=>{
     try{
       const data=await audit(),url=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
       const a=document.createElement('a');a.href=url;a.download='registro-gara.txt';a.click();
       setTimeout(()=>URL.revokeObjectURL(url),1000);
     }catch(e){status(e.message)}
   };
   refreshCode();
 }
 const api={secret,remember,saved,format,parse,reset,confirm,error,init,setOnline,resume,audit,active,hasResumed:()=>!!resumed,
   leave(){resumed?.session.close();resumed=null;setOnline(null);LegoOnlineView.leave()}};
 root.RaceAccess=api;
 if(typeof module!=='undefined')module.exports=api;
 else {newDraft();init()}
})(globalThis);
