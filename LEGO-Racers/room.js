// Vertical projection of each object above its footprint.
function roomProp(c,o,k,angle,tilt){
 const {x,y,w,h,type}=o,s=Math.sin(angle),v=Math.cos(angle),lift=Math.sqrt(1-tilt*tilt)/tilt;
 const t=c.getTransform(),px=t.a*x+t.c*y+t.e,py=t.b*x+t.d*y+t.f;
 const pad=(w+h+3)*Math.hypot(t.a,t.b)*1.5;
 if(px<-pad||py<-pad||px>c.canvas.width+pad||py>c.canvas.height+pad)return;
 c.save();c.translate(x,y);
 const up=(a,b,z)=>[a-z*lift*s,b-z*lift*v];
 function poly(points,color){
   c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill();
 }
 function box(a,b,z,width,depth,height,top,left,right){
   const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[a+i*width/2,b+j*depth/2]);
   const down=pts.map(p=>up(...p,z)),cap=pts.map(p=>up(...p,z+height));
   for(const i of [1,2,3,0]){
     const j=(i+1)%4;
     if([-v,s,v,-s][i]>0)poly([down[i],down[j],cap[j],cap[i]],i%2?left:right);
   }
   poly(cap,top);
 }
 const round=['ball','clay','bear'].includes(type);
 c.save();c.translate(-.12,.15);
 c.shadowColor='#371a09a6';c.shadowBlur=Math.min(k*.14,25);c.fillStyle='#381c0b5c';
 c.beginPath();if(round)c.ellipse(0,0,w*.5,h*.46,0,0,2*Math.PI);
 else c.rect(-w/2,-h/2,w,h);
 c.fill();c.restore();
 if(round||type==='horse'){
   c.rotate(-angle);c.scale(1,1/tilt);
   const size=Math.min(w,h);c.scale(size,size);
   function oval(a,b,rx,ry,col,shade){
     const g=c.createRadialGradient(a-rx*.32,b-ry*.45,0,a,b,Math.max(rx,ry));
     g.addColorStop(0,col);g.addColorStop(1,shade||col);
     c.fillStyle=g;c.beginPath();c.ellipse(a,b,rx,ry,0,0,Math.PI*2);c.fill();
   }
   if(type==='bear'){
     for(const i of [-1,1]){
       oval(.24*i,-.69,.13,.135,'#edc68d','#835126');oval(.24*i,-.69,.08,.08,'#9b5b36');
       oval(.29*i,-.24,.115,.2,'#dab479','#774720');
     }
     oval(0,-.19,.28,.29,'#ffe0ab','#976031');
     for(const i of [-1,1]){
       oval(.24*i,.005,.16,.15,'#edc88a','#86532e');oval(.24*i,.02,.1,.085,'#75401e','#b5774e');
     }
     oval(0,-.387,.27,.078,'#ff5539','#9b1521');
     oval(0,-.58,.315,.255,'#f8d7a2','#9e6736');
     for(const i of [-1,1]){
       oval(.12*i,-.6,.035,.038,'#704f39','#150f0e');oval(.12*i-.009,-.615,.009,.009,'#fff');
     }
     oval(0,-.48,.142,.094,'#fff3d3','#e6bb84');oval(0,-.526,.054,.037,'#6c422c','#2c160e');
   }else if(type==='ball'){
     oval(0,-.3,.49,.49,'#ff7b5c','#9e131f');
     c.save();c.beginPath();c.arc(0,-.3,.49,0,Math.PI*2);c.clip();c.translate(0,-.3);c.rotate(-.56);
     for(const [a,col] of [[-.27,'#ffe7a4'],[0,'#1b91ba'],[.27,'#ffe7a4']]){
       c.strokeStyle=col;c.lineWidth=.16;c.beginPath();c.arc(0,a-.75,.8,0,Math.PI);c.stroke();
     }
     c.restore();oval(-.16,-.55,.14,.08,'#ffffffaa','#ffffff00');
   }else if(type==='clay'){
     const g=c.createLinearGradient(-.45,0,.45,0);
     g.addColorStop(0,'#dd8210');g.addColorStop(.35,'#fff168');g.addColorStop(1,'#da8217');
     oval(0,0,.4,.24,'#ffc822','#c2770a');poly([[-.4,0],[.4,0],[.46,-.57],[-.46,-.57]],g);
     oval(0,-.57,.5,.31,'#70d456','#1e7442');oval(0,-.64,.5,.29,'#abf56e','#3aaa4c');
     oval(0,-.65,.4,.21,'#61c340','#97ec5f');
     oval(0,-.14,.29,.125,'#ef4628','#bc2136');
     c.fillStyle='white';c.font='900 .13px Arial';c.textAlign='center';c.fillText('PASTA',0,-.1);
   }else{
     c.scale(w/h/1.8,1);
     c.strokeStyle='#863b20';c.lineWidth=.11;c.lineCap='round';
     c.beginPath();c.moveTo(-.78,-.09);c.quadraticCurveTo(0,.27,.78,-.09);c.stroke();
     for(const i of [-1,1])poly([[.25*i,-.46],[.46*i,-.46],[.55*i,.03],[.41*i,.03]],'#ba7134');
     oval(-.52,-.41,.2,.12,'#71351d','#48261a');oval(-.03,-.43,.57,.23,'#fdd18c','#b9713b');
     oval(0,-.57,.32,.115,'#e94d3b','#951421');
     poly([[.2,-.4],[.29,-1.02],[.48,-1.23],[.55,-.89],[.49,-.41]],'#d78e4f');
     oval(.52,-.86,.31,.16,'#fcd39a','#ad5d27');oval(.48,-.9,.033,.033,'#21160e');
     oval(.7,-.82,.095,.075,'#fff3d5','#d49756');
     c.strokeStyle='#0a7f85';c.lineWidth=.045;c.beginPath();c.moveTo(.3,-.74);c.lineTo(.65,-.74);c.stroke();
   }
 }else if(type==='chair'||type==='table'){
   const z=type==='chair'?.86:1.28;
   for(const j of [-1,1])for(const i of [-1,1])
     box(i*w*.42,j*h*.42,0,.17,.17,z,'#d7ad72','#734229','#a56737');
   box(0,0,z,w,h,.14,'#efbf7d','#aa6e41','#c68c51');
   for(let j=1;j<=6;j++){
     c.fillStyle='#99502029';c.fillRect(...up(-w/2,h*(j/7-.5),z+.14),w,.016);
   }
   if(type==='chair'){
     for(const i of [-1,1])box(i*w*.43,-h*.43,z,.16,.16,1.42,'#e8583f','#7d2020','#a32f26');
     box(0,-h*.43,z+.85,w,.18,.61,'#ff7964','#9a281c','#db4632');
   }else{
     box(0,0,z+.14,w*.57,h*.42,.09,'#f9f2ce','#316797','#326aa6');
     box(.1,0,z+.23,w*.51,h*.38,.09,'#43a292','#174c43','#236d62');
   }
 }else{
   let z=0;
   if(type==='stack'||type==='book'){
     const count=type==='stack'?4:1;
     for(let i=0;i<count;i++){
       const col=['#9d2834','#298777','#dc8d29','#224c8b'][i];
       const u=i%2?.045:-.035;
       box(u,0,z,w-.1,h,.045,col,col,col);
       box(u,0,z+.045,w-.17,h-.07,.145,'#ffefcc','#c69b6b','#ffe4ad');
       box(u,0,z+.19,w-.1,h,.04,col,col,col);z+=.23;
     }
   }else if(type==='game'){
     box(0,0,0,w,h,.32,'#ffce42','#ad3223','#cb4730');
     box(0,0,.32,w,h,.14,'#194666','#112541','#142e58');z=.46;
     c.translate(...up(0,0,z));c.rotate(-angle);c.scale(1,1/tilt);
     const f=Math.min(w*.26,h*.29);c.scale(f,f);
     c.fillStyle='#f8b92b';c.beginPath();c.arc(0,0,.94,0,Math.PI*2);c.fill();
     c.fillStyle='#e64e35';c.fillRect(-1.6,-.41,3.2,.82);
     c.fillStyle='#fff7d9';c.font='italic 900 .58px Arial';c.textAlign='center';c.fillText('ORBITA',0,.19);
     c.restore();return;
   }else{
     z=type==='brick'?.26:type==='pencil'?.08:.5;
     box(0,0,0,w*.95,h*.93,z,'#bd8a52',type==='brick'?'#871c19':'#895129',type==='brick'?'#be2820':'#b26f36');
   }
   c.translate(...up(0,0,z));drawProp(c,{...o,x:0,y:0,type:type==='stack'?'book':type},k);
 }
 c.restore();
}
