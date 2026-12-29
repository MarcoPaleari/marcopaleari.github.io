(function(root){
 'use strict';
 const E=typeof module==='undefined'?OnlineEngine:require('./online-engine');
 class Session{
   constructor(store,id,tracks,onState,onError=()=>{}){
     Object.assign(this,{store,id,tracks,onState,onError,turn:1,grid:null,closed:false,busy:false,dirty:false,watchTurn:null});
   }
   async open(){
     this.watchRoom();
     await this.sync();
   }
   watchRoom(turn){
     if(this.unwatch)this.unwatch();
     this.watchTurn=turn;
     this.unwatch=this.store.watch(this.id,turn,()=>{this.sync().catch(this.onError)},e=>this.onError(e));
   }
   close(){this.closed=true;this.unwatch?.()}
   async inputs(room,turn){
     const [g,m]=await Promise.all([this.store.load(this.id,turn,'gears'),this.store.load(this.id,turn,'moves')]);
     return {gears:room.players.map(uid=>g[uid]?.gear),moves:room.players.map(uid=>m[uid]&&{distance:m[uid].distance,offset:m[uid].offset})};
   }
   async sync(){
     if(this.closed)return;
     this.dirty=true;
     if(this.busy)return;
     this.busy=true;
     try{
       while(this.dirty&&!this.closed){
         this.dirty=false;
         const room=await this.store.read(this.id);
         if(this.closed)return;
         const slot=room.players.indexOf(this.store.uid);this.slot=slot;
         if(room.phase==='lobby'||slot<0){
           this.onState({room,slot});continue;
         }
         if(!this.grid){
           this.grid=E.start({...room,vehicles:room.vehicles},this.tracks);
           this.order=E.begin(this.grid);
         }
         while(this.turn<room.turn){
           const {gears,moves}=await this.inputs(room,this.turn);
           const frame=E.resolve(this.grid,gears,moves,this.turn);
           this.turn++;
           this.lastFinished=frame.finished;
           this.order=frame.finished?[]:E.begin(this.grid);
         }
         if(this.turn>room.turn){
           await this.store.advance(this.id,room,{stage:'gear',order:[],turn:this.turn,phase:this.lastFinished?'finished':'race'});
           this.dirty=true;continue;
         }
         if(room.phase==='finished'){
           this.onState({room,slot,grid:this.grid,turn:this.turn,order:this.order});continue;
         }
         if(this.watchTurn!==room.turn)this.watchRoom(room.turn);
         const {gears,moves}=await this.inputs(room,room.turn);
         if(room.stage==='gear'&&gears.every(Number.isInteger)){
           const order=this.order.filter(id=>id<room.players.length).map(id=>room.players[id]);
           await this.store.advance(this.id,room,{stage:'path',order});
           this.dirty=true;continue;
         }
         if(room.stage==='path'&&moves.every(Boolean)){
           const frame=E.resolve(this.grid,gears,moves,room.turn);
           this.turn++;
           this.lastFinished=frame.finished;
           this.order=frame.finished?[]:E.begin(this.grid);
           this.onState({room,slot,grid:this.grid,turn:this.turn,order:this.order,frame});
           await this.store.advance(this.id,room,{stage:'gear',order:[],turn:room.turn+1,phase:frame.finished?'finished':'race'});
           this.dirty=true;continue;
         }
         let preview;
         if(room.stage==='path'){
           const signature=JSON.stringify([room.turn,gears,moves]);
           if(this.previewKey!==signature){
             this.preview=E.prefix(this.grid,gears,moves,room.turn);this.previewKey=signature;
           }
           preview=this.preview;
         }
         this.onState({room,slot,grid:preview?.grid||this.grid,turn:this.turn,order:this.order,preview,
           gearSubmitted:Number.isInteger(gears[slot]),ownGear:gears[slot],moveSubmitted:Boolean(moves[slot]),
           nextPilot:room.order.find(uid=>!moves[room.players.indexOf(uid)])});
       }
     }finally{this.busy=false}
   }
   async gear(gear){
     if(!this.grid||!E.gearValid(this.grid.cars[this.store.uid?this.lastSlot():0],gear))throw Error('Marcia non valida');
     await this.store.submit(this.id,this.turn,'gears',{gear});await this.sync();
   }
   lastSlot(){return this.slot??0}
   async move(distance,offset){
     await this.store.submit(this.id,this.turn,'moves',{distance,offset});await this.sync();
   }
 }
 const api={Session};
 root.OnlineSession=api;
 if(typeof module!=='undefined')module.exports=api;
})(globalThis);
