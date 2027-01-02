(function(root){
 'use strict';
 let connection;
 const brotherFourthCutoff=Date.parse('2027-01-02T19:39:20Z');
 const brotherHighCutoff=Date.parse('2027-01-02T13:31:50Z');
 const brotherCutoff=Date.parse('2027-01-02T09:18:44Z');
 function brotherVersion(created,track=6){if(!Number.isFinite(created))throw Error('Data del percorso non disponibile');if(track===6&&created>=brotherFourthCutoff)return 'fratello-v4';return created>=brotherHighCutoff?'fratello-v3':created>=brotherCutoff?'fratello-v2':'fratello-v1'}
 const doorCutoff=Date.parse('2027-01-02T00:29:11Z');
 const doorHighCutoff=Date.parse('2027-01-02T00:42:54Z');
 function doorVersion(created){
   if(!Number.isFinite(created))throw Error('Data del percorso non disponibile');
   return created>=doorHighCutoff?'fuori-4':created>=doorCutoff?'fuori-3':'fuori-2';
 }
 const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 async function secretHash(secret){
   if(typeof secret!=='string'||!/^[a-f0-9]{64}$/.test(secret))throw Error('Chiave di ripresa non valida');
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));
   return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 }
 async function connect(){
   if(!connection)connection=(async()=>{
     const base='https://www.gstatic.com/firebasejs/11.10.0/';
     const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
     const instance=app.initializeApp(root.LegoFirebaseConfig,'lego-online');
     const a=auth.getAuth(instance);await a.authStateReady();
     const user=a.currentUser||(await auth.signInAnonymously(a)).user;
     return {sdk:db,db:db.getFirestore(instance),uid:user.uid,user,project:root.LegoFirebaseConfig.projectId};
   })().catch(e=>{connection=undefined;throw e});
   return connection;
 }
 function createAdapter({sdk,db,uid:authUid,user,project},uid=authUid){
   const roomRef=id=>sdk.doc(db,'onlineRaces',id);
   const actions=(id,turn,kind)=>sdk.collection(db,'onlineRaces',id,'turns',String(turn),kind);
   const actionRef=(id,turn,kind)=>sdk.doc(actions(id,turn,kind),uid);
   async function create(config,vehicle,key=randomId(),secret){
     const recoveryHashes=secret?[await secretHash(secret)]:undefined;
     const ref=roomRef(key);
     await sdk.runTransaction(db,async tx=>{
       const old=await tx.get(ref);
       if(old.exists()){const e=Error('Codice già utilizzato');e.code='code-collision';throw e}
       const options=Object.fromEntries(['solo','singleModel','draft','finishHuman'].filter(k=>typeof config[k]==='boolean').map(k=>[k,config[k]]));
       tx.set(ref,{version:1,track:config.track===4&&!config.legacyDoor?18:config.track===5?19:config.track,laps:config.laps,capacity:config.capacity,
         difficulty:config.difficulty,creator:uid,players:[uid],vehicles:[vehicle],phase:'lobby',turn:1,stage:'gear',order:[],
         ...options,...(recoveryHashes?{recoveryHashes}:{})});
     });
     return key;
   }
   // Room 18 used fuori-2 before the rollout. createTime is immutable.
   const doorLayouts=new Map();
   async function doorLayout(id){
     if(doorLayouts.has(id))return doorLayouts.get(id);
     const key='lego-door-layout-v1:'+id;
     let layout;try{layout=localStorage.getItem(key)}catch{}
     if(!['fuori-2','fuori-3','fuori-4'].includes(layout)){
       const token=await user.getIdToken();
       const response=await fetch('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(project)+
         '/databases/(default)/documents/onlineRaces/'+encodeURIComponent(id),
         {headers:{Authorization:'Bearer '+token}});
       if(!response.ok)throw Error('Versione del percorso non disponibile');
       const data=await response.json(),created=Date.parse(data.createTime);
       layout=doorVersion(created);
       try{localStorage.setItem(key,layout)}catch{}
     }
     doorLayouts.set(id,layout);return layout;
   }
   const brotherLayouts=new Map();
 async function brotherLayout(id,track){
   if(brotherLayouts.has(id))return brotherLayouts.get(id);
   const key='lego-brother-layout-v1:'+id;
   let layout;try{layout=localStorage.getItem(key)}catch{}
   if(!['fratello-v1','fratello-v2','fratello-v3','fratello-v4'].includes(layout)){
     const token=await user.getIdToken();
     const response=await fetch('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(project)
       +'/databases/(default)/documents/onlineRaces/'+encodeURIComponent(id),
       {headers:{Authorization:'Bearer '+token}});
     if(!response.ok)throw Error('Versione del percorso non disponibile');
     const data=await response.json();layout=brotherVersion(Date.parse(data.createTime),track);
     try{localStorage.setItem(key,layout)}catch{}
   }
   brotherLayouts.set(id,layout);return layout;
 }
 async function read(id){
     const snap=await sdk.getDocFromServer(roomRef(id));
     if(!snap.exists())throw Error('Gara non trovata');
     const data=snap.data();
     if(data.track===18)data.doorLayout=await doorLayout(id);
     if(data.track===0)data.voloLayout=(await brotherLayout(id,0))==='fratello-v3'?'volo-3':'volo-2-turns';
     if([6,7].includes(data.track))data.brotherLayout=await brotherLayout(id,data.track);
   return data;
   }
   async function join(id,vehicle,secret){
     const hash=secret?await secretHash(secret):null;
     await sdk.runTransaction(db,async tx=>{
       const ref=roomRef(id),snap=await tx.get(ref);
       if(!snap.exists())throw Error('Gara non trovata');
       const r=snap.data();
       if(r.players.includes(uid))return;
       if(r.phase!=='lobby'||r.players.length>=r.capacity)throw Error('Lobby chiusa o completa');
       if(r.recoveryHashes&&!hash)throw Error('Chiave di ripresa mancante');
       tx.update(ref,{players:[...r.players,uid],vehicles:[...r.vehicles,vehicle],
         ...(r.recoveryHashes?{recoveryHashes:[...r.recoveryHashes,hash]}:{})});
     });
   }
   async function start(id){
     await sdk.runTransaction(db,async tx=>{
       const ref=roomRef(id),snap=await tx.get(ref),r=snap.data();
       if(r.creator!==uid||r.phase!=='lobby')throw Error('Avvio non consentito');
       tx.update(ref,{phase:'race'});
     });
   }
   async function submit(id,turn,kind,data){
     const ref=actionRef(id,turn,kind);
     await sdk.runTransaction(db,async tx=>{
       const old=await tx.get(ref);
       if(old.exists()){
         const value=old.data();
         if(Object.keys(data).every(k=>value[k]===data[k]))return;
         throw Error('Scelta già confermata');
       }
       tx.set(ref,{version:1,...data});
     });
   }
   async function load(id,turn,kind){
     const snap=await sdk.getDocsFromServer(actions(id,turn,kind));
     return Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]));
   }
   async function advance(id,expected,patch){
     await sdk.runTransaction(db,async tx=>{
       const ref=roomRef(id),r=(await tx.get(ref)).data();
       if(r.turn!==expected.turn||r.stage!==expected.stage||r.phase!=='race')return;
       tx.update(ref,patch);
     });
   }
   function watch(id,turn,callback,error){
     const unsub=[sdk.onSnapshot(roomRef(id),callback,error)];
     if(turn)for(const kind of ['gears','moves'])unsub.push(sdk.onSnapshot(actions(id,turn,kind),callback,error));
     return ()=>unsub.forEach(fn=>fn());
   }
   async function resume(id,secret){
     const hash=await secretHash(secret),r=await read(id),slot=r.recoveryHashes?.indexOf(hash)??-1;
     if(slot<0)throw Error('Chiave di ripresa non valida');
     const original=r.players[slot];
     if(original!==authUid){
       const ref=sdk.doc(db,'onlineRaces',id,'claims',authUid);
       await sdk.runTransaction(db,async tx=>{
         const old=await tx.get(ref);
         if(old.exists()){
           if(old.data().slot!==slot)throw Error('Questo dispositivo ha già un altro posto');
           return;
         }
         tx.set(ref,{slot,secret});
       });
     }
     return createAdapter({sdk,db,uid:authUid,user,project},original);
   }
   return {uid,create,read,join,start,submit,load,advance,watch,resume,newDoorLayout:()=>doorVersion(Date.now()),newBrotherLayout:track=>brotherVersion(Date.now(),track),newVoloLayout:()=>brotherVersion(Date.now(),0)==='fratello-v3'?'volo-3':'volo-2-turns'};
 }
 async function open(){
   const service=await connect(),adapter=createAdapter(service);
   try{
     const ref=service.sdk.doc(service.db,'onlineRaces',randomId());
     await service.sdk.getDocFromServer(ref);
   }catch(e){
     if(e?.code==='permission-denied')throw Error('Multiplayer non ancora attivo');
     throw e;
   }
   return adapter;
 }
 async function capabilityAvailable(name){
   const service=await connect();
   try {
     await service.sdk.getDocFromServer(service.sdk.doc(service.db,'serviceCapabilities',name));
     return true;
   } catch(e) {
     if(e?.code==='permission-denied')return false;
     throw e;
   }
 }
 const recoveryAvailable=()=>capabilityAvailable('onlineRecoveryV2');
 const brotherAvailable=()=>capabilityAvailable('brotherRoomV1');
 const api={open,createAdapter,recoveryAvailable,brotherAvailable,doorVersion,brotherVersion};
 root.OnlineStore=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
