const Grid=(()=>{
 const D=typeof module==='undefined'?Drive:require('./engine');
 const R=typeof module==='undefined'?Race:require('./race');
 const L=typeof module==='undefined'?(typeof LapAI==='undefined'?undefined:LapAI):require('./studio/lap-ai');
 const rad=Math.PI/180,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const roster=typeof module==='undefined'?RaceRoster:require('./race-roster');
 const laneSpacing=.94;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function start(circuit,laps=1,vehicleKey,count=3,singleModel=false,solo=false){
   if(!Number.isInteger(count)||count<(solo?1:2)||count>6)throw new RangeError('Grid size must be between 2 and 6');
   let length=0,next=0;
   const line=[];
   for(const [x,y,degrees,g] of circuit.lineAI){
     const prev=line.at(-1),node=R.ground({x,y,a:degrees*rad,g},circuit);
     if(prev){
       length+=dist(prev,node);
       const gate=circuit.gates[next];
       if(gate&&R.crosses(prev,node,gate.curb||circuit.surfaces
         ?{...gate,curb:undefined,requiresJump:false,minZ:undefined,maxZ:undefined}:gate))next++;
     }
     line.push({...node,length,next});
   }
   const selected=D.initial(vehicleKey??'monoposto').vehicle;
   const startAngle=circuit.startAngle??0,co=Math.cos(startAngle),si=Math.sin(startAngle);
   const cars=Array.from({length:count},(_,id)=>{
     const staggered=count>=2;
     const lane=staggered?(id%2?1:-1):[0,1,-1][id];
     const vehicle=roster.gridVehicle(selected,id,singleModel,circuit);
     const x=staggered?-Math.floor(id/2)*1.9:0;
     // In Volo the rear right position otherwise touches a desk leg.
     const y=circuit.name==='Volo'&&id===5?.4:staggered?lane*.83:lane*laneSpacing;
     return {id,lane,state:R.ground({...D.initial(vehicle),x:x*co-y*si,y:x*si+y*co,a:startAngle},circuit),lap:1,next:0,finish:null};
   });
   const guideGates=circuit.guideGates;
   let guideNext=0;
   const guideLine=guideGates&&line.map((node,i)=>{
     const gate=guideGates[guideNext];
     if(i&&gate&&R.crosses(line[i-1],node,{...gate,curb:undefined,requiresJump:false,minZ:undefined,maxZ:undefined}))guideNext++;
     return {...node,next:guideNext};
   });
   const road=L&&circuit.unit?L.road(guideLine||line):undefined;
   // Extend the guide across the line so the bots can aim into the next lap.
   const end=line.at(-1),continuation=laps>1
     ?line.concat(line.slice(1).map(node=>({...node,length:end.length+dist(end,line[1])+node.length-line[1].length})))
     :line;
   return {cars,circuit,line,continuation,road,laps,guideGates,draftEnabled:true};
 }
 // Restrict projection to the current gate interval, including at the crossroads.
 function locate(line,p,next){
   let best=Infinity,index=0,s=0;
   for(let i=1;i<line.length;i++){
     const a=line[i-1],b=line[i];
     if(a.next>next||b.next<next)continue;
     const dx=b.x-a.x,dy=b.y-a.y;
     const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
     const error=Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
     if(error<best){best=error;index=i;s=a.length+t*(b.length-a.length)}
   }
   return {index,s};
 }
 function rank(grid){
   if(grid.cars.every(c=>c.state.gear===0&&c.next===0&&c.lap===1&&c.finish===null))
     return [...grid.cars].sort((a,b)=>a.id-b.id);
   const scores=new Map(grid.cars.map(c=>[c.id,R.distanceToGate(c.state,grid.circuit.gates[c.next],grid.circuit)]));
   return [...grid.cars].sort((a,b)=>{
     if(a.finish===null&&b.finish!==null)return 1;
     if(a.finish!==null&&b.finish===null)return -1;
     if(a.finish!==null&&b.finish!==null){
       const gap=a.finish-b.finish;
       return Math.abs(gap)<1e-6?a.id-b.id:gap;
     }
     return b.lap-a.lap||b.next-a.next||scores.get(a.id)-scores.get(b.id)||a.id-b.id;
   });
 }
 function near(a,b,margin=0){
   if(Math.abs((a.z??0)-(b.z??0))>.4)return false;
   if(Math.abs(a.x-b.x)>1.1+margin||Math.abs(a.y-b.y)>1.1+margin)return false;
   const ax=.27*Math.cos(a.a),ay=.27*Math.sin(a.a),bx=.27*Math.cos(b.a),by=.27*Math.sin(b.a);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const x=a.x-b.x+i*ax-j*bx,y=a.y-b.y+i*ay-j*by;
     if(x*x+y*y<(.53+margin)**2)return true;
   }
   return false;
 }
 function contact(a,b){
   const steps=Math.ceil(32*((a.travel??a.distance)+(b.travel??b.distance)));
   for(let j=1;j<=steps;j++){
     const t=j/steps;
     if((a.finished&&t>a.time)||(b.finished&&t>b.time))break;
     if(near(a.at(t),b.at(t)))return Math.max(0,j-4)/steps;
   }
   return Infinity;
 }
 function prepare(grid,humanIds=[0]){
   for(const car of grid.cars){
     if(car.finish!==null)continue;
     const state=car.state;
     car.tow=state.flight||grid.draftEnabled===false?undefined:grid.cars.find(other=>{
       if(other===car||other.finish!==null||other.state.flight)return false;
       const q=other.state;
       if(Math.abs((state.z??0)-(q.z??0))>.4||Math.cos(state.a-q.a)<=.8)return false;
       // Intersect the car footprint with the widening wake behind the leader.
       const c=Math.cos(q.a),s=Math.sin(q.a),dx=state.x-q.x,dy=state.y-q.y;
       const along=dx*c+dy*s,side=-dx*s+dy*c;
       for(const t of [-.45,0,.45]){
         const x=along+t*Math.cos(state.a-q.a),y=side+t*Math.sin(state.a-q.a);
         if(x>=-3.26&&x<=-.29){
           const width=.4+.25*Math.max(0,Math.min(1,(-x-.55)/2.45));
           if(Math.abs(y)<=width+.26)return true;
         }
       }
       return false;
     })?.id;
     state.draft=car.tow!==undefined;
     if(humanIds.includes(car.id))continue;
     const p=state.flight?{...state,...R.controlStart(state),flight:undefined}:state;
     const {index,s}=locate(grid.line,p,car.next);
     const line=car.lap<grid.laps?grid.continuation:grid.line;
     let k=index;
     const lookahead=p.gear?D.limits(p,p.gear).min-1.6:0;
     while(k<line.length-1&&line[k].length-s<Math.max(.5,lookahead))k++;
     const gate=grid.circuit.gates[car.next];
     const along=(p.x-gate.x)*gate.dx+(p.y-gate.y)*gate.dy;
     // A missed gate needs an approach from behind, even at the figure-eight junction.
     if(along>=0&&grid.line[index].next>car.next)car.returning=true;
     if(along<-2)car.returning=false;
     const target=car.returning?{x:gate.x-3*gate.dx,y:gate.y-3*gate.dy,a:Math.atan2(gate.dy,gate.dx),g:1}:line[k];
     const angle=Math.abs(wrap(Math.atan2(target.y-p.y,target.x-p.x)-p.a));
     const gearCount=D.gearCount(p);
     const allowed=D.allowedGears(p),desired=angle>1?1:target.g;
     car.gear=allowed.reduce((best,g)=>Math.abs(g-desired)<Math.abs(best-desired)?g:best);
     car.target=target;
     car.holdLane=false;
     // Count down the gears needed before the next bend. Spend spare fuel
     // on the straight, without committing to a speed we cannot shed in time.
     if(!car.returning&&angle<.55&&Math.abs(wrap(target.a-p.a))<.38){
       let j=k;
       while(j+1<line.length&&Math.abs(wrap(line[j+1].a-target.a))<.08)j++;
       const bend=line[j],remaining=bend.length-s;
       const finish=j===line.length-1;
       // Find a legal gear envelope for the shortest run to the apex.
       // The last gear must allow a downshift into the bend.
       for(let n=1;n<=14;n++){
         let reserve=p,reach=0,followingMin=0,g;
         for(let i=0;i<n;i++){
           const desired=Math.min(gearCount,finish?gearCount:n+1-i);
           const possible=D.allowedGears(reserve);
           const gear=possible.reduce((best,k)=>Math.abs(k-desired)<Math.abs(best-desired)?k:best);
           if(i===0)g=gear;
           const l=D.limits(reserve,gear);
           // Within the projected sequence the current draft applies to the first move.
           const move=D.plan(reserve,gear,l.high,0);
           reach+=move.distance;
           if(i)followingMin+=l.min;
           reserve=move.end;
         }
         if(remaining>reach)continue;
         const limits=D.limits(p,g);
         // Use the available turbo now while leaving room for the planned downshifts.
         const travel=finish?limits.high:Math.max(limits.low,Math.min(limits.high,remaining-followingMin));
         car.gear=g;
         car.holdLane=n>2;
         const delta=travel-remaining;
         car.target={...bend,x:bend.x+delta*Math.cos(bend.a),y:bend.y+delta*Math.sin(bend.a)};
         break;
       }
     }
   }
   if(grid.road)for(const car of grid.cars){
     if(humanIds.includes(car.id)||car.finish!==null)continue;
     const others=waiting(grid,car).filter(Boolean);
     const fast=steer(grid,car,others);
     if(fast){car.gear=fast.gear;car.planned={path:fast,start:{...car.state}}}
     else car.planned=null;
   }
 }
 function steer(grid,car,others,gear){
   if(!grid.guideGates)return L.steer(grid,car,others,contact,near,gear);
   const guide={...grid,circuit:{...grid.circuit,gates:grid.guideGates}};
   const next=Math.min(car.guideNext??0,grid.guideGates.length-1);
   let actual;
   const path=L.steer(guide,{...car,next},others,contact,near,gear,candidate=>{
     actual=R.resolve(D.plan(car.state,candidate.gear,candidate.distance,candidate.offset),grid.circuit,car.next,{lap:car.lap,laps:grid.laps});
     return !actual.hit&&!actual.missedCurb&&others.every(other=>contact(actual,other)===Infinity);
   });
   if(path)return actual;
 }
 function choose(grid,car,others){
   if(grid.road){
     const planned=car.planned;
     const sameStart=planned&&Object.keys(planned.start).every(key=>planned.start[key]===car.state[key]);
     if(sameStart&&others.every(other=>contact(planned.path,other)===Infinity))return planned.path;
     const fast=steer(grid,car,others,car.gear);
     if(fast)return fast;
   }
   const {state,gear:g,target,lane}=car,l=D.limits(state,g);
   const p=state.flight?{...state,...R.controlStart(state)}:state;
   const side=car.returning?0:lane*(car.holdLane ? laneSpacing : lane>0 ? .42 : .465);
   const x=target.x-side*Math.sin(target.a),y=target.y+side*Math.cos(target.a);
   const aim=wrap(Math.atan2(y-p.y,x-p.x)-p.a),heading=wrap(target.a-p.a)/2;
   const d=Math.hypot(x-p.x,y-p.y);
   const options=[];
   // The move may reach a rival outside the slipstream.
   const passing=!car.returning&&Math.abs(heading)<.16&&others.some(({end:q})=>{
     const dx=q.x-p.x,dy=q.y-p.y;
     const forward=dx*Math.cos(p.a)+dy*Math.sin(p.a);
     return forward>0&&forward<=l.high+1.1&&Math.abs(dy*Math.cos(p.a)-dx*Math.sin(p.a))<1.1;
   });
   const wide=D.offsetLimits(state,g,l.high).wide;
   const angles=[aim,heading,(aim+heading)/2,0,aim-.16,aim+.16,-wide,wide];
   if(passing)angles.push(.21,-.21,.28,-.28,.35,-.35);
   for(const a of angles){
     for(const length of new Set([D.arc(d,a),l.min,l.max,l.low,l.high,(l.min+l.max)/2])){
       const move=D.plan(state,g,length,a),q=state.flight?move.at(1-p.t,p):move.end;
       const facing=Math.abs(aim)>1.25?p.a+aim:target.a;
       const score=(passing ? .55*(l.high-move.distance):0)+Math.hypot(q.x-x,q.y-y)+1.4*Math.abs(wrap(q.a-facing))+0.03*(move.tireCost+move.fuelCost);
       options.push({score,move});
     }
   }
   let best,cost=Infinity;
   const seen=new Set();
   for(const {score,move} of options.sort((a,b)=>a.score-b.score)){
     if(score>=cost)break;
     const key=move.distance+'/'+move.offset;
     if(seen.has(key))continue;
     seen.add(key);
     const path=R.resolve(move,grid.circuit,car.next,{lap:car.lap,laps:grid.laps});
     const conflict=Math.min(...others.map(o=>contact(path,o)));
     const value=score+(path.hit?20:0)+(conflict<Infinity?40-24*conflict:0);
     if(value<cost){best=path;cost=value}
   }
   return best;
 }
 function stop(path,t,car,circuit,laps){
   // An interrupted takeoff can stop on the desk while that is still reachable.
   const rewind=path.flightStart>0&&t<(path.controlResume??Infinity);
   if(rewind)t=Math.min(t,Math.max(0,path.flightStart-.001));
   if(car.state.flight||path.flightStart!==undefined){
     const plan=D.plan(car.state,path.gear,path.distance,path.offset);
     const prefix=R.resolve(plan,circuit,car.next,{lap:car.lap,laps,until:t});
     const p=prefix.end;
     const end={...p,gear:1};
     end.lastDistance=null;
     if(!p.flight||p.flight.elapsed>=p.flight.duration){
       delete end.flight;
       if(p.flight)Object.assign(end,R.ground(end,circuit));
     }
     return {...prefix,at:u=>u<=t?prefix.at(u):end,end,hit:true,impact:'car',stopped:true};
   }
   const p=path.at(t);
   let lap=car.lap,next=car.next,prev=car.state,missedCurb=false;
   const n=Math.ceil((path.travel??path.distance)*80*t);
   for(let i=1;i<=n;i++){
     const q=path.at(t*i/n);
     if(next<circuit.gates.length){
       const event=R.gateEvent(prev,q,circuit.gates[next]);
       if(event==='missedCurb')missedCurb=true;
       if(event==='crossed'){
         next++;missedCurb=false;
         if(next===circuit.gates.length&&lap<laps){lap++;next=0}
       }
     }
     prev=q;
   }
   return {...path,at:u=>path.at(Math.min(t,u)),end:{...path.end,...p,gear:1,lastDistance:null},lap,next,
     hit:true,impact:'car',missedCurb,finished:next===circuit.gates.length,time:t,stopped:true};
 }
 // At rest, clear the contact and give the driver a viable first-gear exit.
 // Recovery is separate from movement: it earns no progress through a gate.
 function separate(paths,circuit){
   paths.forEach((path,id)=>{
     if(!path.stopped||path.finished||path.end.flight)return;
     const others=paths.filter(o=>o!==path&&!o.finished).map(o=>o.end);
     const start=path.end;
     if(!others.some(q=>near(start,q,.24)))return;
     const clear=(q,margin=0)=>!R.contact(q,circuit)&&!others.some(o=>near(R.ground(q,circuit),o,margin));
     const overlapping=others.filter(o=>near(start,o));
     const closest=others.sort((a,b)=>dist(start,a)-dist(start,b))[0];
     const away=Math.atan2(start.y-closest.y,start.x-closest.x);
     let best=null,score=Infinity;
     for(const side of [0,.45,-.45,.95,-.95,1.5,-1.5]){
       for(const length of [.28,.45,.68,.9,1.2,1.5]){
         const x=length*Math.cos(away+side),y=length*Math.sin(away+side);
         if(x*Math.cos(start.a)+y*Math.sin(start.a)>.05)continue;
         for(const turn of [0,.4,-.4,.85,-.85,1.35,-1.35,1.8,-1.8]){
           const cost=length+Math.abs(turn)*.48+Math.abs(side)*.1;
           if(cost>=score)continue;
           const at=t=>R.ground({...start,x:start.x+x*t,y:start.y+y*t,a:start.a+turn*t},circuit);
           const q=at(1);
           if(!clear(q,.15)||circuit.gates.some(g=>R.crosses(start,q,g)||R.crosses(q,start,g)))continue;
           let safe=true;
           let prev=start;
           for(let j=1;j<12;j++){
             const p=at(j/12);
             if(R.contact(p,circuit)||others.some(o=>near(p,o)&&
                 (!overlapping.includes(o)||dist(p,o)+1e-8<dist(prev,o)))){safe=false;break}
             prev=p;
           }
           if(!safe)continue;
           const exit=[0,.6,-.6].findIndex(a=>{
             const move=D.plan(q,1,D.limits(q,1).min,a);
             for(let j=1;j<=16;j++)if(!clear(move.at(j/16)))return false;
             return true;
           });
           const total=cost+(exit===0?0:1.2);
           if(exit>=0&&total<score){best=at;score=total}
         }
       }
     }
     if(best){path.recoveryAt=best;path.end=best(1)}
   });
 }
 // Carry a small impulse through the remaining motion. Test the displaced
 // trajectory as well as the strip between it and the original trajectory.
 function push(paths,id,time,angle,circuit){
   let path=paths[id];
   if(path.finished||path.push||time>=1)return;
   if(path.end.flight){
     if(!path.waiting||path.end.flight.elapsed<path.end.flight.duration)return;
     const end={...path.end,gear:1,lastDistance:null};
     delete end.flight;
     Object.assign(end,R.ground(end,circuit));
     path={...path,end,at:()=>end};
   }
   const steps=Math.max(16,Math.ceil(path.distance*(1-time)*80));
   const crosses=(p,q)=>circuit.gates.some(g=>R.crosses(p,q,g)||R.crosses(q,p,g));
   for(const amount of [.25,.18,.12,.06]){
     const at=t=>{
       const p=path.at(t);
       if(t<=time)return p;
       const f=Math.min(1,(t-time)/Math.min(.18,1-time)),d=amount*f*(2-f);
       return R.ground({...p,x:p.x+d*Math.cos(angle),y:p.y+d*Math.sin(angle)},circuit);
     };
     let prev=path.at(time),safe=true;
     const overlap=paths.map((other,j)=>j!==id&&other&&near(prev,other.at(time)));
     for(let i=1;i<=steps;i++){
       const t=time+(1-time)*i/steps,p=path.at(t),q=at(t);
       if(R.contact(q,circuit)||Math.abs((p.z??0)-(q.z??0))>.4||crosses(p,q)||crosses(prev,q)||
          paths.some((other,j)=>j!==id&&near(q,other.at(t))&&
            (!overlap[j]||dist(q,other.at(t))+1e-8<dist(prev,other.at(time+(1-time)*(i-1)/steps))))){
         safe=false;break;
       }
       prev=q;
     }
     if(safe){
       paths[id]={...path,at,end:{...path.end,...at(1)},push:amount,pushTime:time};
       return;
     }
   }
 }
 // The order and draft are sampled only once, before revealing any gear.
 function commit(grid,gear){
   const player=grid.cars[0];
   player.gear=D.plan(player.state,gear,D.limits(player.state,gear).min,0).end.gear;
   grid.order=rank(grid).filter(c=>c.finish===null).map(c=>c.id);
   grid.cursor=0;
 }
 function waiting(grid,car){
   const paths=[];
   for(const other of grid.cars){
     if(other===car||other.finish!==null)continue;
     const p={...other.state};
     paths[other.id]={at:()=>p,end:p,lap:other.lap,next:other.next,distance:0,waiting:true};
   }
   return paths;
 }
 function firstContact(path,paths){
   let first=Infinity,victim;
   paths.forEach((other,i)=>{
     const t=contact(path,other);
     if(t<first){first=t;victim=i}
   });
   return {first,victim};
 }
 function resolveMove(grid,car,plan){
   return R.resolve(plan,grid.circuit,car.next,{lap:car.lap,laps:grid.laps});
 }
 function predictCollision(grid,car,plan){
   const path=resolveMove(grid,car,plan);
   return path.hit||firstContact(path,waiting(grid,car)).victim!==undefined;
 }
 function step(grid,move, humanId=0){
   const id=grid.order[grid.cursor],car=grid.cars[id];
   const paths=waiting(grid,car);
   const path=id===humanId
     ?resolveMove(grid,car,D.plan(car.state,car.gear,move.distance,move.offset))
     :choose(grid,car,paths.filter(Boolean));
   const {first,victim}=firstContact(path,paths);
   paths[id]=path;
   if(victim!==undefined){
     paths[id]=stop(path,first,car,grid.circuit,grid.laps);
     // A suspended approach can advance to its actual touchdown if the
     // landing and recovery leave all cars clear.
     if(car.state.flight&&path.touchdown>=first&&path.touchdown<1){
       const time=Math.min(1,path.touchdown+1e-8);
       const landed=stop(path,time,car,grid.circuit,grid.laps);
       if(!landed.end.flight&&!R.contact(landed.end,grid.circuit)){
         const trial=paths.slice();
         trial[id]=landed;
         push(trial,victim,time,landed.end.a,grid.circuit);
         separate(trial,grid.circuit);
         if(trial.every((other,j)=>j===id||!other||other.finished||!near(trial[id].end,other.end))){
           paths[id]=trial[id];paths[victim]=trial[victim];
         }
       }
     }
     if(path.flightStart===undefined||near(paths[id].end,paths[victim].end,.35))
       push(paths,victim,first,paths[id].end.a,grid.circuit);
     separate(paths,grid.circuit);
   }
   return paths;
 }
 function settle(grid,paths,turn){
   const id=grid.order[grid.cursor];
   paths.forEach((path,i)=>{
     const car=grid.cars[i];
     if(i!==id){
       if(path.push){
         if(!path.end.flight)delete car.state.flight;
         Object.assign(car.state,path.end);
       }
       return;
     }
     apply(grid,car,path,turn-1+(grid.cursor+path.time)/grid.order.length);
   });
   grid.cursor++;
 }
 function apply(grid,car,path,time){
   if(grid.guideGates){
     let next=car.guideNext??0,prev=path.at(0);
     const steps=Math.max(1,Math.ceil((path.travel??path.distance)*40));
     for(let i=1;i<=steps;i++){
       const point=path.at(i/steps),gate=grid.guideGates[next];
       if(gate&&R.crosses(prev,point,{...gate,curb:undefined,requiresJump:false,minZ:undefined,maxZ:undefined}))next++;
       prev=point;
     }
     car.guideNext=path.lap>car.lap?0:next;
   }
   if(car.next!==path.next||car.lap!==path.lap)car.returning=false;
   car.state=path.end;car.next=path.next;car.lap=path.lap;
   if(grid.road&&car.id){
     car.lastOffset=path.hit?0:path.offset;
     car.lastDistance=path.hit?null:path.distance;
   }
   if(path.finished)car.finish=time;
 }
 function settleAll(grid,paths,turn){
   paths.forEach((path,id)=>{
     if(path&&!path.waiting)apply(grid,grid.cars[id],path,turn-1+path.time);
   });
   grid.cursor=grid.order.length;
 }
 return {start,prepare,commit,step,settle,settleAll,choose,waiting,rank,near,separate,push,predictCollision,stop};
})();
if(typeof module!=='undefined')module.exports=Grid;

