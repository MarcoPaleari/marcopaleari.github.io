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
     const heading=Math.atan2(g.dy,g.dx);
     const a0=a.a??heading,a1=b.a??heading,change=a1-a0;
     const angle=a0+f*Math.atan2(Math.sin(change),Math.cos(change));
     const outside=-side*g.turn;
     if(outside>=g.curb.outer+W.carReach(angle,g.dx,g.dy))return 'crossed';
     if(outside>0)return 'missedCurb';
   }else if(g.turn?side*g.turn<0:Math.abs(side)<=g.width/2){
     return 'crossed';
   }
 }
 function crosses(a,b,g){return gateEvent(a,b,g)==='crossed'}
 function ground(p,circuit){
   return circuit.surfaces?{...p,z:W.height(p,circuit.props,circuit.surfaces)}:p;
 }
 function contact(p,course){
   return Array.isArray(course)?W.contact(p,course):W.contact(p,course.props,course.surfaces,course.jump);
 }
 function resolve(plan,circuit,next,{lap=1,laps=1,until=1}={}){
   const jump=circuit.jump;
   const steps=Math.ceil(plan.distance*80);
   const drivingAt=circuit.surfaces?t=>ground(plan.at(t),circuit):plan.at;
   let trajectoryAt=drivingAt,flightStart;
   const start=trajectoryAt(0);
   let prev=start,stop=until,hit=false,end={...plan.end,...trajectoryAt(until)},impact=null,missedCurb=false,finished=false;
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
         finished=true;stop=hi;end={...end,...trajectoryAt(stop)};
         return;
       }
       lap++;next=0;
     }
     if(hi<to.time)advance(trajectoryAt(hi),to,hi,to.time);
   }
   for(let i=1;i<=steps;i++){
     const time=Math.min(i/steps,until),before=(i-1)/steps;
     if(time<=before)break;
     const p=drivingAt(time);
     const jumpHeight=jump&&prev.y<jump.y&&p.y>=jump.y&&prev.z>0;
     if(jumpHeight){
       let lo=before,hi=time;
       for(let j=0;j<20;j++){
         const mid=(lo+hi)/2;
         if(drivingAt(mid).y>=jump.y)hi=mid;
         else lo=mid;
       }
       const launch={...drivingAt(lo),y:jump.y};
       // Drive.plan takes one turn and traces a circular arc at constant
       // speed. Its distance is the chord, so recover the arc length.
       const speed=plan.offset===0?plan.distance:plan.distance*plan.offset/Math.sin(plan.offset);
       const fallTime=Math.sqrt(2*launch.z/jump.gravity);
       const run=speed*fallTime;
       const dx=run*Math.cos(launch.a),dy=run*Math.sin(launch.a);
       const landing=ground({x:launch.x+dx,y:launch.y+dy,a:launch.a},circuit);
       const [left,right,top,bottom]=circuit.bounds;
       const onParquet=landing.z===0&&landing.x>left&&landing.x<right&&landing.y>top&&landing.y<bottom;
       if(W.jumpOpening(launch,jump)&&onParquet&&!contact(landing,circuit)){
         advance(prev,{...launch,time:lo,launching:true},before,lo);
         if(finished)break;
         flightStart=lo/(lo+fallTime);
         trajectoryAt=t=>{
           if(t<=flightStart)return drivingAt(flightStart===0?0:t*lo/flightStart);
           const u=(t-flightStart)/(1-flightStart);
           return {x:launch.x+dx*u,y:launch.y+dy*u,a:launch.a,
             z:launch.z+(landing.z-launch.z)*u*u};
         };
         stop=1;
         end={...end,...landing};
         prev=launch;
         const samples=Math.max(1,Math.ceil(run*80));
         for(let j=1;j<=samples&&!finished;j++){
           const t=flightStart+(1-flightStart)*j/samples;
           const q=trajectoryAt(t);
           advance(prev,{...q,time:t},flightStart+(1-flightStart)*(j-1)/samples,t);
           prev=q;
         }
         break;
       }
     }
     const collisionCourse=jumpHeight?{...circuit,jump:undefined}:circuit;
     let n=contact(p,collisionCourse);
     if(n){
       // Refine the contact so the step size does not decide the penalty.
       stop=before;
       let upper=time;
       for(let j=0;j<14;j++){
         const mid=(upper+stop)/2;
         if(contact(trajectoryAt(mid),collisionCourse))upper=mid;
         else stop=mid;
       }
       const safe=trajectoryAt(stop);
       advance(prev,{...safe,time:stop},before,stop);
       if(finished)break;
       hit=true;prev=safe;
       n=contact(trajectoryAt(upper),collisionCourse);
       const vx=Math.cos(prev.a),vy=Math.sin(prev.a),dot=vx*n.x+vy*n.y;

       const reflected=Math.atan2(vy-2*dot*n.y,vx-2*dot*n.x);
       // Before pushing the car clear, compare the effective chord and
       // reflected heading with the normal limits of one gear lower.
       const chord=Math.hypot(prev.x-start.x,prev.y-start.y);
       const change=reflected-start.a;
       const turn=Math.abs(Math.atan2(Math.sin(change),Math.cos(change)));
       const tooShort=chord+1e-6<plan.recovery.min;
       const tooSharp=turn>plan.recovery.turn+1e-6;
       const frontal=dot<=-Math.SQRT1_2||tooShort||tooSharp;
       impact=frontal?'frontal':'glancing';
       const tangent=Math.atan2(n.y,n.x)+(vy*n.x-vx*n.y>=0?1:-1)*Math.PI/2;
       end={...end,...prev,gear:frontal?1:Math.max(1,end.gear-2),a:frontal?tangent:reflected};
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
   }
   const at=t=>{
     if(!hit)return trajectoryAt(Math.min(t,stop));
     if(t<=.8)return trajectoryAt(t*stop/.8);
     const f=(t-.8)*5;
     return ground({x:prev.x+(end.x-prev.x)*f,y:prev.y+(end.y-prev.y)*f,
       a:prev.a+Math.atan2(Math.sin(end.a-prev.a),Math.cos(end.a-prev.a))*f},circuit);
   };
   return {...plan,gear:plan.end.gear,end,at,next,lap,hit,impact,missedCurb,time:stop,finished,
     ...(flightStart===undefined?{}:{flightStart})};
 }
 return {resolve,crosses,gateEvent,contact,ground};
})();
if(typeof module!=='undefined')module.exports=Race;
