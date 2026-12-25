function drawCourse(ctx,next,scale){
 const depth=o=>o.x*Math.sin(viewAngle)+o.y*Math.cos(viewAngle);
 for(const obj of [...circuit.props].sort((a,b)=>depth(a)-depth(b)))roomProp(ctx,obj,scale,viewAngle,tilt);
 circuit.gates.forEach(({x,y,dx,dy,width},i)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
   ctx.globalAlpha=i===next?1:.64;
   const color=i===next?'#ffdc37':i<next?'#99ecca':'#fff9e2';
   if(i===gateCount()){
     const n=24,size=width/n;
     for(let j=0;j<n;j++)for(let k=0;k<2;k++){
       ctx.fillStyle=(j+k)%2?'#161921':'#fffceb';
       ctx.fillRect((k-1)*size,j*size-width/2,size+.003,size+.003);
     }
   }else{
     ctx.setLineDash([.18,.11]);ctx.lineWidth=.09;ctx.strokeStyle=color;
     ctx.beginPath();ctx.moveTo(0,-width/2);ctx.lineTo(0,width/2);ctx.stroke();ctx.setLineDash([]);
   }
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
 const g=circuit.gates[next];if(!g)return;
 const x=g.x-p.x,y=g.y-p.y;
 const u=origin[0]+scale*(x*Math.cos(viewAngle)-y*Math.sin(viewAngle));
 const v=origin[1]+scale*tilt*(x*Math.sin(viewAngle)+y*Math.cos(viewAngle));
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
 ctx.rotate(a);ctx.fillStyle='#ffdc36';ctx.beginPath();ctx.moveTo(19,-8);ctx.lineTo(30,0);ctx.lineTo(19,8);ctx.fill();
 ctx.restore();
}
