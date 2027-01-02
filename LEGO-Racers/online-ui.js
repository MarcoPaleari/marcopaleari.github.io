(function(){
 'use strict';
 const view=window.LegoOnlineView,button=document.querySelector('#onlineOpen');
  const dialog=document.createElement('dialog');
 dialog.id='onlineDialog';dialog.setAttribute('aria-labelledby','onlineTitle');
 dialog.innerHTML='<header><strong id="onlineTitle">GARA ONLINE</strong><button id="onlineClose" aria-label="Chiudi">×</button></header>'+
 '<section id="onlineCreate"><p>Organizza una gara e invita gli altri piloti con un codice o un link.</p>'+
 '<label>Pista<select id="onlineTrack"></select></label><label>Giri<select id="onlineLaps"></select></label>'+
 '<label>Posti totali<select id="onlineCapacity"></select></label><label>Avversari IA<select id="onlineDifficulty"><option value="normal">Normale</option><option value="easy">Facile</option></select></label>'+
 '<label>Il tuo veicolo<select id="onlineVehicle"><option value="t1">VW T1</option></select></label><button id="onlineCreateButton">Crea gara</button><label>Codice di una gara<input id="onlineCodeInput" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JK23"></label><button id="onlineCodeEnter">Apri gara</button></section>'+
 '<section id="onlineLobby" hidden><p id="onlineRaceInfo"></p><p id="onlineLobbyInfo"></p><p>Conserva il codice o il link per rientrare nella gara.</p><label>Codice di invito<input id="onlineInviteCode" readonly></label><button id="onlineCopyCode">Copia codice</button><label>Link di invito<input id="onlineLink" readonly></label><button id="onlineCopy">Copia link</button>'+
 '<label id="onlineJoinVehicle">Il tuo veicolo<select id="onlineGuestVehicle"><option value="t1">VW T1</option></select></label>'+
 '<button id="onlineJoin">ENTRA</button><button id="onlineStart">Avvia gara</button><button id="onlineLeave">Lascia la schermata</button></section>'+
 '<p id="onlineStatus" role="status" aria-live="polite"></p>';
 document.body.append(dialog);
 const $=s=>dialog.querySelector(s),status=m=>{$('#onlineStatus').textContent=m};
 view.tracks.forEach((t,i)=>$('#onlineTrack').add(new Option(t.name,i)));
 let recoveryMode,brotherMode;
 function vehicles(select,track,legacy=false){
   const brother=['Da camera a camera','Tra letto e scrivania','Il giro della sedia'].includes(track?.name);
   const choices=legacy||recoveryMode===false||brother&&!brotherMode?['t1']:RaceRoster.available(track);
   select.replaceChildren(...choices.map(v=>new Option(Vehicles[v].name,v)));
 }
 function createVehicles(){vehicles($('#onlineVehicle'),view.tracks[Number($('#onlineTrack').value)])}
 $('#onlineTrack').onchange=createVehicles;createVehicles();
 for(const n of [1,3,5,7])$('#onlineLaps').add(new Option(n+' '+(n===1?'giro':'giri'),n));
 $('#onlineLaps').value='3';
 for(let n=2;n<=6;n++)$('#onlineCapacity').add(new Option(n+' piloti',n));
 $('#onlineCapacity').value='3';
 let store,baseStore,session,id,lastRoom,inviteCode;
 let pendingChoice=null,sendingChoice=false,failedChoice=null;
 const choiceKey=(roomId,turn,slot)=>'lego-online-choice:'+roomId+':'+turn+':'+slot;
 function rememberChoice(key,choice){
   pendingChoice={key,choice};
   try{localStorage.setItem(key,JSON.stringify(choice))}catch{}
 }
 function forgetChoice(key){
   if(pendingChoice?.key===key)pendingChoice=null;
   try{localStorage.removeItem(key)}catch{}
 }
 function recoverChoice(data){
   const key=choiceKey(id,data.turn,data.slot);
   if(failedChoice!==key)failedChoice=null;
   if(pendingChoice?.key!==key)pendingChoice=null;
   if(!pendingChoice)try{
     const choice=JSON.parse(localStorage.getItem(key));
     if(choice&&Number.isInteger(choice.gear)&&Number.isFinite(choice.distance)&&Number.isFinite(choice.offset))
       pendingChoice={key,choice};
   }catch{}
   if(data.moveSubmitted&&pendingChoice)forgetChoice(key);
 }
 async function sendChoice(){
   if(sendingChoice||!pendingChoice||!lastRoom||!session)return;
   const data=latestRace,entry=pendingChoice;
   if(!data||entry.key!==choiceKey(id,data.turn,data.slot)||failedChoice===entry.key)return;
   const gearReady=data.gearSubmitted;
   const canMove=data.room.stage==='path'&&data.nextPilot===data.room.players[data.slot]&&!data.moveSubmitted;
   const canGear=data.room.stage==='gear'&&!gearReady&&data.order?.[0]===data.slot;
   if(!canGear&&!canMove)return;
   sendingChoice=true;
   try{
     if(canGear)await session.gear(entry.choice.gear);
     else{await session.move(entry.choice.distance,entry.choice.offset);forgetChoice(entry.key)}
   }catch(e){failedChoice=entry.key;error(e)}
   finally{sendingChoice=false}
   if(!failedChoice&&latestRace?.gearSubmitted&&latestRace.room.stage==='path')void sendChoice();
 }
 let latestRace=null;
 const parse=()=>{const v=/^#room=([a-zA-Z0-9-]+)$/.exec(location.hash)?.[1];return v&&(/^[a-f0-9]{64}$/.test(v)?{key:v}:{code:v})};
 function link(key){const u=new URL(location.href);u.hash='room='+(inviteCode?OnlineCode.format(inviteCode):key);return u.href}
 function show(){if(!dialog.open)dialog.showModal()}
 function error(e){status(e?.message||'Connessione non riuscita')}
 async function connect(){return baseStore||(baseStore=await OnlineStore.open())}
 async function recoveryReady(){return OnlineStore.recoveryAvailable()}
 async function capabilities(){
   recoveryMode=await recoveryReady();
   brotherMode=recoveryMode&&await OnlineStore.brotherAvailable();
   createVehicles();
 }
 async function run(fn){
   status('');try{await fn()}catch(e){error(e)}
 }
 function roomTrack(room){
   const track=view.tracks[room.track===18?4:[19,20].includes(room.track)?5:room.track];
   return [6,7].includes(room.track)?OnlineEngine.brotherTrack(track,room.brotherLayout):track;
 }
 function lobby(room,slot){
   lastRoom=room;
   vehicles($('#onlineGuestVehicle'),roomTrack(room),!room.recoveryHashes);
   $('#onlineCreate').hidden=true;$('#onlineLobby').hidden=false;
   $('#onlineLink').value=link(id);
   $('#onlineInviteCode').value=inviteCode?OnlineCode.format(inviteCode):'';
   $('#onlineInviteCode').parentElement.hidden=$('#onlineCopyCode').hidden=!inviteCode;
   $('#onlineRaceInfo').textContent=roomTrack(room)?.name+' · '+room.laps+(room.laps===1?' giro':' giri');
   $('#onlineLobbyInfo').textContent=slot<0&&room.phase!=='lobby'?'La gara è già iniziata. Puoi rientrare solo con il browser usato per partecipare.':slot<0&&room.players.length>=room.capacity?'La lobby è completa.':room.players.length+' / '+room.capacity+' piloti umani · Gli altri posti saranno occupati dall’IA.';
   if(!room.recoveryHashes)$('#onlineLobbyInfo').textContent+=' · Servizio di ripresa su altri dispositivi da aggiornare.';
   $('#onlineJoin').hidden=slot>=0||room.phase!=='lobby'||room.players.length>=room.capacity;
   $('#onlineJoinVehicle').hidden=$('#onlineJoin').hidden;
   $('#onlineStart').hidden=room.creator!==store.uid||room.phase!=='lobby';
 }
 function state(data){
   const {room,slot,grid}=data;lastRoom=room;
   latestRace=data;
   window.RaceAccess?.describe(inviteCode||id,room);
   if(room.phase==='finished')window.RaceAccess?.active();
   if(room.phase==='lobby'||slot<0){lobby(room,slot);return}
   if(grid){
     recoverChoice(data);
     view.show({...data,confirm:({gear,distance,offset})=>run(async()=>{
       if(room.stage==='gear'&&data.order?.[0]===slot&&!data.gearSubmitted){
         const key=choiceKey(id,data.turn,slot);
         rememberChoice(key,{gear,distance,offset});failedChoice=null;await sendChoice();
       }
       else if(room.stage==='gear')await session.gear(gear);
       else if(pendingChoice?.key===choiceKey(id,data.turn,slot)){
         failedChoice=null;await sendChoice();
       }else await session.move(distance,offset);
     })});
     void sendChoice();
     if(dialog.open)dialog.close();
     button.title='Gara online · Invito';
   }
 }
 async function attach(key,code,adapter){
   store=adapter||await connect();await capabilities();session?.close();id=key;inviteCode=code;
   const accessCode=code||key,token=window.RaceAccess?.saved(accessCode);
   if(token)window.RaceAccess.setOnline(accessCode,token);
   else if(!adapter)window.RaceAccess?.setOnline(accessCode,null);
   history.replaceState(null,'',link(key));
   session=new OnlineSession.Session(store,key,view.tracks,state,e=>{error(e);const tip=document.querySelector('#tip');if(tip)tip.textContent='Errore gara: '+(e.message||'connessione interrotta')+' · Nuovo tentativo automatico'});
   await session.open();
 }
 function leave(){
   session?.close();session=null;id=null;lastRoom=null;inviteCode=null;
   store=null;pendingChoice=null;latestRace=null;failedChoice=null;window.RaceAccess?.setOnline(null);
   const u=new URL(location.href);u.hash='';history.replaceState(null,'',u.href);
   if(dialog.open)dialog.close();
   $('#onlineCreate').hidden=false;$('#onlineLobby').hidden=true;status('');
   view.leave();button.title='Gara online';
 }
 window.OnlineUI={leave,session:()=>session,async resume(key,code,token){
   const base=await connect(),adapter=await base.resume(key,token);
   window.RaceAccess?.setOnline(code,token);
   try{
     await attach(key,code.length===64?null:code,adapter);
     history.replaceState(null,'',location.pathname+location.search);
   }
   catch(e){window.RaceAccess?.setOnline(null);throw e}
 }};
 button.onclick=()=>run(async()=>{
   show();status('Connessione…');await connect();status('');
   await capabilities();
   if(!recoveryMode)status('Servizio di ripresa su altri dispositivi da aggiornare · Multiplayer VW T1');
   if(id&&lastRoom){lobby(lastRoom,lastRoom.players.indexOf(store.uid))}
   else if(id&&session){await session.sync()}
   else{$('#onlineCreate').hidden=false;$('#onlineLobby').hidden=true}
   show();
 });
 $('#onlineClose').onclick=()=>dialog.close();
 document.querySelector('#onlinePicker')?.addEventListener('click',()=>{
   document.querySelector('#trackPicker').close();button.click();
 });
 $('#onlineCreateButton').onclick=()=>run(async()=>{
   const recovery=await recoveryReady();await connect();
   const brother=recovery&&await OnlineStore.brotherAvailable();
   if([6,7].includes(Number($('#onlineTrack').value))&&!brother&&$('#onlineVehicle').value!=='t1')throw Error('Servizio da aggiornare · Per ora scegli VW T1');
   if(!recovery&&$('#onlineVehicle').value!=='t1')throw Error('Servizio da aggiornare · Per ora scegli VW T1');
   const config={track:Number($('#onlineTrack').value),laps:Number($('#onlineLaps').value),
     capacity:Number($('#onlineCapacity').value),difficulty:$('#onlineDifficulty').value};
   if(recovery&&!brother&&[6,7].includes(config.track))config.singleModel=true;
   for(let i=0;i<5;i++){
     const code=OnlineCode.generate(),key=await OnlineCode.id(code);
     const token=recovery?RaceAccess.secret():undefined;
     try{
       const base=await connect();
       try{await base.create(config,$('#onlineVehicle').value,key,token)}
       catch(e){
         if(config.track!==4||e.code!=='permission-denied')throw e;
         await base.create({...config,legacyDoor:true},$('#onlineVehicle').value,key,token);
       }
       if(token)RaceAccess.remember(code,token,'Gara '+OnlineCode.format(code));
       RaceAccess.setOnline(code,token);
       await attach(key,code,base);return
     }
     catch(e){if(e.code!=='code-collision')throw e}
   }
   throw Error('Impossibile creare un codice, riprova');
 });
 $('#onlineCodeEnter').onclick=()=>run(async()=>{
   const code=OnlineCode.normalize($('#onlineCodeInput').value);
   await attach(await OnlineCode.id(code),code);
 });
 $('#onlineCopyCode').onclick=()=>run(async()=>{
   const value=OnlineCode.format(inviteCode);
   try{await navigator.clipboard.writeText(value);status('Codice copiato')}
   catch{$('#onlineInviteCode').focus();$('#onlineInviteCode').select();status('Seleziona e copia il codice')}
 });
 $('#onlineJoin').onclick=()=>run(async()=>{
   if(!lastRoom?.recoveryHashes&&$('#onlineGuestVehicle').value!=='t1')throw Error('Servizio da aggiornare · Per ora scegli VW T1');
   const token=lastRoom?.recoveryHashes?RaceAccess.secret():undefined;
   await store.join(id,$('#onlineGuestVehicle').value,token);
   const code=inviteCode||id;
   if(token)RaceAccess.remember(code,token,'Gara '+(inviteCode?OnlineCode.format(code):'privata'));
   RaceAccess.setOnline(code,token);await session.sync();
 });
 $('#onlineStart').onclick=()=>run(async()=>{await store.start(id);await session.sync()});
 $('#onlineCopy').onclick=()=>run(async()=>{
   try{await navigator.clipboard.writeText(link(id));status('Link copiato')}
   catch{$('#onlineLink').focus();$('#onlineLink').select();status('Seleziona e copia il link')}
 });
 $('#onlineLeave').onclick=leave;
 const key=parse();
 if(key){show();$('#onlineCreate').hidden=true;$('#onlineLobby').hidden=true;status('Connessione…');run(async()=>{const code=key.code&&OnlineCode.normalize(key.code);await attach(key.key||await OnlineCode.id(code),code);status('')})}
})();
