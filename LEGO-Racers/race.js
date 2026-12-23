const Race=(()=>{
 function crosses(a,b,g){
   const dot=p=>(p.x-g.x)*g.dx+(p.y-g.y)*g.dy;
   const start=dot(a),end=dot(b);
   if(start>=0||end<0)return false;
   const f=-start/(end-start);
   return Math.abs((a.y-g.y+(b.y-a.y)*f)*g.dx-(a.x-g.x+(b.x-a.x)*f)*g.dy)<=g.width/2;
 }
 // Three overlapping discs approximate the footprint of the chassis.
 function contact(p,props){
   for(const o of props){
     if(Math.abs(p.x-o.x)>o.w/2+.6||Math.abs(p.y-o.y)>o.h/2+.6)continue;
     for(const shift of [.27,0,-.27]){
       const x=p.x+shift*Math.cos(p.a)-o.x,y=p.y+shift*Math.sin(p.a)-o.y;
       const nx=x-Math.max(-o.w/2,Math.min(x,o.w/2));
       const ny=y-Math.max(-o.h/2,Math.min(y,o.h/2));
       const d=Math.hypot(nx,ny);
       if(d<.235)return {x:nx/(d||1),y:ny/(d||1)};
     }
   }
 }
 function resolve(plan,circuit,next){
   const steps=Math.ceil(plan.distance*80);
   let prev=plan.at(0),stop=1,hit=false,end=plan.end;
   for(let i=1;i<=steps;i++){
     const p=plan.at(i/steps),n=contact(p,circuit.props);
     if(n){
       stop=(i-1)/steps;hit=true;
       const vx=Math.cos(prev.a),vy=Math.sin(prev.a),dot=vx*n.x+vy*n.y;
       const frontal=dot< -Math.SQRT1_2;
       const reflected=Math.atan2(vy-2*dot*n.y,vx-2*dot*n.x);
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
     if(crosses(prev,p,circuit.gates[next])){
       next++;
       if(next===circuit.gates.length){stop=i/steps;end={...end,...p};break}
     }
     prev=p;
   }
   const at=t=>{
     if(!hit)return plan.at(t*stop);
     if(t<=.8)return plan.at(t*stop/.8);
     const f=(t-.8)*5;
     return {x:prev.x+(end.x-prev.x)*f,y:prev.y+(end.y-prev.y)*f,
       a:prev.a+Math.atan2(Math.sin(end.a-prev.a),Math.cos(end.a-prev.a))*f};
   };
   return {...plan,end,at,next,hit,finished:next===circuit.gates.length};
 }
 return {resolve,crosses,contact};
})();
if(typeof module!=='undefined')module.exports=Race;
