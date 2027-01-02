// Coordinates in the shared house plan, in centimetres.
const Fratello=(()=>{
 const W=typeof module==='undefined'?World:require('../world');
 const base=(typeof module==='undefined'?Corridoio:require('./corridoio'))[0];
 const unit=base.unit;
 const toPlan=p=>({...p,x:p.x*unit+base.startX,y:p.y*unit+base.startY,w:p.w*unit,h:p.h*unit});
 const walls=base.house.walls.map(toPlan),doors=base.house.doors.map(toPlan),floors=base.house.floors.map(toPlan);
 const furniture=base.props.map(toPlan).filter(p=>
   ['bed','desk','nightstand','wardrobe','chair'].includes(p.type)&&p.x>=440&&p.x<=880&&p.y<440);
 const book={type:'book',theme:'brother-record',x:795,y:315,w:36,h:30};
 const bag={type:'box',theme:'brother-bag',x:730,y:115,w:32,h:22};
 const chair={type:'chair',x:639,y:99.5,w:44,h:41};
 const bend=(x,y,o,dx,dy,turn,name)=>({x:x(o.x),y:y(o.y),dx,dy,turn,name,
   curb:W.cornerCurb({...o,x:x(o.x),y:y(o.y),w:o.w/unit,h:o.h/unit},dx,dy,unit)});
 function make(name,curves,obstacle,gateSpec){
   const sx=526,sy=405;
   const x=n=>(n-sx)/unit,y=n=>(n-sy)/unit;
   const project=o=>({...o,x:x(o.x),y:y(o.y),w:o.w/unit,h:o.h/unit});
   const house={walls:walls.map(project),doors:doors.map(project),floors:floors.map(project)};
   const props=[...house.walls,...doors.filter(d=>d.closed).map(d=>project({...d,type:'door'})),
     ...furniture.map(project),project(book),project(bag)];
   const lineAI=[];
   for(const [j,c] of curves.entries())for(let i=j?1:0;i<=48;i++){
     const t=i/48,u=1-t;
     const f=k=>u**3*c[0][k]+3*u*u*t*c[1][k]+3*u*t*t*c[2][k]+t**3*c[3][k];
     const d=k=>3*u*u*(c[1][k]-c[0][k])+6*u*t*(c[2][k]-c[1][k])+3*t*t*(c[3][k]-c[2][k]);
     lineAI.push([x(f(0)),y(f(1)),Math.atan2(d(1),d(0))*180/Math.PI,2]);
   }
   lineAI[0][3]=0;
   const {cx,cy,dx,dy,width}=gateSpec;
   const gate={x:x(cx),y:y(cy),dx,dy,width:width/unit,
     name:obstacle===book?'Passaggio a est del libro':'Passaggio a sud della sedia'};
   return {name,corridoio:true,chapter:'fratello',unit,startX:sx,startY:sy,house,props,
     bounds:[x(-8),x(1212),y(-8),y(624)],lineAI,
     line:'M0 0 '+curves.map(c=>'C'+c.slice(1).map(p=>x(p[0])+' '+y(p[1])).join(' ')).join(' '),
     gates:[gate,...obstacle===book?[{x:x(780),y:y(263),dx:-1,dy:0,width:48/unit,name:'Piede del letto'}]:[],
       {x:0,y:0,dx:1,dy:0,width:24/unit,name:'Traguardo'}],
     arrows:lineAI.filter((_,i)=>i>0&&i%48===24).map(([a,b,c])=>[a,b,c*Math.PI/180])};
 }
 const tracks=[
   make('Tra letto e scrivania',[
    [[526,405],[650,405],[830,408],[847,350]],
    [[847,350],[864,292],[835,264],[780,263]],
    [[780,263],[725,262],[600,246],[548,291]],
    [[548,291],[496,336],[490,405],[526,405]]
   ],book,{cx:848,cy:315,dx:0,dy:-1,width:56}),
   make('Il giro della sedia',[
    [[526,405],[640,405],[722,364],[724,300]],
    [[724,300],[724,250],[724,205],[724,190]],
    [[724,190],[724,160],[710,145],[680,145]],
    [[680,145],[650,145],[600,145],[580,155]],
    [[580,155],[548,170],[548,198],[548,230]],
       [[548,230],[548,280],[476,330],[476,369]],
       [[476,369],[476,389],[495,405],[526,405]]
   ],chair,{cx:639,cy:145,dx:-1,dy:0,width:36})
 ];
 // The long route joins both rooms through their actual doors.
 function crossHouse(doorStart=false){
   const sx=doorStart?526:600,sy=doorStart?375:405,x=n=>(n-sx)/unit,y=n=>(n-sy)/unit;
   const project=o=>({...o,x:x(o.x),y:y(o.y),w:o.w/unit,h:o.h/unit});
   const house={walls:walls.map(project),doors:doors.map(project),floors:floors.map(project)};
   const props=[...house.walls,...doors.filter(d=>d.closed).map(d=>project({...d,type:'door'})),
     ...base.props.map(toPlan).filter(p=>['bed','desk','nightstand','wardrobe','chair'].includes(p.type)).map(project),
     project({type:'book',x:285,y:375,w:38,h:28}),
     project({type:'book',theme:'cars',x:190,y:270,w:30,h:20}),project(book),project(bag)];
   let curves=[
     [[600,405],[680,405],[725,360],[725,300]],
     [[725,300],[725,255],[610,250],[550,300]],
     [[550,300],[520,325],[526,405],[526,440]],
     [[526,440],[526,480],[460,505],[400,480]],
     [[400,480],[378,471],[378,450],[378,440]],
     [[378,440],[378,410],[345,400],[345,375]],
     [[345,375],[345,325],[360,230],[290,230]],
     [[290,230],[220,230],[115,245],[115,300]],
     [[115,300],[115,355],[160,405],[235,410]],
     [[235,410],[285,415],[320,410],[330,440]],
     [[330,440],[345,510],[420,580],[470,580]],
     [[470,580],[520,580],[565,580],[580,540]],
     [[580,540],[600,490],[526,480],[526,440]],
     [[526,440],[526,410],[555,405],[600,405]]
   ];
   if(doorStart)curves=[
     [[526,375],[526,395],[526,425],[526,440]],
     ...curves.slice(3,14),...curves.slice(0,2),
     [[550,300],[520,325],[526,350],[526,375]]
   ];
   const lineAI=[];
   for(const [j,c] of curves.entries())for(let i=j?1:0;i<=48;i++){
     const t=i/48,u=1-t;
     const f=k=>u**3*c[0][k]+3*u*u*t*c[1][k]+3*u*t*t*c[2][k]+t**3*c[3][k];
     const d=k=>3*u*u*(c[1][k]-c[0][k])+6*u*t*(c[2][k]-c[1][k])+3*t*t*(c[3][k]-c[2][k]);
     lineAI.push([x(f(0)),y(f(1)),Math.atan2(d(1),d(0))*180/Math.PI,2]);
   }
   lineAI[0][3]=0;
   const gate=(cx,cy,dx,dy,width,name)=>({x:x(cx),y:y(cy),dx,dy,width:width/unit,name});
   return {name:'Da camera a camera',layoutId:doorStart?'fratello-7-v4':'fratello-7-v3',
     ...doorStart?{startAngle:Math.PI/2}:{},corridoio:true,chapter:'fratello',unit,startX:sx,startY:sy,
     house,props,bounds:[x(-8),x(1212),y(-8),y(624)],lineAI,
     line:'M0 0 '+curves.map(c=>'C'+c.slice(1).map(p=>x(p[0])+' '+y(p[1])).join(' ')).join(' '),
     gates:[bend(x,y,{type:'book',x:285,y:375,w:38,h:28},0,-1,-1,'Libro nella prima camera'),
       bend(x,y,{type:'book',x:190,y:270,w:30,h:20},-1,0,-1,'Secondo libro nella prima camera'),
       doorStart?gate(526,375,0,1,24,'Traguardo'):gate(600,405,1,0,24,'Traguardo')],
     arrows:lineAI.filter((_,i)=>i>0&&i%96===24).map(([a,b,c])=>[a,b,c*Math.PI/180])};
 }
 function technical(){
   const base=tracks[1],x=n=>(n-base.startX)/unit,y=n=>(n-base.startY)/unit;
   const curves=[
     [[526,405],[680,405],[830,415],[850,350]],
     [[850,350],[870,285],[865,260],[800,260]],
     [[800,260],[730,260],[740,145],[680,145]],
     [[680,145],[640,145],[590,140],[565,165]],
     [[565,165],[540,190],[570,230],[600,260]],
     [[600,260],[630,290],[590,315],[560,335]],
     [[560,335],[530,355],[465,315],[465,370]],
     [[465,370],[465,397],[495,405],[526,405]]
   ];
   const lineAI=[];
   for(const [j,c] of curves.entries())for(let i=j?1:0;i<=48;i++){
     const t=i/48,u=1-t;
     const f=k=>u**3*c[0][k]+3*u*u*t*c[1][k]+3*u*t*t*c[2][k]+t**3*c[3][k];
     const d=k=>3*u*u*(c[1][k]-c[0][k])+6*u*t*(c[2][k]-c[1][k])+3*t*t*(c[3][k]-c[2][k]);
     lineAI.push([x(f(0)),y(f(1)),Math.atan2(d(1),d(0))*180/Math.PI,2]);
   }
   lineAI[0][3]=0;
   const gate=(cx,cy,dx,dy,width,name)=>({x:x(cx),y:y(cy),dx,dy,width:width/unit,name});
   const centreBook={type:'book',theme:'cars',x:x(570),y:y(290),w:24/unit,h:18/unit};
   return {...base,props:[...base.props,centreBook],layoutId:'fratello-8-v3',lineAI,line:'M0 0 '+curves.map(c=>'C'+c.slice(1).map(p=>x(p[0])+' '+y(p[1])).join(' ')).join(' '),
     gates:[bend(x,y,book,0,-1,-1,'Libro a est'),
       bend(x,y,{type:'bed',x:810.5,y:121,w:99,h:206},-1,0,1,'Piede del letto'),
       bend(x,y,chair,-1,0,1,'Sedia a sud'),
       bend(x,y,{type:'book',x:570,y:290,w:24,h:18},0,1,1,'Libro della S'),
       gate(526,405,1,0,24,'Traguardo')],
     arrows:lineAI.filter((_,i)=>i>0&&i%72===24).map(([a,b,c])=>[a,b,c*Math.PI/180]),previous:base};
 }
 const oldLong=crossHouse();oldLong.previous={...oldLong,props:oldLong.props.filter(p=>p.theme!=='cars'),layoutId:'fratello-7-v2',gates:[
   {x:(345-600)/unit,y:(375-405)/unit,dx:0,dy:-1,width:18/unit,name:'Libro nella prima camera'},
   {x:(200-600)/unit,y:(230-405)/unit,dx:-1,dy:0,width:45/unit,name:'Giro della prima camera'},
   {x:(470-600)/unit,y:(580-405)/unit,dx:1,dy:0,width:55/unit,name:'Ritorno in corridoio'},
   oldLong.gates.at(-1)],previous:tracks[0]};
 const long=crossHouse(true);long.previous=oldLong;
 const short=technical();short.previous={...short,layoutId:'fratello-8-v2',previous:tracks[1],
   gates:[[850,315,0,-1,48,'Libro a est'],[800,260,-1,0,45,'Piede del letto'],
     [640,145,-1,0,32,'Sedia a sud'],[600,260,1,0,24,'Ingresso alla S'],
     [560,335,-1,0,24,'Uscita dalla S']].map(([x,y,dx,dy,w,name])=>({
       x:(x-short.startX)/unit,y:(y-short.startY)/unit,dx,dy,width:w/unit,name
     })).concat(short.gates.at(-1))};
 return [long,short];
})();
if(typeof module!=='undefined')module.exports=Fratello;
