(function(root){
 'use strict';
 let connection;
 const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 async function connect(){
   if(!connection)connection=(async()=>{
     const base='https://www.gstatic.com/firebasejs/11.10.0/';
     const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
     const instance=app.initializeApp(root.LegoFirebaseConfig,'lego-online');
     const a=auth.getAuth(instance);await a.authStateReady();
     const user=a.currentUser||(await auth.signInAnonymously(a)).user;
     return {sdk:db,db:db.getFirestore(instance),uid:user.uid};
   })().catch(e=>{connection=undefined;throw e});
   return connection;
 }
 function createAdapter({sdk,db,uid}){
   const roomRef=id=>sdk.doc(db,'onlineRaces',id);
   const actions=(id,turn,kind)=>sdk.collection(db,'onlineRaces',id,'turns',String(turn),kind);
   const actionRef=(id,turn,kind)=>sdk.doc(actions(id,turn,kind),uid);
   async function create(config,vehicle,key=randomId()){
     const ref=roomRef(key);
     await sdk.runTransaction(db,async tx=>{
       const old=await tx.get(ref);
       if(old.exists()){const e=Error('Codice già utilizzato');e.code='code-collision';throw e}
       tx.set(ref,{version:1,track:config.track===5?20:config.track,laps:config.laps,capacity:config.capacity,
         difficulty:config.difficulty,creator:uid,players:[uid],vehicles:[vehicle],phase:'lobby',turn:1,stage:'gear',order:[]});
     });
     return key;
   }
   async function read(id){
     const snap=await sdk.getDocFromServer(roomRef(id));
     if(!snap.exists())throw Error('Gara non trovata');
     return snap.data();
   }
   async function join(id,vehicle){
     await sdk.runTransaction(db,async tx=>{
       const ref=roomRef(id),snap=await tx.get(ref);
       if(!snap.exists())throw Error('Gara non trovata');
       const r=snap.data();
       if(r.players.includes(uid))return;
       if(r.phase!=='lobby'||r.players.length>=r.capacity)throw Error('Lobby chiusa o completa');
       tx.update(ref,{players:[...r.players,uid],vehicles:[...r.vehicles,vehicle]});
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
   return {uid,create,read,join,start,submit,load,advance,watch};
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
 const api={open,createAdapter};
 root.OnlineStore=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
