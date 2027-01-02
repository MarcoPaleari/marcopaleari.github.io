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
 return [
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
})();
if(typeof module!=='undefined')module.exports=Fratello;
