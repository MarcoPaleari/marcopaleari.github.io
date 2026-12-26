const Race=(()=>{
 const W=typeof module==='undefined'?World:require('./world');
 function gateEvent(a,b,g){
   const dot=p=>(p.x-g.x)*g.dx+(p.y-g.y)*g.dy;
   const start=dot(a),end=dot(b);
   if(start>=0||end<0)return;
   const f=-start/(end-start);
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
 function contact(p,props){return W.contact(p,props)}
 function resolve(plan,circuit,next){
   const steps=Math.ceil(plan.distance*80);
   const start=plan.at(0);
   let prev=start,stop=1,hit=false,end=plan.end,impact=null,missedCurb=false;
   for(let i=1;i<=steps;i++){
     const p=plan.at(i/steps); let n=contact(p,circuit.props);
     if(n){
       stop=(i-1)/steps;hit=true;
       // Refine the contact so the step size does not decide the penalty.
       let upper=i/steps;
       for(let j=0;j<14;j++){
         const mid=(upper+stop)/2;
         if(contact(plan.at(mid),circuit.props))upper=mid;
         else stop=mid;
       }
       prev=plan.at(stop);
       n=contact(plan.at(upper),circuit.props);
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
         if(!contact(q,circuit.props))end=q;
       }
       if(contact(end,circuit.props))end={...end,...prev,a:prev.a+Math.PI};
       break;
     }
     const event=gateEvent(prev,p,circuit.gates[next]);
     if(event==='missedCurb')missedCurb=true;
     if(event==='crossed'){
       missedCurb=false;
       next++;
       if(next===circuit.gates.length){
         // Compare same-turn finishes using the actual crossing, not the sample index.
         const gate=circuit.gates[next-1];
         let lo=(i-1)/steps,hi=i/steps;
         for(let j=0;j<20;j++){
           const mid=(lo+hi)/2,q=plan.at(mid);
           if((q.x-gate.x)*gate.dx+(q.y-gate.y)*gate.dy>=0)hi=mid;
           else lo=mid;
         }
         stop=hi;end={...end,...plan.at(stop)};break;
       }
     }
     prev=p;
   }
   const at=t=>{
     if(!hit)return plan.at(Math.min(t,stop));
     if(t<=.8)return plan.at(t*stop/.8);
     const f=(t-.8)*5;
     return {x:prev.x+(end.x-prev.x)*f,y:prev.y+(end.y-prev.y)*f,
       a:prev.a+Math.atan2(Math.sin(end.a-prev.a),Math.cos(end.a-prev.a))*f};
   };
   return {...plan,end,at,next,hit,impact,missedCurb,time:stop,finished:next===circuit.gates.length};
 }
 return {resolve,crosses,gateEvent,contact};
})();
if(typeof module!=='undefined')module.exports=Race;
