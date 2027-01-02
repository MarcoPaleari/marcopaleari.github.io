// Plan coordinates follow the v4 drawing, in centimetres.
const Corridoio=(()=>{
 const base=typeof module==='undefined'?Bedroom:require('./track');
 const W=typeof module==='undefined'?World:require('../world');
 const unit=base.unit;
 const wall=(x,y,w,h)=>({type:'wall',x,y,w,h});
 const walls=[
   wall(440,-4,888,8),wall(-4,220,8,440),wall(440,220,8,440),wall(880,220,8,440),
   ...[[0,313],[403,481],[571,985],[1145,1200]].map(([a,b])=>wall((a+b)/2,440,b-a,8)),
   wall(-4,530,8,180),wall(280,462,8,44),wall(280,595,8,50),
   ...[[0,313],[403,485],[565,708],[788,1100],[1190,1200]].map(([a,b])=>wall((a+b)/2,620,b-a,8))
 ];
 const doors=[
   {x:358,y:440,w:90,h:8,axis:'x'}, {x:526,y:440,w:90,h:8,axis:'x'},
   {x:280,y:527,w:8,h:86,axis:'y',closed:true},
   {x:1065,y:440,w:160,h:8,axis:'x',closed:true,double:true}, ...[[313,403],[485,565],[708,788],[1100,1190]]
     .map(([a,b])=>({x:(a+b)/2,y:620,w:b-a,h:8,axis:'x',closed:true}))
 ];
 const floors=[
   {type:'bedroom',x:220,y:220,w:440,h:440},
   {type:'bedroom',x:660,y:220,w:440,h:440},
   {type:'hall',x:740,y:530,w:920,h:180},
   {type:'storage',x:140,y:530,w:280,h:180}
 ];
 const furniture=[
   ...[0,440].flatMap((dx,i)=>[
     {type:'bed',x:dx+(i?370.5:64.5),y:121,w:99,h:206},
     {type:'desk',x:dx+(i?195.5:244.5),y:39,w:135,h:58},
     {type:'nightstand',x:dx+(i?293:143),y:37.5,w:44,h:43},
     {type:'wardrobe',x:dx+(i?37.5:403.5),y:94.5,w:53,h:i?174:165},
     {type:'chair',x:dx+(i?199:248),y:99.5,w:44,h:41}
   ])
 ];
 const bedroomBox={type:'box',theme:'construction',x:190,y:270,w:20,h:20};
 function make(name,turnX,long,legacy=false,previous=false,withRamp=false,oldRamp=false,lowRamp=false){
   const sx=long?750:200,sy=long?485:335;
   const turnBox={type:'box',theme:'pencilcase',x:turnX,y:532,w:20,h:20};
   const roomBook={type:'book',x:285,y:375,w:38,h:28};
   const out=[
     [[200,335],[260,335],[350,390],[378,440]],
     [[378,440],[400,480],[450,485],[turnX-50,485]]
   ];
   const turn=[[turnX-50,485],[turnX+60,485],[turnX+60,580],[turnX-50,580]];
   const chicane=previous?[{type:'box',x:740,y:554,w:32,h:24},
     {type:'book',x:620,y:594,w:36,h:24}]:[
     {type:'book',theme:'atlas',x:840,y:575,w:36,h:30},
     {type:'box',theme:'garage',x:690,y:585,w:32,h:30},
     {type:'book',theme:'cars',x:540,y:575,w:36,h:30}];
   const back=[
     [[turnX-50,580],[430,580],[300,550],[338,440]],
     [[338,440],[375,330],[300,230],[240,230]],
     [[240,230],[180,230],[115,245],[115,300]],
     [[115,300],[115,335],[160,335],[200,335]]
   ];
   let segments;
   if(long&&legacy){
     segments=[
       [[750,485],[800,485],[850,485],[turnX-50,485]],
       turn,...back,out[0],[[378,440],[400,480],[450,485],[750,485]]
     ];
   }else if(long&&previous){
     segments=[
       [[750,485],[800,485],[950,485],[turnX-50,485]],
       turn,
       [[turnX-50,580],[970,580],[790,595],[740,595]],
       [[740,595],[695,595],[665,550],[620,550]],
       [[620,550],[555,550],[495,580],[430,580]],
       [[430,580],[380,580],[300,550],[338,440]],...back.slice(1),
       out[0],[[378,440],[400,480],[450,485],[750,485]]
     ];
   }else if(long){
     segments=[
       [[750,485],[800,485],[950,485],[turnX-50,485]],turn,
       [[turnX-50,580],[960,580],[890,606],[840,606]],
       [[840,606],[790,606],[740,550],[690,550]],
       [[690,550],[640,550],[590,606],[540,606]],
       [[540,606],[500,606],[470,580],[430,580]],
       [[430,580],[380,580],[300,550],[338,440]],...back.slice(1),
       out[0],[[378,440],[400,480],[450,485],[750,485]]
     ];
   }else segments=[
     [[200,335],[260,335],[310,325],[335,370]],
     [[335,370],[353,402.4],[364,415],[378,440]],
     out[1],turn,...back
   ];
   const x=n=>(n-sx)/unit,y=n=>(n-sy)/unit;
   const project=o=>({...o,x:x(o.x),y:y(o.y),w:o.w/unit,h:o.h/unit});
   const house={walls:walls.map(project),doors:doors.map(project),floors:floors.map(project)};
   const markers=[turnBox,bedroomBox];
   const closures=doors.filter(d=>d.closed).map(d=>({type:'door',x:d.x,y:d.y,w:d.w,h:d.h}));
   const props=[...house.walls,...closures.map(project),project({type:'sideboard',x:1200,y:530,w:24,h:180}),
     ...furniture.map(project),...markers.map(project)];
   const anchors=[];
   for(const [j,s] of segments.entries())for(let i=j?1:0;i<=24;i++){
     const t=i/24,u=1-t;
     const pt=k=>u**3*s[0][k]+3*u*u*t*s[1][k]+3*u*t*t*s[2][k]+t**3*s[3][k];
     const d=k=>3*u*u*(s[1][k]-s[0][k])+6*u*t*(s[2][k]-s[1][k])+3*t*t*(s[3][k]-s[2][k]);
     anchors.push([x(pt(0)),y(pt(1)),Math.atan2(d(1),d(0))*180/Math.PI,2]);
   }
   anchors[0][3]=0;
   const turnGate={x:x(turnX),y:y(532),dx:0,dy:1,turn:1,name:'Scatola in corridoio',
     curb:W.cornerCurb(project(turnBox),0,1,unit)};
   const roomGate={x:x(190),y:y(270),dx:-1,dy:0,turn:-1,name:'Scatola in cameretta',
     curb:W.cornerCurb(project(bedroomBox),-1,0,unit)};
   const bookGate={x:x(roomBook.x),y:y(roomBook.y),dx:0,dy:1,turn:1,
     name:'Libro in cameretta',curb:W.cornerCurb(project(roomBook),0,1,unit)};
   const returnGates=chicane.map((o,i)=>({x:x(o.x),y:y(o.y),dx:-1,dy:0,turn:i%2?-1:1,
     name:o.type==='book'?'Libro sul ritorno':'Scatola sul ritorno',curb:W.cornerCurb(project(o),-1,0,unit)}));
   const gates=[...long?[]:[bookGate],turnGate,...long&&!legacy?returnGates:[],roomGate,{x:0,y:0,dx:1,dy:0,width:77.5/unit,name:'Traguardo'}];
   if(!long)props.push(project(roomBook));
   if(long&&!legacy)props.push(...chicane.map(project));
   const rampY=oldRamp?520:460;
   const ramp=withRamp?{type:'ramp',theme:'cardboard',x:x(515),y:y(rampY),
     w:30/unit,h:20/unit,axis:'x',heightCm:oldRamp||lowRamp?6:18,z:[0,(oldRamp||lowRamp?6:18)/unit],driveSurface:true}:undefined;
   const jump=ramp?{id:'corridoio-rampa',axis:'x',x:x(530),y:y(rampY),width:20/unit,
     ...oldRamp||lowRamp?{bonus:1}:{bonusPerCm:1/9}}:undefined;
   if(ramp)ramp.jump=jump;
   if(ramp)props.push(ramp);
   const line=segments.map((s,i)=>`${i?'':'M'+x(s[0][0])+' '+y(s[0][1])+' '}C${s.slice(1).map(p=>x(p[0])+' '+y(p[1])).join(' ')}`).join(' ');
   return {name,corridoio:true,layoutId:withRamp?(oldRamp?'fuori-2':lowRamp?'fuori-3':'fuori-4'):long&&!legacy?(previous?'corridoio-2':'corridoio-3'):undefined,
     ...ramp?{surfaces:[ramp],jump}:{},unit,startX:sx,startY:sy,house,
     bounds:[x(-8),x(1212),y(-8),y(624)],props,gates,lineAI:anchors,line,
     arrows:[[330,415,Math.PI/2],[385,460,0],[500,480,0],[610,585,Math.PI],
       [850,480,0],[850,585,Math.PI],[338,460,-Math.PI/2]]
       .filter(([a])=>a<turnX).map(([a,b,c])=>[x(a),y(b),c])};
 }
 const gas=make('A tutto gas',1080,true);
 gas.legacy=make('A tutto gas',930,true,true);
 gas.previous=make('A tutto gas',1080,true,false,true);
 const fuori=make('Fuori dalla porta',660,false,false,false,true);
 fuori.previous=make('Fuori dalla porta',660,false,false,false,true,false,true);
 fuori.previous.previous=make('Fuori dalla porta',660,false,false,false,true,true);
 fuori.legacy=make('Fuori dalla porta',660,false);
 return [fuori,gas];
})();
if(typeof module!=='undefined')module.exports=Corridoio;
