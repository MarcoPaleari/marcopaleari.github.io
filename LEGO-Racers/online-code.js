(function(root){
 'use strict';
 const alphabet='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
 function normalize(value){
   const code=String(value).toUpperCase().replace(/[\s-]/g,'');
   if(code.length!==12||[...code].some(c=>!alphabet.includes(c)))throw Error('Inserisci un codice di 12 caratteri valido');
   return code;
 }
 function generate(){
   let code='';
   while(code.length<12)for(const n of crypto.getRandomValues(new Uint8Array(16))){
     if(n<256-256%alphabet.length)code+=alphabet[n%alphabet.length];
     if(code.length===12)break;
   }
   return code;
 }
 async function id(value){
   const code=normalize(value);
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lego-races-code-v1:'+code));
   return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 }
 const format=value=>normalize(value).replace(/(.{4})(?=.)/g,'$1-');
 const api={normalize,generate,id,format};root.OnlineCode=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
