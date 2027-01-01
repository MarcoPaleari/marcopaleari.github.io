(function(root){
 'use strict';
 const t1='t1',porsche='porsche964',gto='ferrari288gto';
 // The future living-room chapter has no playable circuit yet.
 function available(circuit){
   const name=typeof circuit==='string'?circuit:circuit?.name;
   return name==='A tutto gas'?[gto,porsche,t1]:name==='Fuori dalla porta'?[porsche,t1]:[t1];
 }
 function discovery(circuit){const name=typeof circuit==='string'?circuit:circuit?.name;return name==='A tutto gas'?gto:name==='Fuori dalla porta'?porsche:null}
 function gridVehicle(selected,id,singleModel,circuit){
   const choices=available(circuit),chosen=choices.includes(selected)?selected:choices[0];
   if(singleModel||id===0)return chosen;
   const roster=[chosen,...choices.filter(v=>v!==chosen)];
   return roster[id%roster.length];
 }
 const api={available,discovery,gridVehicle};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RaceRoster=api;
})(globalThis);
