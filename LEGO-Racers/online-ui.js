(function(){
 'use strict';
 const view=window.LegoOnlineView,button=document.querySelector('#onlineOpen');
  const dialog=document.createElement('dialog');
 dialog.id='onlineDialog';dialog.setAttribute('aria-labelledby','onlineTitle');
 dialog.innerHTML='<header><strong id="onlineTitle">GARA ONLINE</strong><button id="onlineClose" aria-label="Chiudi">×</button></header>'+
 '<section id="onlineCreate"><p>Organizza una gara e invita gli altri piloti con un codice o un link privato.</p><p>La Porsche 911 è disponibile nelle gare locali.</p>'+
 '<label>Pista<select id="onlineTrack"></select></label><label>Giri<select id="onlineLaps"></select></label>'+
 '<label>Posti totali<select id="onlineCapacity"></select></label><label>Avversari IA<select id="onlineDifficulty"><option value="normal">Normale</option><option value="easy">Facile</option></select></label>'+
 '<label>Il tuo veicolo<select id="onlineVehicle"><option value="monoposto">Monoposto</option><option value="t1">T1</option></select></label><button id="onlineCreateButton">Crea gara</button><label>Codice di una gara<input id="onlineCodeInput" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JK23"></label><button id="onlineCodeEnter">Apri gara</button></section>'+
 '<section id="onlineLobby" hidden><p id="onlineRaceInfo"></p><p id="onlineLobbyInfo"></p><p>Conserva il codice o il link per rientrare nella gara.</p><label>Codice di invito<input id="onlineInviteCode" readonly></label><button id="onlineCopyCode">Copia codice</button><label>Link di invito<input id="onlineLink" readonly></label><button id="onlineCopy">Copia link</button>'+
 '<label id="onlineJoinVehicle">Il tuo veicolo<select id="onlineGuestVehicle"><option value="monoposto">Monoposto</option><option value="t1">T1</option></select></label>'+
 '<button id="onlineJoin">ENTRA</button><button id="onlineStart">Avvia gara</button><button id="onlineLeave">Lascia la schermata</button></section>'+
 '<p id="onlineStatus" role="status" aria-live="polite"></p>';
 document.body.append(dialog);
 const $=s=>dialog.querySelector(s),status=m=>{$('#onlineStatus').textContent=m};
 view.tracks.forEach((t,i)=>$('#onlineTrack').add(new Option(t.name,i)));
 for(const n of [1,3,5,7])$('#onlineLaps').add(new Option(n+' '+(n===1?'giro':'giri'),n));
 $('#onlineLaps').value='3';
 for(let n=2;n<=6;n++)$('#onlineCapacity').add(new Option(n+' piloti',n));
 $('#onlineCapacity').value='3';
 let store,session,id,lastRoom,inviteCode;
 const parse=()=>{const v=/^#room=([a-zA-Z0-9-]+)$/.exec(location.hash)?.[1];return v&&(/^[a-f0-9]{64}$/.test(v)?{key:v}:{code:v})};
 function link(key){const u=new URL(location.href);u.hash='room='+(inviteCode?OnlineCode.format(inviteCode):key);return u.href}
 function show(){if(!dialog.open)dialog.showModal()}
 function error(e){status(e?.message||'Connessione non riuscita')}
 async function connect(){return store||(store=await OnlineStore.open())}
 async function run(fn){
   status('');try{await fn()}catch(e){error(e)}
 }
 function lobby(room,slot){
   lastRoom=room;
   $('#onlineCreate').hidden=true;$('#onlineLobby').hidden=false;
   $('#onlineLink').value=link(id);
   $('#onlineInviteCode').value=inviteCode?OnlineCode.format(inviteCode):'';
   $('#onlineInviteCode').parentElement.hidden=$('#onlineCopyCode').hidden=!inviteCode;
   $('#onlineRaceInfo').textContent=view.tracks[room.track===20&&view.tracks[5]?.layoutId==='corridoio-2'?5:room.track]?.name+' · '+room.laps+(room.laps===1?' giro':' giri');
   $('#onlineLobbyInfo').textContent=slot<0&&room.phase!=='lobby'?'La gara è già iniziata. Puoi rientrare solo con il browser usato per partecipare.':slot<0&&room.players.length>=room.capacity?'La lobby è completa.':room.players.length+' / '+room.capacity+' piloti umani · Gli altri posti saranno occupati dall’IA.';
   $('#onlineJoin').hidden=slot>=0||room.phase!=='lobby'||room.players.length>=room.capacity;
   $('#onlineJoinVehicle').hidden=$('#onlineJoin').hidden;
   $('#onlineStart').hidden=room.creator!==store.uid||room.phase!=='lobby';
 }
 function state(data){
   const {room,slot,grid}=data;lastRoom=room;
   if(room.phase==='lobby'||slot<0){lobby(room,slot);return}
   if(grid){
     view.show({...data,confirm:({gear,distance,offset})=>run(async()=>{
       if(room.stage==='gear')await session.gear(gear);
       else await session.move(distance,offset);
     })});
     if(dialog.open)dialog.close();
     button.title='Gara online · Invito';
   }
 }
 async function attach(key,code){
   await connect();session?.close();id=key;inviteCode=code;
   history.replaceState(null,'',link(key));
   session=new OnlineSession.Session(store,key,view.tracks,state,e=>{error(e);const tip=document.querySelector('#tip');if(tip)tip.textContent='Errore gara: '+(e.message||'connessione interrotta')+' · Nuovo tentativo automatico'});
   await session.open();
 }
 function leave(){
   session?.close();session=null;id=null;lastRoom=null;inviteCode=null;
   const u=new URL(location.href);u.hash='';history.replaceState(null,'',u.href);
   if(dialog.open)dialog.close();
   $('#onlineCreate').hidden=false;$('#onlineLobby').hidden=true;status('');
   view.leave();button.title='Gara online';
 }
 window.OnlineUI={leave};
 button.onclick=()=>run(async()=>{
   show();status('Connessione…');await connect();status('');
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
   await connect();
   const config={track:Number($('#onlineTrack').value),laps:Number($('#onlineLaps').value),
     capacity:Number($('#onlineCapacity').value),difficulty:$('#onlineDifficulty').value};
   for(let i=0;i<5;i++){
     const code=OnlineCode.generate(),key=await OnlineCode.id(code);
     try{await store.create(config,$('#onlineVehicle').value,key);await attach(key,code);return}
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
 $('#onlineJoin').onclick=()=>run(async()=>{await store.join(id,$('#onlineGuestVehicle').value);await session.sync()});
 $('#onlineStart').onclick=()=>run(async()=>{await store.start(id);await session.sync()});
 $('#onlineCopy').onclick=()=>run(async()=>{
   try{await navigator.clipboard.writeText(link(id));status('Link copiato')}
   catch{$('#onlineLink').focus();$('#onlineLink').select();status('Seleziona e copia il link')}
 });
 $('#onlineLeave').onclick=leave;
 const key=parse();
 if(key){show();$('#onlineCreate').hidden=true;$('#onlineLobby').hidden=true;status('Connessione…');run(async()=>{const code=key.code&&OnlineCode.normalize(key.code);await attach(key.key||await OnlineCode.id(code),code);status('')})}
})();
