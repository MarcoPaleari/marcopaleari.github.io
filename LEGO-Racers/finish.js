const Finish=(()=>{
 const D=typeof module==='undefined'?Drive:require('./engine');
 const R=typeof module==='undefined'?Race:require('./race');
 const G=typeof module==='undefined'?Grid:require('./grid');
 const lapOf=(grid,car)=>({lap:car.lap??1,laps:grid.laps??1});

 // Every point along a legal arc lies within its chord distance and within
 // its steering angle from the starting heading. Clip each remaining gate
 // to that sector before testing its nearest point.
 function reachable(gate,p,limits){
   const x=gate.x-p.x,y=gate.y-p.y,tx=-gate.dy,ty=gate.dx;
   const inner=gate.curb?.outer??0;
   const half=gate.width/2;
   let min=gate.turn>0?-Infinity:gate.turn<0?inner:-half;
   let max=gate.turn>0?-inner:gate.turn<0?Infinity:half;
   for(const side of [-1,1]){
     const a=p.a+side*limits.wide;
     const ux=Math.cos(a),uy=Math.sin(a);
     const intercept=side*(uy*x-ux*y);
     const slope=side*(uy*tx-ux*ty);
     if(slope>1e-12)min=Math.max(min,-intercept/slope);
     else if(slope<-1e-12)max=Math.min(max,-intercept/slope);
     else if(intercept<-1e-9)return false;
   }
   if(min>max)return false;
   const s=Math.max(min,Math.min(max,-(x*tx+y*ty)));
   return Math.hypot(x+s*tx,y+s*ty)<=limits.high+1e-9;
 }

 function possible(grid){
   return grid.cars.some(car=>{
     const {lap,laps}=lapOf(grid,car),p=car.state;
     if(car.finish!==null||lap!==laps)return false;
     const first=Math.max(1,p.gear-1),last=Math.min(D.gearCount(p),p.gear+1);
     const remaining=grid.circuit.gates.slice(car.next).reverse();
     for(let g=first;g<=last;g++){
       const limits=D.limits(p,g);
       if(remaining.every(gate=>reachable(gate,p,limits)))return true;
     }
     return false;
   });
 }

 function declare(grid,car,move,declared=[]){
   if(move){
     const plan=D.plan(car.state,move.gear,move.distance,move.offset);
     return R.resolve(plan,grid.circuit,car.next,lapOf(grid,car));
   }
   const others=declared.filter(Boolean).map(physical);
   const p=car.state,gate=grid.circuit.gates.at(-1),target=car.target;
   const first=Math.max(1,p.gear-1),last=Math.min(D.gearCount(p),p.gear+1);
   let best,bestTier=Infinity,bestCost=Infinity;
   function consider(path){
     const candidate=physical(path);
     const conflicts=others.some(other=>pair(candidate,other,0));
     const tier=Number(conflicts)*2+Number(!path.finished);
     const cost=path.finished?path.time:Math.hypot(path.end.x-target.x,path.end.y-target.y)+
       .03*(path.fuelCost+path.tireCost)+(path.hit?20:0);
     if(tier<bestTier||(tier===bestTier&&cost<bestCost)){
       best=path;bestTier=tier;bestCost=cost;
     }
   }
   const laps=lapOf(grid,car);
   for(let g=first;g<=last;g++){
     const limits=D.limits(p,g);
     if(bestTier>0){
       const planned=car.planned?.path.gear===g?car.planned:null;
       consider(G.choose(grid,{...car,gear:g,planned},others));
     }
     if(laps.lap!==laps.laps||!reachable(gate,p,limits))continue;
     const move=D.plan(p,g,limits.high,limits.wide);
     const angles=[0,move.offset,-move.offset,move.offset/2,-move.offset/2];
     for(const side of [-.5,0,.5]){
       const x=gate.x-side*gate.width*gate.dy-p.x,y=gate.y+side*gate.width*gate.dx-p.y;
       const a=Math.atan2(y,x)-p.a;
       angles.push(Math.atan2(Math.sin(a),Math.cos(a)));
     }
     for(const angle of angles){
       const plan=D.plan(p,g,limits.high,angle);
       const path=R.resolve(plan,grid.circuit,car.next,laps);
       if(path.finished)consider(path);
     }
   }
   return best;
 }

 // Obstacle recovery is animated after the shared race clock has stopped.
 // The clock measures the motion of the declared arc, including any impact.
 function physical(path){
   if(!path.hit)return path;
   const {at:declaredAt}=path;
   const at=t=>declaredAt(path.time===0?0:Math.min(t/path.time,1)*.8);
   return {...path,at,end:{...path.end,...at(1)},
     obstacleRecovery:declaredAt};
 }

 function moving(path,t){return !path.stopped&&(!path.hit||t<path.time)}
 function pair(a,b,from){
   const steps=Math.max(1,Math.ceil(80*((a.travel??a.distance)+(b.travel??b.distance))));
   const end=Math.min(a.finished?a.time:1,b.finished?b.time:1);
   if(from>end)return;
   const touching=t=>G.near(a.at(t),b.at(t));
   let prev=from;
   if((moving(a,from)||moving(b,from))&&touching(from))return {safe:from,time:from};
   for(let i=Math.floor(from*steps)+1;prev<end;i++){
     const time=Math.min(end,i/steps);
     if(touching(time)){
       let lo=prev,hi=time;
       for(let j=0;j<20;j++){
         const mid=(lo+hi)/2;
         if(touching(mid))hi=mid;
         else lo=mid;
       }
       if(moving(a,lo)||moving(b,lo))return {safe:lo,time:hi};
     }
     prev=time;
   }
 }

 function resolveContacts(grid,declared){
   const paths=declared.map(physical);
   const ids=Object.keys(paths).map(Number);
   function stop(id,t){
     const car=grid.cars[id],path=paths[id];
     if(path.finished)t=Math.max(0,Math.min(t,path.time-1e-8));
     if(car.state.flight||path.flightStart!==undefined){
       paths[id]=G.stop(path,t,car,grid.circuit,grid.laps);
       return;
     }
     const plan=D.plan(car.state,path.gear,path.distance,path.offset);
     const prefix=R.resolve(plan,grid.circuit,car.next,{...lapOf(grid,car),until:t});
     paths[id]={...prefix,end:{...prefix.end,gear:1},hit:true,impact:'car',
       finished:false,stopped:true};
   }
   let from=0;
   for(;;){
     const events=[];
     for(let i=0;i<ids.length;i++){
       for(let j=i+1;j<ids.length;j++){
         const a=ids[i],b=ids[j],event=pair(paths[a],paths[b],from);
         if(event)events.push({...event,a,b});
       }
     }
     if(!events.length)break;
     const time=Math.min(...events.map(event=>event.time));
     const stops=new Map();
     for(const event of events.filter(event=>event.time<=time+1e-7)){
       const {a,b,safe}=event;
       const launching=[a,b].filter(id=>moving(paths[id],safe)&&
         paths[id].flightStart<=event.time&&event.time<(paths[id].controlResume??Infinity));
       for(const id of launching.length?launching:[a,b]){
         if(moving(paths[id],safe))stops.set(id,Math.min(stops.get(id)??1,safe));
       }
     }
     for(const [id,safe] of stops)stop(id,safe);
     from=time;
   }
   return paths;
 }

 function predictCollision(grid,car,plan,declared){
   const path=R.resolve(plan,grid.circuit,car.next,lapOf(grid,car));
   if(path.hit)return true;
   const known=[];
   declared.forEach((other,id)=>{
     if(other&&id!==car.id&&grid.cars[id].finish===null)known[id]=other;
   });
   known[car.id]=path;
   return resolveContacts(grid,known)[car.id].hit;
 }

 function resolve(grid,declared){
   const paths=resolveContacts(grid,declared);
   const ids=Object.keys(paths).map(Number);
   G.separate(paths,grid.circuit);
   for(const id of ids){
     const path=paths[id];
     if(!path.obstacleRecovery)continue;
     const recoveryAt=t=>path.obstacleRecovery(.8+t*.2);
     let safe=true,prev=path.end;
     for(let i=1;i<=16;i++){
       const q=recoveryAt(i/16);
       if(R.contact(q,grid.circuit)||ids.some(other=>other!==id&&!paths[other].finished&&
           G.near(q,paths[other].end))||grid.circuit.gates.some(g=>R.crosses(prev,q,g)||R.crosses(q,prev,g))){
         safe=false;break;
       }
       prev=q;
     }
     if(safe){path.recoveryAt=recoveryAt;path.end={...declared[id].end}}
   }
   return paths;
 }
 return {possible,declare,resolve,predictCollision};
})();
if(typeof module!=='undefined')module.exports=Finish;
