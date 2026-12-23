'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d');
const floor=new Image(), car=new Image(), pi=Math.PI;
floor.src='floor.png'; car.src='car.svg';
let state,gear,plan,turn,playing=false,origin,scale,heading,drag=null,track=[];
const buttons=Array.from({length:6},(_,i)=>{
 const b=document.createElement('button'); b.textContent=i+1;
 b.onclick=()=>select(i+1); $('#gears').append(b);return b;
});
function dial(id,label,value,cost){
 const v=value-cost;
 let html='<circle r="48" fill="#22252a" stroke="#f0eadc" stroke-width="4"/>';
 for(let i=0;i<=20;i++)html+='<path transform="rotate('+(i*12-120)+')" d="M0 -43V-'+(i%5?39:34)+'" stroke="'+(i<5?'#ff5743':'#fff6dc')+'" stroke-width="'+(i%5?1:2.5)+'"/>';
 const needle=(n,color)=>'<path d="M-2 6 L0 -40 L2 6Z" fill="'+color+'" transform="rotate('+(n*2.4-120)+')"/>';
 if(cost)html+=needle(value,'#ffffff90');
 html+=needle(v,'#ff553a')+'<circle r="5" fill="#ddd4c1"/>';
 $(id).innerHTML='<svg viewBox="-51 -51 102 102">'+html+'<g text-anchor="middle" fill="'+(cost?'#ffcf43':'white')+'"><text y="20" font-size="16">'+v+'%</text><text y="32" font-size="9">'+label+'</text></g></svg>';
}
function update(){
 buttons.forEach((b,i)=>{b.disabled=playing||Math.abs(i+1-state.gear)>1;b.setAttribute('aria-pressed',gear===i+1)});
 $('#turn').textContent='TURNO '+turn;
 $('#go').disabled=$('#reset').disabled=playing;
 dial('#fuel','BENZINA',state.fuel,plan.fuelCost);
 dial('#tires','GOMME',state.tires,plan.tireCost);
 const costs=[];
 if(plan.fuelCost)costs.push('Benzina −'+plan.fuelCost+'%');
 if(plan.tireCost)costs.push('Gomme −'+plan.tireCost+'%');
 $('#tip').textContent=playing?'In movimento':costs.join('  ·  ')||'Scegli la marcia e trascina il bersaglio';
}
function select(g){
 if(playing||Math.abs(state.gear-g)>1)return;
 gear=g;const l=Drive.limits(state,g);
 plan=Drive.plan(state,g,(l.min+l.max)/2,0);
 update();render();
}
function restart(){
 state=Drive.initial();turn=1;track=[];select(1);
}
function layout(){
 const w=innerWidth,h=innerHeight,portrait=h>w;
 const top=$('header').getBoundingClientRect().bottom+12,bottom=$('#tip').getBoundingClientRect().top-10;
 const len=portrait?bottom-top:w, width=portrait?w:bottom-top;
 const l=Drive.limits(state,gear);
 scale=Math.min(190,len/(l.high+1.85),(width-38)/(2*Math.max(.65,l.high*Math.sin(l.wide))));
 scale=Math.max(8,scale);
 const front=(len-(l.high-.7)*scale)/2;
 origin=portrait?[w/2,bottom-front]:[front,(top+bottom)/2];heading=portrait?-pi/2:0;
}
function sector(a,b,from,to,color,edge){
 if(b<=a||to<=from)return;
 ctx.beginPath();ctx.arc(0,0,b,from,to);ctx.arc(0,0,a,to,from,true);ctx.closePath();
 ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2/scale;ctx.stroke();
}
function sprite(x,y,a,opacity){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=opacity;
 ctx.shadowColor='#210d00aa';ctx.shadowBlur=8;ctx.shadowOffsetY=6;
 if(car.naturalWidth)ctx.drawImage(car,-.5,-.25,1,.5);
 ctx.restore();
}
function render(t=0){
 layout();
 const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 const pose=plan.at(t),rot=heading-pose.a;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle='#be8749';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(...origin);ctx.rotate(rot);ctx.scale(scale,scale);ctx.translate(-pose.x,-pose.y);
 if(floor.naturalWidth){
 const pat=ctx.createPattern(floor,'repeat'),size=10/floor.width;
 pat.setTransform(new DOMMatrix().scale(size,size));
 ctx.fillStyle=pat;const r=(w+h)/scale;
 ctx.fillRect(pose.x-r,pose.y-r,2*r,2*r);
 }
 ctx.strokeStyle='#49231350';ctx.lineWidth=.043;
 for(const side of [-.18,.18]){
 ctx.beginPath();
 for(const path of [...track,plan]){
 const n=path===plan?t:1;
 for(let j=0;j<=32;j++){
 const p=path.at(j*n/32);ctx.lineTo(p.x-side*Math.sin(p.a),p.y+side*Math.cos(p.a));
 }}
 ctx.stroke();
 }
 ctx.restore();
 const light=ctx.createRadialGradient(w*.45,h*.37,0,w*.45,h*.37,Math.max(w,h)*.73);
 light.addColorStop(0,'#fff7c91a');light.addColorStop(1,'#37140497');
 ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(...origin);ctx.rotate(heading);ctx.scale(scale,scale);
 if(!playing){
 const l=Drive.limits(state,gear),a=l.angle,b=l.wide;
 sector(l.low,l.min,-a,a,'#f3521b42','#ffdfb6');
 sector(l.max,l.high,-a,a,'#016baa50','#b3f2ff');
 const inner=state.tires>=15?l.low:l.min;
 for(const [u,v] of [[-b,-a],[a,b]])sector(inner,l.high,u,v,'#f3521b42','#ffdfb6');
 sector(l.min,l.max,-a,a,'#ffe13977','#fff3a8');
 ctx.save();ctx.rotate(-state.a);ctx.translate(-state.x,-state.y);
 ctx.beginPath();
 for(let j=0;j<=40;j++){const p=plan.at(j/40);ctx.lineTo(p.x,p.y)}
 for(const [color,width] of [['#45230b',7],['#ffdf31',4]]){
 ctx.lineWidth=width/scale;ctx.strokeStyle=color;ctx.stroke()}
 ctx.restore();
 const x=plan.distance*Math.cos(plan.offset),y=plan.distance*Math.sin(plan.offset);
 sprite(x,y,2*plan.offset,.42);
 ctx.save();ctx.translate(x,y);ctx.rotate(2*plan.offset);ctx.scale(1/scale,1/scale);
 ctx.beginPath();ctx.arc(0,0,18,0,2*pi);ctx.fillStyle='#ffcf21';ctx.fill();
 ctx.lineWidth=3;ctx.strokeStyle='#241d18';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-4,-9);ctx.lineTo(6,0);ctx.lineTo(-4,9);ctx.lineWidth=5;ctx.stroke();ctx.restore();
 }
 sprite(0,0,0,1);ctx.restore();
}
function aim(e){
 if(playing||drag!==e.pointerId)return;
 const x=e.clientX-origin[0],y=e.clientY-origin[1];
 const angle=Math.atan2(y,x)-heading;
 plan=Drive.plan(state,gear,Math.hypot(x,y)/scale,Math.atan2(Math.sin(angle),Math.cos(angle)));
 update();render();
}
canvas.onpointerdown=e=>{
 if(playing||drag!==null)return;
 drag=e.pointerId;canvas.setPointerCapture(drag);aim(e);
};
canvas.onpointermove=aim;
canvas.onlostpointercapture=e=>{if(drag===e.pointerId)drag=null};
$('#reset').onclick=restart;
$('#go').onclick=()=>{
 if(playing)return;
 playing=true;drag=null;update();
 const start=performance.now(),duration=420+plan.distance*70;
 function frame(now){
 const t=Math.min(1,(now-start)/duration);
 render(t*t*(3-2*t));
 if(t<1)return requestAnimationFrame(frame);
 track.push(plan);if(track.length>6)track.shift();
 state=plan.end;turn++;playing=false;select(gear);
 }
 requestAnimationFrame(frame);
};
window.onresize=()=>render();
restart();
Promise.all([car.decode(),floor.decode()]).then(()=>render());
