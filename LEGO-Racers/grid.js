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
 function near(a,b){
   if(Math.abs(a.x-b.x)>1.1||Math.abs(a.y-b.y)>1.1)return false;
   const ax=.27*Math.cos(a.a),ay=.27*Math.sin(a.a),bx=.27*Math.cos(b.a),by=.27*Math.sin(b.a);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const x=a.x-b.x+i*ax-j*bx,y=a.y-b.y+i*ay-j*by;
     if(x*x+y*y<.47*.47)return true;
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
   }
 }
 function choose(grid,car,others){
   const {state:p,gear:g,target,lane}=car,l=D.limits(p,g);
   const side=car.returning?0:lane*.8;
   const x=target.x-side*Math.sin(target.a),y=target.y+side*Math.cos(target.a);
   const aim=wrap(Math.atan2(y-p.y,x-p.x)-p.a),heading=wrap(target.a-p.a)/2;
   const d=Math.hypot(x-p.x,y-p.y);
   const options=[];
   for(const length of new Set([d,l.min,l.max,l.low,l.high,(l.min+l.max)/2])){
     for(const a of [aim,heading,(aim+heading)/2,0,aim-.16,aim+.16,-l.wide,l.wide]){
       const move=D.plan(p,g,length,a),q=move.end;
       const facing=Math.abs(aim)>1.25?p.a+aim:target.a;
       const score=Math.hypot(q.x-x,q.y-y)+1.4*Math.abs(wrap(q.a-facing))+.045*(move.tireCost+move.fuelCost);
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
         paths[rear]=halted;continue;
       }
     }
     for(const i of pair)if(!paths[i].stopped)paths[i]=stop(paths[i],first,grid.cars[i],grid.circuit);
   }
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
 return {start,prepare,resolve,advance,rank,near};
})();
if(typeof module!=='undefined')module.exports=Grid;
