// A receding-horizon planner. The room's existing guide supplies local road
// direction and branch order; every candidate is generated from the current car.
const LapAI=(()=>{
 const D=typeof module==='undefined'?Drive:require('../engine');
 const R=typeof module==='undefined'?Race:require('../race');
 const W=typeof module==='undefined'?World:require('../world');
 const turn=Math.PI*2;
 const wrap=a=>a-turn*Math.round(a/turn);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const width=14;
 const drivers=typeof module==='undefined'?RoomDrivers:require('./drivers');

 function road(line){
   const segments=[],bends=[],gates=[];
   for(let i=1;i<line.length;i++){
     const a=line[i-1],b=line[i];
     const dx=b.x-a.x,dy=b.y-a.y,ds=b.length-a.length;
     if(!ds)continue;
     if(b.next>a.next)gates[a.next]=b.length;
     const change=wrap(b.a-a.a);
     segments.push({a,b,dx,dy,ds,change});
     if(Math.abs(change)<.04)continue;
     const previous=bends.at(-1),sign=Math.sign(change);
     if(previous?.sign===sign&&a.length-previous.end<1){
       previous.end=b.length;
       previous.angle+=Math.abs(change);
     }else bends.push({start:a.length,end:b.length,angle:Math.abs(change),sign});
   }
   return {segments,bends,gates,length:line.at(-1).length};
 }

 function project(road,p,next,origin,withSide=true){
   let best=Infinity,position;
   for(const {a,b,dx,dy,ds,change} of road.segments){
     if(next!==null&&(a.next>next||b.next<next))continue;
     if(origin!==undefined&&(b.length<origin-3||a.length>origin+11))continue;
     const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(ds*ds),0,1);
     const x=p.x-a.x-dx*t,y=p.y-a.y-dy*t;
     const heading=a.a+change*t;
     const angle=wrap(p.a-heading),s=a.length+t*ds;
     const cost=x*x+y*y+.35*angle*angle;
     if(cost>=best)continue;
     best=cost;position={s,angle,side:withSide?y*Math.cos(heading)-x*Math.sin(heading):0,error:Math.sqrt(x*x+y*y)};
   }
   return position??(origin===undefined?project(road,p,null,undefined,withSide):project(road,p,next,undefined,withSide));
 }

 function preference(road,apexStyle,position,lane){
   const {s}=position;
   const startLane=lane*.94*clamp((8-s)/3,0,1);
   const bend=road.bends.find(b=>b.end+.3>=s&&b.angle>.3);
   if(!bend||bend.start>s+9)return startLane;
   const phase=(s-bend.start)/(bend.end-bend.start);
   if(phase<0)return startLane-bend.sign*apexStyle.wide*clamp(1+(s-bend.start)/5,0,1);
   const apex=.42+apexStyle.turnIn*.25;
   const weight=clamp(1-Math.abs(phase-apex)/.64,0,1);
   return startLane+bend.sign*(apexStyle.inside*weight-apexStyle.wide*Math.max(0,1-phase*3));
 }

 // Coarse samples prune speculative moves. The selected move goes through Race.resolve.
 function probe(plan,state,circuit,lap,next,laps,otherPaths,near){
   const terrain=circuit.surfaces;
   function resolve(){
     const path=R.resolve(plan,circuit,next,{lap,laps});
     if(path.hit||path.missedCurb||otherPaths.some(other=>near(path.end,other.end)))return;
     return {lap:path.lap,next:path.next,time:path.time,finished:path.finished,end:path.end,path};
   }
   if(state.flight)return resolve();
   const position=t=>{
     const p=plan.at(t);
     return terrain?{...p,z:W.height(p,circuit.props,terrain)}:p;
   };
   const steps=Math.ceil(plan.distance*(terrain?7:4));
   let prev=position(0),time=1;
   for(let i=1;i<=steps;i++){
     const t=i/steps,p=position(t);
     const jump=circuit.jump;
     if(jump&&prev.z>0&&prev.y<=jump.y&&p.y>=jump.y)return resolve();
     if(R.contact(p,terrain?circuit:circuit.props)||otherPaths.some(other=>near(p,other.end)))return;
     if(R.crosses(prev,p,circuit.gates[next])&&++next===circuit.gates.length){
       if(lap===laps){time=t;break}
       lap++;next=0;
     }
     prev=p;
   }
   return {lap,next,time,finished:next===circuit.gates.length};
 }

 function choices(grid,node,style,lane,gear,others,near){
   const {circuit,road,laps}=grid,{state,lap,next,s,previousOffset}=node;
   const gateCount=circuit.gates.length;
   const lapScore=road.length+8*gateCount;
   const finish=circuit.gates.at(-1);
   const approachingNextLap=lap<laps&&next===gateCount-1;
   const {cleanliness,caution}=style;
   const options=[],seen=new Set();
   const limit=others.length?75:52;
   const control=state.flight?R.controlStart(state):null;
   const allowed=D.allowedGears(state);
   for(const g of allowed){
     if(gear!=null&&g!==gear)continue;
     const l=D.limits(state,g);
     const distances=new Set([l.low,l.min,l.max,l.high,(l.min+l.max)/2,(l.max+l.high)/2]);
     for(const d of distances){
       if(d<l.low||d>l.high)continue;
       const {angle,wide}=D.offsetLimits(state,g,d);
       const offsets=new Set([0,-wide,wide]);
       for(let i=1;i<=5;i++){
         offsets.add(-angle*i/5);
         offsets.add(angle*i/5);
       }
       for(const angle of offsets){
         const plan=D.plan(state,g,d,angle);
         const key=[plan.end.gear,plan.distance,plan.offset].join('/');
         if(seen.has(key))continue;
         seen.add(key);
         const end=control?plan.at(1-control.t,control):plan.end;
         if(!circuit.surfaces&&R.contact(end,circuit.props))continue;
         const beyondFinish=approachingNextLap&&(end.x-finish.x)*finish.dx+(end.y-finish.y)*finish.dy>=0;
         const rough=beyondFinish?project(road,end,0,undefined,false):project(road,end,next,s,false);
         const value=rough.s+(beyondFinish?road.length:0)-.35*rough.error-.7*Math.abs(rough.angle)+.5*g;
         options.push({plan,value});
       }
     }
   }
   options.sort((a,b)=>b.value-a.value);
   const viable=[];
   for(const {plan} of options){
     if(viable.length>=limit)break;
     const result=probe(plan,state,circuit,lap,next,laps,others,near);
     if(!result)continue;
     const crossedLaps=result.lap-lap;
     const end=result.end??plan.end;
     const p=project(road,end,result.next,result.end||crossedLaps?undefined:s);
     const startLane=result.lap===1?lane:0;
     const gap=Math.abs(p.side-preference(road,style.apex,p,startLane));
     const alignment=Math.abs(p.angle);
     const gain=p.s-s+8*(result.next-next)+crossedLaps*lapScore;
     const gate=circuit.gates[result.next];
     const along=gate?(end.x-gate.x)*gate.dx+(end.y-gate.y)*gate.dy:0;
     const missed=along>0&&p.s>road.gates[result.next]-3&&result.next===next&&!crossedLaps;
     const gateCost=missed?Math.min(3,along)*2:0;
     const laneCost=startLane&&p.s<8?Math.max(0,.68-startLane*p.side)*2.5:0;
     // Avoid parking directly in the natural continuation of a rival's move.
     let trafficCost=0;
     for(const other of others){
       const q=other.end,dx=end.x-q.x,dy=end.y-q.y;
       const forward=dx*Math.cos(q.a)+dy*Math.sin(q.a);
       const lateral=Math.abs(dy*Math.cos(q.a)-dx*Math.sin(q.a));
       if(node.blockedBy===other&&forward<=0&&forward>-2)
         trafficCost+=4*caution.trafficPenalty*Math.max(0,caution.trafficMargin-lateral);
       if(forward>0&&forward<D.limits(q,q.gear+1).high+1&&
          Math.cos(end.a-q.a)>.72)trafficCost+=caution.trafficPenalty*Math.max(0,caution.trafficMargin-lateral);
     }
     // Keep a little margin on a narrow connector. A late move away from
     // its centre can leave too much speed to line up on the next turn.
     const narrow=circuit.surfaces&&gate&&gate.width<=2;
     const clearanceCost=narrow?2.4*Math.max(0,p.error-.3):.7*Math.max(0,p.error-1.6);
     const lineCost=trafficCost+laneCost+gateCost+.4*gap+clearanceCost+.68*alignment;
     const change=Math.abs(plan.offset-previousOffset);
     const reversal=plan.offset*previousOffset<0?Math.min(Math.abs(plan.offset),Math.abs(previousOffset)):0;
     const steeringCost=cleanliness.smoothness*change+cleanliness.corrections*reversal;
     const elevated=circuit.surfaces&&!end.flight&&W.height(end,circuit.props,circuit.surfaces)>0;
     const paceCost=elevated?1.6*Math.max(0,end.gear-2):0;
     const resourceWeight=grid.aiLevel==='easy'?1:.018;
     const tireWeight=grid.aiLevel==='easy'?1:.023;
     // Keep enough grip for the next bend. Evaluate only gears actually
     // reachable from this candidate's planned arc, including its tire spend.
     const bend=road.bends.find(b=>b.end>=p.s&&b.angle>.3);
     let gripRisk=0;
     if(bend&&bend.start-p.s<12&&!end.flight){
       const curvature=bend.angle/Math.max(.5,bend.end-bend.start);
       let best=Infinity;
       for(const nextGear of D.allowedGears(end)){
         const nextLimits=D.limits(end,nextGear);
         const top=nextLimits.max-nextLimits.draftBonus;
         const needed=curvature*top/2;
         const extra=Math.max(0,needed-nextLimits.angle)*180/Math.PI;
         const cost=5*extra/7.5;
         best=Math.min(best,cost+Math.max(0,cost-end.tires)*3);
       }
       if(Number.isFinite(best))gripRisk=.035*best;
     }
     const cost=lineCost+steeringCost+paceCost+gripRisk+resourceWeight*plan.fuelCost+tireWeight*plan.tireCost;
     const total=node.total+.32*gain-cost;
     const score=(result.lap-1)*lapScore+(result.finished
       ?1000-(node.level+result.time)*20+total*.1
       :p.s+8*result.next+total+(.34+style.exitGear)*end.gear-1.6*alignment-.25*gap);
     viable.push({state:end,lap:result.lap,next:result.next,s:p.s,total,score,
       first:node.first??{plan,path:result.path},previousOffset:plan.offset,level:node.level+1,finished:result.finished});
   }
   return viable;
 }

 function shortlist(options){
   const cells=new Set(),best=[];
   for(const option of options.sort((a,b)=>b.score-a.score)){
     const {x,y,a,gear,flight}=option.state;
     const key=[Math.round(x*1.5),Math.round(y*1.5),Math.round(wrap(a)*6),gear,option.lap,option.next,
       D.allowedGears(option.state).join(','),Math.floor(option.state.tires/5),
       flight&&Math.round(flight.elapsed*12),flight&&Math.round(flight.speed*8)].join('/');
     if(cells.has(key))continue;
     cells.add(key);
     best.push(option);
     if(best.length===width)break;
   }
   return best;
 }

 function steer(grid,car,others,contact,near,gear,accept=()=>true){
   const style=drivers[car.id]||drivers[1+(car.id-1)%2],{state,lap,next}=car;
   const s=project(grid.road,state,next).s;
   // A previous crawl behind another first-gear car calls for finding open
   // space instead of ending in the same queue again.
   const blockedBy=state.gear===1&&car.lastDistance>0&&car.lastDistance<=.65
     ?others.find(other=>{
       const q=other.end,dx=q.x-state.x,dy=q.y-state.y;
       const forward=dx*Math.cos(state.a)+dy*Math.sin(state.a);
       const lateral=dy*Math.cos(state.a)-dx*Math.sin(state.a);
       return q.gear===1&&forward>0&&forward<1.8&&Math.abs(lateral)<.8&&Math.cos(q.a-state.a)>.72;
     }):undefined;
   const depth=grid.aiLevel==='easy'?3:4;
   const node={state,lap,next,s,total:0,level:0,previousOffset:car.lastOffset??0,blockedBy};
   const roots=choices(grid,node,style,car.lane,gear,others,near);
   let beam=shortlist(roots),last=beam;
   for(let level=1;level<depth&&beam.length&&!beam[0].finished;level++){
     beam=shortlist(beam.flatMap(option=>option.finished?[option]:choices(grid,option,style,car.lane,null,[],near)));
     if(beam.length)last=beam;
   }
   const seen=new Set();
   for(const {first} of [...last,...roots]){
     if(seen.has(first))continue;
     seen.add(first);
     const path=first.path??R.resolve(first.plan,grid.circuit,next,{lap,laps:grid.laps});
     if(!path.hit&&!path.missedCurb&&others.every(other=>contact(path,other)===Infinity)&&accept(path))return path;
   }
 }
 return {road,steer};
})();
if(typeof module!=='undefined')module.exports=LapAI;

