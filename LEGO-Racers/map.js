function chalk(c){
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const [x,y,a] of circuit.arrows){
   c.save();c.translate(x,y);c.rotate(a);
   c.strokeStyle='#fffae5aa';c.lineWidth=.09;
   for(const shift of [-.25,.04]){
     c.beginPath();c.moveTo(shift,-.23);c.lineTo(shift+.23,0);c.lineTo(shift,.23);c.stroke();
   }
   c.restore();
 }
 circuit.gates.slice(0,-1).forEach(({x,y,dx,dy,width},i)=>{
   if(circuit.gates[i].turn)return;
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.translate(-.53,width/2-.45);
   c.strokeStyle='#fff9dfca';c.lineWidth=.04;c.beginPath();c.arc(0,0,.32,0,Math.PI*2);c.stroke();
   c.fillStyle='#fff9dfed';c.font='italic 900 .46px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),0,.025);c.restore();
 });
 c.restore();
}
function overview(p,next){
 document.querySelector('#mapKey').textContent=circuit.gates[0].turn?'Prossima curva':'Prossimo passaggio';
 const racingLine=new Path2D(circuit.line);
 const chart=document.querySelector('#chart'),c=chart.getContext('2d');
 const w=chart.clientWidth,h=chart.clientHeight,r=Math.min(2,devicePixelRatio);
 chart.width=w*r;chart.height=h*r;c.scale(r,r);
 c.fillStyle='#343941';c.fillRect(0,0,w,h);
 const vertical=h>w,angle=vertical?-Math.PI/2:0;
 const [left,right,top,bottom]=circuit.bounds;
 const x0=Math.min(left,p.x-3),x1=Math.max(right,p.x+3),y0=Math.min(top,p.y-3),y1=Math.max(bottom,p.y+3);
 const k=Math.min((vertical?h:w)/(x1-x0),(vertical?w:h)/(y1-y0));
 c.translate(w/2,h/2);c.rotate(angle);c.scale(k,k);c.translate(-(x0+x1)/2,-(y0+y1)/2);
 c.lineJoin='round';
 if(circuit.corridoio&&circuit.house){
   for(const f of circuit.house.floors){
     c.fillStyle={bedroom:'#a98762',hall:'#b89974',storage:'#977958'}[f.type]||'#a98762';
     c.fillRect(f.x-f.w/2,f.y-f.h/2,f.w,f.h);
   }
 }else{
   c.strokeStyle='#ffffff12';c.lineWidth=2.2;c.stroke(racingLine);
 }
 for(const o of circuit.props){
   if(circuit.corridoio&&o.type==='door')continue;
   if(circuit.corridoio&&o.type==='wall'){
     c.fillStyle='#66584c';c.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);continue;
   }
   if(o.supports){
     c.fillStyle='#c68c5133';c.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);
     c.fillStyle='#d5ad76';
     for(const {x,y,w,h,radius} of o.supports){
       if(radius){c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill()}
       else c.fillRect(x-w/2,y-h/2,w,h);
     }
   }else if(o.type==='bridge'){
     c.fillStyle='#bd8954';c.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);
     c.fillStyle='#e7c393';c.fillRect(o.x-o.w*.2,o.y-o.h/2,o.w*.4,o.h);
     c.strokeStyle='#ffdfb4';c.lineWidth=1/k;
     for(const sign of [-1,1]){
       const x=o.x+sign*o.w*.33;
       c.beginPath();c.moveTo(x+sign*.16,o.y-o.h*.21);c.lineTo(x-sign*.16,o.y);
       c.lineTo(x+sign*.16,o.y+o.h*.21);c.stroke();
     }
   }else drawProp(c,o,k);
 }
 if(circuit.corridoio&&circuit.house){
   for(const d of circuit.house.doors){
     c.save();c.translate(d.x,d.y);if(d.axis==='y')c.rotate(Math.PI/2);
     const span=d.axis==='y'?d.h:d.w;
     c.strokeStyle='#795235';c.lineWidth=.2;c.beginPath();
     if(d.closed){c.moveTo(-span/2,0);c.lineTo(span/2,0)}
     else{for(const side of [-1,1]){c.moveTo(side*span/2,-.25);c.lineTo(side*span/2,.25)}}
     c.stroke();c.restore();
   }
 }
 for(const s of circuit.surfaces||[]){
   c.fillStyle={bed:'#93716b',nightstand:'#9a754e',desk:'#b48158',book1:'#587a85',book2:'#a9654e',ramp:'#967853'}[s.kind]||'#967853';
   c.fillRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h);
   c.strokeStyle='#ffebcc70';c.lineWidth=1/k;
   c.strokeRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h);
 }
 if(!circuit.corridoio){
   c.strokeStyle='#f8efd5';c.lineWidth=2/k;c.setLineDash([6/k,5/k]);c.stroke(racingLine);c.setLineDash([]);
 }
 for(const [x,y,a] of circuit.arrows){
   c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#fff3d4';c.beginPath();c.moveTo(.45,0);c.lineTo(-.25,.32);c.lineTo(-.25,-.32);c.fill();c.restore();
 }
 circuit.gates.forEach(({x,y,width,dx,dy},i)=>{
   if(circuit.gates[i].hidden)return;
   const active=next===i||(circuit.gates[next]?.hidden&&circuit.gates[next].displayTurn===circuit.gates[i].displayTurn);
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.strokeStyle=active?'#ffcf31':'#fffcddaa';
   const g=circuit.gates[i];
   if(g.turn)drawCorner(c,g,c.strokeStyle,k,true);
   else if(i===gateCount()&&circuit.layoutId?.startsWith('fratello-')&&circuit.layoutId.endsWith('-v3')){
     const size=width/6;
     for(let j=0;j<6;j++)for(let row=0;row<2;row++){
       c.fillStyle=(j+row)%2?'#161921':'#fffceb';
       c.fillRect((row-1)*size,j*size-width/2,size,size);
     }
   }else{c.lineWidth=2/k;c.beginPath();c.moveTo(0,-width/2);c.lineTo(0,width/2);c.stroke()}
   const side=i===gateCount()?1:-1;c.translate(0,g.turn?g.turn*.62:side*(width/2+.6));c.rotate(-Math.atan2(dy,dx)-angle);c.scale(1/k,1/k);
   c.fillStyle=active?'#ffcf31':i<next?'#93dcca':'#fff9ec';c.beginPath();c.arc(0,0,active?13:10,0,Math.PI*2);c.fill();
   c.fillStyle='#131b25';c.font='bold 14px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(i===gateCount()?'🏁':g.displayTurn??i+1,0,1);c.restore();
 });
 function porscheMarker(x,y,a,outline){
   c.save();c.translate(x,y);c.rotate(a);c.scale(1/k,1/k);
   c.fillStyle='#dedbd2';c.strokeStyle=outline;c.lineWidth=1.5;
   c.beginPath();c.moveTo(10,-2);c.quadraticCurveTo(11,0,10,2);
   c.lineTo(4,3.4);c.lineTo(-5,3.4);c.lineTo(-9.5,2.3);c.lineTo(-9.5,-2.3);
   c.lineTo(-5,-3.4);c.lineTo(4,-3.4);c.closePath();c.fill();c.stroke();
   c.fillStyle='#31495d';c.beginPath();c.moveTo(2.5,-2.4);c.lineTo(3.5,2.4);
   c.lineTo(-2,2.4);c.lineTo(-4,-2.4);c.closePath();c.fill();
   c.strokeStyle='#ff3034';c.lineWidth=1;c.beginPath();c.moveTo(-9,-2.2);c.lineTo(-9,-1);
   c.moveTo(-9,1);c.lineTo(-9,2.2);c.stroke();c.restore();
 }
 for(const car of grid.cars.slice(1)){
   if(car.finish!==null)continue;
   if(car.state.vehicle==='porsche964'){
     porscheMarker(car.state.x,car.state.y,car.state.a,rivalColors[car.id]);continue;
   }
   c.beginPath();c.arc(car.state.x,car.state.y,5/k,0,Math.PI*2);
   c.fillStyle=rivalColors[car.id];c.fill();c.strokeStyle='#20262e';c.lineWidth=1/k;c.stroke();
 }
 if(grid.cars[0].state.vehicle==='porsche964'){
   porscheMarker(p.x,p.y,p.a,'#ffdf31');
   document.querySelector('#mapNext').textContent=next<gateCount()?checkpointLabel(next):next===gateCount()?(grid.cars[0].lap===grid.laps?'Traguardo':'Fine giro'):'Gara conclusa';
   return;
 }
 c.translate(p.x,p.y);c.rotate(p.a);c.scale(1/k,1/k);c.lineWidth=2;c.strokeStyle='#fff';c.fillStyle=rivalColors[0];
 c.beginPath();c.moveTo(12,0);c.lineTo(-8,-8);c.lineTo(-5,0);c.lineTo(-8,8);c.closePath();c.fill();c.stroke();
 document.querySelector('#mapNext').textContent=next<gateCount()?checkpointLabel(next):next===gateCount()?(grid.cars[0].lap===grid.laps?'Traguardo':'Fine giro'):'Gara conclusa';
}
