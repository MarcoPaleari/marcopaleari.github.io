(function(){
 'use strict';
 const view=window.LegoOnlineView,button=document.querySelector('#onlineOpen');
  const dialog=document.createElement('dialog');
 dialog.id='onlineDialog';dialog.setAttribute('aria-labelledby','onlineTitle');
 dialog.innerHTML='<header><strong id="onlineTitle">GARA ONLINE</strong><button id="onlineClose" aria-label="Chiudi">×</button></header>'+
 '<section id="onlineCreate"><p>Organizza una gara e invita gli altri piloti con un link privato.</p>'+
 '<label>Pista<select id="onlineTrack"></select></label><label>Giri<select id="onlineLaps"></select></label>'+
 '<label>Posti totali<select id="onlineCapacity"></select></label><label>Avversari IA<select id="onlineDifficulty"><option value="normal">Normale</option><option value="easy">Facile</option></select></label>'+
 '<label>Il tuo veicolo<select id="onlineVehicle"><option value="monoposto">Monoposto</option><option value="t1">T1</option></select></label><button id="onlineCreateButton">Crea gara</button></section>'+
 '<section id="onlineLobby" hidden><p id="onlineRaceInfo"></p><p id="onlineLobbyInfo"></p><p>Conserva il link per rientrare nella gara.</p><label>Link di invito<input id="onlineLink" readonly></label><button id="onlineCopy">Copia link</button>'+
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
 let store,session,id,lastRoom;
 const parse=()=>/^#room=([a-f0-9]{64})$/.exec(location.hash)?.[1];
 function link(key){const u=new URL(location.href);u.hash='room='+key;return u.href}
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
   $('#onlineRaceInfo').textContent=view.tracks[room.track]?.name+' · '+room.laps+(room.laps===1?' giro':' giri');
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
 async function attach(key){
   await connect();session?.close();id=key;
   history.replaceState(null,'',link(key));
   session=new OnlineSession.Session(store,key,view.tracks,state,error);
   await session.open();
 }
 function leave(){
   session?.close();session=null;id=null;lastRoom=null;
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
   const key=await store.create({track:Number($('#onlineTrack').value),laps:Number($('#onlineLaps').value),
     capacity:Number($('#onlineCapacity').value),difficulty:$('#onlineDifficulty').value},$('#onlineVehicle').value);
   await attach(key);
 });
 $('#onlineJoin').onclick=()=>run(async()=>{await store.join(id,$('#onlineGuestVehicle').value);await session.sync()});
 $('#onlineStart').onclick=()=>run(async()=>{await store.start(id);await session.sync()});
 $('#onlineCopy').onclick=()=>run(async()=>{
   try{await navigator.clipboard.writeText(link(id));status('Link copiato')}
   catch{$('#onlineLink').focus();$('#onlineLink').select();status('Seleziona e copia il link')}
 });
 $('#onlineLeave').onclick=leave;
 const key=parse();
 if(key){show();$('#onlineCreate').hidden=true;$('#onlineLobby').hidden=true;status('Connessione…');run(async()=>{await attach(key);status('')})}
})();
