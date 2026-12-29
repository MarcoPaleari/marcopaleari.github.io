// Two routes share the bedroom and its doorway; dimensions are centimetres.
const Corridoio=(()=>{
 const base=typeof module==='undefined'?Bedroom:require('./track');
 const W=typeof module==='undefined'?World:require('../world');
 const {unit,startX,startY}=base, x=v=>(v-startX)/unit, y=v=>(v-startY)/unit;
 const rect=(type,cx,cy,w,h)=>({type,x:x(cx),y:y(cy),w:w/unit,h:h/unit});
 const wall=(cx,cy,w,h)=>rect('wall',cx,cy,w,h);
 const props=base.props.filter(p=>['bed','desk','nightstand','chair','basket','shelf'].includes(p.type)).concat([
  wall(190,-2.5,390,5),wall(190,354.5,390,5),wall(-2.5,176,5,352),
  wall(382.5,88.5,5,177),wall(382.5,311,5,82),
  wall(440,174.5,120,5),wall(502.5,271,5,188),wall(377.5,405,5,270),
  wall(875,362.5,750,5),wall(815,542.5,870,5),wall(1252.5,452.5,5,180)
 ]);
 function make(name,end,long=false){
  // Cubic segments give the AI continuous headings through both hairpins.
  let segments=[
   [[200,157],[270,157],[298,202],[350,202]],
   [[350,202],[390,202],[455,195],[455,250]],
   [[455,250],[455,295],[455,342],[455,387]],
   [[455,387],[455,410],[475,410],[505,410]],
   [[505,410],[end-115,410],[end-55,410],[end-55,410]],
   [[end-55,410],[end+18,410],[end+18,495],[end-55,495]],
   [[end-55,495],[end-115,495],[505,495],[465,495]],
   [[465,495],[420,495],[420,465],[420,430]],
   [[420,430],[420,365],[420,300],[420,265]],
   [[420,265],[420,235],[380,244],[350,244]],
   [[350,244],[290,244],[280,310],[215,310]],
   [[215,310],[160,310],[128,300],[128,270]],
   [[128,270],[128,225],[128,190],[155,172]],
   [[155,172],[168,162],[180,157],[200,157]],
   [[200,157],[215,157],[225,157],[235,157]]
  ];
  if(long){
   // Start on the long straight, then return to it after the bedroom loop.
   segments[4]=[[505,410],[600,410],[700,410],[800,410]];
   segments=segments.slice(5,14).concat([segments[0],segments[1],segments[2],segments[3],segments[4]]);
   segments.unshift([[800,410],[900,410],[end-55,410],[end-55,410]]);
   segments.push([[800,410],[815,410],[825,410],[835,410]]);
  }
  const anchors=[];
  for(const [j,s] of segments.entries())for(let i=j?1:0;i<=12;i++){
   const t=i/12,u=1-t;
   const pt=k=>u*u*u*s[0][k]+3*u*u*t*s[1][k]+3*u*t*t*s[2][k]+t*t*t*s[3][k];
   const deriv=k=>3*u*u*(s[1][k]-s[0][k])+6*u*t*(s[2][k]-s[1][k])+3*t*t*(s[3][k]-s[2][k]);
   anchors.push([x(pt(0)),y(pt(1)),Math.atan2(deriv(1),deriv(0))*180/Math.PI,2]);
  }
  anchors[0][3]=0;
  const gate=(cx,cy,dx,dy,width,name)=>({x:x(cx),y:y(cy),dx,dy,width:width/unit,name});
  const marker=rect('box',end-55,452,20,20);
  const turn={x:marker.x,y:marker.y,dx:0,dy:1,turn:1,name:'Scatola',curb:W.cornerCurb(marker,0,1,unit)};
  const bedroomMarker=rect('box',190,230,20,20);
  const bedroomTurn={x:bedroomMarker.x,y:bedroomMarker.y,dx:-1,dy:0,turn:1,name:'Scatola in cameretta',curb:W.cornerCurb(bedroomMarker,-1,0,unit)};
  const gates=long?[turn,gate(420,345,0,-1,110,'Disimpegno'),bedroomTurn,
   gate(400,220,1,0,85,'Porta'),gate(440,345,0,1,110,'Raccordo'),gate(800,410,1,0,100,'Traguardo')]:
   [gate(400,220,1,0,85,'Porta'),gate(440,345,0,1,110,'Raccordo'),turn,
   gate(420,345,0,-1,110,'Disimpegno'),gate(350,245,-1,0,85,'Cameretta'),gate(200,157,1,0,77.5,'Traguardo')];
  const path=segments.map((s,i)=>`${i?'':'M'+x(s[0][0])+' '+y(s[0][1])+' '}C${s.slice(1).map(p=>x(p[0])+' '+y(p[1])).join(' ')}`).join(' ');
  const track={name,corridoio:true,unit,startX,startY,bounds:[x(0),x(1255),y(0),y(545)],props,lineAI:anchors,line:path,
   arrows:anchors.filter((_,i)=>i%20===8).map(([a,b,c])=>[a,b,c*Math.PI/180]),gates};
  track.props=[...props,marker,...(long?[bedroomMarker]:[])];
  if(long){
   const dx=x(800),dy=y(410), shift=p=>({...p,x:p.x-dx,y:p.y-dy});
   track.startX=800;track.startY=410;
   track.bounds=[track.bounds[0]-dx,track.bounds[1]-dx,track.bounds[2]-dy,track.bounds[3]-dy];
   track.props=track.props.map(p=>({...shift(p),supports:p.supports?.map(shift)}));
   track.gates=track.gates.map(shift);
   track.lineAI=track.lineAI.map(([a,b,c,d])=>[a-dx,b-dy,c,d]);
   track.arrows=track.arrows.map(([a,b,c])=>[a-dx,b-dy,c]);
   track.line=segments.map((s,i)=>`${i?'':'M'+(x(s[0][0])-dx)+' '+(y(s[0][1])-dy)+' '}C${s.slice(1).map(p=>(x(p[0])-dx)+' '+(y(p[1])-dy)).join(' ')}`).join(' ');
  }
  return track;
 }
 return [make('Fuori dalla porta',760),make('A tutto gas',1190,true)];
})();
if(typeof module!=='undefined')module.exports=Corridoio;
