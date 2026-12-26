// Fast racing lines from the two starting lanes, in gear, chord and steering degrees.
const LapAI=(()=>{
 const lines={
   Cameretta:[
     [
       [1,3.2,0],[2,3.7,5],[3,3.6,35],[4,6.2,27.5],[5,7.2,20],[4,5.7,27.5],
       [4,5.7,27.5],[4,6.2,27.5],[5,7.2,0]
     ],
     [
       [1,3.2,0],[2,3.7,0],[3,5.2,35],[4,6.2,25],[5,7.2,20],[5,7.2,20],
       [4,6.2,27.5],[4,6.2,27.5],[5,7.2,20]
     ],
   ],
   Incrocio:[
     [
       [1,3.2,0],[2,4.2,5],[2,3.2,45],[3,4.7,35],[4,6.2,20],[3,4.7,-35],
       [2,3.7,-45],[3,5.2,-20],[4,6.2,-15],[3,5.2,-35],[3,3,-35],[4,6.2,-20],
       [3,5.2,35],[2,3.2,45],[3,4.7,35]
     ],
     [
       [1,3.2,0],[2,4.2,10],[3,4.7,35],[3,2.5,35],[4,6.2,20],[4,6.2,-15],
       [3,4.2,-35],[3,4.7,-35],[4,6.2,-15],[5,7.2,-20],[4,3.5,-27.5],[3,2.5,-35],
       [4,6.2,-15],[4,6.2,25],[3,2,35],[4,6.2,27.5],[5,6.2,10]
     ],
   ],
   Perimetro:[
     [
       [1,1.6,0],[2,3.7,-37.5],[2,4.2,45],[3,4.7,35],[4,6.2,-5],[4,6.2,27.5],
       [4,6.2,27.5],[5,7.2,-5],[5,7.2,5],[4,4.6,27.5],[3,5.2,35],[4,6.2,25],
       [5,7.2,-12.5]
     ],
     [
       [1,1.6,-5],[2,4.2,-20],[2,4.2,45],[3,3.6,35],[4,6.2,-27.5],[4,6.2,27.5],
       [3,3,35],[4,6.2,0],[5,7.2,0],[5,7.2,0],[4,3,27.5],[3,5.2,35],
       [4,6.2,27.5],[5,7.2,-10],[6,7.2,0]
     ],
   ],
 };
 const D=typeof module==='undefined'?Drive:require('../engine');
 const R=typeof module==='undefined'?Race:require('../race');
 const rad=Math.PI/180;
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const error=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)+2*Math.abs(wrap(a.a-b.a));
 function recording(circuit,car){
   const moves=lines[circuit.name]?.[car.id-1];
   if(!moves)return;
   let state={...car.state},next=0,length=0;
   const samples=[],legs=[];
   for(const [gear,distance,angle] of moves){
     const offset=angle*rad;
     const plan=D.plan(state,gear,distance,offset);
     const path=R.resolve(plan,circuit,next);
     if(path.hit)return;
     legs.push({state,next,gear,distance,offset});
     const steps=Math.ceil(plan.distance*4);
     for(let i=0;i<steps;i++){
       const t=i/steps,p=path.at(t);
       if(i&&next<circuit.gates.length&&R.crosses(samples.at(-1),p,circuit.gates[next]))next++;
       samples.push({...p,next,length:length+Math.min(t,path.time)*distance,gear});
       if(t>=path.time)break;
     }
     state=path.end;next=path.next;length+=path.time*distance;
   }
   samples.push({...state,next,length,gear:state.gear});
   if(next===circuit.gates.length)return {legs,samples};
 }
 function steer(grid,car,others,contact,committedGear){
   const line=car.recording;
   if(!line)return;
   const {state,next}=car;
   const safe=path=>!path.hit&&others.every(other=>contact(path,other)===Infinity);
   for(const leg of line.legs){
     if(leg.next!==next||state.gear!==leg.state.gear||error(state,leg.state)>.015||
       (committedGear&&leg.gear!==committedGear))continue;
     const plan=D.plan(state,leg.gear,leg.distance,leg.offset);
     if(plan.distance!==leg.distance||plan.offset!==leg.offset)break;
     const path=R.resolve(plan,grid.circuit,next);
     if(safe(path))return path;
     break;
   }

   // Find a point ahead on the same gate interval, even at the crossing.
   if(car.returning)return;
   const candidates=line.samples.filter(p=>p.next===next);
   let position,closest=Infinity;
   for(const p of candidates){
     const score=error(p,state);
     if(score<closest){position=p;closest=score}
   }
   if(!position||closest>5)return;
   const ahead=line.samples.filter(p=>p.length>position.length+.2&&p.length<=position.length+Math.min(9,state.gear+4.4));
   if(!ahead.length)return;
   const options=[],seen=new Set();
   const firstGear=committedGear??Math.max(1,state.gear-1);
   const lastGear=committedGear??Math.min(6,state.gear+1);
   for(let gear=firstGear;gear<=lastGear;gear++){
     const l=D.limits(state,gear);
     for(const target of ahead){
       const aim=wrap(Math.atan2(target.y-state.y,target.x-state.x)-state.a);
       const turn=wrap(target.a-state.a)/2;
       const range=Math.hypot(target.x-state.x,target.y-state.y);
       for(const d of [range,l.low,l.high]){
         for(const angle of [aim,turn,(aim+turn)/2,aim-.08,aim+.08]){
           const move=D.plan(state,gear,d,angle);
           const key=[gear,Math.round(move.distance*30),Math.round(move.offset*100)].join('/');
           if(seen.has(key))continue;
           seen.add(key);
           let score=Infinity;
           for(const goal of ahead){
             const cost=error(move.end,goal)+.23*Math.abs(gear-goal.gear)-.68*(goal.length-position.length);
             if(cost<score)score=cost;
           }
           options.push({move,score:score+.01*(move.tireCost+move.fuelCost)});
         }
       }
     }
   }
   for(const {move} of options.sort((a,b)=>a.score-b.score).slice(0,40)){
     const path=R.resolve(move,grid.circuit,next);
     if(safe(path))return path;
   }
 }
 return {recording,steer};
})();
if(typeof module!=='undefined')module.exports=LapAI;
