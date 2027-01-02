(function(root){
 'use strict';
 const E=typeof module==='undefined'?OnlineEngine:require('./online-engine');
 class Session{
   constructor(store,id,tracks,onState,onError=()=>{}){
     Object.assign(this,{store,id,tracks,onState,onError,turn:1,grid:null,closed:false,busy:false,dirty:false,watchTurn:null,retryDelay:1000});
   }
   async open(){this.watchRoom();try{await this.sync()}catch(e){this.failed(e);throw e}}
   watchRoom(turn){
     this.unwatch?.();this.watchTurn=turn;
     this.unwatch=this.store.watch(this.id,turn,()=>{this.sync().catch(e=>this.failed(e))},e=>{this.watchBroken=true;this.failed(e)});
   }
   failed(e){
     if(this.closed)return;
     this.onError(e);
     if(!this.timer)this.timer=setTimeout(()=>{
       this.timer=null;
       if(this.watchBroken){this.watchBroken=false;this.watchRoom(this.watchTurn)}
       this.sync().catch(err=>this.failed(err));
     },this.retryDelay);
     this.retryDelay=Math.min(30000,this.retryDelay*2);
   }
   close(){this.closed=true;this.unwatch?.();clearTimeout(this.timer)}
   async inputs(room,turn){
     const [g,m]=await Promise.all([this.store.load(this.id,turn,'gears'),this.store.load(this.id,turn,'moves')]);
     return {gears:room.players.map(uid=>g[uid]?.gear),moves:room.players.map(uid=>m[uid]&&{distance:m[uid].distance,offset:m[uid].offset})};
   }
   movement(turn,frame){
     const count=this.movementTurn===turn?this.movementCount:0;
     this.movementTurn=turn;this.movementCount=frame.steps.length;
     if(count>=frame.steps.length)return;
     const before=E.copyGrid(this.grid);
     before.order=frame.grid.order;before.cursor=0;
     for(const step of frame.steps.slice(0,count)){
       if(frame.photo)break;
       // Prefix and resolved frames use the same order and settlement rules.
       const G=typeof module==='undefined'?Grid:require('./grid');
       G.settle(before,step.paths,turn);
     }
     return {before,frame:{...frame,steps:frame.steps.slice(count)},turn,startCursor:count};
   }
   async sync(){
     if(this.closed)return;
     this.dirty=true;
     if(this.busy)return;
     this.busy=true;
     try{
       while(this.dirty&&!this.closed){
         this.dirty=false;
         this.syncPhase='lettura stanza';
         const room=await this.store.read(this.id);
         if(this.closed)return;
         const slot=room.players.indexOf(this.store.uid);this.slot=slot;
         if(room.phase==='lobby'||slot<0){this.onState({room,slot});continue}
         if(!this.grid){
           this.grid=E.start({...room,vehicles:room.vehicles},this.tracks);
           this.order=E.begin(this.grid);
         }
         const animations=[];
         while(this.turn<room.turn){
           this.syncPhase='ricostruzione turno '+this.turn;
           const {gears,moves}=await this.inputs(room,this.turn);
           const copy=E.copyGrid(this.grid);
           const frame=E.resolve(copy,gears,moves,this.turn);
           if(this.observedTurn===this.turn&&root.RaceJournal&&typeof localStorage!=='undefined'){
             try{root.RaceJournal.recordAudit(this.id,this.turn,frame,true)}
             catch(e){this.onError(Error('Registro locale non salvato · '+e.message))}
           }
           if(this.observedTurn===this.turn&&room.turn===this.turn+1){
             const animation=this.movement(this.turn,frame);if(animation)animations.push(animation);
           }
           // Commit the reconstructed state only once preparation succeeds.
           const order=frame.finished?[]:E.begin(copy);
           this.grid=copy;this.turn++;this.order=order;
           // Let input, rendering and cancellation run between replayed turns.
           if(this.turn<room.turn){
             await new Promise(resolve=>setTimeout(resolve,0));
             if(this.closed)return;
           }
         }
         if(room.phase==='finished'){
           this.onState({room,slot,grid:this.grid,turn:this.turn,order:this.order,animations});continue;
         }
         if(this.watchTurn!==room.turn)this.watchRoom(room.turn);
         this.syncPhase='lettura comandi turno '+room.turn;
         const {gears,moves}=await this.inputs(room,room.turn);
         if(room.stage==='gear'&&gears.every(Number.isInteger)){
           const order=this.order.filter(id=>id<room.players.length).map(id=>room.players[id]);
           this.syncPhase='conferma ordine turno '+room.turn;
           await this.store.advance(this.id,room,{stage:'path',order});
           this.dirty=true;continue;
         }
         if(room.stage==='path'&&moves.every(Boolean)){
           const copy=E.copyGrid(this.grid);
           this.syncPhase='risoluzione turno '+room.turn;
           const frame=E.resolve(copy,gears,moves,room.turn);
           await this.store.advance(this.id,room,{stage:'gear',order:[],turn:room.turn+1,phase:frame.finished?'finished':'race'});
           this.dirty=true;continue;
         }
         let preview;
         if(room.stage==='path'){
           const signature=JSON.stringify([room.turn,gears,moves]);
           this.syncPhase='anteprima turno '+room.turn;
           if(this.previewKey!==signature){
             this.preview=E.prefix(this.grid,gears,moves,room.turn);this.previewKey=signature;
           }
           preview=this.preview;
           if(this.observedTurn===this.turn&&preview.steps.length&&root.RaceJournal&&typeof localStorage!=='undefined'){
             try{root.RaceJournal.recordAudit(this.id,this.turn,preview,true,true)}
             catch(e){this.onError(Error('Registro locale non salvato · '+e.message))}
           }
           const animation=this.movement(this.turn,preview);if(animation)animations.push(animation);
         }
         const nextPilot=room.order.find(uid=>!moves[room.players.indexOf(uid)]);
         const waiting=room.stage==='gear'?room.players.filter((_,i)=>!Number.isInteger(gears[i])):room.order.filter(uid=>!moves[room.players.indexOf(uid)]);
         this.observedTurn=this.turn;
         this.syncPhase='aggiornamento vista turno '+room.turn;
         this.onState({room,slot,grid:preview?.grid||this.grid,turn:this.turn,order:this.order,preview,
           animations,gearSubmitted:Number.isInteger(gears[slot]),ownGear:gears[slot],moveSubmitted:Boolean(moves[slot]),nextPilot,waiting});
       }
       this.retryDelay=1000;if(!this.watchBroken){clearTimeout(this.timer);this.timer=null}
     }catch(e){
       const detail=String(e?.message||e||'errore sconosciuto').replace(/[a-zA-Z0-9_-]{20,}/g,'[omesso]').slice(0,160);
       throw Error((this.syncPhase||'sincronizzazione')+' · '+detail,{cause:e});
     }finally{this.busy=false}
   }
   async gear(gear){
     if(!this.grid||!E.gearValid(this.grid.cars[this.slot],gear))throw Error('Marcia non valida');
     await this.store.submit(this.id,this.turn,'gears',{gear});
     try{await this.sync()}catch(e){this.failed(e);throw e}
   }
   async move(distance,offset){
     await this.store.submit(this.id,this.turn,'moves',{distance,offset});
     try{await this.sync()}catch(e){this.failed(e);throw e}
   }
 }
 const api={Session};
 root.OnlineSession=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
