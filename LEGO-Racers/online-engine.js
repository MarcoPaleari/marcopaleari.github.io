(function(root){
 'use strict';
 const G=typeof module==='undefined'?Grid:require('./grid');
 const D=typeof module==='undefined'?Drive:require('./engine');
 const F=typeof module==='undefined'?Finish:require('./finish');
 const R=typeof module==='undefined'?RaceRoster:require('./race-roster');
 function brotherTrack(track,layout){
   const suffix=layout==='fratello-v4'?'v4':layout==='fratello-v3'?'v3':layout==='fratello-v2'?'v2':null;
   const wanted=suffix&&track?.layoutId?.startsWith('fratello-7-')?'fratello-7-'+suffix:
     suffix&&track?.layoutId?.startsWith('fratello-8-')?'fratello-8-'+suffix:null;
   let current=track;
   while(current?.previous&&(!wanted||current.layoutId!==wanted))current=current.previous;
   return current||track;
 }
 function start(config,tracks){
   // Online 5 predates the chicane. 20 is reserved for its revised layout.
   const door=tracks[4];
   const circuit=config.track===4?(door?.legacy||door):config.track===18?
     (config.doorLayout==='fuori-4'?door:config.doorLayout==='fuori-3'?door?.previous:
       door?.previous?.previous||door?.previous||door):config.track===5?(tracks[5]?.legacy||tracks[5]):config.track===20?(tracks[5]?.previous||tracks[5]):config.track===19?tracks[5]:config.track===0&&config.voloLayout!=='volo-3'?(tracks[0]?.previous||tracks[0]):[6,7].includes(config.track)?brotherTrack(tracks[config.track],config.brotherLayout):tracks[config.track];
   if(!circuit||!Array.isArray(config.vehicles)||config.vehicles.length<1||config.vehicles.length>config.capacity)throw Error('Gara non valida');
   // Older rooms may contain the F1 and cars from previous progression rules.
   // Existing Volo rooms may contain the GTO from the earlier progression.
   if(config.recoveryHashes&&config.vehicles.some(v=>!R.available(circuit).includes(v)
     &&!(config.track===0&&v==='ferrari288gto')))throw Error('Veicolo non disponibile per questa pista');
   const legacyBrother=[6,7].includes(config.track)&&!config.recoveryHashes&&!config.localJournal;
   const grid=G.start(circuit,config.laps,config.vehicles[0],config.capacity,!!config.singleModel||legacyBrother,!!config.solo);
   grid.aiLevel=config.difficulty;
   grid.draftEnabled=config.draft!==false;
   grid.finishHuman=!!config.finishHuman;
   config.vehicles.forEach((v,id)=>{grid.cars[id].state.vehicle=v});
   grid.humans=config.vehicles.length;
   return grid;
 }
 function begin(grid){
   const humans=Array.from({length:grid.humans},(_,i)=>i);
   G.prepare(grid,humans);
   for(const car of grid.cars)car.start={...car.state};
   return G.rank(grid).filter(c=>c.finish===null).map(c=>c.id);
 }
 function gearValid(car,g){
   return Number.isInteger(g)&&D.allowedGears(car.state).includes(g);
 }
 function setup(grid,gears){
   for(let id=0;id<grid.humans;id++){
     const car=grid.cars[id],g=gears[id];
     if(!gearValid(car,g))throw Error('Marcia non valida');
     car.gear=g;
   }
 }
 function validateMove(car,g,m){
   if(!m||!Number.isFinite(m.distance)||!Number.isFinite(m.offset))throw Error('Mossa non valida');
   const p=D.plan(car.state,g,m.distance,m.offset);
   if(Math.abs(p.distance-m.distance)>1e-6||Math.abs(p.offset-m.offset)>1e-6)throw Error('Traiettoria fuori limite');
 }
 function walk(grid,gears,moves,turn,partial){
   setup(grid,gears);
   const order=G.rank(grid).filter(c=>c.finish===null).map(c=>c.id);
   const photo=grid.cars.length>1&&F.possible(grid),steps=[];
   let paths;
   if(photo){
     const declared=[];
     for(const id of order){
       if(id<grid.humans&&!moves[id])break;
       if(id<grid.humans)validateMove(grid.cars[id],gears[id],moves[id]);
       const move=id<grid.humans?{gear:gears[id],...moves[id]}:null;
       declared[id]=F.declare(grid,grid.cars[id],move,declared);
     }
     if(partial)return {photo,declared,steps,grid};
     paths=F.resolve(grid,declared);
     steps.push({id:null,paths});
     grid.order=order;grid.cursor=0;
     G.settleAll(grid,paths,turn);
   }else{
     grid.order=order;grid.cursor=0;
     paths=[];
     for(const id of order){
       if(id<grid.humans&&!moves[id])break;
       if(id<grid.humans)validateMove(grid.cars[id],gears[id],moves[id]);
       const step=G.step(grid,moves[id],id<grid.humans?id:-1);
       steps.push({id,paths:step});
       paths.push({id,paths:step});
       G.settle(grid,step,turn);
     }
   }
   return {paths,steps,photo,grid,finished:grid.finishHuman?grid.cars[0].finish!==null:grid.cars.some(c=>c.finish!==null)};
 }
 function copyGrid(grid){return {...grid,cars:grid.cars.map(c=>({...c,state:{...c.state},start:{...c.start}}))}}
 function prefix(grid,gears,moves,turn){
   const copy=copyGrid(grid);
   return walk(copy,gears,moves,turn,true);
 }
 function resolve(grid,gears,moves,turn){
   if(!Array.from({length:grid.humans},(_,i)=>moves[i]).every(Boolean))throw Error('Mosse mancanti');
   return walk(grid,gears,moves,turn,false);
 }
 const api={start,begin,resolve,prefix,gearValid,validateMove,copyGrid,brotherTrack};
 root.OnlineEngine=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
