const Race=(()=>{
 const W=typeof module==='undefined'?World:require('./world');
 function gateEvent(a,b,g){
   if(g.requiresJump&&!b.launching)return;
   const dot=p=>(p.x-g.x)*g.dx+(p.y-g.y)*g.dy;
   const start=dot(a),end=dot(b);
   if(start>=0||end<0)return;
   const f=-start/(end-start);
   const z=(a.z??0)+((b.z??0)-(a.z??0))*f;
   if(z<g.minZ||z>g.maxZ)return;
   const side=(a.y-g.y+(b.y-a.y)*f)*g.dx-(a.x-g.x+(b.x-a.x)*f)*g.dy;
   if(g.curb){
     const outside=-side*g.turn;
     if(outside>=g.curb.outer)return 'crossed';
     if(outside>0)return 'missedCurb';
   }else if(g.turn?side*g.turn<0:Math.abs(side)<=g.width/2){
     return 'crossed';
   }
 }
 function crosses(a,b,g){return gateEvent(a,b,g)==='crossed'}
 // Planar distance to the closure of the section accepted by gateEvent.
 // Curb validation uses the centre of the car.
 function distanceToGate(p,g,circuit){
   if(!g)return Infinity;
   const ux=g.dy,uy=-g.dx;
   let low=-Infinity,high=Infinity;
   if(g.curb||g.turn){
     const edge=g.curb?g.curb.outer:0;
     if(g.turn>0)low=edge;
     else high=-edge;
   }else{
     low=-g.width/2;high=g.width/2;
   }
   if(g.requiresJump&&circuit?.jump){
     const jump=circuit.jump;
     // jumpOpening requires the whole footprint to fit across the opening.
     const xAxis=jump.axis==='x';
     const half=jump.width/2-W.carReach(xAxis?0:Math.PI/2,xAxis?1:0,xAxis?0:1);
     if(half<0)return Infinity;
     if(Math.abs(ux)<1e-10){
       if(Math.abs(g.x-jump.x)>half)return Infinity;
     }else{
       const a=(jump.x-half-g.x)/ux,b=(jump.x+half-g.x)/ux;
       low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
     }
   }
   if(low>high)return Infinity;
   const dx=p.x-g.x,dy=p.y-g.y;
   const side=Math.max(low,Math.min(high,dx*ux+dy*uy));
   return Math.hypot(dx-side*ux,dy-side*uy);
 }
 function ground(p,circuit){
   return circuit.surfaces&&!p.flight?{...p,z:W.height(p,circuit.props,circuit.surfaces)}:p;
 }
 function contact(p,course){
   if(p.flight&&p.flight.elapsed<p.flight.duration)return;
   return Array.isArray(course)?W.contact(p,course):W.contact(p,course.props,course.surfaces,course.jump);
 }
 function flightPose(flight,elapsed){
   const {x,y,z,a,speed,duration,settle,landingZ=0,bonus=0}=flight;
   const u=Math.min(1,elapsed/duration),distance=speed*elapsed+bonus*u;
   const pose={x:x+distance*Math.cos(a),y:y+distance*Math.sin(a),z:landingZ+(z-landingZ)*(1-u*u),a};
   if(elapsed<duration+settle)pose.flight={...flight,elapsed};
   return pose;
 }
 function controlStart(state){
   const {flight}=state;
   if(!flight)return {...state,t:0};
   const total=flight.duration+flight.settle;
   return {...flightPose(flight,total),t:total-flight.elapsed};
 }
 function resolve(plan,circuit,next,{lap=1,laps=1,until=1}={}){
   const jump=circuit.jump;
   const speed=plan.distance;
   const maxHeight=Math.max(0,...(circuit.surfaces??[]).flatMap(s=>Array.isArray(s.z)?s.z:[s.z??0]));
   const steps=Math.ceil((Math.max(speed,plan.start?.flight?.speed??0)+
     Math.abs(jump?.bonus??((jump?.bonusPerCm??0)*maxHeight*(circuit.unit??0)))+
     Math.abs(plan.start?.flight?.bonus??0))*80);
   const drivingAt=circuit.surfaces?(t,origin)=>ground(plan.at(t,origin),circuit):plan.at;
   let flight=plan.start?.flight,flightStart=flight?0:undefined;
   let launchBonus;
   let flightOrigin=flight?-flight.elapsed:undefined;
   let controlOrigin=flight&&controlStart(plan.start);
   let touchdown=flight?flightOrigin+flight.duration:undefined;
   let controlResume=controlOrigin?.t;
   const flightBonusAt=t=>flight?(flight.bonus??0)*Math.max(0,Math.min(1,(t-flightOrigin)/flight.duration)):0;
   function trajectoryAt(t){
     if(!flight||t<flightStart)return drivingAt(t);
     if(t<controlResume)return flightPose(flight,t-flightOrigin);
     return drivingAt(t-controlResume,controlOrigin);
   }
   const start=trajectoryAt(0);
   let prev=start,previousTime=0,stop=until,hit=false,impact=null,missedCurb=false,finished=false;
   let end;
   function advance(from,to,lo,hi){
     const gate=circuit.gates[next];
     const event=gateEvent(from,to,gate);
     if(event==='missedCurb')missedCurb=true;
     if(event!=='crossed')return;
     missedCurb=false;
     next++;
     // Keep the crossing time independent of the sampling interval.
     for(let j=0;j<20;j++){
       const mid=(lo+hi)/2,q=trajectoryAt(mid);
       if((q.x-gate.x)*gate.dx+(q.y-gate.y)*gate.dy>=0)hi=mid;
       else lo=mid;
     }
     if(next===circuit.gates.length){
       if(lap===laps){
         finished=true;stop=hi;
         return;
       }
       lap++;next=0;
     }
     if(hi<to.time)advance(trajectoryAt(hi),to,hi,to.time);
   }
   for(let i=1;i<=steps;i++){
     const time=Math.min(i/steps,until),before=previousTime;
     if(time<=before)break;
     let p=trajectoryAt(time);
     const jumpAxis=jump?.axis==='x'?'x':'y';
     const jumpHeight=jump&&!flight&&prev[jumpAxis]<jump[jumpAxis]&&p[jumpAxis]>=jump[jumpAxis]&&prev.z>0;
     if(jumpHeight){
       let lo=before,hi=time;
       for(let j=0;j<20;j++){
         const mid=(lo+hi)/2;
         if(drivingAt(mid)[jumpAxis]>=jump[jumpAxis])hi=mid;
         else lo=mid;
       }
       const launch={...drivingAt(lo),[jumpAxis]:jump[jumpAxis]};
       const landingZ=jump.landingZ??0;
       const dropCm=(launch.z-landingZ)*circuit.unit;
       const duration=dropCm*.01,settle=dropCm*.002;
       const bonus=W.rampBonus(jump,dropCm);
       const candidate={...launch,landingZ,speed,duration,elapsed:0,settle,
         ...(bonus?{bonus}:{})};
       const [left,right,top,bottom]=circuit.bounds;
       const safeAt=elapsed=>{
         const q=flightPose(candidate,elapsed);
         return q.x>left&&q.x<right&&q.y>top&&q.y<bottom&&
           W.height(q,circuit.props,circuit.surfaces)===landingZ&&!contact(q,circuit);
       };
       if(dropCm>0&&W.jumpOpening(launch,jump)&&safeAt(duration)&&safeAt(duration+settle)){
         advance(prev,{...launch,time:lo,launching:true},before,lo);
         if(finished)break;
         flight=candidate;
         if((jump.bonusPerCm||jump.bonus)&&bonus>0)launchBonus=bonus;
         flightStart=flightOrigin=lo;
         touchdown=lo+duration;
         controlResume=touchdown+settle;
         controlOrigin=flightPose(flight,duration+settle);
         prev=launch;
         p=trajectoryAt(time);
       }
     }
     const collisionCourse=jumpHeight&&!flight?{...circuit,jump:undefined}:circuit;
     const obstacleAt=(q,t)=>flight&&t>=flightStart&&t<touchdown?undefined:contact(q,collisionCourse);
     let n=obstacleAt(p,time);
     if(n){
       // Refine the contact so the step size does not decide the penalty.
       stop=before;
       let upper=time;
       for(let j=0;j<14;j++){
         const mid=(upper+stop)/2;
         if(obstacleAt(trajectoryAt(mid),mid))upper=mid;
         else stop=mid;
       }
       const safe=trajectoryAt(stop);
       advance(prev,{...safe,time:stop},before,stop);
       if(finished)break;
       hit=true;prev=safe;
       n=obstacleAt(trajectoryAt(upper),upper);
       const vx=Math.cos(prev.a),vy=Math.sin(prev.a),dot=vx*n.x+vy*n.y;

       const reflected=Math.atan2(vy-2*dot*n.y,vx-2*dot*n.x);
       // Before pushing the car clear, compare the distance traveled and
       // reflected heading with the normal limits of one gear lower.
       const carry=flight?Math.max(0,Math.min(before,controlResume)-flightStart):0;
       const traveled=speed*(before-carry)+(flight?.speed??0)*carry+flightBonusAt(before)-flightBonusAt(0);
       const change=reflected-start.a;
       const turn=Math.abs(Math.atan2(Math.sin(change),Math.cos(change)));
       const tooShort=traveled+1e-6<plan.recovery.min;
       const tooSharp=turn>plan.recovery.turnPerLength*traveled+1e-6;
       const frontal=dot<=-Math.SQRT1_2||tooShort||tooSharp;
       impact=frontal?'frontal':'glancing';
       const tangent=Math.atan2(n.y,n.x)+(vy*n.x-vx*n.y>=0?1:-1)*Math.PI/2;
       end={...plan.end,...prev,gear:frontal?1:Math.max(1,plan.end.gear-2),a:frontal?tangent:reflected};
       end.lastDistance=null;
       delete end.flight;
       // Rebound away from the surface, leaving clearance to steer next turn.
       for(let j=1;j<=16;j++){
         const q={...end,x:prev.x+j*.025*n.x,y:prev.y+j*.025*n.y};
         if(!contact(q,collisionCourse))end=ground(q,circuit);
       }
       if(contact(end,collisionCourse))end={...end,...prev,a:prev.a+Math.PI};
       break;
     }
     advance(prev,{...p,time},before,time);
     if(finished)break;
     prev=p;
     previousTime=time;
   }
   const automaticOnly=plan.start?.flight&&stop<=controlResume;
   const reserves=automaticOnly?plan.start:plan.end;
   end??={...reserves,flight:undefined,...trajectoryAt(stop)};
   if(end.flight===undefined)delete end.flight;
   const at=t=>{
     if(!hit)return trajectoryAt(Math.min(t,stop));
     if(t<=.8)return trajectoryAt(t*stop/.8);
     const f=(t-.8)*5;
     return ground({x:prev.x+(end.x-prev.x)*f,y:prev.y+(end.y-prev.y)*f,
       a:prev.a+Math.atan2(Math.sin(end.a-prev.a),Math.cos(end.a-prev.a))*f},circuit);
   };
   const carry=flight?Math.max(0,Math.min(stop,controlResume)-flightStart):0;
   const travel=speed*(stop-carry)+(flight?.speed??0)*carry+flightBonusAt(stop)-flightBonusAt(0);
   // The ramp adds distance without spending fuel or tires. Keep the actual
   // distance for the next gear selection, including across turn boundaries.
   if(!hit&&!automaticOnly&&Number.isFinite(end.lastDistance))
     end.lastDistance+=flightBonusAt(stop)-flightBonusAt(0);
   return {...plan,gear:plan.end.gear,end,at,next,lap,hit,impact,missedCurb,time:stop,finished,travel,
     ...(launchBonus===undefined?{}:{launchBonus}),
     ...(automaticOnly?{fuelCost:0,tireCost:0}:{}),
     ...(flightStart===undefined?{}:{flightStart,controlResume}),
     ...(touchdown>=0&&touchdown<=stop?{touchdown}:{})};
 }
 return {resolve,crosses,gateEvent,distanceToGate,contact,ground,controlStart};
})();
if(typeof module!=='undefined')module.exports=Race;
