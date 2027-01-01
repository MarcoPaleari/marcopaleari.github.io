// Room coordinates are centimetres. Each driving unit is one car length.
const Bedroom=(()=>{
 const W=typeof module==='undefined'?World:require('../world');
 const unit=12.5,startX=200,startY=157;
 const x=cm=>(cm-startX)/unit,y=cm=>(cm-startY)/unit;
 const rect=(type,cx,cy,w,h)=>({type,x:x(cx),y:y(cy),w:w/unit,h:h/unit});
 const foot=(cx,cy,r)=>({x:x(cx),y:y(cy),w:2*r/unit,h:2*r/unit,radius:r/unit});
 const pedestal=(cx,back,front,w)=>[-1,1].flatMap(sign=>
   [back+4,front-4.1].map(cy=>foot(cx+sign*(w/2-3.4),cy,2.32)));
 const chairAngle=-.24;
 const chairFeet=[-1,1].flatMap(i=>[-1,1].map(j=>{
   const cx=i*18.05,cy=j*15.42;
   return foot(232+cx*Math.cos(chairAngle)-cy*Math.sin(chairAngle),
     94+cx*Math.sin(chairAngle)+cy*Math.cos(chairAngle),1.33);
 }));
 const furniture=[
   {...rect('bed',52,104.5,104,209),
     supports:[11,94].map(cx=>foot(cx,9.1,1.7)).concat([11,94].map(cx=>foot(cx,201.8,1.57)))},
   {...rect('desk',232.5,37,137,62),supports:[182.6,282.4].flatMap(cx=>pedestal(cx,8,65.5,32))},
   {...rect('nightstand',129,28,48,44),supports:pedestal(129,7.6,47.8,44.6)},
   {...rect('chair',232,94,50,48),supports:chairFeet},
   // The basket lid and handles sit above the car. Only the rounded wicker base is at driving height.
   {...rect('basket',50,187,46,28),corner:3/unit},
   rect('shelf',363,93.5,34,125)
 ];
 const bridge={...rect('bridge',165,130,70,22),z:5.4/unit};
 const landmarks=[
   ['stack',291,202,32,24,45,'Pila di libri'],
   ['blocks',286,264,23,23,135,'Secchiello'],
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
 const gates=landmarks.map(([type,cx,cy,w,h,angle,name])=>{
   const dx=Math.cos(angle*rad),dy=Math.sin(angle*rad);
   return {x:x(cx),y:y(cy),dx,dy,turn:1,name,curb:W.cornerCurb(rect(type,cx,cy,w,h),dx,dy,unit)};
 });
 gates.push({x:0,y:0,dx:1,dy:0,width:77.5/unit});
 const radius=r/unit;
 const line=`M0 0 H${x(299)} A${radius} ${radius} 0 0 1 ${x(330)} ${y(188)} V${y(279)} A${radius} ${radius} 0 0 1 ${x(299)} ${y(310)} H${x(159)} A${radius} ${radius} 0 0 1 ${x(128)} ${y(279)} V${y(188)} A${radius} ${radius} 0 0 1 ${x(159)} 0 Z`;
 return {
   name:'Cameretta',
   unit,startX,startY,
   bounds:[x(0),x(380),y(0),y(352)],
   lineAI:anchors.map(([cx,cy,angle,gear])=>[x(cx),y(cy),angle,gear]),
   line,
   arrows:anchors.filter((_,i)=>[1,5,9,14].includes(i)).map(([cx,cy,angle])=>[x(cx),y(cy),angle*rad]),
   gates,
   props:[
     ...landmarks.map(([type,cx,cy,w,h])=>rect(type,cx,cy,w,h)),
     ...furniture,bridge,
     rect('wall',190,-2.5,390,5),
     rect('wall',190,354.5,390,5),
     rect('wall',-2.5,176,5,352),
     rect('wall',382.5,176,5,352)
   ]
 };
})();
if(typeof module!=='undefined')module.exports=Bedroom;
