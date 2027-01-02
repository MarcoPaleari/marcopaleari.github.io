// Local +X follows the racing direction, local -Y points out of a right bend.
function drawCorner(c,g,color,scale,map=false){
 c.save();c.scale(1,g.turn);
 const radius=g.curb?g.curb.outer+(map?2/scale:.10):map?Math.max(.7,12/scale):.78;
 const arc=(r,from,to,w,ink)=>{
   c.beginPath();c.arc(0,0,r,from,to);c.lineWidth=w;c.strokeStyle=ink;c.stroke();
 };
 const start=-Math.PI*.75,end=-Math.PI*.25;
 c.lineCap='butt';
 if(g.curb){
   const {inner,outer}=g.curb,mid=(inner+outer)/2,width=outer-inner;
   arc(mid,start,end,width,'#633520');
   for(let j=0;j<7;j++){
     arc(mid,start+j*Math.PI/14,start+(j+1)*Math.PI/14,width,j%2?'#fff8df':'#cc3523');
   }
 }else if(!map){
   arc(.36,start,end,.31,'#63352099');
   for(let j=0;j<7;j++){
     arc(.4,start+j*Math.PI/14,start+(j+1)*Math.PI/14,.235,j%2?'#fff8df':'#cc3523');
   }
 }
 const w=map?3/scale:.085;
 arc(radius,start,end-.14,w*2,'#43251be6');
 arc(radius,start,end-.14,w,color);
 c.translate(radius*Math.cos(end),radius*Math.sin(end));c.rotate(end+Math.PI/2);
 c.beginPath();c.moveTo(w*2.7,0);c.lineTo(-w*2.5,-w*2);c.lineTo(-w*2.5,w*2);c.closePath();
 c.lineWidth=w*.7;c.strokeStyle='#43251b';c.stroke();c.fillStyle=color;c.fill();c.restore();
}
function drawCourse(ctx,next,scale){
 const depth=o=>o.x*Math.sin(viewAngle)+o.y*Math.cos(viewAngle);
 if(!room3D)for(const obj of [...circuit.props].sort((a,b)=>depth(a)-depth(b)))roomProp(ctx,obj,scale,viewAngle,tilt);
 circuit.gates.forEach(({x,y,dx,dy,width},i)=>{
   if(circuit.gates[i].hidden)return;
   const active=next===i||(circuit.gates[next]?.hidden&&circuit.gates[next].displayTurn===circuit.gates[i].displayTurn);
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
   ctx.globalAlpha=active?1:.64;
   const color=active?'#ffdc37':i<next?'#99ecca':'#fff9e2';
   const g=circuit.gates[i];
   if(g.turn){
     if(g.clearance&&!g.curb)ctx.translate(0,-g.turn*g.clearance);
     drawCorner(ctx,g,color,scale);
     ctx.restore();return;
   }
   if(i===gateCount()){
     const n=circuit.layoutId?.startsWith('fratello-')&&circuit.layoutId.endsWith('-v3')?6:24,size=width/n;
     for(let j=0;j<n;j++)for(let k=0;k<2;k++){
       ctx.fillStyle=(j+k)%2?'#161921':'#fffceb';
       const overlap=n===6?0:.003;ctx.fillRect((k-1)*size,j*size-width/2,size+overlap,size+overlap);
     }
   }else{
     ctx.setLineDash([.18,.11]);ctx.lineWidth=.09;ctx.strokeStyle=color;
     ctx.beginPath();ctx.moveTo(0,-width/2);ctx.lineTo(0,width/2);ctx.stroke();ctx.setLineDash([]);
   }
   if(i===gateCount()&&circuit.layoutId?.startsWith('fratello-')&&circuit.layoutId.endsWith('-v3')){ctx.restore();return;}
   for(const sign of [-1,1]){
     ctx.fillStyle='#242128';ctx.strokeStyle=color;ctx.lineWidth=.04;
     ctx.beginPath();ctx.arc(0,sign*width/2,.2,0,Math.PI*2);ctx.fill();ctx.stroke();
     ctx.beginPath();ctx.moveTo(.12,sign*width*.32-.14);ctx.lineTo(.29,sign*width*.32);ctx.lineTo(.12,sign*width*.32+.14);
     ctx.lineWidth=.08;ctx.stroke();
   }
   ctx.restore();
 });
}
// Keep the next gate visible at the edge even when zoomed into a corner.
function drawGuide(p,next){
 const g=circuit.gates[next];if(!g||circuit.name==='Volo')return;
 const x=g.x-p.x,y=g.y-p.y;
 const u=origin[0]+scale*(x*Math.cos(viewAngle)-y*Math.sin(viewAngle));
 const v=origin[1]+scale*(tilt*(x*Math.sin(viewAngle)+y*Math.cos(viewAngle))-heightShift(g,p));
 const left=26,right=innerWidth-82,top=$('header').getBoundingClientRect().bottom+28;
 const bottom=$('#tip').getBoundingClientRect().top-26;
 const ox=Math.max(left,Math.min(right,origin[0])),oy=Math.max(top,Math.min(bottom,origin[1]));
 const du=u-ox,dv=v-oy;
 const f=Math.min(1,du>0?(right-ox)/du:du<0?(left-ox)/du:1,dv>0?(bottom-oy)/dv:dv<0?(top-oy)/dv:1);
 const cx=ox+du*f,cy=oy+dv*f;
 const off=f<1;
 const a=off?Math.atan2(v-cy,u-cx):Math.atan2(tilt*Math.sin(viewAngle+Math.atan2(g.dy,g.dx)),Math.cos(viewAngle+Math.atan2(g.dy,g.dx)));
 ctx.save();ctx.translate(cx,cy);ctx.fillStyle='#171921';ctx.strokeStyle='#ffdc36';ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(0,0,17,0,2*pi);ctx.fill();ctx.stroke();
 ctx.fillStyle='#fff9df';ctx.font='900 18px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(next===gateCount()?'🏁':next+1,0,1);
 if(g.turn&&!off){ctx.restore();return}
 ctx.rotate(a);ctx.fillStyle='#ffdc36';ctx.beginPath();ctx.moveTo(19,-8);ctx.lineTo(30,0);ctx.lineTo(19,8);ctx.fill();
 ctx.restore();
}
function playRug(c){
 c.save();c.translate(25.45,7.52);c.rotate(-.13);c.scale(1.43,1);
 const band=(r,color)=>{
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 };
 c.save();c.translate(-.08,.12);band(5.14,'#48271166');c.restore();
 for(const [r,ink] of [[5.1,'#184e60'],[5,'#edd5a5'],[4.93,'#ad5342'],[4.65,'#efca84'],[4.51,'#217279'],[4.09,'#f6dfb4'],[4,'#194d64']])band(r,ink);
 c.setLineDash([.052,.09]);c.strokeStyle='#ffefcbac';c.lineWidth=.11;
 for(const r of [4.79,4.27,3.83]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
 c.setLineDash([]);c.lineWidth=.012;c.strokeStyle='#ffecc51c';
 c.beginPath();for(let i=1;i<76;i++){c.moveTo(i/15,0);c.arc(0,0,i/15,0,Math.PI*2)}c.stroke();
 for(let i=0;i<34;i++){
   const a=i*2.4,r=Math.sqrt(i/34)*3.54;
   c.save();c.translate(Math.sin(a)*r,Math.cos(a)*r);c.scale(.7,1);c.rotate(a);
   c.beginPath();
   for(let j=0;j<10;j++){
     const d=(j%2?.42:1)*(i%4?.105:.26);
     c.lineTo(Math.cos(j*.62832)*d,Math.sin(j*.62832)*d);
   }
   c.fillStyle=i%4?'#96c5bf':'#f8cb7c';c.fill();c.restore();
 }
 c.restore();
}
