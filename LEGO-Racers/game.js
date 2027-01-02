'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), hud=canvas.getContext('2d');
const ground=document.createElement('canvas'),stage=document.createElement('canvas');
let ctx=hud,room3D=null;
try{
 room3D=makeRoom3D(stage);
 for(const layer of [ground,stage]){
   layer.style.pointerEvents='none';layer.setAttribute('aria-hidden','true');canvas.before(layer);
 }
 stage.addEventListener('webglcontextrestored',()=>requestAnimationFrame(render));
}catch(error){console.warn('Vista 3D non disponibile',error)}
const floor=new Image(),  pi=Math.PI;
floor.src='floor.png';
const tracks=room3D?.tracks||[Circuit,Eight];
const trackMatches=(track,name)=>track?.name===name||track?.previous?.name===name||track?.previous?.previous?.name===name||track?.previous?.previous?.previous?.name===name;
 const trackIndex=track=>tracks.findIndex(t=>t===track||t.legacy===track||t.previous===track||t.previous?.previous===track||t.previous?.previous?.previous===track);
let circuit=tracks.find(t=>t.name==='Cameretta')||tracks[0],grid,paths,locked=false,moving=null,photo=null;
let onlineView=null,onlineSlot=0,onlineSeenTurn=0,onlineSeen=0,onlineAnimating=false,onlinePending=null,onlineQueue=[];
const localCar=()=>grid.cars[onlineSlot];
function place(car,ordered=Grid.rank(grid)){
 return car.finish===null?ordered.indexOf(car)+1:1+ordered.filter(other=>other.finish!==null&&other.finish<car.finish-1e-6).length;
}
const position=()=>place(localCar());
const rivalColors=['#ffdf31','#64e9ff','#eb9dff','#ff836b','#8fe37a','#ffa83b'];
const driverName=id=>id?'AI '+id:'Tu';
const lapPicker=$('#laps'),playersPicker=$('#players'),photoPanel=$('#photo');
let singleModel=false,soloSchool=false;
const aiLevel=$('#aiLevel');
if(aiLevel)aiLevel.onchange=()=>restart();
const trackTop=()=>document.body.classList.contains('guided-school')?Math.max(58,$('#tutorial').getBoundingClientRect().bottom+12):(photoPanel.hidden?$('header'):photoPanel).getBoundingClientRect().bottom+12;
const gateCount=()=>circuit.gates.length-1;
function checkpointLabel(i){
 const g=circuit.gates[i];
 return !g?'Gara conclusa':g.turn?'Curva '+(g.displayTurn??i+1)+' · '+g.name+' a '+(g.turn>0?'destra':'sinistra'):circuit.surfaces&&g.name?g.name:'Passaggio '+(i+1)+'/'+gateCount();
}
const picker=$('#track');
for(const [i,trackData] of tracks.entries())picker.add(new Option(trackData.name,i));
picker.value=String(trackIndex(circuit));
picker.onchange=()=>{
 if(playing||(!finished&&(turn>1||locked)&&!confirm('Cambiare pista e ricominciare la gara?'))){
   picker.value=String(trackIndex(circuit));return;
 }
 circuit=tracks[Number(picker.value)];
 const choices=RaceRoster.available(circuit);
 vehiclePicker.value=choices.includes(savedVehicles[circuit.name])?savedVehicles[circuit.name]:choices[0];
 syncVehicles();restart();
};
lapPicker.onchange=()=>restart();
if(playersPicker)playersPicker.onchange=()=>restart();
let state,gear,plan,turn,playing=false,origin,scale,track=[];
const vehiclePicker=$('#vehicle');
const savedVehicles={};
function syncVehicles(){
 const selected=vehiclePicker.value,choices=RaceRoster.available(circuit);
 vehiclePicker.replaceChildren(...choices.map(id=>new Option(Vehicles[id].name,id)));
 vehiclePicker.value=choices.includes(selected)?selected:choices[0];
}
syncVehicles();
const activeVehicle=()=>Vehicles[localCar().state.vehicle];
const raceStarted=()=>locked||playing||turn>1;
for(const type of ['pointerdown','keydown'])vehiclePicker.addEventListener(type,()=>window.dispatchEvent(new CustomEvent('lego-race-vehicle-open')));
vehiclePicker.onchange=()=>{
 if(raceStarted()||(window.Lesson?.active()&&(!window.Lesson.vehiclePhase()||vehiclePicker.value!=='t1'))){vehiclePicker.value=localCar().state.vehicle;return}
 savedVehicles[circuit.name]=vehiclePicker.value;restart();window.dispatchEvent(new CustomEvent('lego-race-vehicle',{detail:{vehicle:vehiclePicker.value}}));
};
for(const {model} of Object.values(Vehicles)){
 model.onready=()=>{if(!playing)render()};
}
const mapDialog=$('#overview');
$('#map').onclick=()=>{mapDialog.showModal();overview(pose||state,next)};
$('#closeMap').onclick=()=>mapDialog.close();
mapDialog.onclick=e=>{if(e.target===mapDialog)mapDialog.close()};
$('#audio').setAttribute('aria-pressed',Sfx.enabled());
$('#audio').onclick=()=>{if(Sfx.toggle())Sfx.gear(gear);$('#audio').setAttribute('aria-pressed',Sfx.enabled())};
let next=0,finished=false,notice='',missedCurb=false;
let rampHintSeen=false,rampHintUntil=0,rampNoticeUntil=0,rampNoticeText='';
const announcedRamps=new WeakSet();
const percent=n=>Number(n.toFixed(1)).toLocaleString('it-IT');
const freeLimits=()=>Drive.limits({...state,fuel:0,tires:0},gear);
const steering=(s,free=false)=>Drive.offsetLimits(free?{...state,tires:0}:state,gear,s);
const gears=$('#gears');
let gearPreview,directFirst=false;
function directLocal(){
 return !onlineView&&!locked&&!playing&&!finished&&!window.Lesson?.active()&&
   (photo?photo.order[photo.cursor]===0:directFirst);
}
function directOnline(){
 return onlineView?.stage==='gear'&&onlineView.first&&!onlineView.gearSubmitted;
}
function canPlanOnline({room,slot,order,gearSubmitted,moveSubmitted,nextPilot}){
 return !moveSubmitted&&(
   room.stage==='gear'?order?.[0]===slot&&!gearSubmitted:
   room.stage==='path'&&nextPilot===room.players[slot]
 );
}
function previewGears(){
 const id=onlineView?onlineSlot:0;
 if(!locked||playing||finished||photo||onlineView?.photo||(onlineView&&!onlineView.canAim)||state.flight||grid.order?.[grid.cursor]!==id)return [];
 const signature=grid.cars.map(car=>{
   const s=car.state;
   return [car.gear,car.finish,s.x,s.y,s.a,s.z,s.gear,s.lastDistance,s.fuel,s.tires,s.draft].join('/');
 }).join('|');
 if(gearPreview?.grid!==grid||gearPreview.plan!==plan||gearPreview.cursor!==grid.cursor||gearPreview.id!==id||gearPreview.signature!==signature){
   const path=Grid.step(grid,plan,id)[id];
   gearPreview={grid,plan,id,signature,cursor:grid.cursor,end:path?.end};
 }
 return gearPreview.end?Drive.allowedGears(gearPreview.end):[];
}
function buildGears(){
 const count=Drive.gearCount(state);
 if(gears.children.length===count)return;
 gears.replaceChildren(...Array.from({length:count},(_,i)=>{
   const b=document.createElement('button');
   b.textContent=i+1;
   b.onclick=()=>{if(!b.disabled){select(i+1,true);Sfx.gear(gear);window.dispatchEvent(new CustomEvent('lego-race-gear',{detail:{gear}}))}};
   return b;
 }));
}
function dial(id,label,value,cost){
 const remaining=Math.max(0,value-cost),v=percent(remaining);
 let html='<circle r="48" fill="#22252a" stroke="#f0eadc" stroke-width="4"/>';
 for(let i=0;i<=20;i++)html+='<path transform="rotate('+(i*12-120)+')" d="M0 -43V-'+(i%5?39:34)+'" stroke="'+(i<5?'#ff5743':'#fff6dc')+'" stroke-width="'+(i%5?1:2.5)+'"/>';
 const needle=(n,color)=>'<path d="M-2 6 L0 -40 L2 6Z" fill="'+color+'" transform="rotate('+(n*2.4-120)+')"/>';
 if(cost>1e-8)html+=needle(value,'#ffffff90');
 html+=needle(remaining,'#ff553a')+'<circle r="5" fill="#ddd4c1"/>';
 $(id).innerHTML='<svg viewBox="-51 -51 102 102">'+html+'<g text-anchor="middle" fill="'+(cost>1e-8?'#ffcf43':'white')+'"><text y="20" font-size="16">'+v+'%</text><text y="32" font-size="9">'+label+'</text></g></svg>';
}
function update(){
 const automatic=state.flight&&Race.controlStart(state).t>=1;
 const allowed=Drive.allowedGears(state);
 const nextGears=!automatic?previewGears():[];
 Array.from(gears.children).forEach((b,i)=>{
   b.disabled=finished||playing||locked||automatic||!allowed.includes(i+1)||(window.Lesson?.allowsGear&&!window.Lesson.allowsGear(i+1));
   b.classList.toggle('next-gear',nextGears.includes(i+1));
   b.setAttribute('aria-pressed',gear===i+1&&!(window.Lesson?.active()&&['intro','gear'].includes(window.Lesson.phase())));
 });
 if(!window.RaceHud)$('#turn').textContent='Giro '+localCar().lap+'/'+grid.laps+' · T'+turn+' · '+position()+'°/'+grid.cars.length;
 document.body.classList.toggle('race-live',raceStarted());
 window.RaceHud?.sync(localCar().lap,grid.laps,position(),grid.cars.length,turn,raceStarted());
 $('#go').textContent=playing?'IN GARA':photo?.waiting?'IN ATTESA':automatic?'CONTINUA':locked?(photo?'TRAIETTORIA':'MUOVI'):directLocal()?'CONFERMA TRAIETTORIA':'MARCIA '+gear;
 $('#go').disabled=playing||finished||Boolean(photo?.waiting)||(window.Lesson?.allowsGo&&!window.Lesson.allowsGo({locked,plan,state,gear}));$('#reset').disabled=playing||Boolean(photo?.waiting)||Boolean(window.Lesson?.active());
 dial('#fuel','BENZINA',state.fuel,plan.fuelCost);
 dial('#tires','GOMME',state.tires,plan.tireCost);
 vehiclePicker.disabled=raceStarted()||Boolean(window.Lesson?.active()&&!window.Lesson?.vehiclePhase());picker.disabled=tracks.length===1||playing||Boolean(photo?.waiting)||Boolean(window.Lesson?.active());$('#map').disabled=playing||Boolean(photo?.waiting)||Boolean(window.Lesson?.blocksCanvas()||window.Lesson?.guided());
 lapPicker.disabled=raceStarted()||Boolean(window.Lesson?.active());if(playersPicker)playersPicker.disabled=raceStarted()||Boolean(replayMode)||Boolean(window.Lesson?.active());if(aiLevel)aiLevel.disabled=raceStarted()||Boolean(window.Lesson?.active());
 const costs=[];
 if(plan.fuelCost>1e-8)costs.push('Turbo −'+percent(plan.fuelCost)+'%');
 if(plan.tireCost>1e-8)costs.push('Gomme −'+percent(plan.tireCost)+'%');
 const gate=circuit.gates[next];
 if(!playing&&!finished&&!boundary&&gate?.curb){
   const away=(state.x-gate.x)*gate.dx+(state.y-gate.y)*gate.dy;
   const length=Drive.chord(plan.distance,plan.offset);
   if(Math.abs(away)<=length){
     const name=gate.name||'Curva';
     if(Race.resolve(plan,circuit,next).missedCurb)
       costs.push(name+' · Porta il centro oltre il cordolo');
     else costs.push(name+' · Centro oltre il cordolo');
   }
 }
 const warning=missedCurb?[notice,(circuit.gates[next]?.name||'Curva')+' non superata · Ripassa all’esterno'].filter(Boolean).join(' · '):'';
 $('#tip').dataset.kind=playing?'':boundary?'limit':plan.fuelCost>1e-8?'turbo':plan.tireCost>1e-8?'tires':'';
 const rampPreview=!playing&&!finished&&!boundary&&!state.flight&&(circuit.jump?.bonusPerCm||circuit.jump?.bonus)&&
   Race.resolve(plan,circuit,next,{lap:localCar().lap,laps:grid.laps}).launchBonus;
 const rampLabel=rampPreview?'Rampa · +'+Number(rampPreview.toFixed(2))+' lunghezze':'';
 const rampHint=rampLabel&&!rampHintSeen&&!costs.length&&!warning&&!notice&&!locked;
 if(rampHint){rampHintSeen=true;rampHintUntil=performance.now()+2500;}
 const draft=Drive.limits(state,gear).draftBonus;
 $('#tip').textContent=finished?'Gara conclusa':playing?(photo?'Tutti in movimento':moving?'AI '+moving+' · '+grid.cars[moving].gear+'ª marcia':'In movimento'):boundary?'Limite · tieni premuto per '+boundary:/urto|contatto/i.test(notice)?notice:[...costs,warning,draft?'Scia · +'+percent(draft)+' lunghezza gratis':''].filter(Boolean).join('  ·  ')||(photo?.waiting?'Dichiarazioni in corso':notice)||(automatic?'Volo in corso':state.flight?'Scegli la traiettoria dopo l’atterraggio':'')||(locked?'Scegli la traiettoria · '+gear+'ª':state.gear===0?'Prima marcia · Puoi già trascinare la traiettoria':next===gateCount()?(localCar().lap===grid.laps?'Traguardo':'Fine giro')+' · Scegli la marcia':circuit.gates[next]?.turn?checkpointLabel(next):'Scegli la marcia · '+checkpointLabel(next));
 if(!playing&&!finished&&!boundary&&!warning&&!/urto|contatto/i.test(notice)&&rampLabel){
   if(performance.now()<rampHintUntil&&!costs.length&&!notice)$('#tip').textContent=rampLabel+', senza sterzo in volo';
   else if(!notice)$('#tip').textContent=rampLabel+'  ·  '+$('#tip').textContent;
 }
 if(onlineView)onlineControls();
}
function select(g,preserveAim=false){
 if(replayMode||finished||playing||locked||!Drive.allowedGears(state).includes(g))return;
 const keep=preserveAim&&(directLocal()||directOnline())&&plan;
 releaseLimit();gear=g;const l=Drive.limits(state,g);
 plan=keep?Drive.plan(state,g,keep.distance,keep.offset):Drive.plan(state,g,(l.min+l.max)/2,0);
 update();fit();render();
}
function restart(){
 if(replayMode)return;
 window.RaceAccess?.reset();
 window.TrackPicker?.sync();
 currentReplay=null;
 clearGesture();
 viewAngle=cameraAngle();rotatedView=false;
 Sfx.reset();locked=false;moving=null;pose=null;next=0;finished=false;notice='';missedCurb=false;rampHintSeen=false;
 $('#result').hidden=true;grid=Grid.start(circuit,Number(lapPicker.value),vehiclePicker.value,soloSchool?1:Number(playersPicker?.value||3),singleModel,soloSchool);paths=[];
 if(window.Lesson?.vehiclePhase()&&vehiclePicker.value==='t1'&&grid.cars[1])Object.assign(grid.cars[1].state,{x:2.4,y:0});
 grid.aiLevel=aiLevel?.value||'normal';state=localCar().state;turn=1;track=[];manual=false;buildGears();beginTurn(1);
 if(window.RaceAccess)queueLocalStart(grid);
}
function queueLocalStart(expected){
 queueMicrotask(()=>{
   if(grid!==expected||onlineView||replayMode||window.Lesson?.active()||
      window.OnlineUI?.session()||location.hash||!window.RaceAccess?.start)return;
   void window.RaceAccess.start().catch(e=>console.error('Preparazione gara locale',e));
 });
}
const tilt=room3D?.tilt??.68;
const cameraAngle=()=>room3D?.angleForTrack?.(circuit)??room3D?.angle??(innerHeight>innerWidth?-1.2:-.48);
let viewAngle=cameraAngle(),rotatedView=false;
let recoveryPhase=0,progress=0,manual=false,scroll=[0,0],autoOrigin,autoScale,pose;
function fit(){
 const l=Drive.limits(state,gear),w=innerWidth;
 const frame=aimFrame();
 const top=trackTop(),bottom=$('#tip').getBoundingClientRect().top-10;
 const right=w-66;
 const heading=state.a+viewAngle;
 let left=-.62,rightmost=.62,up=-.55,down=.55;
 if(state.gear===0&&!document.body.classList.contains('guided-school')){
   left=-1.52;up=-1.12;down=1.12;
 }
 const include=([x,y],pad=0)=>{
   left=Math.min(x-pad,left);rightmost=Math.max(x+pad,rightmost);
   up=Math.min(y-pad,up);down=Math.max(y+pad,down);
 };
 if(!frame||frame.start.t<1)for(let i=0;i<=40;i++){
   const offset=steering(l.high).wide*(i/20-1);
   const a=heading+offset;
   const chord=Drive.chord(l.high,offset);
   include(frame?aimPosition(l.high,offset,frame):[chord*Math.cos(a),chord*Math.sin(a)*tilt]);
 }
 const jump=circuit.jump;
 if(jump&&frame?.surface?.kind==='desk'&&!state.flight&&state.y<=jump.y&&Math.hypot(Math.max(0,Math.abs(state.x-jump.x)-jump.width/2),jump.y-state.y)<l.high){
   // Fit actual reachable touch-downs before aiming so the camera stays put during a drag.
   for(const distance of new Set([l.min,l.max,l.high])){
     for(let i=0;i<=12;i++){
       const candidate=Drive.plan(state,gear,distance,steering(distance).wide*(i/6-1));
       if(Math.max(candidate.end.y,candidate.at(.5).y)<jump.y)continue;
       const path=Race.resolve(candidate,circuit,next,{lap:localCar().lap,laps:grid.laps});
       if(path.flightStart==null)continue;
       include(pointPosition(path.end),.45);
     }
   }
 }
 if(state.flight){
   const course=Race.resolve(Drive.plan(state,gear,l.max,0),circuit,next,{lap:localCar().lap,laps:grid.laps});
   for(let i=0;i<=12;i++)include(pointPosition(course.at(i/12)),.45);
 }
 const guidedSchool=document.body.classList.contains('guided-school');
 const startFrame=!guidedSchool&&!onlineView&&state.gear===0&&(room3D?.startFrameForTrack?.(circuit)??room3D?.startFrame);
 if(startFrame){
   const available=w-(startFrame.reserve??66);
   autoScale=Math.max(startFrame.minScale??20,Math.min(available/startFrame.width,(bottom-top)/startFrame.depth));
   autoOrigin=[available/2-autoScale*(startFrame.offsetX||0),(top+bottom)/2-autoScale*tilt*startFrame.depthOffset];
 }else{
   const maxScale=room3D?.startFrame?110:220;
   autoScale=Math.max(10,Math.min(maxScale,(right-42)/(rightmost-left),(bottom-top-32)/(down-up)));
   autoOrigin=[right/2-autoScale*(left+rightmost)/2,(top+bottom-autoScale*(up+down))/2];
 }
 if(room3D?.frameFloor&&!startFrame&&!circuit.surfaces){
   const edge=(circuit.bounds[3]-state.y)*tilt/Math.cos(viewAngle);
   const needed=bottom-autoOrigin[1]-autoScale*edge;
   const spare=bottom-16-autoOrigin[1]-autoScale*down;
   autoOrigin[1]+=Math.max(0,Math.min(needed,spare));
 }
 if(!manual){scale=autoScale;origin=autoOrigin.slice()}
 else origin=[w/2+scroll[0],(top+bottom)/2+scroll[1]];
}
function remember(){
 const top=trackTop(),bottom=$('#tip').getBoundingClientRect().top-10;
 scroll=[origin[0]-innerWidth/2,origin[1]-(top+bottom)/2];manual=true;
}
// Keep the pilot visible when committing a gear after a manual pan.
function showPilotIfOutside(){
 const top=trackTop()+24,bottom=$('#tip').getBoundingClientRect().top-34;
 const right=innerWidth-66;
 if(bottom<=top||!origin)return;
 if(origin[0]>=24&&origin[0]<=right-24&&origin[1]>=top&&origin[1]<=bottom)return;
 origin=[right/2,(top+bottom)/2];remember();
}
// Project the aiming overlay onto the same surfaces as the wheels.
function surfaceHeight(q){
 return room3D?(room3D.surfaceHeight?.(q,circuit)??World.height(q,circuit.props)):0;
}
const verticalScale=()=>Math.sqrt(1-tilt*tilt);
function heightShift(q,p){
 return circuit.surfaces?(surfaceHeight(q)-surfaceHeight(p))*verticalScale():0;
}
function pointPosition(q,p=state){
 const dx=q.x-p.x,dy=q.y-p.y;
 const z=circuit.surfaces?heightShift(q,p):surfaceHeight(q)*verticalScale();
 return [dx*Math.cos(viewAngle)-dy*Math.sin(viewAngle),tilt*(dx*Math.sin(viewAngle)+dy*Math.cos(viewAngle))-z];
}
function onScreen(point){
 return point.map((value,i)=>origin[i]+scale*value);
}
function projectPoint(q,p=state){
 return onScreen(pointPosition(q,p));
}
function aimFrame(){
 if(!circuit.surfaces)return;
 const start=state.flight?Race.controlStart(state):{...state,t:0};
 const z=surfaceHeight(start);
 let surface,transition;
 for(const s of circuit.surfaces){
   if(Math.abs(start.x-s.x)>s.w/2+1e-8||Math.abs(start.y-s.y)>s.h/2+1e-8)continue;
   const h=Array.isArray(s.z)?transitionHeight(s,start[s.axis]):s.z;
   if(Math.abs(h-z)>1e-8)continue;
   surface=s;
 }
 if(!state.flight&&surface?.kind!=='desk'){
   const {low,high}=freeLimits(),middle=(low+high)/2;
   const heading={x:Math.cos(start.a),y:Math.sin(start.a)};
   transition=circuit.surfaces.find(s=>{
     if(!Array.isArray(s.z))return false;
     if(s===surface)return true;
     const {axis}=s,side=axis==='x'?'y':'x';
     const span=axis==='x'?s.w:s.h,across=axis==='x'?s.h:s.w;
     if(Math.abs(heading[axis])<.45||Math.abs(transitionHeight(s,start[axis])-z)>.06)return false;
     const entry=s[axis]-Math.sign(heading[axis])*span/2;
     const distance=(entry-start[axis])/heading[axis];
     return distance>=-.12&&distance<=middle&&Math.abs(start[side]+heading[side]*distance-s[side])<=across/2+.38;
   });
 }
 const cos=Math.cos(viewAngle),sin=Math.sin(viewAngle);
 return {start,surface,transition,fraction:Math.max(0,1-start.t),base:pointPosition(start),cos,sin};
}
function transitionHeight(s,coordinate){
 const span=s.axis==='x'?s.w:s.h;
 const part=Math.max(0,Math.min(1,(coordinate-s[s.axis])/span+.5));
 return s.z[0]+(s.z[1]-s.z[0])*part;
}
function aimVector(x,y,frame){
 const across=x*frame.cos-y*frame.sin,depth=x*frame.sin+y*frame.cos;
 const s=frame.transition;
 if(!s)return [across,tilt*depth];
 const start=frame.start[s.axis],end=start+(s.axis==='x'?x:y);
 return [across,tilt*depth-verticalScale()*(transitionHeight(s,end)-transitionHeight(s,start))];
}
function aimPosition(d,a,frame){
 const fraction=frame?.fraction??1,angle=(frame?.start.a??state.a)+a*fraction;
 const span=Drive.chord(d*fraction,a*fraction),x=span*Math.cos(angle),y=span*Math.sin(angle);
 if(!frame)return pointPosition({x:state.x+x,y:state.y+y});
 return aimVector(x,y,frame).map((value,i)=>value+frame.base[i]);
}
function targetPoint(d,a,frame=aimFrame()){
 return onScreen(aimPosition(d,a,frame));
}
function markerAngle(a,frame){
 const fraction=frame.fraction,angle=frame.start.a+plan.offset*fraction;
 const distance=Drive.chord(plan.distance*fraction,plan.offset*fraction);
 const x=distance*Math.cos(angle),y=distance*Math.sin(angle);
 const [u,v]=aimVector(x,y,frame),[nextU,nextV]=aimVector(x+.01*Math.cos(a),y+.01*Math.sin(a),frame);
 return Math.atan2(nextV-v,nextU-u);
}
function aimDepth(u,v,frame){
 const s=frame.transition;
 if(!s)return v/tilt;
 const {axis}=s,span=axis==='x'?s.w:s.h,gradient=axis==='x'?frame.sin:frame.cos;
 const start=frame.start[axis],base=start+u*(axis==='x'?frame.cos:-frame.sin);
 const initial=transitionHeight(s,start),slope=(s.z[1]-s.z[0])/span;
 const height=s.z[0]+slope*(base-s[axis]+span/2),rise=verticalScale();
 // Invert the sloped interval, then use the corresponding level section if outside it.
 const depth=(v+rise*(height-initial))/(tilt-rise*slope*gradient);
 const coordinate=base+gradient*depth;
 if(Math.abs(coordinate-s[axis])<=span/2)return depth;
 return (v+rise*(transitionHeight(s,coordinate)-initial))/tilt;
}
function aimHandle(){
 return targetPoint(plan.distance,plan.offset);
}
function sector(a,b,from,to,color,edge,frame){
 const low=typeof from==='function'?from:()=>from,high=typeof to==='function'?to:()=>to;
 if(b<=a||high(b)<=low(b))return;
 ctx.beginPath();
 for(let i=0;i<=60;i++)ctx.lineTo(...targetPoint(b,low(b)+(high(b)-low(b))*i/60,frame));
 for(let i=1;i<=40;i++){const s=b+(a-b)*i/40;ctx.lineTo(...targetPoint(s,high(s),frame))}
 for(let i=60;i>=0;i--)ctx.lineTo(...targetPoint(a,low(a)+(high(a)-low(a))*i/60,frame));
 for(let i=1;i<=40;i++){const s=a+(b-a)*i/40;ctx.lineTo(...targetPoint(s,low(s),frame))}
 ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();
}
function vehicle(x,y,angle,alpha,spec=activeVehicle(),tint=false){
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
 const bitmap=spec.model.paint(angle,tilt,Math.max(160,Math.min(950,Math.round(scale*3.35))));
 ctx.shadowBlur=scale*.055;ctx.shadowOffsetX=-scale*.032;ctx.shadowOffsetY=scale*.052;ctx.shadowColor='#220c00b0';
 const span=scale*20/12;
 if(tint&&spec!==Vehicles.porsche964)ctx.filter=spec===Vehicles.monoposto?"hue-rotate(275deg)":"hue-rotate(95deg)";
 ctx.drawImage(bitmap,-span/2,-span/2,span,span);
 ctx.restore();
}
function animated(path){
 if(recoveryPhase>0&&path.recoveryAt)return path.recoveryAt(recoveryPhase);
 return path.at(progress);
}
function drawCars(p,preview){
 const yawFor=id=>{const path=paths?.[id],simultaneous=moving===null&&(photo||onlineAnimating);return playing&&!path?.waiting&&path?.distance>0&&(moving===id||simultaneous||replayMode)?Drive.visualYaw(path,progress):0};
 const ownPath=playing&&(moving===onlineSlot||moving===null&&(photo||onlineAnimating))&&paths?.[onlineSlot];
 if(ownPath?.launchBonus&&progress>=ownPath.flightStart&&!announcedRamps.has(ownPath)){
   announcedRamps.add(ownPath);
   rampNoticeText='Rampa · +'+Number(ownPath.launchBonus.toFixed(2))+' lunghezze';
   rampNoticeUntil=performance.now()+1800;
   setTimeout(()=>{if(performance.now()>=rampNoticeUntil&&!playing)update()},1850);
 }
 if(performance.now()<rampNoticeUntil&&!/urto|contatto/i.test(notice))$('#tip').textContent=rampNoticeText;
 if(room3D){
   const cars=[{...p,key:state.vehicle,id:onlineSlot,visualYaw:yawFor(onlineSlot)}];
   for(const c of grid.cars.filter(c=>c.id!==onlineSlot)){
     if(c.finish!==null&&!finished)continue;
     cars.push({...playing?(paths[c.id]?animated(paths[c.id]):c.state):c.state,key:c.state.vehicle,id:c.id,visualYaw:yawFor(c.id)});
   }
   room3D.draw({track:circuit,p,scale,origin,angle:viewAngle,tilt,w:innerWidth,h:innerHeight,
     dpr:devicePixelRatio||1,cars,preview:preview?.end,route:preview,target:preview?plan.end:null});
 }
 const cars=[{x:origin[0],y:origin[1],a:p.a,spec:activeVehicle(),id:onlineSlot}];
 for(const car of grid.cars.filter(c=>c.id!==onlineSlot)){
   if(car.finish!==null&&!finished)continue;
   const q=playing?(paths[car.id]?animated(paths[car.id]):car.state):car.state;
   const [x,y]=projectPoint(q,p);
   if(x<-scale||x>innerWidth+scale||y<-scale||y>innerHeight+scale)continue;
   const spec=Vehicles[car.state.vehicle];
   cars.push({x,y,a:q.a,spec,id:car.id});
 }
 for(const {x,y,a,spec,id} of cars.sort((a,b)=>a.y-b.y)){
   if(!room3D)vehicle(x,y,a+viewAngle+yawFor(id),1,spec,id===2);
   if(id===onlineSlot){
     if(onlineView&&!playing&&!finished){
       ctx.save();ctx.translate(x,y-scale*.67);ctx.rotate(Math.PI/2);
       const size=Math.max(24,Math.min(38,scale*.75));
       ctx.beginPath();ctx.moveTo(size*.9,0);ctx.lineTo(size*.15,-size*.48);
       ctx.lineTo(size*.15,-size*.2);ctx.lineTo(-size*.38,-size*.2);
       ctx.lineTo(-size*.38,size*.2);ctx.lineTo(size*.15,size*.2);
       ctx.lineTo(size*.15,size*.48);ctx.closePath();
       ctx.fillStyle='#ffdf31';ctx.strokeStyle='#302016';ctx.lineWidth=4;
       ctx.stroke();ctx.fill();ctx.restore();
     }
     continue;
   }
   ctx.save();ctx.translate(x,y-scale*.51);
   ctx.fillStyle=rivalColors[id];ctx.strokeStyle='#20262e';ctx.lineWidth=2;
   if(locked&&!playing&&!finished&&!photo&&!onlineView){
     ctx.font="bold 14px Arial";ctx.textAlign="center";ctx.strokeText(grid.cars[id].gear+"ª",0,-11);ctx.fillText(grid.cars[id].gear+"ª",0,-11);
   }
   if(playing&&moving===id){
     const path=paths[id],car=grid.cars[id];
     const labels=[];
     const {max,draftBonus}=Drive.limits(car.state,car.gear);
     if(draftBonus&&path.distance>max-draftBonus)labels.push('SCIA');
     if(path.fuelCost>.001)labels.push('TURBO');
     if(path.tireCost>.001)labels.push('GOMME');
     if(labels.length){
       ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineWidth=3;
       const label=labels.join(' + ');
       ctx.strokeText(label,0,-12);ctx.fillText(label,0,-12);ctx.lineWidth=2;
     }
   }
   if(!onlineView){ctx.beginPath();ctx.moveTo(-6,-7);ctx.lineTo(6,-7);ctx.lineTo(0,0);ctx.closePath();ctx.fill();ctx.stroke()}
   else if(playing&&moving===id){ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.strokeText('P'+(id+1),0,-12);ctx.fillText('P'+(id+1),0,-12)}
   ctx.restore();
 }
}
function drawWake(ctx){
 if(grid.draftEnabled===false)return;
 for(const car of grid.cars.filter(c=>c.id!==onlineSlot)){
   if(car.finish!==null&&!(locked&&localCar().tow===car.id))continue;
   const q=locked&&!onlineView?car.start:car.state,active=localCar().tow===car.id;
   ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
   const fade=ctx.createLinearGradient(-3,0,-.55,0);
   fade.addColorStop(0,'#50ffda00');fade.addColorStop(1,active?'#09f1bf9c':'#d3fff636');
   ctx.fillStyle=fade;ctx.beginPath();ctx.moveTo(-3,-.65);ctx.lineTo(-.55,-.4);ctx.lineTo(-.55,.4);ctx.lineTo(-3,.65);ctx.closePath();ctx.fill();
   ctx.strokeStyle=active?'#afffec':'#efffffc4';ctx.lineWidth=Math.max(.035,1.5/scale);
   for(const x of [-1,-1.55,-2.1,-2.65]){
     ctx.beginPath();ctx.moveTo(x-.16,-.19);ctx.lineTo(x,0);ctx.lineTo(x-.16,.19);ctx.stroke();
   }
   ctx.restore();
 }
}
function drawFloor(p,w,h,dpr){
 if(room3D){
   if(ground.width!==canvas.width||ground.height!==canvas.height){ground.width=canvas.width;ground.height=canvas.height}
   ctx=ground.getContext('2d');
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle='#292838';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(...origin);ctx.scale(scale,scale*tilt);ctx.rotate(viewAngle);ctx.translate(-p.x,-p.y);
 if(floor.complete&&floor.naturalWidth){
 const pat=ctx.createPattern(floor,'repeat'),size=10/floor.width;
 pat.setTransform(new DOMMatrix().scale(size,size));
 ctx.fillStyle=pat;
 const [l,r,t,b]=circuit.bounds;
 ctx.fillRect(l-.25,t-.25,r-l+.5,b-t+.5);
 }
 if(circuit===Circuit)playRug(ctx);
 chalk(ctx);drawCourse(ctx,next,scale);
 if(!playing&&!finished)drawWake(ctx);
 ctx.strokeStyle='#49231366';ctx.lineWidth=.05;
 for(const side of [-.18,.18]){
 ctx.beginPath();
 for(const path of moving===0?[...track,plan]:track){
 for(let j=0;j<=32;j++){
 const pos=path.at(j/32*(path===plan?progress:1));ctx.lineTo(pos.x-side*Math.sin(pos.a),pos.y+side*Math.cos(pos.a));
 }}
 if(moving===0)ctx.lineTo(p.x-side*Math.sin(p.a),p.y+side*Math.cos(p.a));
 ctx.stroke();
 }
 ctx.restore();
 const light=ctx.createRadialGradient(w*.45,h*.37,0,w*.45,h*.37,Math.max(w,h)*.73);
 light.addColorStop(0,'#fff7c91a');light.addColorStop(1,'#37140497');
 ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
}
let collisionPreview;
function aimCollision(){
 if(collisionPreview?.grid!==grid||collisionPreview.plan!==plan||
    collisionPreview.cursor!==grid.cursor||collisionPreview.locked!==locked){
   const car=localCar();
   const hit=photo||onlineView?.photo?Finish.predictCollision(grid,car,plan,photo?.declared||onlineView.declarations||[]):Grid.predictCollision(grid,car,plan);
   const route=circuit.surfaces?Race.resolve(plan,circuit,next,{lap:car.lap,laps:grid.laps}):plan;
   collisionPreview={grid,plan,cursor:grid.cursor,locked,hit,route};
 }
 return collisionPreview.hit;
}
function render(){
 const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 const p=pose||state;
 if(room3D?.markings){
   room3D.markings(next,playing||finished?null:drawWake);
 }else{
   drawFloor(p,w,h,dpr);
 }

 if(room3D){
   ctx=hud;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 }
 let preview;
 if(!replayMode&&!playing&&!finished&&!photo?.waiting&&(!onlineView||onlineView.canAim||onlineView.stage==='gear'&&!onlineView.gearSubmitted)&&!window.Lesson?.blocksCanvas()){
 ctx.save();
 const l=Drive.limits(state,gear),f=freeLimits();
 const freeAngle=s=>steering(s,true).angle,wideAngle=s=>steering(s).wide;
 const negative=fn=>s=>-fn(s);
 const frame=aimFrame(),canAim=!frame||frame.fraction>0;
 const collision=aimCollision();
 preview=collisionPreview.route;
 const draftStart=f.high-l.draftBonus;
 if(canAim){
 sector(f.low,draftStart,negative(freeAngle),freeAngle,'#ffe13966','#fff3a8',frame);
 if(l.draftBonus){
   sector(draftStart,f.high,negative(freeAngle),freeAngle,'#31ffce99','#86ffe4',frame);
   ctx.save();ctx.translate(...targetPoint(draftStart+l.draftBonus/2,0,frame));
   ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#103a38';ctx.fillStyle='#87ffdf';
   ctx.strokeText('SCIA',0,-22);ctx.fillText('SCIA',0,-22);ctx.restore();
 }
 // Reveal only the extension the player is actually exploring.
 if(boundary.includes('turbo')||plan.fuelCost>1e-8)sector(f.high,l.high,negative(freeAngle),freeAngle,'#016baa45','#b3f2ff',frame);
 if(boundary.includes('gomme')||plan.tireCost>1e-8){
   sector(l.low,f.low,negative(wideAngle),wideAngle,'#f3521b42','#ffdfb6',frame);
   const reach=boundary.includes('turbo')||plan.fuelCost>1e-8?l.high:f.high;
   sector(f.low,reach,freeAngle,wideAngle,'#f3521b42','#ffdfb6',frame);
   sector(f.low,reach,negative(wideAngle),negative(freeAngle),'#f3521b42','#ffdfb6',frame);
 }
 }
 const launch=preview.flightStart;
 const drawRoute=(from,to,color,dash=[])=>{
   if(to<=from)return;
   ctx.beginPath();
   for(let j=0;j<=40;j++)ctx.lineTo(...projectPoint(preview.at(from+(to-from)*j/40)));
   ctx.setLineDash(dash);
   for(const [ink,width] of [[collision?'#510c15':'#45230b',8],[collision?'#f52a3e':color,5]]){
     ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke();
   }
 };
 drawRoute(0,launch??1,'#ffdf31');
 if(launch!=null){
   const touchdown=preview.touchdown??(state.flight?.elapsed>=state.flight?.duration?0:1);
   const resume=Math.min(1,preview.controlResume??1);
   drawRoute(launch,touchdown,'#9aeaf9',[7,7]);
   drawRoute(touchdown,resume,'#9aeaf9');
   drawRoute(resume,1,'#ffdf31');
 }
 ctx.restore();
 if(canAim){
 const [x,y]=targetPoint(plan.distance,plan.offset,frame);
 const a=(frame?.start.a??state.a)+2*plan.offset*(frame?.fraction??1);
 const screenA=frame?markerAngle(a,frame):Math.atan2(tilt*Math.sin(a+viewAngle),Math.cos(a+viewAngle));
 if(!room3D)vehicle(x,y,state.a+viewAngle+2*plan.offset,.36);
 ctx.save();ctx.translate(x,y);ctx.rotate(screenA);
 ctx.beginPath();ctx.arc(0,0,17,0,2*pi);
 ctx.fillStyle=collision?'#db1529':l.draftBonus&&plan.distance>draftStart?'#57ffcd':'#ffcf21';ctx.fill();
 if(boundary||plan.fuelCost>1e-8||plan.tireCost>1e-8){
   if(!collision){ctx.fillStyle=boundary?'#ffffff':plan.fuelCost>1e-8?'#58dbff':'#ff9643';ctx.fill()}
   ctx.lineWidth=6;ctx.strokeStyle='#fff7e2';ctx.stroke();
 }
 ctx.lineWidth=3;ctx.strokeStyle='#241d18';ctx.stroke();
 if(collision)ctx.strokeStyle='#fff';
 ctx.beginPath();ctx.moveTo(-4,-9);ctx.lineTo(6,0);ctx.lineTo(-4,9);ctx.lineWidth=5;ctx.stroke();ctx.restore();
 }
 }
 if(photo&&!playing&&!finished)drawDeclarations();
 if(onlineView?.declarations&&!playing){
   onlineView.declarations.forEach((path,id)=>{
     if(!path)return;
     ctx.save();ctx.beginPath();
     for(let i=0;i<=40;i++)ctx.lineTo(...projectPoint(path.at(i/40)));
     ctx.lineWidth=7;ctx.strokeStyle='#20262e';ctx.stroke();
     ctx.lineWidth=3;ctx.strokeStyle=rivalColors[id];ctx.setLineDash([6,4]);ctx.stroke();ctx.restore();
   });
 }
 drawCars(p,preview);
 if(!finished)drawGuide(p,next);
}
function polar([x,y]){
 const frame=aimFrame();
 if(frame?.fraction===0)return [0,0];
 if(frame){
   const u=(x-origin[0])/scale-frame.base[0],v=(y-origin[1])/scale-frame.base[1];
   const depth=aimDepth(u,v,frame);
   const dx=u*frame.cos+depth*frame.sin,dy=depth*frame.cos-u*frame.sin;
   const bearing=Math.atan2(dy,dx)-frame.start.a;
   const angle=Math.atan2(Math.sin(bearing),Math.cos(bearing))/frame.fraction;
   const offset=Math.min(Math.PI/2,Math.max(-Math.PI/2,angle));
   return [Drive.arc(Math.hypot(dx,dy),offset*frame.fraction)/frame.fraction,angle];
 }
 const u=x-origin[0],base=(y-origin[1])/tilt;
 let v=base;
 if(room3D){
   const rise=scale*Math.sqrt(1-tilt*tilt)/tilt;
   const at=v=>({x:state.x+(u*Math.cos(viewAngle)+v*Math.sin(viewAngle))/scale,
     y:state.y+(v*Math.cos(viewAngle)-u*Math.sin(viewAngle))/scale});
   const bridge=room3D.surfaceHeight&&circuit.props.find(o=>o.type==='bridge');
   // Start at the raised deck so a visible ramp edge resolves to the ramp before the floor behind it.
   if(bridge)v+=(bridge.z??1)*rise;
   for(let i=0;i<(bridge?10:6);i++)v=base+surfaceHeight(at(v))*rise;
 }
 const a=Math.atan2(v,u)-(state.a+viewAngle);
 const offset=Math.atan2(Math.sin(a),Math.cos(a));
 return [Drive.arc(Math.hypot(u,v)/scale,Math.max(-Math.PI/2,Math.min(Math.PI/2,offset))),offset];
}
function zoom(factor,anchor=origin,to=anchor){
 if(window.Lesson?.blocksCanvas()||window.Lesson?.guided())return;
 if((playing&&!replayMode)||finished||photo?.waiting)return;
 if(replayMode)disableReplayFollow();
 const next=Math.max(4,Math.min(550,scale*factor));
 origin=origin.map((v,i)=>to[i]+(v-anchor[i])*next/scale);
 scale=next;remember();render();
}
$('#plus').onclick=()=>zoom(1.25);
$('#minus').onclick=()=>zoom(.8);
$('#center').onclick=()=>{if(replayMode){window.LegoReplay.follow();return}if(!playing&&!finished&&!photo?.waiting){clearGesture();viewAngle=cameraAngle();rotatedView=false;manual=false;fit();render()}};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),[e.clientX,e.clientY])};
const pointers=new Map();
let action,previous,twistAngle,aimTouch=false,dragOffset=null;
function pinch(){
 const [a,b]=pointers.values();
 return {mid:a.map((x,i)=>(x+b[i])/2),dist:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),
   angle:Math.atan2((b[1]-a[1])/tilt,b[0]-a[0])};
}
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function twistZoom(before,after){
 if(window.Lesson?.blocksCanvas()||window.Lesson?.guided()||(playing&&!replayMode)||finished||photo?.waiting)return;
 if(replayMode)disableReplayFollow();
 const delta=angleDelta(after.angle,twistAngle);
 const turn=Math.abs(delta)>=.10?delta:0;
 if(turn){twistAngle=after.angle;viewAngle=angleDelta(viewAngle+turn,0);rotatedView=true}
 const next=Math.max(4,Math.min(550,scale*after.dist/before.dist)),ratio=next/scale;
 const dx=before.mid[0]-origin[0],dy=(before.mid[1]-origin[1])/tilt;
 const c=Math.cos(turn),s=Math.sin(turn);
 origin=[after.mid[0]-ratio*(dx*c-dy*s),after.mid[1]-ratio*tilt*(dx*s+dy*c)];
 scale=next;remember();render();
}
let boundary='',held='',timer,latest,paid='';
function releaseLimit(){
 clearTimeout(timer);held='';boundary='';paid='';
}
// Small screen-space attraction leaves the original gesture untouched outside the bands.
function snapAim(d,a,free,project=targetPoint){
 if(!Number.isFinite(d)||!Number.isFinite(a)||d<=0||Math.abs(a)>Math.PI/2)return [d,a];
 const gap=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 if(Math.abs(a)<=.10&&gap(project(d,a),project(d,0))<=6)a=0;
 if(Math.abs(d-free.high)<=.15&&gap(project(d,a),project(free.high,a))<=6)d=free.high;
 return [d,a];
}
function aim(point){
 const guided=window.Lesson?.target?.();
 latest=point;
 let [d,a]=polar(point);const f=freeLimits(),lessonStage=window.Lesson?.aimStage?.();
 if(aimTouch&&!window.Lesson?.active()) [d,a]=snapAim(d,a,f);
 if(guided&&lessonStage!==null&&lessonStage!==undefined){
   // Snap in screen space so the target has a generous touch area at any zoom.
   const [tx,ty]=targetPoint(guided.distance,guided.offset);
   if(Math.hypot(point[0]-tx,point[1]-ty)<=Math.max(32,scale*.23)){
     d=guided.distance;a=guided.offset;
   }
 }
 const raw=Drive.plan(state,gear,d,a);
 const freeD=Math.max(f.low,Math.min(f.high,d)),freeWide=steering(freeD,true).wide;
 const freeA=Math.max(-freeWide,Math.min(freeWide,a));
 const kind=(raw.fuelCost>1e-8?'T':'')+(raw.tireCost>1e-8?'G':'');
 if(!kind){
   releaseLimit();plan=raw;
 }else if(paid===kind){
   plan=raw;
 }else{
   if(held!==kind){
     releaseLimit();held=kind;
     boundary=kind==='T'?'il turbo':kind==='G'?'le gomme':'turbo e gomme';
     Sfx.limit();
     try{navigator.vibrate?.(16)}catch{}
     timer=setTimeout(()=>{
       if(pointers.size!==1||action!=='aim'||playing||held!==kind)return;
       paid=kind;held='';boundary='';aim(latest);
     },150);
   }
   plan=Drive.plan(state,gear,freeD,freeA);
 }
 update();render();
 window.dispatchEvent(new CustomEvent('lego-race-aim',{detail:{distance:plan.distance,offset:plan.offset,fuelCost:plan.fuelCost,tireCost:plan.tireCost}}));
}
function clearGesture(){
 const flash=boundary;
 releaseLimit();pointers.clear();previous=null;action=null;twistAngle=null;aimTouch=false;dragOffset=null;
 if(flash&&plan&&!playing){update();render()}
}
canvas.onpointerdown=e=>{
 if(replayMode){
   try{canvas.setPointerCapture(e.pointerId)}catch{}
   pointers.set(e.pointerId,[e.clientX,e.clientY]);action='pan';
   if(pointers.size>=2)twistAngle=pinch().angle;
   return;
 }
 if(onlineView&&!onlineView.canAim&&onlineView.stage!=='gear')return;
 if(window.Lesson?.blocksCanvas())return;
 if(window.Lesson?.guided()&&(!e.isPrimary||e.button!==0))return;
 if(playing||finished||photo?.waiting)return;
 // A new primary pointer cannot belong to a previous pinch.
 if(e.isPrimary&&pointers.size)clearGesture();
 if(pointers.size>=2)return;
 try{canvas.setPointerCapture(e.pointerId)}catch{}
 const point=[e.clientX,e.clientY];pointers.set(e.pointerId,point);
 if(pointers.size>=2){releaseLimit();plan=previous;twistAngle=pinch().angle;dragOffset=null;update();render();action='pan';return}
 previous=plan;aimTouch=e.pointerType==='touch';Sfx.unlock();
 if(state.flight&&Race.controlStart(state).t>=1){action='pan';return}
 const [d,a]=polar(point),l=Drive.limits(state,gear);
 const arrow=aimHandle();
 const near=Math.hypot(point[0]-arrow[0],point[1]-arrow[1])<24;
 const inside=d>=l.low&&d<=l.high&&Math.abs(a)<=steering(d).wide;
 if(window.Lesson?.guided()&&!near&&!inside){aim(point);clearGesture();return}
 action=(!onlineView||onlineView.canAim)&&e.button===0&&(!window.Lesson?.active()||!['intro','gear','lock','moving','vehicle','done'].includes(window.Lesson.phase()))?'aim':'pan';
 if(window.Lesson?.guided()&&action!=='aim'){clearGesture();return}
 if(action==='aim'){
   // A drag can start anywhere. Outside the handle, move its virtual
   // position by the same screen delta so the trajectory stays continuous.
   dragOffset=near||inside?[0,0]:arrow.map((v,i)=>v-point[i]);
   if((!near&&inside)||(circuit.surfaces&&inside))aim(point);
 }
};
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId);if(!last||(playing&&!replayMode))return;
 const point=[e.clientX,e.clientY],before=pointers.size>=2?pinch():null;
 pointers.set(e.pointerId,point);
 if(before){twistZoom(before,pinch())}
 else if(action==='aim'){if(!window.Lesson?.guided()||Math.hypot(point[0]-last[0],point[1]-last[1])>0)aim(point.map((v,i)=>v+(dragOffset?.[i]||0)))}
 else if(!window.Lesson?.guided()&&!window.Lesson?.blocksCanvas()){if(replayMode)disableReplayFollow();origin=origin.map((v,i)=>v+point[i]-last[i]);remember();render()}
};
canvas.oncontextmenu=e=>e.preventDefault();
function endPointer(e){
 if(!pointers.delete(e.pointerId))return;
 if(pointers.size<2){
   twistAngle=null;
   if(pointers.size===1){
     const point=pointers.values().next().value;
     const canResume=!replayMode&&!playing&&!finished&&!photo?.waiting&&
       (!onlineView||onlineView.canAim)&&!window.Lesson?.active();
     action=canResume?'aim':'pan';
     dragOffset=canResume?aimHandle().map((v,i)=>v-point[i]):null;
     aimTouch=canResume;
   }else{action=null;dragOffset=null;aimTouch=false;previous=null}
 }
 const flash=boundary;
 releaseLimit();
 if(flash){update();render()}
}
window.addEventListener('pointerup',endPointer,true);
window.addEventListener('pointercancel',endPointer,true);
canvas.onlostpointercapture=endPointer;
function reconcileTouches(e){
 if(!e.touches.length||pointers.size>e.touches.length)clearGesture();
}
for(const type of ['touchend','touchcancel'])window.addEventListener(type,reconcileTouches,{capture:true,passive:true});
window.addEventListener('blur',clearGesture);
window.addEventListener('pagehide',clearGesture);
document.addEventListener('visibilitychange',clearGesture);
$('#retry').onclick=$('#reset').onclick=()=>{if(onlineView){if(window.RaceAccess?.hasResumed()||!window.OnlineUI)window.RaceAccess?.leave();else window.OnlineUI.leave();return}if(!window.Lesson?.active())restart()};
function beginTurn(defaultGear){
 Grid.prepare(grid);
 directFirst=Grid.rank(grid).find(c=>c.finish===null)?.id===0;
 locked=false;
   photo=grid.cars.length>1&&Finish.possible(grid)?{order:Grid.rank(grid).filter(c=>c.finish===null).map(c=>c.id),declared:[],cursor:0,waiting:false}:null;
 photoPanel.hidden=!photo;
 if(photo){
   while(photo.order[photo.cursor]!==0)declareRival();
   showDeclarations();
 }
 const allowed=Drive.allowedGears(state);
 select(allowed.reduce((best,g)=>Math.abs(g-defaultGear)<Math.abs(best-defaultGear)?g:best));
 window.dispatchEvent(new CustomEvent('lego-race-turn',{detail:{turn,locked,gear}}));
}
function showDeclarations(){
 const list=$('#declarations');
 list.replaceChildren(...photo.order.map((id,i)=>{
   const item=document.createElement('li');
   const name=document.createElement('b');
   const detail=document.createElement('span');
   const move=photo.declared[id];
   name.textContent=driverName(id);
   name.style.color=rivalColors[id];
   if(move){
     const angle=Math.round(Math.abs(move.offset)*180/pi);
     const direction=angle?angle+'° '+(move.offset>0?'dx':'sx'):'dritto';
     detail.textContent=move.gear+'ª · '+percent(move.distance)+' lung. · '+direction;
   }else if(!id)detail.textContent=locked?gear+'ª · Scegli traiettoria':'Scegli marcia';
   else detail.textContent='In attesa';
   if(i===photo.cursor)item.setAttribute('aria-current','step');
   item.append(name,detail);return item;
 }));
}
function declareRival(){
 const id=photo.order[photo.cursor++];
 photo.declared[id]=Finish.declare(grid,grid.cars[id],null,photo.declared);
}
function revealNext(){
 showDeclarations();update();render();
 if(photo.cursor===photo.order.length){setTimeout(movePhoto,850);return}
 setTimeout(()=>{declareRival();revealNext()},350);
}
function drawDeclarations(){
 for(const id of photo.order){
   const move=photo.declared[id];
   if(!move||(!id&&!photo.waiting))continue;
   ctx.save();ctx.beginPath();
   for(let j=0;j<=32;j++){
     ctx.lineTo(...projectPoint(move.at(j/32)));
   }
   ctx.lineWidth=7;ctx.strokeStyle='#20262e';ctx.stroke();
   ctx.lineWidth=3;ctx.strokeStyle=rivalColors[id];ctx.setLineDash([6,4]);ctx.stroke();
   ctx.restore();
 }
}
function confirmPhoto(){
 if(!locked){
   Sfx.unlock();locked=true;notice='';missedCurb=false;startRecording();Grid.commit(grid,gear);window.dispatchEvent(new CustomEvent('lego-race-lock',{detail:{gear}}));
   for(const c of grid.cars)c.start={...c.state};
   showDeclarations();update();render();return;
 }
 photo.waiting=true;
 photo.declared[0]=Finish.declare(grid,localCar(),{gear,distance:plan.distance,offset:plan.offset},photo.declared);
 photo.cursor++;
 revealNext();
}
function photoCamera(){
 const samples=paths.flatMap(path=>Array.from({length:9},(_,i)=>path.at(i/8))).concat(paths.map(path=>path.end));
 const points=samples.map(q=>[
   q.x*Math.cos(viewAngle)-q.y*Math.sin(viewAngle),
   tilt*(q.x*Math.sin(viewAngle)+q.y*Math.cos(viewAngle))-surfaceHeight(q)*Math.sqrt(1-tilt*tilt)
 ]);
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const screenTop=trackTop(),screenBottom=$('#tip').getBoundingClientRect().top-10;
 const width=innerWidth-66,height=screenBottom-screenTop;
 scale=Math.min(110,width/(right-left+2.6),height/(bottom-top+2.6));
 scale=Math.max(2,scale);
 const center=[(left+right)/2,(top+bottom)/2];
 return q=>[width/2+(q.x*Math.cos(viewAngle)-q.y*Math.sin(viewAngle)-center[0])*scale,
   (screenTop+screenBottom)/2+(tilt*(q.x*Math.sin(viewAngle)+q.y*Math.cos(viewAngle))-(circuit.surfaces?surfaceHeight(q)*verticalScale():0)-center[1])*scale];
}
function movePhoto(){
 paths=Finish.resolve(grid,photo.declared);captureMove('photo',paths,photo.declared);
 plan=paths[0];playing=true;photo.waiting=false;manual=false;update();
 const camera=photoCamera(),start=performance.now(),duration=1250;
 const range=Drive.limits(state,gear);
 const load=Math.max(0,Math.min(1,(plan.distance-range.min)/(range.max-range.min)));
 Sfx.run(gear,duration*.85,plan.hit,{load,turbo:Math.max(0,plan.distance-range.max),contact:plan.time,vehicle:activeVehicle().audio});
 function frame(now){
   const t=Math.max(0,Math.min(1,(now-start)/duration));
   progress=Math.min(1,t/.85);recoveryPhase=Math.max(0,(t-.85)/.15);
   pose=animated(plan);origin=camera(pose);render();
   if(t<1)return requestAnimationFrame(frame);
   const lap=localCar().lap;
   Grid.settleAll(grid,paths,turn);recordSettled();
   pose=null;playing=false;state=localCar().state;next=localCar().next;
   track.push(plan);if(track.length>6)track.shift();
   missedCurb=Boolean(plan.missedCurb);
   notice=plan.hit?'Contatto · Riparti in '+state.gear+'ª':localCar().lap>lap?'Giro '+lap+' completato':'';
   if(shouldShowResult()){showResult();return}
   turn++;beginTurn(state.gear);
 }
 requestAnimationFrame(frame);
}
function shouldShowResult(){
 // The second school race ends when the student crosses, even if a rival finished earlier.
 return window.Lesson?.phase()==='second'?localCar().finish!==null:grid.cars.some(c=>c.finish!==null);
}
function showResult(){
 finished=true;photoPanel.hidden=true;Sfx.finish();
 $('#result h1').textContent=grid.cars.length===1?'Giro completato':position()+'° su '+grid.cars.length+' · '+turn+(turn===1?' turno':' turni');
 const ordered=Grid.rank(grid);
 $('#standings').replaceChildren(...ordered.map(car=>{
   const row=document.createElement('li');
   row.value=place(car,ordered);
   const name=document.createElement('strong');
   const time=document.createElement('span');
   name.textContent=driverName(car.id);name.style.color=rivalColors[car.id];
   time.textContent=car.finish===null?'In corsa':((car.finish-(turn-1))*100).toLocaleString('it-IT',{maximumFractionDigits:2})+'% del turno';
   row.append(name,time);return row;
 }));
 $('#result').hidden=false;
 plan=Drive.plan(state,state.gear,Drive.limits(state,state.gear).min,0);
 update();render();
 window.dispatchEvent(new CustomEvent('lego-race-finished',{detail:{track:circuit.name,laps:grid.laps,vehicle:localCar().state.vehicle,players:grid.cars.length,position:position()}}));
}
function continueTurn(){
 if(grid.cursor===grid.order.length){
   if(shouldShowResult()){showResult();return}
   turn++;beginTurn(state.gear);return;
 }
 const id=grid.order[grid.cursor];
 if(id===0){update();fit();if(locked)showPilotIfOutside();render();return}
 moving=id;playing=true;paths=Grid.step(grid);captureMove('ai',paths);update();
 const path=paths[id],start=performance.now();
 const q=grid.cars[id].state;
 const distance=Math.hypot(q.x-state.x,q.y-state.y);
 const duration=distance>Math.hypot(innerWidth,innerHeight)/scale+path.distance?85:360+35*path.distance;
 if(paths[0].push)Sfx.bump(duration*.85*paths[0].pushTime/1000);
 function frame(now){
   const t=Math.max(0,Math.min(1,(now-start)/duration));
   progress=Math.min(1,t/.85);recoveryPhase=Math.max(0,(t-.85)/.15);
   pose=animated(paths[0]);render();
   if(t<1)return requestAnimationFrame(frame);
   Grid.settle(grid,paths,turn);recordSettled();pose=null;playing=false;moving=null;
   if(paths[0].push){
     notice='Spinta ricevuta';
     plan=Drive.plan(state,gear,plan.distance,plan.offset);
   }
   continueTurn();
 }
 requestAnimationFrame(frame);
}
let savingLocalMove=false;
$('#go').onclick=async()=>{
 if(onlineView){
   if(!$('#go').disabled){
     clearGesture();
     const choice=onlineView.stage==='gear'&&!onlineView.first?{gear}:{gear,distance:plan.distance,offset:plan.offset};
     onlineView.confirm(choice);
   }
   return;
 }
 if(replayMode||playing||finished||photo?.waiting)return;
 clearGesture();
 if(window.Lesson?.allowsGo&&!window.Lesson.allowsGo({locked,plan,state,gear}))return;
 if(savingLocalMove)return;
 const direct=directLocal();
 if(window.RaceAccess){
   savingLocalMove=true;
   const chosen={gear,distance:plan.distance,offset:plan.offset},wasLocked=locked,previousGrid=grid;
   $('#go').disabled=true;$('#go').textContent='SALVATAGGIO';
   try{
     if(direct&&window.RaceAccess.confirmMove)await window.RaceAccess.confirmMove(chosen);
     else await window.RaceAccess.confirm(wasLocked,chosen);
     if(grid!==previousGrid||locked!==wasLocked||playing||onlineView)return;
     gear=chosen.gear;plan=Drive.plan(state,gear,chosen.distance,chosen.offset);
   }catch(e){update();window.RaceAccess.error(e);return}
   finally{savingLocalMove=false}
 }
 if(photo){
   if(direct)confirmPhoto();
   confirmPhoto();return;
 }
 if(!locked){
   Sfx.unlock();locked=true;notice='';missedCurb=false;startRecording();Grid.commit(grid,gear);window.dispatchEvent(new CustomEvent('lego-race-lock',{detail:{gear}}));
   for(const c of grid.cars)c.start={...c.state};
   if(!direct){continueTurn();return}
 }
 moving=0;paths=Grid.step(grid,plan);window.dispatchEvent(new CustomEvent('lego-race-move',{detail:{flightStart:paths[0].flightStart,touchdown:paths[0].touchdown,flight:!!state.flight}}));captureMove('player',paths);plan=paths[0];playing=true;update();
 const start=performance.now(),duration=790+plan.distance*105;
 const range=Drive.limits(state,gear);
 const load=Math.max(0,Math.min(1,(plan.distance-range.min)/(range.max-range.min)));
 const turbo=Math.max(0,plan.distance-range.max);
 const hitTime=plan.impact==='car'?plan.time:plan.hit?.8:plan.finished?plan.time:1;
 const contact=state.gear===0?(Math.sqrt(.35**2+2.6*hitTime)-.35)/1.3:hitTime;
 Sfx.run(gear,duration*.83,plan.hit,{load,turbo,contact,vehicle:activeVehicle().audio});
 const from=origin.slice(),startScale=scale;
 const old=state;
 state=plan.end;
 if(manual)scroll=[0,0];
 fit();
 const target=origin.slice(),targetScale=scale;
 state=old;
 function frame(now){
 const t=Math.max(0,Math.min(1,(now-start)/duration));
 const ease=x=>x*x*(3-2*x);
 const phase=Math.min(1,t/.83);
 const travel=old.gear===0?phase*(.35+.65*phase):phase,follow=ease(Math.max(0,(t-.48)/.52));
 progress=travel;recoveryPhase=ease(Math.max(0,(t-.83)/.17));pose=animated(plan);
 const delta=plan.at(follow);
 scale=startScale+(targetScale-startScale)*follow;
 const dx=pose.x-delta.x,dy=pose.y-delta.y;
 const lag=[dx*Math.cos(viewAngle)-dy*Math.sin(viewAngle),tilt*(dx*Math.sin(viewAngle)+dy*Math.cos(viewAngle))-heightShift(pose,delta)];
 const pad=Math.min(scale*.55,innerWidth*.22,innerHeight*.15);
 origin=from.map((v,i)=>Math.max(pad,Math.min((i?$('#tip').getBoundingClientRect().top:innerWidth)-pad,v+(target[i]-v)*follow+lag[i]*scale)));
 render();
 if(t<1)return requestAnimationFrame(frame);
 track.push(plan);if(track.length>6)track.shift();
 const lap=localCar().lap;
 Grid.settle(grid,paths,turn);recordSettled();moving=null;pose=null;state=localCar().state;next=localCar().next;playing=false;
 missedCurb=Boolean(plan.missedCurb);
 notice=plan.hit?(plan.impact==='car'?'Contatto':plan.impact==='frontal'?'Urto grave':'Urto radente')+' · Riparti in '+state.gear+'ª':'';
 if(plan.push&&!plan.hit)notice='Spinta ricevuta';
 if(localCar().lap>lap&&!notice)notice='Giro '+lap+' completato';
 continueTurn();
 }
 requestAnimationFrame(frame);
};

// Replay stores the observed simulation, including AI moves and simultaneous finishes.
let currentReplay=null,pendingMove=null,replayMode=null,backupInFlight=false,backupPending=new Map(),backupState='idle';
const replayListeners=new Set();
const copyReplayData=value=>JSON.parse(JSON.stringify(value));
function replayStatus(){return {playing:!!replayMode,paused:!!replayMode?.paused,index:replayMode?.index??0,total:replayMode?.record.frames.length??0,follow:!!replayMode?.follow,mode:replayMode?.mode??'player',pilot:replayMode?.pilot??0,pilots:replayMode?.record.frames[0].grid.cars.length??0,backup:backupState}}
function replayChanged(){for(const fn of replayListeners)try{fn(replayStatus())}catch(e){console.error(e)}}
function dynamicGrid(){const {circuit:_,line:__,continuation:___,road:____,...data}=grid;return copyReplayData(data)}
function snapshot(){return {turn,grid:dynamicGrid()}}
function startRecording(){
 if(currentReplay)return;
 currentReplay={version:1,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),createdAt:new Date().toISOString(),track:tracks.findIndex(t=>t===circuit||t.legacy===circuit||t.previous===circuit||t.previous?.previous===circuit||t.previous?.previous?.previous===circuit),trackName:circuit.name,gateLayout:circuit.name==='Volo'?circuit.layoutId:circuit.layoutId,laps:grid.laps,vehicle:localCar().state.vehicle,frames:[snapshot()]};
}
function captureMove(kind,movePaths,declarations){
 if(!currentReplay)return;
 const samples=grid.cars.map((car,id)=>{const path=movePaths[id],count=!path||path.waiting&&!path.push?2:17;return Array.from({length:count},(_,i)=>{const p=path?.at(i/(count-1))||car.state;return Object.fromEntries(['x','y','a','z'].filter(k=>Number.isFinite(p[k])).map(k=>[k,Math.round(p[k]*10000)/10000]))})});
 const event={kind,order:copyReplayData(grid.order||[]),cursor:grid.cursor??0,paths:movePaths.map(p=>p?{distance:p.distance,offset:p.offset,hit:p.hit,impact:p.impact,time:p.time,flightStart:p.flightStart,touchdown:p.touchdown,push:p.push}:null)};
 if(declarations)event.declarations=declarations.map(d=>d?{gear:d.gear,distance:d.distance,offset:d.offset}:null);
 pendingMove={samples,event};
}
async function flushBackup(){
 if(backupInFlight)return;backupInFlight=true;
 while(backupPending.size){const [id,record]=backupPending.entries().next().value;backupPending.delete(id);try{await window.LegoCloud.backup(record);backupState=backupPending.size?'pending':'saved'}catch(e){backupState='error';console.error('Backup replay non riuscito',e)}replayChanged()}
 backupInFlight=false;
}
function recordSettled(){
 if(!currentReplay||!pendingMove)return;
 currentReplay.frames.push({...snapshot(),...pendingMove});pendingMove=null;
 try{ReplayStore.save(currentReplay);if(window.LegoCloud?.available()){const record=copyReplayData(currentReplay);backupState='pending';backupPending.set(record.id,record);replayChanged();void flushBackup()}}catch(e){console.error('Salvataggio replay non riuscito',e)}
}
function applyReplayFrame(frame){
 const rebuilt=Grid.start(circuit,replayMode.record.laps,replayMode.record.vehicle,frame.grid.cars.length,false,frame.grid.cars.length===1);
 const data=copyReplayData(frame.grid);
 if(circuit.name==='Volo'&&!['volo-2-turns','volo-3'].includes(replayMode.record.gateLayout)){
   for(const car of data.cars)car.next=car.next===0?0:car.next===1?1:car.next<=7?3:4;
 }
 rebuilt.cars=data.cars;if(Array.isArray(data.order))rebuilt.order=data.order;if(Number.isInteger(data.cursor))rebuilt.cursor=data.cursor;grid=rebuilt;turn=frame.turn;state=localCar().state;next=localCar().next;
 gear=Math.max(1,state.gear);plan=Drive.plan(state,gear,Drive.limits(state,gear).min,0);pose=null;buildGears();
 if(!replayMode.viewReady){manual=false;fit()}
 else if(replayMode.ref){
   const delta=pointPosition(state,replayMode.ref);
   origin=origin.map((v,i)=>v+scale*delta[i]);replayMode.ref={...state};
 }
 update();$('#go').disabled=true;$('#reset').disabled=true;picker.disabled=true;lapPicker.disabled=true;vehiclePicker.disabled=true;for(const b of gears.children)b.disabled=true;render();
}
function stopReplay(){
 if(!replayMode)return;
 const saved=replayMode.saved;replayMode=null;({grid,circuit,state,gear,plan,turn,playing,locked,moving,photo,next,finished,notice,missedCurb,paths,pose,track,manual}=saved);
 picker.value=String(trackIndex(circuit));window.TrackPicker?.sync();photoPanel.hidden=!photo;$('#result').hidden=!finished;buildGears();update();fit();render();replayChanged();
}
function disableReplayFollow(){if(replayMode?.follow){replayMode.follow=false;replayMode.focus=null;replayChanged()}}
function replayMissedLap(previous,frame,pilot,track){
 const before=previous?.grid.cars[pilot],after=frame?.grid.cars[pilot];
 if(!before||!after||before.lap!==after.lap||after.finish!==null||!frame.samples?.[pilot])return null;
 const finish=track.gates.at(-1),points=frame.samples[pilot];
 if(before.next>=track.gates.length-1)return null;
 for(let i=1;i<points.length;i++){
   if(Race.crosses(points[i-1],points[i],finish)){
     const gate=track.gates[before.next];return gate?.name||'passaggio '+(before.next+1);
   }
 }
 return null;
}
function replayCamera(r,points,now){
 const leader=r.mode==='leader'?Grid.rank(grid)[0]?.id:r.pilot;
 const local=points[onlineSlot]||points[0],target=points[leader]||local;
 if(!local||!target)return;
 if(r.follow){
   const dt=r.cameraTime==null?16:Math.min(100,Math.max(0,now-r.cameraTime));
   const k=1-Math.exp(-dt/145);
   if(!r.focus){
     // Invert the current projection so resuming starts at the user's view.
     const center=[innerWidth/2,(trackTop()+$('#tip').getBoundingClientRect().top-10)/2];
     const u=(center[0]-origin[0])/scale,v=(center[1]-origin[1])/scale/tilt;
     const c=Math.cos(viewAngle),s=Math.sin(viewAngle);
     r.focus={x:local.x+u*c+v*s,y:local.y-u*s+v*c,z:local.z??0};
   }
   for(const axis of ['x','y','z'])if(Number.isFinite(target[axis]))
     r.focus[axis]=(r.focus[axis]??target[axis])+(target[axis]-(r.focus[axis]??target[axis]))*k;
   const delta=pointPosition(r.focus,local);
   origin=[innerWidth/2-scale*delta[0],(trackTop()+$('#tip').getBoundingClientRect().top-10)/2-scale*delta[1]];
 }else if(r.ref){
   const delta=pointPosition(local,r.ref);
   origin=origin.map((v,i)=>v+scale*delta[i]);
 }
 r.ref={...local};r.cameraTime=now;
}
function settleReplayCamera(r){
 if(replayMode!==r||!r.paused||!r.follow)return;
 replayCamera(r,grid.cars.map(c=>c.state),performance.now());render();
 const target=grid.cars[r.mode==='leader'?Grid.rank(grid)[0].id:r.pilot].state;
 if(Math.hypot(r.focus.x-target.x,r.focus.y-target.y)>0.001)
   requestAnimationFrame(()=>settleReplayCamera(r));
}
function replayTick(now,token){
 const r=replayMode;if(!r||r.paused||r.token!==token)return;
 if(!r.start)r.start=now;
 const frame=r.record.frames[r.index+1];
 if(!frame){r.paused=true;playing=false;pose=null;render();replayChanged();return}
 const t=Math.min(1,(now-r.start)/520);
 const sample=(points)=>{const n=t*(points.length-1),i=Math.min(points.length-2,Math.floor(n)),f=n-i,a=points[i],b=points[i+1];return {...a,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,a:a.a+Math.atan2(Math.sin(b.a-a.a),Math.cos(b.a-a.a))*f,z:(a.z??0)+((b.z??0)-(a.z??0))*f}};
 if(frame.samples){
   const points=frame.samples.map(sample),previous=r.record.frames[r.index-1]?.grid;
   paths=points.map((p,id)=>{
     const e=frame.event?.paths?.[id],start=previous?.cars?.[id]?.state;
     const gear=frame.grid?.cars?.[id]?.gear;
     const visual=start&&gear&&Number.isFinite(e?.distance)&&Number.isFinite(e?.offset)?
       {...Drive.plan(start,gear,e.distance,e.offset),hit:e.hit,push:e.push,flightStart:e.flightStart}: {};
     return {...visual,at:()=>p};
   });
   playing=true;progress=t;recoveryPhase=0;pose=points[0];replayCamera(r,points,now);render()
 }
 if(t>=1){
   const missing=replayMissedLap(r.record.frames[r.index],frame,r.pilot,circuit);
   r.index++;r.start=Math.max(r.start+520,now-520);playing=false;applyReplayFrame(frame);
   if(missing){r.warning='Giro non valido · manca '+missing+' · Ripassa all’esterno';r.warningUntil=now+1800}
   else if(frame.grid.cars[r.pilot]?.lap>r.record.frames[r.index-1].grid.cars[r.pilot]?.lap){r.warning=null}
   replayChanged();
 }
 if(r.warning&&now<r.warningUntil)$('#tip').textContent=r.warning;
 requestAnimationFrame(now=>replayTick(now,token));
}
function playReplay(id){
 if(playing||photo?.waiting)throw Error('Attendi la fine della mossa');
 const record=ReplayStore.load(id);if(!record||!trackMatches(tracks[record.track],record.trackName)||!Vehicles[record.vehicle]||record.frames.some(f=>f.grid.cars.some(c=>!Vehicles[c.state.vehicle])))throw Error('Replay incompatibile');
 if(replayMode)stopReplay();
 const saved={grid,circuit,state,gear,plan,turn,playing,locked,moving,photo,next,finished,notice,missedCurb,paths,pose,track,manual};
 clearGesture();replayMode={record,saved,index:0,paused:false,start:0,token:0,follow:true,pilot:0};circuit=tracks[record.track];if(record.track===0&&record.gateLayout!=='volo-3')circuit=circuit.previous||circuit;if([6,7].includes(record.track)&&record.gateLayout!==circuit.layoutId){let candidate=circuit;while(candidate.previous&&candidate.layoutId!==record.gateLayout)candidate=candidate.previous;circuit=candidate;}if(circuit.name==="Fuori dalla porta"&&record.gateLayout!=="fuori-4"){circuit=record.gateLayout==="fuori-3"?(circuit.previous||circuit):record.gateLayout==="fuori-2"?(circuit.previous?.previous||circuit.previous||circuit):(circuit.legacy||circuit);}if(circuit.legacy){if(record.gateLayout==='corridoio-2')circuit=circuit.previous||circuit;else if(record.gateLayout!=='corridoio-3')circuit=circuit.legacy;}picker.value=String(record.track);window.TrackPicker?.sync();picker.disabled=true;lapPicker.disabled=true;vehiclePicker.disabled=true;$('#go').disabled=true;$('#reset').disabled=true;photo=null;photoPanel.hidden=true;finished=false;$('#result').hidden=true;applyReplayFrame(record.frames[0]);scale*=.72;replayMode.viewReady=true;replayChanged();requestAnimationFrame(now=>replayTick(now,0));
}
function importReplay(record){if(!ReplayStore.validate(record)||!trackMatches(tracks[record.track],record.trackName)||!Vehicles[record.vehicle])throw Error('Replay incompatibile con questa pista');return ReplayStore.import(record)}
function onlineControls(){
 const v=onlineView;
 for(const el of [picker,vehiclePicker,lapPicker,playersPicker,aiLevel,$('#trackPickerOpen'),$('#tutorialOpen'),$('#replaysOpen')])if(el)el.disabled=true;
 if(v.gearSubmitted||v.stage==='path'||finished)Array.from(gears.children).forEach(b=>b.disabled=true);
 $('#go').disabled=playing||finished||(v.stage==='gear'?v.gearSubmitted:!v.canAim);
 $('#go').textContent=v.stage==='gear'?(v.gearSubmitted?'IN ATTESA':v.first?'CONFERMA TRAIETTORIA':'CONFERMA MARCIA'):(v.canAim?'CONFERMA TRAIETTORIA':'IN ATTESA');
 if(!v.canAim&&v.stage==='path'||v.gearSubmitted&&v.stage==='gear')$('#tip').textContent='In attesa di '+(v.waiting||[]).map(uid=>'Pilota '+(v.players.indexOf(uid)+1)).join(', ');
}
function animateOnline(animation){
 function animationFailed(error){
   const latest=onlinePending;
   onlineAnimating=false;playing=false;moving=null;pose=null;recoveryPhase=0;
   onlineQueue=[];onlinePending=null;
   if(latest)try{window.LegoOnlineView.show({...latest,animations:[]})}catch(e){console.error('Ripristino vista gara',e)}
   console.error('Animazione gara interrotta',error);
   $('#tip').textContent='Animazione interrotta · '+(error?.message||'Errore vista')+
     ' · Riprova o riapri la gara da CODICE.';
 }
 function guarded(fn){return (...args)=>{try{return fn(...args)}catch(e){animationFailed(e)}}}
 const {before,frame,turn:frameTurn,startCursor}=animation;
 onlineAnimating=true;playing=true;locked=true;finished=false;
 $('#go').disabled=true;$('#go').textContent='IN GARA';
 grid=before;circuit=grid.circuit;grid.order=frame.grid.order;grid.cursor=startCursor;
 grid.cars.forEach((car,id)=>{car.gear=frame.grid.cars[id].gear});
 state=localCar().state;next=localCar().next;turn=frameTurn;
 const steps=frame.steps;let index=0;
 function step(){
   if(!onlineAnimating)return;
   if(index===steps.length){
     onlineAnimating=false;playing=false;moving=null;pose=null;recoveryPhase=0;
     if(onlineQueue.length){animateOnline(onlineQueue.shift());return}
     const latest=onlinePending;onlinePending=null;
     if(latest)window.LegoOnlineView.show({...latest,animations:[]});return;
   }
   const item=steps[index];moving=item.id;paths=item.paths;
   const start=performance.now(),duration=frame.photo?1200:650;
   function tick(now){
     if(!onlineAnimating)return;
     const t=Math.max(0,Math.min(1,(now-start)/duration));
     progress=Math.min(1,t/.85);recoveryPhase=Math.max(0,(t-.85)/.15);
     pose=paths[onlineSlot]?animated(paths[onlineSlot]):localCar().state;render();
     if(t<1){requestAnimationFrame(guarded(tick));return}
     if(!frame.photo)Grid.settle(grid,paths,frameTurn);
     index++;step();
   }
   requestAnimationFrame(guarded(tick));
 }
 guarded(step)();
}
window.LegoOnlineView={
 tracks,
 show(data){
   if(onlineAnimating){onlinePending=data;onlineQueue.push(...(data.animations||[]));return}
   if(data.animations?.length&&onlineView){
     onlinePending=data;onlineQueue.push(...data.animations.slice(1));animateOnline(data.animations[0]);return;
   }
   const {room,grid:nextGrid,slot,turn:nextTurn,ownGear,gearSubmitted,moveSubmitted,nextPilot,confirm}=data;
   if(!nextGrid)return;
   const key=nextTurn+':'+room.stage+':'+slot+':'+(data.nextPilot===room.players[slot]);
   const changed=!onlineView||onlineView.key!==key;
   const enteringPath=onlineView?.stage==='gear'&&room.stage==='path';
   onlineSlot=slot;onlineView={key,stage:room.stage,local:!!data.localRace,gearSubmitted,confirm,photo:data.preview?.photo,declarations:data.preview?.declared,waiting:data.waiting,players:room.players,first:data.order?.[0]===slot,canAim:canPlanOnline(data)};
   grid=nextGrid;circuit=grid.circuit;picker.value=String(trackIndex(circuit));window.TrackPicker?.sync();
   state=localCar().state;next=localCar().next;turn=nextTurn;finished=room.phase==='finished';
   playing=false;pose=null;photo=null;photoPanel.hidden=true;locked=room.stage==='path';
   if(changed){
     clearGesture();manual=false;
     const allowed=Drive.allowedGears(state),preferred=ownGear||Math.max(1,state.gear);
     gear=allowed.reduce((best,g)=>Math.abs(g-preferred)<Math.abs(best-preferred)?g:best);
     const l=Drive.limits(state,gear);plan=Drive.plan(state,gear,(l.min+l.max)/2,0);
     buildGears();if(enteringPath)showPilotIfOutside();else fit();
   }
   $('#result').hidden=!finished;
   if(finished){$('#result h1').textContent='Gara conclusa';$('#standings').replaceChildren(...Grid.rank(grid).map(c=>{const li=document.createElement('li');li.textContent='Pilota '+(c.id+1)+(c.finish===null?' · In corsa':' · Arrivato');return li}))}
   update();
   for(const el of [picker,vehiclePicker,lapPicker,playersPicker,aiLevel,$('#trackPickerOpen'),$('#tutorialOpen'),$('#replaysOpen')])if(el)el.disabled=true;
   if(gearSubmitted||locked||finished)Array.from(gears.children).forEach(b=>b.disabled=true);
   $('#go').disabled=finished||(room.stage==='gear'?gearSubmitted:!onlineView.canAim);
   $('#go').textContent=room.stage==='gear'?(gearSubmitted?'IN ATTESA':onlineView.first?'CONFERMA TRAIETTORIA':'CONFERMA MARCIA'):(onlineView.canAim?'CONFERMA TRAIETTORIA':'IN ATTESA');
   if(!onlineView.canAim&&room.stage==='path'||gearSubmitted&&room.stage==='gear')$('#tip').textContent='In attesa di '+(data.waiting||[]).map(uid=>'Pilota '+(room.players.indexOf(uid)+1)).join(', ');
   render();
   if(data.animations?.length){
     onlinePending=data;onlineQueue.push(...data.animations.slice(1));animateOnline(data.animations[0]);
   }
 },
 leave(){
   onlineView=null;onlineSlot=0;onlineSeenTurn=0;onlineSeen=0;onlinePending=null;onlineAnimating=false;onlineQueue=[];
   for(const el of [$('#trackPickerOpen'),$('#tutorialOpen'),$('#replaysOpen')])if(el)el.disabled=false;
   restart();
 }
};
window.LegoRace={config(){return {track:trackIndex(circuit),laps:grid.laps,capacity:grid.cars.length,difficulty:grid.aiLevel||'normal',singleModel,solo:soloSchool,draft:grid.draftEnabled!==false,finishHuman:window.Lesson?.phase()==='second',vehicle:localCar().state.vehicle}},refresh(){if(document.body.classList.contains('guided-school')&&!playing&&!window.Lesson?.guided()){manual=false;fit()}update();render()},enableDraft(){if(soloSchool){soloSchool=false;if(playersPicker)playersPicker.value="3";singleModel=false;restart();return}grid.draftEnabled=true;if(!locked&&!playing){Grid.prepare(grid);state=localCar().state;select(gear)}},tutorialTarget(){const [x,y]=targetPoint(plan.distance,plan.offset);const t=window.Lesson?.target?.();const [tx,ty]=t?targetPoint(t.distance,t.offset):[x,y];return {x,y,dx:tx-x,dy:ty-y}},start({track,laps=1,vehicle='monoposto',players=3,singleModel:oneModel=false,draft=true,solo=false}){
 const selected=tracks.find(t=>t.name===track);
 if(!selected||!Vehicles[vehicle]||!Number.isInteger(laps)||laps<1||laps>20||!Number.isInteger(players)||players<(solo?1:2)||players>6)throw Error('Configurazione gara non valida');
 if(playing||replayMode)throw Error('Gara non configurabile durante una mossa o un replay');
 circuit=selected;picker.value=String(tracks.indexOf(circuit));lapPicker.value=String(laps);syncVehicles();vehiclePicker.value=RaceRoster.available(circuit).includes(vehicle)?vehicle:RaceRoster.available(circuit)[0];if(playersPicker)playersPicker.value=String(players);singleModel=oneModel;soloSchool=solo;if(!draft&&aiLevel)aiLevel.value='normal';restart();grid.draftEnabled=draft;Grid.prepare(grid);state=localCar().state;select(1);
},restart};
window.LegoReplay={follow(pilot){if(!replayMode)return;if(pilot==='leader'){replayMode.mode='leader'}else{pilot=pilot??replayMode.pilot;if(!Number.isInteger(pilot)||pilot<0||pilot>=replayMode.record.frames[0].grid.cars.length)return;replayMode.pilot=pilot;replayMode.mode=pilot===0?'player':'pilot'}replayMode.follow=true;replayMode.cameraTime=null;replayChanged();if(replayMode.paused)settleReplayCamera(replayMode)},list:ReplayStore.list,load:ReplayStore.load,import:importReplay,delete:ReplayStore.remove,play:playReplay,stop:stopReplay,status:replayStatus,onChange(fn){replayListeners.add(fn);return()=>replayListeners.delete(fn)},pause(){if(replayMode){replayMode.paused=true;replayMode.token++;playing=false;pose=null;applyReplayFrame(replayMode.record.frames[replayMode.index]);replayChanged()}},resume(){if(replayMode?.paused){replayMode.paused=false;replayMode.start=0;const token=++replayMode.token;replayChanged();requestAnimationFrame(now=>replayTick(now,token))}},seek(index){if(!replayMode||!Number.isInteger(index)||index<0||index>=replayMode.record.frames.length)throw Error('Mossa non valida');replayMode.index=index;replayMode.start=0;playing=false;applyReplayFrame(replayMode.record.frames[index]);if(replayMode.follow){if(replayMode.paused)settleReplayCamera(replayMode);else{replayCamera(replayMode,grid.cars.map(c=>c.state),performance.now());render()}}replayChanged()}};
ReplayStore.subscribe(replayChanged);

function resizeView(){
 clearGesture();
 const angle=cameraAngle();
 if(!rotatedView&&angle!==viewAngle){manual=false;viewAngle=angle}
 if(mapDialog.open)overview(state,next);
 if(!playing){fit();render()}
}
window.onresize=resizeView;
window.addEventListener('pageshow',resizeView);
restart();
document.addEventListener('DOMContentLoaded',()=>queueLocalStart(grid),{once:true});
if(window.LegoCloud?.available())window.LegoCloud.restore().then(records=>{for(const record of records)try{if(!ReplayStore.load(record.id))importReplay(record)}catch(e){console.error('Replay remoto non valido',e)}}).catch(e=>console.error('Ripristino replay non riuscito',e));
floor.decode().then(()=>render());
