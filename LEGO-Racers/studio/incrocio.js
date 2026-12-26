// Both lobes use the same starting grid and furniture as Cameretta.
const Incrocio=(()=>{
 const base=typeof module==='undefined'?Bedroom:require('./track');
 const W=typeof module==='undefined'?World:require('../world');
 const {unit,startX,startY}=base;
 const rad=Math.PI/180;
 const x=cm=>(cm-startX)/unit,y=cm=>(cm-startY)/unit;
 const lineAI=[],commands=['M0 0'];
 let cx=startX,cy=startY,heading=0;
 function anchor(gear){lineAI.push([x(cx),y(cy),heading,gear])}
 function straight(distance,gear=2){
   cx+=distance*Math.cos(heading*rad);
   cy+=distance*Math.sin(heading*rad);
   anchor(gear);
   commands.push(`L${x(cx)} ${y(cy)}`);
 }
 function bend(radius,degrees){

   const signedRadius=Math.sign(degrees)*radius;
   for(let i=0;i<2;i++){
     const previous=heading*rad;
     heading+=degrees/2;
     const end=heading*rad;
     cx+=signedRadius*(Math.sin(end)-Math.sin(previous));
     cy+=signedRadius*(Math.cos(previous)-Math.cos(end));
     anchor(1);
   }
   commands.push(`A${radius/unit} ${radius/unit} 0 0 ${degrees>0?1:0} ${x(cx)} ${y(cy)}`);
 }
 const arrows=[];
 const arrow=()=>arrows.push([x(cx),y(cy),heading*rad]);
 anchor(0);
 straight(54);arrow();straight(55,1);
 bend(25,90);straight(22,1);bend(25,90);
 straight(82);arrow();straight(84,1);
 bend(22,-90);straight(37,1);bend(22,-90);
 straight(83);arrow();straight(86,1);
 bend(25,-90);straight(22,1);bend(25,-90);
 // The second westbound pass crosses the first between the four landmarks.
 straight(32,1);bend(30,15);
 straight((12-60*(1-Math.cos(15*rad)))/Math.sin(15*rad),1);arrow();
 bend(30,-15);straight(cx-153,1);
 bend(25,90);straight(19,1);bend(25,90);
 straight(47);
 const line=commands.join(' ');
 straight(21);
 const gates=[[0,90,1],[2,90,-1],[1,270,-1],[3,270,1]].map(([index,angle,turn])=>{
   const dx=Math.cos(angle*rad),dy=Math.sin(angle*rad);
   return {...base.gates[index],dx,dy,turn,curb:W.cornerCurb(base.props[index],dx,dy,unit)};
 });
 gates.push(base.gates.at(-1));
 return {...base,name:'Incrocio',lineAI,arrows,gates,line};
})();
if(typeof module!=='undefined')module.exports=Incrocio;
