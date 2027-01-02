(function(root){
 'use strict';
 const maxBytes=700000, maxDecoded=4*1024*1024;
 const keys=new Set(('turn grid cars id lane state lap laps next finish tow draft gear target holdLane returning lastOffset lastDistance order cursor x y z a fuel tires vehicle flight speed duration settle landingZ elapsed g length samples event distance offset time hit impact finished missedCurb push pushTime stopped waiting start kind paths declarations flightStart touchdown').split(' '));
 const vehicles=new Set(['monoposto','t1','porsche964','ferrari288gto','mustang']);
 const impacts=new Set(['car','frontal','glancing']);
 function project(value,key=''){
   if(value===null||typeof value==='boolean'||Number.isFinite(value))return value;
   if(typeof value==='string')return key==='vehicle'&&vehicles.has(value)||key==='impact'&&impacts.has(value)||key==='kind'&&['photo','ai','player'].includes(value)?value:undefined;
   if(Array.isArray(value))return value.map(v=>project(v,key)).filter(v=>v!==undefined);
   if(value&&typeof value==='object'){
     const out={};
     for(const k of Object.keys(value)){
       if(!keys.has(k))continue;
       const v=project(value[k],k);
       if(v!==undefined)out[k]=v;
     }
     return out;
   }
 }
 function sanitize(record){
   if(!record||record.version!==1||!vehicles.has(record.vehicle)||!Number.isInteger(record.track)||!Number.isInteger(record.laps)||!Array.isArray(record.frames))throw Error('Replay non valido');
   if(typeof record.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(record.id)||typeof record.createdAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(record.createdAt))throw Error('Identificativo replay non valido');
   const frames=record.frames.map(f=>{
     const frame=project(f);
     // Le pose sono usate solo per disegnare l'animazione.
     if(Array.isArray(frame.samples))for(const path of frame.samples)for(const pose of path)
       for(const key of ['x','y','a','z'])if(Number.isFinite(pose[key]))pose[key]=Math.round(pose[key]*100000)/100000;
     return frame;
   });
   if(typeof record.trackName!=='string'|| !/^[\p{L}\p{N} _-]{1,80}$/u.test(record.trackName))throw Error('Nome circuito non valido');
   const clean={version:1,id:record.id,createdAt:record.createdAt,track:record.track,trackName:record.trackName,laps:record.laps,vehicle:record.vehicle,frames};
   if([6,7].includes(record.track)&&['fratello-7-v2','fratello-8-v2','fratello-7-v3','fratello-8-v3','fratello-7-v4'].includes(record.gateLayout))clean.gateLayout=record.gateLayout;
   if(record.trackName==='Volo'&&['volo-2-turns','volo-3'].includes(record.gateLayout))clean.gateLayout=record.gateLayout;
   if(record.trackName==='Fuori dalla porta'&&['fuori-2','fuori-3','fuori-4'].includes(record.gateLayout))clean.gateLayout=record.gateLayout;
   if(record.trackName==='A tutto gas'&&['corridoio-2','corridoio-3'].includes(record.gateLayout))clean.gateLayout=record.gateLayout;
   if(typeof ReplayStore!=='undefined'&&!ReplayStore.validate(clean))throw Error('Replay non valido');
   return clean;
 }
 function encode(record){
   const data=JSON.stringify(sanitize(record));
   if(new TextEncoder().encode(data).length>maxDecoded)throw Error('Replay troppo grande per il cloud');
   return data;
 }
 function decode(data){
   if(typeof data!=='string'||new TextEncoder().encode(data).length>maxDecoded)throw Error('Replay cloud non valido');
   return sanitize(JSON.parse(data));
 }
 async function pack(record){
   const data=encode(record);
   if(typeof CompressionStream!=='undefined'){
     const stream=new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'));
     const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
     let binary='';
     for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);
     const compressed='gz:'+btoa(binary);
     if(compressed.length<data.length&&compressed.length<=maxBytes)return compressed;
   }
   if(new TextEncoder().encode(data).length>maxBytes)throw Error('Replay troppo grande per il cloud');
   return data;
 }
 async function unpack(data){
   if(typeof data!=='string'||data.length>maxBytes)throw Error('Replay cloud non valido');
   if(!data.startsWith('gz:'))return decode(data);
   if(typeof DecompressionStream==='undefined')throw Error('Compressione non supportata');
   const bytes=Uint8Array.from(atob(data.slice(3)),c=>c.charCodeAt(0));
   const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
   const chunks=[];let total=0;
   try{
     while(true){
       const {done,value}=await reader.read();if(done)break;
       total+=value.length;
       if(total>maxDecoded)throw Error('Replay cloud troppo grande');
       chunks.push(value);
     }
   }finally{await reader.cancel().catch(()=>{});}
   return decode(await new Blob(chunks).text());
 } function available(){
   const c=root.LegoFirebaseConfig;
   return !!(c&&typeof c.apiKey==='string'&&c.apiKey&&typeof c.projectId==='string'&&c.projectId&&typeof c.authDomain==='string'&&c.authDomain);
 }
 let services,signing;
 async function connect(){
   if(!available())throw Error('Firebase non configurato');
   if(!services){
     services=(async()=>{
       const base='https://www.gstatic.com/firebasejs/11.10.0/';
       const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
       const instance=app.initializeApp(root.LegoFirebaseConfig,'lego-replay');
       return {auth:auth.initializeAuth(instance,{persistence:auth.browserLocalPersistence}),signInAnonymously:auth.signInAnonymously,db:db.getFirestore(instance),sdk:db};
     })().catch(e=>{services=undefined;throw e});
   }
   return services;
 }
 async function owner(){
   const s=await connect();
   if(!signing)signing=(async()=>{
     await s.auth.authStateReady();
     return s.auth.currentUser||(await s.signInAnonymously(s.auth)).user;
   })().finally(()=>{signing=undefined});
   const user=await signing;
   return {...s,uid:user.uid};
 }
 async function privateId(id){
   if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw Error('Identificativo replay non valido');
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
   return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 }
 async function remove(id){
   const key=await privateId(id);
   const {db,sdk,uid}=await owner();
   await sdk.deleteDoc(sdk.doc(db,'users',uid,'replays',key));
 }
 async function backup(record){
   const payload=await pack(record);
   const {db,sdk,uid}=await owner();
   const id=await privateId(record.id);
   await sdk.setDoc(sdk.doc(db,'users',uid,'replays',id),{payload,updatedAt:sdk.serverTimestamp()});
 }
 async function restore(){
   const {db,sdk,uid}=await owner();
   const recent=sdk.query(sdk.collection(db,'users',uid,'replays'),sdk.orderBy('updatedAt','desc'),sdk.limit(30));
   const snapshot=await sdk.getDocs(recent);
   const results=await Promise.allSettled(snapshot.docs.map(d=>unpack(d.data().payload)));
   for(const result of results)if(result.status==='rejected')console.error('Replay cloud non valido',result.reason);
   return results.filter(result=>result.status==='fulfilled').map(result=>result.value);
 }
 async function share(record){
   if(!['https:','http:'].includes(root.location?.protocol))throw Error('Per condividere serve un indirizzo web HTTP o HTTPS');
   const payload=await pack(record);
   const {db,sdk}=await owner();
   const bytes=crypto.getRandomValues(new Uint8Array(32));
   const id=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
   await sdk.setDoc(sdk.doc(db,'sharedReplays',id),{payload,createdAt:sdk.serverTimestamp()});
   const url=new URL(root.location.href);
   url.search='';url.hash='replay='+id;
   return url.href;
 }
 function linkId(input){
   if(typeof input!=='string')throw Error('Link non valido');
   if(/^[a-f0-9]{64}$/.test(input))return input;
   let url;
   try{url=new URL(input)}catch{throw Error('Link non valido')}
   const match=/^#replay=([a-f0-9]{64})$/.exec(url.hash);
   if(!match)throw Error('Link non valido');
   return match[1];
 }
 async function importLink(input){
   const id=linkId(input);
   const {db,sdk}=await connect();
   const doc=await sdk.getDoc(sdk.doc(db,'sharedReplays',id));
   if(!doc.exists())throw Error('Replay condiviso non trovato');
   return unpack(doc.data().payload);
 }
 const api={available,backup,restore,remove,share,importLink};
 root.LegoCloud=api;
 if(typeof module!=='undefined')module.exports={...api,sanitize,encode,decode,pack,unpack,linkId};
})(globalThis);





