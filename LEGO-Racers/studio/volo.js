// A room-scale lap. The guide sketches the centre of each passage for the
// map and the local planner. Driving arcs are generated from each car's state.
const Volo=(()=>{
 const base=typeof module==='undefined'?Bedroom:require('./track');
 const bedside=typeof module==='undefined'?bedsideGeometry(true):require('./desk').bedsideGeometry(true);
 const unit=base.unit,startX=207,startY=42;
 const x=cm=>(cm-startX)/unit,y=cm=>(cm-startY)/unit,z=cm=>cm/unit;
 const rad=Math.PI/180;
 const surface=(kind,left,right,top,bottom,height,axis)=>({
   kind,x:x((left+right)/2),y:y((top+bottom)/2),w:z(right-left),h:z(bottom-top),
   z:Array.isArray(height)?height.map(z):z(height),...(axis?{axis}:{})
 });
 const surfaces=[
   surface('bed',9,105,14,207,52),
   surface('nightstand',105,153,6,50,59.2),
   surface('desk',164,301,6,68,76),
   surface('book1',85,105,25,50,[52,59.2],'x'),
   surface('book2',140,164,25,50,[59.2,76],'x'),
   surface('ramp',32,78,207,272,[52,0],'y')
 ];
 const jump={x:x(278.75),y:y(68),width:z(44.5)};
 const gate=(name,cx,cy,dx,dy,width,height={})=>({
   name,x:x(cx),y:y(cy),dx,dy,width:z(width),...height
 });
 const guideGates=[
   gate('Salto dalla scrivania',273,68,0,1,33,{minZ:z(75),requiresJump:true}),
   gate('Parquet',240,250,0,1,260,{maxZ:z(2)}),
   gate('Ingresso della rampa',55,268,0,-1,38,{maxZ:z(6)}),
   gate('Rampa ai piedi del letto',55,235,0,-1,46,{minZ:z(24)}),
   gate('Letto',54,189,0,-1,81,{minZ:z(51)}),
   gate('Libro verso il comodino',97,37.5,1,0,25,{minZ:z(55)}),
   gate('Libro verso la scrivania',157,37.5,1,0,25,{minZ:z(70)}),
   gate('Traguardo',207,42,1,0,62,{minZ:z(75)})
 ];
 const legacyGates=[
   gate('Salto dalla scrivania',256.5,68,0,1,0,
     {minZ:z(75),requiresJump:true,turn:1,displayTurn:1}),
   gate('Curva fondo stanza',210,260,0,1,0,{turn:1,displayTurn:2}),
   gate('Curva fondo stanza',210,260,-1,0,0,{turn:1,displayTurn:2,hidden:true}),
   guideGates.at(-1)
 ];
 const gates=[legacyGates[0],
   gate('Curva fondo stanza',210,260,0,1,0,
     {turn:1,curb:{inner:z(7.5),outer:z(10.5)},displayTurn:2}),
   guideGates.at(-1)];
 const elevated=['bed','nightstand','desk'];
 const solid=(cx,cy,w,h,lo,hi,radius)=>({
   type:'solid',x:x(cx),y:y(cy),w:z(w),h:z(h),z0:z(lo),z1:z(hi),
   ...(radius?{radius:z(radius)}:{})
 });
 const c=bedside.clock,l=bedside.lamp;
 const bedsideSolids=[
   solid(c.x,c.y,c.w,c.d,c.z,c.z+c.h),
   // The front panel projects beyond the case.
   solid(c.x,c.y+6.3,20.7,.65,c.z+.5,c.z+7.3),
   solid(l.x,l.y,2*l.base,2*l.base,l.z,l.z+3.1,l.base),
   solid(l.x,l.y,1.38,1.38,l.z+3.1,l.z+21,.69),
   solid(l.shadeX,l.shadeY,2*l.shadeRadius,2*l.shadeRadius,l.shadeZ,l.shadeZ+5.4,l.shadeRadius),
   solid(l.shadeX,l.shadeY,10,10,l.shadeZ+5.4,l.shadeZ+9.1,5)
 ];
 const props=base.props
   .filter(({type})=>!['bridge','stack','ball','blocks','box','book','basket'].includes(type))
   .map(o=>{
     const [dx,dy]=o.type==='chair'?[-4,-6]:[0,0];
     const relocate=p=>({...p,x:x(p.x*unit+base.startX+dx),y:y(p.y*unit+base.startY+dy)});
     return {
       ...relocate(o),
       ...(elevated.includes(o.type)?{driveSurface:true}:{}),
       ...(o.supports?{supports:o.supports.map(relocate)}:{})
     };
   }).concat(bedsideSolids);

 const lineAI=[],commands=[],arrows=[];
 let cx=startX,cy=startY,heading=0;
 function anchor(gear){
   lineAI.push([x(cx),y(cy),heading,gear]);
 }
 function straight(distance,gear=2){
   const steps=Math.ceil(distance/22);
   const dx=distance*Math.cos(heading*rad),dy=distance*Math.sin(heading*rad);
   const fromX=cx,fromY=cy;
   for(let i=1;i<=steps;i++){
     cx=fromX+dx*i/steps;cy=fromY+dy*i/steps;
     anchor(gear);
   }
   commands.push(`L${x(cx)} ${y(cy)}`);
 }
 function bend(radius,degrees){
   const signedRadius=Math.sign(degrees)*radius;
   for(let i=0;i<3;i++){
     const previous=heading*rad;
     heading+=degrees/3;
     const end=heading*rad;
     cx+=signedRadius*(Math.sin(end)-Math.sin(previous));
     cy+=signedRadius*(Math.cos(previous)-Math.cos(end));
     anchor(1);
   }
   commands.push(`A${z(radius)} ${z(radius)} 0 0 ${degrees>0?1:0} ${x(cx)} ${y(cy)}`);
 }
 function arrow(){arrows.push([x(cx),y(cy),heading*rad])}
 anchor(0);commands.push('M0 0');
 straight(40,1);
 bend(26,90);
 // Draw a representative flight segment. Each driving arc determines its own landing.
 cy+=88;anchor(1);commands.push(`L${x(cx)} ${y(cy)}`);arrow();
 straight(117,3);
 bend(41,90);
 straight(139,3);arrow();
 bend(38,90);
 straight(100,3);arrow();
 straight(110,3);arrow();
 bend(29.5,90);
 straight(30,1);arrow();
 straight(36,1);
 // The two books cross the narrow end of the furniture at y=37.5.
 // Move towards the middle of the desk before the start line.
 straight(9,1);
 straight(13,2);
 bend(20,30);
 straight(6.6,1);
 bend(20,-30);
 straight(startX-cx+14,2);
 const track={name:'Volo',layoutId:'volo-3',unit,startX,startY,bounds:[x(0),x(380),y(0),y(352)],
   surfaces,jump,gates,guideGates,props,lineAI,line:commands.join(' '),arrows};
 track.previous={...track,layoutId:'volo-2-turns',gates:legacyGates};
 return track;
})();
if(typeof module!=='undefined')module.exports=Volo;

