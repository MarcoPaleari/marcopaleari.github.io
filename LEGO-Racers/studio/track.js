// Room coordinates are centimetres. The driving engine uses 25 cm car lengths.
const Bedroom=(()=>{
 const x=cm=>(cm-200)/25,y=cm=>(cm-157)/25;
 const rect=(type,cx,cy,w,h)=>({type,x:x(cx),y:y(cy),w:w/25,h:h/25});
 const landmarks=[
   ['stack',291,202,32,24,45,'Pila di libri'],
   ['ball',286,264,23,23,135,'Palla'],
   ['box',165,260,45,33,225,'Scatola'],
   ['book',166,203,29,22,315,'Quaderno']
 ];
 const r=31,diag=r*Math.SQRT1_2;
 const anchors=[
   [200,157,0,0],[250,157,0,2],[299,157,0,1],
   [299+diag,188-diag,45,1],[330,188,90,1],[330,234,90,2],[330,279,90,1],
   [299+diag,279+diag,135,1],[299,310,180,1],[252,310,180,2],[206,310,180,2],[159,310,180,1],
   [159-diag,279+diag,225,1],[128,279,270,1],[128,233,270,2],[128,188,270,1],
   [159-diag,188-diag,315,1],[159,157,360,1],[200,157,360,2],[221,157,360,2]
 ];
 const rad=Math.PI/180;
 const gates=landmarks.map(([,cx,cy,w,h,angle,name])=>({
   x:x(cx),y:y(cy),dx:Math.cos(angle*rad),dy:Math.sin(angle*rad),turn:1,name,
   clearance:Math.hypot(w,h)/50
 }));
 gates.push({x:0,y:0,dx:1,dy:0,width:3.1});
 const line='M0 0 H3.96 A1.24 1.24 0 0 1 5.2 1.24 V4.88 A1.24 1.24 0 0 1 3.96 6.12 H-1.64 A1.24 1.24 0 0 1 -2.88 4.88 V1.24 A1.24 1.24 0 0 1 -1.64 0 Z';
 return {
   name:'Cameretta',
   bounds:[x(0),x(380),y(0),y(352)],
   lineAI:anchors.map(([cx,cy,angle,gear])=>[x(cx),y(cy),angle,gear]),
   line,
   arrows:anchors.filter((_,i)=>[1,5,9,14].includes(i)).map(([cx,cy,angle])=>[x(cx),y(cy),angle*rad]),
   gates,
   props:[
     ...landmarks.map(([type,cx,cy,w,h])=>rect(type,cx,cy,w,h)),
     rect('bed',52,104.5,104,209),
     rect('desk',204.5,34,201,68),
     rect('chair',232,92.5,48,45),
     rect('shelf',363,93.5,34,125),
     rect('wall',190,-2.5,390,5),
     rect('wall',190,354.5,390,5),
     rect('wall',-2.5,176,5,352),
     rect('wall',382.5,176,5,352)
   ]
 };
})();
if(typeof module!=='undefined')module.exports=Bedroom;
