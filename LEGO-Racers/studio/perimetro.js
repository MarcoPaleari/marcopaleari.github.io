// A perimeter lap in centimetres, with one movable landmark at each main bend.
const Perimetro=(()=>{
 const base=typeof module==='undefined'?Bedroom:require('./track');
 const W=typeof module==='undefined'?World:require('../world');
 const {unit,startX,startY}=base;
 const rad=Math.PI/180;
 const x=cm=>(cm-startX)/unit,y=cm=>(cm-startY)/unit;
 const lineAI=[],commands=['M0 0'],arrows=[];
 let cx=startX,cy=startY,heading=0;
 const anchor=gear=>lineAI.push([x(cx),y(cy),heading,gear]);
 const arrow=()=>arrows.push([x(cx),y(cy),heading*rad]);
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

 anchor(0);
 // Climb into the open space between the chair and the bookcase.
 straight(10,1);
 bend(34,-40);
 straight(57,1);
 bend(34,40);arrow();
 bend(33,90);
 straight(178-cy);arrow();
 bend(28,-30);
 straight((30-56*(1-Math.cos(30*rad)))/Math.sin(30*rad),1);
 bend(28,30);
 straight(296-cy);arrow();
 bend(36,90);
 // The long straight spans the foot of the room.
 straight(cx-205,4);arrow();
 straight(cx-65,2);
 bend(32,90);
 straight(cy-254);arrow();
 bend(27,90);
 straight(101-cx,1);
 bend(30,-90);
 straight(cy-181,1);
 bend(24,90);
 straight(startX-cx+21);
 const line=commands.slice(0,-1).concat('Z').join(' ');

 const landmarks=[
   ['stack',297,135,32,24,45,'Pila di libri'],
   ['blocks',325,301,23,23,135,'Secchiello'],
   ['box',67,296,45,33,225,'Scatola'],
   ['book',80,253,29,22,315,'Quaderno']
 ];
 const obstacles=landmarks.map(([type,cx,cy,w,h])=>({type,x:x(cx),y:y(cy),w:w/unit,h:h/unit}));
 const gates=landmarks.map(([,cx,cy,,,angle,name],i)=>{
   const dx=Math.cos(angle*rad),dy=Math.sin(angle*rad);
   return {x:x(cx),y:y(cy),dx,dy,turn:1,name,curb:W.cornerCurb(obstacles[i],dx,dy,unit)};
 });
 return {...base,name:'Perimetro',lineAI,line,arrows,
   gates:[...gates,base.gates.at(-1)],
   props:[
     ...obstacles,
     ...base.props.filter(({type})=>type!=='bridge'&&!landmarks.some(([landmark])=>type===landmark))
   ]
 };
})();
if(typeof module!=='undefined')module.exports=Perimetro;
