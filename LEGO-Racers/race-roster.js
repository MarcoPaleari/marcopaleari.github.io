(function(root){
 'use strict';
 const t1='t1',porsche='porsche964',gto='ferrari288gto';
 // The first four races teach the controls in the bedroom.
 function available(circuit){
   const name=typeof circuit==='string'?circuit:circuit?.name;
   if(name==='Cameretta'||name==='Perimetro')return [t1];
   if(name==='Incrocio')return [porsche,t1];
   return [gto,porsche,t1];
 }
 function discovery(circuit){const name=typeof circuit==='string'?circuit:circuit?.name;return name==='Volo'?gto:name==='Incrocio'?porsche:null}
 function gridVehicle(selected,id,singleModel,circuit){
   const choices=available(circuit),chosen=choices.includes(selected)?selected:choices[0];
   if(singleModel||id===0)return chosen;
   const roster=[chosen,...choices.filter(v=>v!==chosen)];
   return roster[id%roster.length];
 }
 const api={available,discovery,gridVehicle};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RaceRoster=api;
})(globalThis);
