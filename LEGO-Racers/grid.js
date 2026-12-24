const Grid=(()=>{
 const D=typeof module==='undefined'?Drive:require('./engine');
 const R=typeof module==='undefined'?Race:require('./race');
 const rad=Math.PI/180,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function start(circuit){
   let length=0,next=0;
   const line=[];
   for(const [x,y,degrees,g] of circuit.lineAI){
     const prev=line.at(-1),node={x,y,a:degrees*rad,g};
     if(prev){
       length+=dist(prev,node);
       if(next<circuit.gates.length&&R.crosses(prev,node,circuit.gates[next]))next++;
     }
     line.push({...node,length,next});
   }
   const cars=[0,1,-1].map((lane,id)=>({id,lane,state:{...D.initial(),y:lane*.94},next:0,finish:null}));
   return {cars,circuit,line};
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
   const scores=grid.cars.map(c=>locate(grid.line,c.state,c.next).s);
   return [...grid.cars].sort((a,b)=>{
     if(a.finish!==null&&b.finish!==null){
       const gap=a.finish-b.finish;
       return Math.abs(gap)<1e-6?a.id-b.id:gap;
     }
     return b.next-a.next||scores[b.id]-scores[a.id]||a.id-b.id;
   });
 }
 function near(a,b,margin=0){
   if(Math.abs(a.x-b.x)>1.1+margin||Math.abs(a.y-b.y)>1.1+margin)return false;
   const ax=.27*Math.cos(a.a),ay=.27*Math.sin(a.a),bx=.27*Math.cos(b.a),by=.27*Math.sin(b.a);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const x=a.x-b.x+i*ax-j*bx,y=a.y-b.y+i*ay-j*by;
     if(x*x+y*y<(.53+margin)**2)return true;
   }
   return false;
 }
 function contact(a,b){
   const steps=Math.ceil(32*(a.distance+b.distance));
   for(let j=1;j<=steps;j++){
     const t=j/steps;
     if((a.finished&&t>a.time)||(b.finished&&t>b.time))break;
     if(near(a.at(t),b.at(t)))return Math.max(0,j-4)/steps;
   }
   return Infinity;
 }
 function prepare(grid){
   for(const car of grid.cars){
     if(car.finish!==null)continue;
     const p=car.state;
     p.draft=grid.cars.some(other=>{
       if(other===car||other.finish!==null)return false;
       const q=other.state,dx=q.x-p.x,dy=q.y-p.y;
       const forward=dx*Math.cos(p.a)+dy*Math.sin(p.a);
       return forward>1&&forward<=3&&Math.abs(dy*Math.cos(p.a)-dx*Math.sin(p.a))<.5&&Math.cos(p.a-q.a)>.94;
     });
     if(!car.id)continue;
     const {index,s}=locate(grid.line,p,car.next);
     let k=index;
     while(k<grid.line.length-1&&grid.line[k].length-s<Math.max(.5,p.gear-1.6))k++;
     const gate=grid.circuit.gates[car.next];
     const along=(p.x-gate.x)*gate.dx+(p.y-gate.y)*gate.dy;
     // A missed gate needs an approach from behind, even at the figure-eight junction.
     if(along>=0&&grid.line[index].next>car.next)car.returning=true;
     if(along<-2)car.returning=false;
     const target=car.returning?{x:gate.x-3*gate.dx,y:gate.y-3*gate.dy,a:Math.atan2(gate.dy,gate.dx),g:1}:grid.line[k];
     const angle=Math.abs(wrap(Math.atan2(target.y-p.y,target.x-p.x)-p.a));
     car.gear=Math.max(1,p.gear-1,Math.min(angle>1?1:target.g,p.gear+1));
     car.target=target;
     const after=grid.line[k+1];
     const straight=!car.returning&&angle<.38&&Math.abs(wrap(target.a-p.a))<.32;
     // Look beyond the racing-line anchor when there is room to pass and brake.
     if(straight&&after&&Math.abs(wrap(after.a-target.a))<.1){
       const reach=D.limits(p,car.gear).high;
       const room=after.length-s-Math.max(1,car.gear-1);
       const boost=Math.min(reach,room,target.length-s+(car.lane>0 ? .5 : .35));
       if(after.length-s<=reach&&after.g>=car.gear-1)car.target=after;
       else if(boost>target.length-s){
         const extra=boost-(target.length-s);
         car.target={...target,x:target.x+extra*Math.cos(target.a),y:target.y+extra*Math.sin(target.a)};
       }
     }
     if(straight&&!after)car.target={...target,x:target.x+1.5*gate.dx,y:target.y+1.5*gate.dy};
   }
 }
 function choose(grid,car,others){
   const {state:p,gear:g,target,lane}=car,l=D.limits(p,g);
   const side=car.returning?0:lane*(lane>0?0.62:0.68);
   const x=target.x-side*Math.sin(target.a),y=target.y+side*Math.cos(target.a);
   const aim=wrap(Math.atan2(y-p.y,x-p.x)-p.a),heading=wrap(target.a-p.a)/2;
   const d=Math.hypot(x-p.x,y-p.y);
   const options=[];
   // When following closely, test a wider sweep on each side before braking.
   const passing=p.draft&&!car.returning&&Math.abs(heading)<.16;
   const angles=[aim,heading,(aim+heading)/2,0,aim-.16,aim+.16,-l.wide,l.wide];
   if(passing)angles.push(.21,-.21,.28,-.28,.35,-.35);
   for(const length of new Set([d,l.min,l.max,l.low,l.high,(l.min+l.max)/2])){
     for(const a of angles){
       const move=D.plan(p,g,length,a),q=move.end;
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
     const path=R.resolve(move,grid.circuit,car.next);
     const conflict=Math.min(...others.map(o=>contact(path,o)));
     const value=score+(path.hit?20:0)+(conflict<Infinity?40-24*conflict:0);
     if(value<cost){best=path;cost=value}
   }
   return best;
 }
 function stop(path,t,car,circuit){
   const p=path.at(t);
   let next=car.next,prev=car.state;
   const n=Math.ceil(path.distance*80*t);
   for(let i=1;i<=n;i++){
     const q=path.at(t*i/n);
     if(next<circuit.gates.length&&R.crosses(prev,q,circuit.gates[next]))next++;
     prev=q;
   }
   return {...path,at:u=>path.at(Math.min(t,u)),end:{...path.end,...p,gear:1},next,
     hit:true,impact:'car',finished:next===circuit.gates.length,time:t,stopped:true};
 }
 // At rest, clear the contact and give the driver a viable first-gear exit.
 // Recovery is separate from movement: it earns no progress through a gate.
 function separate(paths,circuit){
   paths.forEach((path,id)=>{
     if(!path.stopped||path.finished)return;
     const others=paths.filter(o=>o!==path&&!o.finished).map(o=>o.end);
     const start=path.end;
     if(!others.some(q=>near(start,q,.24)))return;
     const clear=(q,margin=0)=>!R.contact(q,circuit.props)&&!others.some(o=>near(q,o,margin));
     const closest=others.sort((a,b)=>dist(start,a)-dist(start,b))[0];
     const away=Math.atan2(start.y-closest.y,start.x-closest.x);
     let best=null,score=Infinity;
     for(const side of [0,.45,-.45,.95,-.95,1.5,-1.5]){
       for(const length of [.28,.45,.68,.9]){
         const x=length*Math.cos(away+side),y=length*Math.sin(away+side);
         if(x*Math.cos(start.a)+y*Math.sin(start.a)>.05)continue;
         for(const turn of [0,.4,-.4,.85,-.85,1.35,-1.35,1.8,-1.8]){
           const cost=length+Math.abs(turn)*.48+Math.abs(side)*.1;
           if(cost>=score)continue;
           const at=t=>({...start,x:start.x+x*t,y:start.y+y*t,a:start.a+turn*t});
           const q=at(1);
           if(!clear(q,.15)||circuit.gates.some(g=>R.crosses(start,q,g)||R.crosses(q,start,g)))continue;
           let safe=true;
           for(let j=1;j<12;j++)if(!clear(at(j/12))){safe=false;break}
           if(!safe)continue;
           const exit=[0,.6,-.6].findIndex(a=>{
             const move=D.plan(q,1,1,a);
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
   const path=paths[id];
   if(path.finished||path.push||time>=1)return;
   const steps=Math.max(16,Math.ceil(path.distance*(1-time)*80));
   const crosses=(p,q)=>circuit.gates.some(g=>R.crosses(p,q,g)||R.crosses(q,p,g));
   for(const amount of [.25,.18,.12,.06]){
     const at=t=>{
       const p=path.at(t);
       if(t<=time)return p;
       const f=Math.min(1,(t-time)/Math.min(.18,1-time)),d=amount*f*(2-f);
       return {...p,x:p.x+d*Math.cos(angle),y:p.y+d*Math.sin(angle)};
     };
     let prev=path.at(time),safe=true;
     for(let i=1;i<=steps;i++){
       const t=time+(1-time)*i/steps,p=path.at(t),q=at(t);
       if(R.contact(q,circuit.props)||crosses(p,q)||crosses(prev,q)||
          paths.some((other,j)=>j!==id&&near(q,other.at(t)))){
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
 function resolve(grid,move){
   const paths=[R.resolve(move,grid.circuit,grid.cars[0].next)];
   for(const car of rank(grid)){
     if(!car.id||car.finish!==null)continue;
     paths[car.id]=choose(grid,car,paths.filter(Boolean));
   }
   // Stop at the first contact, then check whether a third car runs into the pair.
   for(let round=0;round<3;round++){
     let first=Infinity,pair;
     paths.forEach((a,i)=>paths.forEach((b,j)=>{
       if(i>=j||a.stopped&&b.stopped)return;
       const t=contact(a,b);
       if(t<first){first=t;pair=[i,j]}
     }));
     if(!pair)break;
     // A rear-end contact should not pin the leading car against a moving pursuer.
     const [a,b]=pair,pa=paths[a].at(first),pb=paths[b].at(first);
     const ahead=(pb.x-pa.x)*Math.cos(pa.a)+(pb.y-pa.y)*Math.sin(pa.a);
     if(Math.cos(pa.a-pb.a)>.7&&Math.abs(ahead)>.25){
       const rear=ahead>0?a:b,lead=rear===a?b:a;
       const halted=stop(paths[rear],first,grid.cars[rear],grid.circuit);
       if(!paths[rear].stopped&&contact(halted,paths[lead])===Infinity){
         paths[rear]=halted;
         push(paths,lead,first,halted.end.a,grid.circuit);
         continue;
       }
     }
     // For a side contact the car moving into the other's flank is the striker.
     const normal=Math.atan2(pb.y-pa.y,pb.x-pa.x);
     const into=(i,p,dir)=>paths[i].stopped?0:paths[i].distance*Math.max(0,Math.cos(p.a-dir));
     const closing=into(a,pa,normal)-into(b,pb,normal+Math.PI);
     for(const i of pair)if(!paths[i].stopped)paths[i]=stop(paths[i],first,grid.cars[i],grid.circuit);
     if(Math.abs(closing)>.05)push(paths,closing>0?b:a,first,closing>0?pa.a:pb.a,grid.circuit);
   }
   separate(paths,grid.circuit);
   return paths;
 }
 function advance(grid,paths,turn){
   paths.forEach((path,i)=>{
     const car=grid.cars[i];
     if(car.next!==path.next)car.returning=false;
     car.state=path.end;car.next=path.next;
     if(path.finished)car.finish=turn-1+path.time;
   });
   prepare(grid);
 }
 return {start,prepare,resolve,advance,rank,near,separate,push};
})();
if(typeof module!=='undefined')module.exports=Grid;
