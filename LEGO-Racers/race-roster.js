(function(root){
 'use strict';
 const t1='t1',porsche='porsche964',gto='ferrari288gto',mustang='mustang';
 // The GTO debuts in the second corridor race.
 function available(circuit){
   const name=typeof circuit==='string'?circuit:circuit?.name;
   if(name==='Da camera a camera'||name==='Tra letto e scrivania'||name==='Il giro della sedia')return [mustang,gto,porsche,t1];
   if(name==='Incrocio'||name==='Volo'||name==='Fuori dalla porta')return [porsche,t1];
   if(name==='A tutto gas')return [gto,porsche,t1];
   return [t1];
 }
 function discovery(circuit){const name=typeof circuit==='string'?circuit:circuit?.name;return name==='Da camera a camera'||name==='Tra letto e scrivania'||name==='Il giro della sedia'?mustang:name==='A tutto gas'?gto:name==='Incrocio'?porsche:null}
 function gridVehicle(selected,id,singleModel,circuit){
   const choices=available(circuit),chosen=choices.includes(selected)?selected:choices[0];
   if(singleModel||id===0)return chosen;
   const roster=[chosen,...choices.filter(v=>v!==chosen)];
   return roster[id%roster.length];
 }
 const api={available,discovery,gridVehicle};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RaceRoster=api;
})(globalThis);
