// Shared guide for the chalk arrows and overview. No part of it restricts driving.
const racingLine=new Path2D('M0 0H41 Q45.5 0 45.5 4.5 V12 Q45.5 16 41.5 16 H34 C31 16 31 13.5 28 13.5 S25 16 22 16 H0 Q-4 16 -4 12 V4 Q-4 0 0 0 Z');
const arrows=[[1.7,0,0],[7,0,0],[12,0,0],[17,0,0],[22,0,0],[27,0,0],[34,0,0],[39,0,0],[43.9,.85,.63],[45.5,4,1.57],[45.5,11,1.57],[44.5,15,2.4],[41,16,3.14],[34,16,3.14],[31,14.7,3.8],[25,14.7,2.5],[21,16,3.14],[16,16,3.14],[10,16,3.14],[1,16,3.14],[-3,15,3.95],[-4,10,-1.57],[-4,5,-1.57],[-3,1,-.8]];
function chalk(c){
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const [x,y,a] of arrows){
   c.save();c.translate(x,y);c.rotate(a);
   c.strokeStyle='#fffae5aa';c.lineWidth=.09;
   for(const shift of [-.25,.04]){
     c.beginPath();c.moveTo(shift,-.23);c.lineTo(shift+.23,0);c.lineTo(shift,.23);c.stroke();
   }
   c.restore();
 }
 Circuit.gates.slice(0,6).forEach(({x,y,dx,dy,width},i)=>{
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.translate(-.53,width/2-.45);
   c.strokeStyle='#fff9dfca';c.lineWidth=.04;c.beginPath();c.arc(0,0,.32,0,Math.PI*2);c.stroke();
   c.fillStyle='#fff9dfed';c.font='italic 900 .46px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),0,.025);c.restore();
 });
 c.restore();
}
function overview(p,next){
 const chart=document.querySelector('#chart'),c=chart.getContext('2d');
 const w=chart.clientWidth,h=chart.clientHeight,r=Math.min(2,devicePixelRatio);
 chart.width=w*r;chart.height=h*r;c.scale(r,r);
 c.fillStyle='#343941';c.fillRect(0,0,w,h);
 const vertical=h>w,angle=vertical?-Math.PI/2:0;
 const x0=Math.min(-10,p.x-3),x1=Math.max(51,p.x+3),y0=Math.min(-7,p.y-3),y1=Math.max(23,p.y+3);
 const k=Math.min((vertical?h:w)/(x1-x0),(vertical?w:h)/(y1-y0));
 c.translate(w/2,h/2);c.rotate(angle);c.scale(k,k);c.translate(-(x0+x1)/2,-(y0+y1)/2);
 c.lineJoin='round';c.strokeStyle='#ffffff12';c.lineWidth=2.2;c.stroke(racingLine);
 for(const o of Circuit.props)drawProp(c,o,k);
 c.strokeStyle='#f8efd5';c.lineWidth=2/k;c.setLineDash([6/k,5/k]);c.stroke(racingLine);c.setLineDash([]);
 for(const [x,y,a] of arrows){
   c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#fff3d4';c.beginPath();c.moveTo(.45,0);c.lineTo(-.25,.32);c.lineTo(-.25,-.32);c.fill();c.restore();
 }
 Circuit.gates.forEach(({x,y,width,dx,dy},i)=>{
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.strokeStyle=next===i?'#ffcf31':'#fffcddaa';
   c.lineWidth=2/k;c.beginPath();c.moveTo(0,-width/2);c.lineTo(0,width/2);c.stroke();
   const side=i===6?1:-1;c.translate(0,side*(width/2+.6));c.rotate(-Math.atan2(dy,dx)-angle);c.scale(1/k,1/k);
   c.fillStyle=next===i?'#ffcf31':i<next?'#93dcca':'#fff9ec';c.beginPath();c.arc(0,0,next===i?13:10,0,Math.PI*2);c.fill();
   c.fillStyle='#131b25';c.font='bold 14px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(i===6?'🏁':i+1,0,1);c.restore();
 });
 c.translate(p.x,p.y);c.rotate(p.a);c.scale(1/k,1/k);c.lineWidth=2;c.strokeStyle='#fff';c.fillStyle='#fa3929';
 c.beginPath();c.moveTo(12,0);c.lineTo(-8,-8);c.lineTo(-5,0);c.lineTo(-8,8);c.closePath();c.fill();c.stroke();
 document.querySelector('#mapNext').textContent=next<6?'Passaggio '+(next+1)+'/6':next===6?'Traguardo':'Giro completato';
}
