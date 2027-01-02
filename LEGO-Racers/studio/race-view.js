'use strict';
// Visual attitude only. Use simulation time so a turn boundary freezes the skid.
function landingPose({elapsed,duration,settle,speed,a,z,landingZ=0}){
 const strength=Math.min(1,.32+speed*.115);
 if(elapsed<duration){
   const u=elapsed/duration;
   // Keep the nose clear of the parquet just before contact.
   const pitch=-Math.min(.29*u,Math.max(0,(z-landingZ)*(1-u*u)*1.8));
   return {pitch,yaw:0,roll:0,lift:0,compression:0};
 }
 const t=Math.min(1,(elapsed-duration)/settle);
 const wave=Math.sin(2*Math.PI*t)*(1-t)*strength;
 const yaw=(Math.cos(a)<0?-1:1)*.32*wave;
 const compression=.075*Math.max(0,Math.sin(Math.PI*Math.min(1,4*t)));
 const lift=.055*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.15)/.62)))**2;
 return {yaw,pitch:-.042*wave,roll:.065*wave,lift:lift+.035*Math.abs(wave),compression};
}
// Track units are car lengths. Only the renderer works in centimetres.
function makeRoom3D(stage){
 const {unit}=Bedroom;
 const X=(x,track)=>track.startX+x*unit,Y=(y,track)=>track.startY+y*unit;
 const roomWidth=380,roomDepth=352,pixelsPerCm=3;
 const loading=document.querySelector('#loading');
 let draw,latest,buildLayout,hallPlane;
 function houseBounds(track){
   const floors=track.house.floors;
   return [
     Math.min(...floors.map(f=>X(f.x-f.w/2,track))),
     Math.max(...floors.map(f=>X(f.x+f.w/2,track))),
     Math.min(...floors.map(f=>Y(f.y-f.h/2,track))),
     Math.max(...floors.map(f=>Y(f.y+f.h/2,track)))
   ];
 }
 const paint=document.createElement('canvas'),ink=paint.getContext('2d');
 paint.width=roomWidth*pixelsPerCm;paint.height=roomDepth*pixelsPerCm;
 const map=new THREE.CanvasTexture(paint);
 map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;
 const floorPaint=document.createElement('canvas'),floorInk=floorPaint.getContext('2d');
 floorPaint.width=paint.width;floorPaint.height=paint.height;
 const floorMap=new THREE.CanvasTexture(floorPaint);
 floorMap.colorSpace=THREE.SRGBColorSpace;floorMap.flipY=false;
 const hallPaint=document.createElement('canvas'),hallInk=hallPaint.getContext('2d');
 const hallDensity=2;
 hallPaint.width=870*hallDensity;hallPaint.height=363*hallDensity;
 const hallMap=new THREE.CanvasTexture(hallPaint);
 hallMap.colorSpace=THREE.SRGBColorSpace;hallMap.flipY=false;
 let lastMarkings,lastCircuit;
 function markings(next,wake){
   const key=[turn,next,locked,wake?scale:0,finished].join('/');
   if(circuit===lastCircuit&&key===lastMarkings)return;
   lastCircuit=circuit;lastMarkings=key;
   ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,paint.width,paint.height);
   const density=unit*pixelsPerCm;
   ink.setTransform(density,0,0,density,circuit.startX*pixelsPerCm,circuit.startY*pixelsPerCm);
   chalk(ink);drawCourse(ink,next,density);
   if(circuit.jump){
     const {x,y,width}=circuit.jump;
     ink.fillStyle='#ffce55';ink.strokeStyle='#49371c';ink.lineWidth=.045;
     for(const side of [-1,0,1]){
       const cx=x+side*width*.31;
       ink.beginPath();ink.moveTo(cx-.16,y-.53);ink.lineTo(cx+.16,y-.53);
       ink.lineTo(cx+.16,y-.89);ink.lineTo(cx+.29,y-.89);ink.lineTo(cx,y-.28);
       ink.lineTo(cx-.29,y-.89);ink.lineTo(cx-.16,y-.89);ink.closePath();ink.fill();ink.stroke();
     }
   }
   if(wake)wake(ink);
   map.needsUpdate=true;
   floorInk.setTransform(1,0,0,1,0,0);
   floorInk.clearRect(0,0,paint.width,paint.height);
   floorInk.drawImage(paint,0,0);
   floorInk.setTransform(density,0,0,density,circuit.startX*pixelsPerCm,circuit.startY*pixelsPerCm);
   for(const s of circuit.surfaces||[]){
     floorInk.clearRect(s.x-s.w/2-.23,s.y-s.h/2-.13,s.w+.46,s.h+.26);
   }
   floorMap.needsUpdate=true;
   if(circuit.corridoio){
     const [left,right,top,bottom]=houseBounds(circuit);
     const width=right-left,height=bottom-top;
     const pw=Math.ceil(width*hallDensity),ph=Math.ceil(height*hallDensity);
     if(hallPaint.width!==pw||hallPaint.height!==ph){
       hallPaint.width=pw;hallPaint.height=ph;
     }
     if(hallPlane){
       hallPlane.scale.set(width,height,1);
       hallPlane.position.set((left+right)/2,(top+bottom)/2,.53);
     }
     hallInk.setTransform(1,0,0,1,0,0);hallInk.clearRect(0,0,hallPaint.width,hallPaint.height);
     const hallScale=unit*hallDensity;
     hallInk.setTransform(hallScale,0,0,hallScale,(circuit.startX-left)*hallDensity,(circuit.startY-top)*hallDensity);
     drawCourse(hallInk,next,hallScale);
     if(wake)wake(hallInk);
     hallMap.needsUpdate=true;
   }
 }
 function houseLayout(k,shade,track){
   const {T,root,group,box,ball,wood,floor,tex}=k;
   const objects=group(root);
   const cm=p=>[X(p.x,track),Y(p.y,track),p.w*unit,p.h*unit];
   for(const f of track.house.floors){
     const [x,y,w,h]=cm(f),map=floor.clone();
     map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(w/155,h/176);map.needsUpdate=true;
     const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.18,roughness:.48,
       color:f.type==='hall'?0xe9d5b9:0xfff1dc});
     box(objects,x,y,-1.5,w,h,3,mat);
   }
   const trim=0xfff0d9,lower=0x9ca78a,ivory=0xefdcc3;
   for(const prop of track.props){
     const [x,y,w,h]=cm(prop),g=group(objects,x,y);
     if(prop.type==='wall'){
       // Keep a continuous low skirting board visible when the wall fades.
       box(g,0,0,.8,w+.5,h+.5,1.6,trim);
       const horizontal=w>=h,length=horizontal?w:h,count=Math.ceil(length/52),parts=[];
       for(let i=0;i<count;i++){
         const span=length/count,along=-length/2+(i+.5)*span;
         const part=group(objects,x+(horizontal?along:0),y+(horizontal?0:along));
         const pw=horizontal?span:w,ph=horizontal?h:span;
         box(part,0,0,43.8,pw,ph,84.4,lower);
         box(part,0,0,160.5,pw,ph,149,ivory);
         box(part,0,0,5.8,pw+(horizontal?0:1),ph+(horizontal?1:0),8.4,trim);
         box(part,0,0,10,pw+(horizontal?0:1.4),ph+(horizontal?1.4:0),1.3,trim);
         parts.push(part);
         k.occluder(part);
       }
       parts.forEach((part,i)=>{part.userData.wallNeighbors=[parts[i-1],parts[i+1]].filter(Boolean)});
       continue;
     }
     if(['bed','desk','nightstand','chair'].includes(prop.type)){
       const brother=track.chapter==='fratello'&&x>=440&&x<=880&&y<440;
       g.removeFromParent();
       houseFurniture(k).mount(objects,prop.type,x,y,w,h,brother);
       if(prop.type==='desk'){
         const wallArt=group(objects,x,5);
         if(brother){
       const poster=tex(512,640,(c,W,H)=>{
         c.fillStyle='#153e60';c.fillRect(0,0,W,H);
         c.fillStyle='#bd5034';c.beginPath();c.moveTo(0,430);c.lineTo(W,225);c.lineTo(W,505);c.lineTo(0,590);c.fill();
         c.strokeStyle='#e7b658';c.lineWidth=11;
         for(let j=0;j<3;j++){c.beginPath();c.moveTo(0,490+j*28);c.bezierCurveTo(180,500+j*25,215,230+j*24,512,300+j*25);c.stroke()}
         c.fillStyle='#f3dfb2';c.font='bold 54px sans-serif';c.fillText('CORSE',32,70);
         c.font='22px sans-serif';c.fillText('GRAN PREMIO · 1994',34,105);
         c.save();c.translate(255,325);c.rotate(-.27);
         c.fillStyle='#1a2026';for(const xx of [-71,65])for(const yy of [-35,35])c.fillRect(xx-15,yy-9,28,18);
         c.fillStyle='#dca12e';c.beginPath();c.moveTo(-92,0);c.lineTo(27,-28);c.lineTo(63,-18);c.lineTo(77,0);c.lineTo(63,18);c.lineTo(27,28);c.closePath();c.fill();
         c.fillStyle='#264863';c.beginPath();c.ellipse(12,0,20,13,0,0,7);c.fill();c.restore();
       });
           const image=new T.Mesh(new T.PlaneGeometry(43,54),new T.MeshStandardMaterial({map:poster,roughness:.94,side:T.DoubleSide}));
           image.rotation.x=Math.PI/2;image.position.set(-w*.27,0,154);wallArt.add(image);
         }else{
           const map=k.art.clone();map.repeat.set(1/3-.008,.49);map.offset.set(.004,.505);map.needsUpdate=true;
           const image=new T.Mesh(new T.PlaneGeometry(62,86),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
           image.rotation.x=Math.PI/2;image.position.set(-w*.22,0,132);wallArt.add(image);
         }
       }
       continue;
     }
     if(prop.type==='ramp'){
       const rise=prop.z[1]*unit;
       const profile=new T.Shape();
       profile.moveTo(-w/2,0);profile.lineTo(w/2,0);profile.lineTo(w/2,rise);profile.closePath();
       const wedge=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false}),
         new T.MeshStandardMaterial({color:0xb78a58}));
       wedge.rotation.x=Math.PI/2;wedge.position.y=h/2;g.add(wedge);
       const top=group(g);
       top.position.set(0,0,rise/2+.15);top.rotation.y=-Math.atan2(rise,w);
       box(top,0,0,0,Math.hypot(w,rise),h,.35,0xd4aa70,.12);
       box(top,-w*.31,0,.24,w*.13,h,.12,0xe6c591);
       box(top,0,h*.15,.27,w*.43,h*.07,.12,0x765034);
       for(const side of [-1,1]){
         const tip=box(top,w*.17,h*.15+side*h*.09,.27,w*.23,h*.06,.12,0x765034);
         tip.rotation.z=-side*Math.PI/4;
       }
       const bonus=World.rampBonus(prop.jump,prop.heightCm);
       box(top,-w*.32,0,.26,w*.32,h*.62,.14,0xf0dcb0);
       const label=document.createElement('canvas');label.width=256;label.height=96;
       RampInk.draw(label.getContext('2d'),bonus);
       const labelMap=new T.CanvasTexture(label);labelMap.colorSpace=T.SRGBColorSpace;
       const text=new T.Mesh(new T.PlaneGeometry(h*.62,w*.32),
         new T.MeshStandardMaterial({map:labelMap,transparent:true,roughness:1}));
       text.position.set(-w*.32,0,.36);
       // Local text right follows +Y in plan space and its top follows +X.
       // The scene root reflects Y, so reverse the plane's local X as well.
       text.rotation.z=-Math.PI/2;text.scale.x=-1;top.add(text);
       // A driven surface stays opaque from every camera angle.
       continue;
     }
     if(prop.type==='book'){
       box(g,0,0,.13,w+1,h+1,.26,0x68472f,.12);
       box(g,0,0,1.15,w-.7,h-.8,1.8,0xe9d8b5,.2);
       box(g,0,0,2.18,w,h,.32,prop.theme==='cars'?0xa34632:0x39717b,.15);
       box(g,-w/2+.5,0,1.15,1,h,2.3,0x28505b,.2);
       for(const y of [-h*.31,h*.31])box(g,0,y,2.36,w*.8,.18,.05,0xd4b371);
       if(prop.theme==='brother-record'){
         box(g,0,0,2.44,w*.67,h*.48,.10,0xf3e7c4,.08);
         for(let j=0;j<4;j++)box(g,0,(j-1.5)*h*.09,2.51,w*.56,.13,.05,0x67959a);
         box(g,w*.12,0,2.55,w*.25,.22,.06,0xb34b38).rotation.z=.22;
       }else if(prop.theme){
         if(prop.theme==='cars'){
           box(g,0,0,2.42,w*.53,h*.24,.08,0xffd685,.1);
           for(const a of [-1,1])for(const b of [-1,1])
             box(g,a*w*.17,b*h*.16,2.42,w*.11,h*.08,.08,0x403433,.06);
         }else{
           for(let i=0;i<3;i++)box(g,(i-1)*w*.17,0,2.42,w*.035,h*.45,.08,0x91c5b2);
           box(g,0,0,2.43,w*.65,h*.035,.08,0xd4b371);
         }
       }
       const cover=tex(384,288,(c,W,H)=>{
         c.fillStyle=prop.theme==='cars'?'#9b412c':'#245a68';c.fillRect(0,0,W,H);
         c.strokeStyle='#e7c780';c.lineWidth=5;c.strokeRect(15,15,W-30,H-30);
         c.fillStyle='#ffe2a2';c.textAlign='center';c.font='bold 30px Georgia';
         c.fillText(prop.theme==='cars'?'AUTO DA CORSA':'CARTE E ROTTE',W/2,53);
         if(prop.theme==='cars'){
           c.fillStyle='#e8a73d';c.fillRect(72,137,240,40);
           c.beginPath();c.moveTo(115,137);c.lineTo(150,99);c.lineTo(230,99);c.lineTo(270,137);c.fill();
           c.fillStyle='#25343b';for(const x of [115,270]){c.beginPath();c.arc(x,180,19,0,7);c.fill()}
         }else{
           c.fillStyle='#7fa89a';c.beginPath();c.moveTo(45,180);
           for(let i=0;i<8;i++)c.lineTo(45+i*40,100+(i%3)*31);
           c.lineTo(330,214);c.lineTo(45,214);c.fill();
         }
       });
       const art=new T.Mesh(new T.PlaneGeometry(w*.83,h*.84),new T.MeshStandardMaterial({map:cover}));
       art.position.set(w*.045,0,2.4);g.add(art);
       for(const z of [.65,1.05,1.45])box(g,0,h/2-.4,z,w-.95,.07,.045,0xbda77f);
       k.occluder(g);continue;
     }
     if(!['bed','desk','nightstand','wardrobe','sideboard','chair','box','solid'].includes(prop.type)){
       g.removeFromParent();continue;
     }
     const heights={bed:52,desk:76,nightstand:59.2,wardrobe:190,sideboard:86,chair:46,box:18,solid:20};
     const height=heights[prop.type],timber=wood(0xb77d48);
     shade(x,y,.13,w*1.35,h*1.35,.48,0,objects);
     if(prop.type==='box'){
       if(prop.theme==='brother-bag'){
         const canvas=new T.MeshStandardMaterial({color:0x304c64,roughness:.96});
         box(g,0,0,4.7,w-.5,h-.5,9.4,canvas,3);
         box(g,0,0,8.9,w*.94,h*.94,2,canvas,1);
         box(g,0,0,10,w*.78,.55,.5,0xd3a34c,.22);
         for(const a of [-1,1]){
           box(g,a*w*.27,0,9.8,2,h*.95,.7,0xa66637,.3);
           for(let j=0;j<12;j++){
             const t=j/11*Math.PI,xx=a*w*.17+Math.cos(t)*w*.15,yy=h*.18+Math.sin(t)*h*.21;
             box(g,xx,yy,10.7,1.8,1.8,.7,0x986237,.4);
           }
         }
         box(g,-w*.32,-h*.23,10.3,5,4,.65,0xd1a34b,.6);
         box(g,-w*.32,-h*.23,10.7,2.7,.5,.18,0x785337);
       }else if(prop.theme==='pencilcase'){
         box(g,0,0,2.2,w-.3,h-.3,4.4,0x346379,.65);
         box(g,0,0,4.45,w-.2,h-.2,.65,0x263e50,.3);
         box(g,0,0,6.6,w-.3,h-.3,3.8,0x59899a,.7);
         box(g,0,-h/2+.38,4.8,w-1,.24,.35,0xd3b576);
         for(let j=0;j<20;j++)box(g,-w/2+.7+j*(w-1.4)/19,-h/2+.38,5.02,.16,.37,.14,0xe5cc8a);
         box(g,w/2-1,-h/2+.85,5.35,.65,1.3,.28,0xc3a36a,.15);
       }else{
       box(g,0,0,height/2,w,h,height,0x297380,.55);
       box(g,0,0,height-.6,w+.6,h+.6,1.2,0xe89a48,.3);
       if(prop.theme==='garage'){
         box(g,0,0,height+.05,w*.19,h,.12,0xffd797);
         box(g,-w*.25,0,height+.08,w*.24,h*.35,.12,0xffedc1,.1);
         for(const y of [-.09,.09])box(g,-w*.25,y*h,height+.15,w*.15,h*.025,.05,0x9b6240);
       }
       if(prop.theme==='construction'||prop.theme==='garage'){
         const label=tex(384,384,(c,W,H)=>{
           c.fillStyle='#216478';c.fillRect(0,0,W,H);
           c.fillStyle='#ffe0a0';c.font='bold 36px Georgia';c.textAlign='center';c.fillText('COSTRUZIONI',W/2,55);
           for(const [x,y,color] of [[48,122,'#e7a738'],[140,191,'#d94c32'],[72,258,'#72ad61']]){
             c.fillStyle=color;c.fillRect(x,y,190,43);
             for(let i=0;i<4;i++){c.beginPath();c.ellipse(x+25+i*46,y,15,9,0,0,7);c.fill()}
           }
         });
         const art=new T.Mesh(new T.PlaneGeometry(w*.84,h*.82),new T.MeshStandardMaterial({map:label}));
         art.position.z=height+.23;g.add(art);
       }
       }
     }else if(track.chapter==='fratello'&&prop.type==='wardrobe'){
       const walnut=wood(0x865735),face=wood(0xb5804c);
       box(g,0,0,height/2,w,h,height,walnut,.65);
       box(g,0,0,3,w+.6,h+.6,6,walnut,.5);
       box(g,0,0,height-1,w+1,h+1,2,face,.5);
       const n=Math.max(2,Math.round(h/55));
       for(let i=0;i<n;i++){
         const yy=-h/2+(i+.5)*h/n;
         box(g,w/2+.24,yy,98,.85,h/n-.65,178,face,.35);
         box(g,w/2+.9,yy+h/n*.32,100,1.3,1.4,22,0x95672f,.55);
       }
     }else if(prop.type==='wardrobe'||prop.type==='sideboard'){
       box(g,0,0,height/2,w,h,height,timber,.45);
       box(g,0,0,height-.7,w+1,h+1,1.4,0xc58b50,.35);
     }else if(track.chapter==='fratello'&&prop.type==='chair'){
       const oak=wood(0x955c32),seat=wood(0xb78349);
       for(const a of [-1,1])for(const b of [-1,1]){
         const xx=a*(w/2-3),yy=b*(h/2-3);
         box(g,xx,yy,height/2,2.7,2.7,height,oak,.65);
       }
       for(const a of [-1,1]){
         box(g,a*(w/2-3),0,17,1.8,h-5,2,oak,.5);
         box(g,a*(w/2-3),-h/2+2,height+12,2.9,3,26,oak,.8);
       }
       box(g,0,0,height-1.6,w,h,3.2,seat,1.2);
       for(const z of [height+10,height+23])
         box(g,0,-h/2+2,z,w-3,3,4,seat,1);
       for(const xx of [-w*.23,0,w*.23])
         box(g,xx,-h/2+2,height+16,2.6,2,15,oak,.7);
     }else{
       const thickness=prop.type==='bed'?9:prop.type==='chair'?3:3.5;
       const supports=prop.supports||[];
       if(supports.length){
         for(const s of supports){
           const sx=(s.x-prop.x)*unit,sy=(s.y-prop.y)*unit;
           box(g,sx,sy,(height-thickness)/2,s.w*unit,s.h*unit,height-thickness,timber,.25);
         }
       }else{
         for(const a of [-1,1])for(const b of [-1,1])
           box(g,a*(w/2-2),b*(h/2-2),(height-thickness)/2,3,3,height-thickness,timber,.25);
       }
       box(g,0,0,height-thickness/2,w,h,thickness,timber,.45);
       if(prop.type==='bed'){
         box(g,0,0,height+.8,w-.9,h-1,2.4,0xe8cda4,.8);
         box(g,0,-h/2+8,height+2.5,w*.77,13,3,trim,1);
         box(g,0,h*.15,height+2,w-.7,h*.59,2.1,0x668d91,.7);
       }else if(prop.type==='chair'){
         box(g,0,-h/2+1.3,height+11,w,2.6,22,0x829c8c,.6);
       }
     }
     if(track.chapter==='fratello'&&prop.type==='bed'){
       const oak=wood(0x996238);
       box(g,0,-h/2+2,43,w-1,4,82,oak,1.3);
       box(g,0,-h/2+2,82,w,5,3,wood(0xb9854b),1);
       box(g,0,h/2-2,28,w-1,4,25,oak,1);
       // A gently folded blanket over the existing mattress.
       const geo=new T.PlaneGeometry(w-1,h*.59,14,24);
       const p=geo.attributes.position;
       for(let i=0;i<p.count;i++){
         const xx=p.getX(i),yy=p.getY(i);
         p.setZ(i,.45*Math.sin(xx*.38+yy*.11)+.28*Math.cos(yy*.35));
       }
       geo.computeVertexNormals();
       const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x68888d,roughness:1,side:T.DoubleSide}));
       cloth.position.set(0,h*.15,height+3.3);g.add(cloth);
       for(const yy of [-1,1])box(g,0,h*.15+yy*h*.28,height+3.5,w-2,.65,.25,0xc0ad82,.1);
       for(const yy of [-.21,-.12,.08,.19]){
         const band=box(g,0,h*.15+yy*h,height+3.82,w-2,.9,.16,0xc69738,.07);
       }
       const pillowGeo=new T.SphereGeometry(1,24,12);
       const pillow=new T.Mesh(pillowGeo,new T.MeshStandardMaterial({color:0xb74f34,roughness:1}));
       pillow.scale.set(w*.32,7,3.8);pillow.position.set(0,-h/2+15,height+4.8);g.add(pillow);
       // A shirt laid across the blanket, with a folded sleeve and collar.
       const shirt=group(g,w*.14,h*.11,height+4.3);shirt.rotation.z=-.22;
       box(shirt,0,0,.4,20,20,.8,0x345d82,.7);
       for(const side of [-1,1]){
         const sleeve=box(shirt,side*11,-5,.5,7,9,.8,0x426e95,.6);
         sleeve.rotation.z=side*-.3;
       }
       box(shirt,0,-8,.9,5,2,.4,0x233d60,.35);
     }
     if(track.chapter==='fratello'&&prop.type==='desk'){
       // The wall above the desk holds the student's old racing poster and books.
       const wallArt=group(objects,x,5);
       const poster=tex(512,640,(c,W,H)=>{
         c.fillStyle='#153e60';c.fillRect(0,0,W,H);
         c.fillStyle='#bd5034';c.beginPath();c.moveTo(0,430);c.lineTo(W,225);c.lineTo(W,505);c.lineTo(0,590);c.fill();
         c.strokeStyle='#e7b658';c.lineWidth=11;
         for(let j=0;j<3;j++){c.beginPath();c.moveTo(0,490+j*28);c.bezierCurveTo(180,500+j*25,215,230+j*24,512,300+j*25);c.stroke()}
         c.fillStyle='#f3dfb2';c.font='bold 54px sans-serif';c.fillText('CORSE',32,70);
         c.font='22px sans-serif';c.fillText('GRAN PREMIO · 1994',34,105);
         c.save();c.translate(255,325);c.rotate(-.27);
         c.fillStyle='#1a2026';for(const xx of [-71,65])for(const yy of [-35,35])c.fillRect(xx-15,yy-9,28,18);
         c.fillStyle='#dca12e';c.beginPath();c.moveTo(-92,0);c.lineTo(27,-28);c.lineTo(63,-18);c.lineTo(77,0);c.lineTo(63,18);c.lineTo(27,28);c.closePath();c.fill();
         c.fillStyle='#264863';c.beginPath();c.ellipse(12,0,20,13,0,0,7);c.fill();c.restore();
       });
       const posterMesh=new T.Mesh(new T.PlaneGeometry(43,54),new T.MeshStandardMaterial({map:poster,roughness:.94,side:T.DoubleSide}));
       posterMesh.rotation.x=Math.PI/2;posterMesh.position.set(-w*.27,0,154);wallArt.add(posterMesh);
       box(wallArt,w*.23,4,126,56,11,2.4,wood(0x9c663a),.6);
       const colors=[0xb44832,0xd4a23b,0x345d82,0x667847,0x904635];
       for(let j=0;j<8;j++){
         const xx=w*.23-24+j*6.2,hh=18+(j*7%5)*2;
         box(wallArt,xx,4,127.5+hh/2,5.2,8,hh,colors[j%5],.4);
         box(wallArt,xx,8.1,130+hh*.72,3.8,.3,.7,0xe7cd91);
       }
       box(g,0,0,height-.6,w+.6,h+.6,1.2,wood(0x9c663a),.45);
       box(g,0,h/2-.6,height-6,w*.34,1.3,5,wood(0xb5804c),.45);
       box(g,0,h/2+.1,height-6,5,1.6,1.2,0xa37b42,.4);
       // Two notebooks and a folded timing sheet on the desktop.
       for(const [xx,yy,col] of [[-w*.30,0,0x345d82],[w*.31,-h*.13,0xad4932]]){
         const pile=group(g,xx,yy,height);pile.rotation.z=xx>0?.11:-.09;
         for(let j=0;j<3;j++){
           const book=group(pile,j*.6,j*.3,j*2.7);book.rotation.z=(j-1)*.08;
           box(book,0,0,1.1,18,22,2.2,j===1?0xd4a13b:col,.45);
           box(book,.4,0,1.15,16.9,20.8,1.45,0xe7d8b8,.3);
         }
       }
       for(let j=0;j<4;j++){
         const pencil=box(g,-w*.12+j*1.1,h*.31,height+.55,13,.65,.65,colors[j],.2);
         pencil.rotation.z=.13*j-.2;
       }
       const grid=tex(256,256,(c,W,H)=>{
         c.fillStyle='#eee0c2';c.fillRect(0,0,W,H);
         c.strokeStyle='#9daeb2';c.lineWidth=1;
         for(let j=12;j<W;j+=16){c.beginPath();c.moveTo(j,0);c.lineTo(j,H);c.moveTo(0,j);c.lineTo(W,j);c.stroke()}
         c.strokeStyle='#805a47';c.lineWidth=3;c.beginPath();c.moveTo(39,180);c.bezierCurveTo(180,230,220,43,105,66);c.stroke();
       });
       const sheet=new T.Mesh(new T.PlaneGeometry(22,19),new T.MeshStandardMaterial({map:grid,roughness:1}));
       sheet.position.set(0,0,height+.2);sheet.rotation.z=.09;g.add(sheet);
       const lamp=group(g,-w*.39,-h*.32,height);
       box(lamp,0,0,1,7,7,2,0x4d6357,1);
       box(lamp,0,0,10,1.2,1.2,18,0x576d61,.4);
       box(lamp,3,0,19,7,1.2,1.2,0x576d61,.4);
       box(lamp,6,0,18,7,6,3,0x627b65,1);
     }
     if(track.chapter==='fratello'&&prop.type==='nightstand'){
       const radio=group(g,0,-h*.13,height);
       box(radio,0,0,5,21,10,10,0x344e62,1.3);
       box(radio,0,5,5,19,.6,8,0x677a80,.5);
       for(const xx of [-7,7]){
         ball(radio,xx,5.45,5,3,.35,3,0x253039);
         ball(radio,xx,5.8,5,1.1,.22,1.1,0x889394);
       }
       box(radio,0,5.45,4.4,6,.45,4,0x283744,.4);
       box(radio,0,5.75,4.4,4,.2,2,0xb6a57b,.25);
       box(radio,0,0,10.2,12,1,1,0x273940,.4);
       for(let j=0;j<4;j++)box(radio,-3+j*2,2,10.3,1.4,1.4,.7,0xb7b5a3,.25);
       // Headband and padded ear cups on the bedside table.
       const headphones=group(g,0,h*.27,height+.6);
       for(let j=0;j<14;j++){
         const a=j/13*Math.PI;
         ball(headphones,Math.cos(a)*5,Math.sin(a)*4,0,1.05,1.05,.65,0x303b43);
       }
       for(const xx of [-5,5])ball(headphones,xx,-.8,0,1.5,2.1,1.15,0x596366);
     }
     k.occluder(g);
   }
   for(const door of track.house.doors){
     const [x,y,w,h]=cm(door),g=group(objects,x,y);
     if(door.axis==='y')g.rotation.z=Math.PI/2;
     const span=door.axis==='y'?h:w,depth=door.axis==='y'?w:h;
     for(const side of [-1,1])box(g,side*(span/2+1.25),0,104,2.5,depth+1,208,trim,.4);
     box(g,0,0,210,span+5,depth+1,4,trim,.4);
     if(door.closed){
       box(g,0,0,101,span-2,3.8,202,wood(0xb87e4c),.6);
       if(door.double)box(g,0,-2,101,.65,.5,198,0x71482d);
       box(g,door.double?3:span/2-5,-2,98,2,2,5,0xb58133,.4);
     }else{
       // Pocket door rails stay within the jamb footprint when open.
       for(const side of [-1,1])box(g,side*(span/2+1.25),-depth/2-.15,104,
         .7,.4,194,0xb58133,.15);
     }
     k.occluder(g);
   }
   return objects;
 }
 function layout(k,shade,track){
   if(track.corridoio&&track.house)return houseLayout(k,shade,track);
   const {T,root,group,box,tex}=k;
   const objects=group(root);
   for(const prop of track.props){
     const {type}=prop;
     if(!['stack','book','box','ball','blocks','bridge'].includes(type))continue;
     const x=X(prop.x,track),y=Y(prop.y,track),w=unit*prop.w,h=unit*prop.h;
     const g=group(objects,x,y,0);
     shade(x,y,.18,w*1.6,h*1.6,.6,0,objects);
     if(type==='bridge'){
       const z=unit*prop.z,deck=w*.4;
       for(const [i,color] of [0x345773,0xa54a39].entries()){
         box(g,0,0,(i+.5)*z/2,deck,h,z/2,color,.15);
         box(g,0,0,(i+.5)*z/2,deck-.5,h+.04,z/2-.6,0xe9d9af,.1);
         box(g,0,0,(i+1)*z/2-.21,deck,h+.12,.42,color,.12);
       }
       const profile=new T.Shape();
       profile.moveTo(deck/2,0);
       profile.lineTo(w/2,0);
       profile.lineTo(deck/2,z);
       profile.closePath();
       const ramp=new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false});
       ramp.rotateX(Math.PI/2);ramp.translate(0,h/2,0);
       for(const side of [-1,1]){
         const board=new T.Mesh(ramp,k.wood(0xc19158));
         board.rotation.z=side<0?Math.PI:0;g.add(board);
         for(const edge of [-1,1]){
           k.rod(g,[side*deck/2,edge*(h/2-.16),z+.04],[side*(w/2-.8),edge*(h/2-.16),.25],.14,0xffddb1);
         }
       }
     }else if(type==='ball'||type==='blocks'){
       g.add(toy3D({type,w,h},k));
     }else if(type==='box'){
       const blue=0x1a6470;
       box(g,0,0,7.5,w-.7,h-.7,15,blue,.48);
       box(g,0,0,15,w,h,3.8,0xe89a48,.45);
       box(g,0,0,16.98,w*.88,h*.85,.18,0xffdb9c,.08);
       for(const side of [-1,1])box(g,0,side*(h/2-.23),10,9,.4,2.4,0x243b46,.19);
       const label=tex(512,320,(c,w,h)=>{
         c.fillStyle='#135062';c.fillRect(0,0,w,h);
         for(let i=0;i<60;i++){c.fillStyle='#f8eed3';c.fillRect(13+i*89%490,10+i*73%300,3,3)}
         c.fillStyle='#f6b346';c.beginPath();c.arc(256,112,65,0,7);c.fill();
         c.strokeStyle='#e47549';c.lineWidth=13;c.beginPath();c.ellipse(256,112,124,25,-.32,0,7);c.stroke();
         c.fillStyle='#fff0c1';c.font='bold 59px Georgia';c.textAlign='center';c.fillText('ORBITA',256,266);
       });
       const lid=new T.Mesh(new T.PlaneGeometry(w*.83,h*.79),new T.MeshStandardMaterial({map:label}));
       lid.position.z=17.1;g.add(lid);
     }else{
       const stack=type==='stack',count=stack?3:1,d=stack?2.45:1.35;
       for(let i=0;i<count;i++){
         const b=group(g,0,0,i*d),color=stack?[0x264572,0xc48830,0x9d3e2d][i]:0x1f8179;
         if(i===1)b.rotation.z=-.048;
         box(b,0,0,d/2,w-.45,h-.7,d-.24,0xffedcc,.09);
         for(const z of [.085,d-.085])box(b,0,0,z,w,h,.17,color,.065);
         box(b,-w/2+.38,0,d/2,.84,h,d,color,.2);
       }
       if(stack){
         const map=k.art.clone();map.repeat.set(.325,.49);map.offset.set(.004,.004);map.needsUpdate=true;
         const cover=new T.Mesh(new T.PlaneGeometry(w*.81,h*.85),new T.MeshStandardMaterial({map}));
         cover.position.set(.5,0,d*count+.03);g.add(cover);
       }else{
         box(g,0,-3,d+.05,13,5.5,.1,0xffedc1,.04);
         for(const z of [-4,-2.5])box(g,0,z,d+.12,10,.09,.04,0x978664);
         box(g,w*.38,0,d+.1,.56,h,.2,0xdfa64d);
       }
     }
     if(type!=='bridge')k.occluder(g);
   }
   for(const s of track.surfaces||[]){
     const [lo,hi]=Array.isArray(s.z)?s.z:[s.z,s.z];
     const x=X(s.x,track),y=Y(s.y,track),w=s.w*unit,h=s.h*unit;
     const zx=s.axis==='x',zy=s.axis==='y';
     const horizontal=zx?w:h,angle=Math.atan2((hi-lo)*unit,horizontal);
     const length=Math.hypot(horizontal,(hi-lo)*unit),z=(hi+lo)/2*unit;
     const W=zx?length:w,H=zy?length:h;
     if(['book1','book2','ramp'].includes(s.kind)){
       const g=group(objects,x,y,z);
       if(zx)g.rotation.y=-angle;
       if(zy)g.rotation.x=angle;
       if(s.kind==='ramp'){
         const deck=k.wood(0xc28651);
         box(g,0,0,-1.15,W,H,2.3,deck,.12);
         for(const edge of [-1,1])box(g,edge*(w/2-.65),0,.14,1.3,H,.32,0xad6e42,.13);
         for(const cross of [-.26,.17]){
           const yy=cross*h,sill=z+yy*Math.tan(angle)-2.5;
           for(const side of [-1,1]){
             k.rod(objects,[x+side*w*.39,y+yy+4,0],[x+side*w*.39,y+yy,sill],1.45,deck);
           }
           box(objects,x,y+yy,sill,w-2,3.8,2.4,deck,.26);
         }
       }else{
         const atlas=s.kind==='book1',cover=atlas?0x2d6877:0x9c432f;
         const spine=atlas?0x214956:0x743c30;
         box(g,0,0,-2.36,W,H,.5,cover,.18);
         box(g,0,0,-1.32,W-.48,H-.68,1.87,0xecdcb7,.12);
         box(g,0,0,-.25,W,H,.5,cover,.17);
         box(g,-W/2+.37,0,-1.33,.75,H,2.62,spine,.31);
         for(const zz of [-.65,-1.02,-1.4,-1.76,-2.12]){
           box(g,.22,H/2-.32,zz,W-.9,.058,.035,0x937e61);
           box(g,W/2-.23,0,zz,.058,H-.7,.035,0xaf9b76);
         }
         const coverArt=tex(384,384,(c,w,h)=>{
           c.fillStyle=atlas?'#326d79':'#9e4735';c.fillRect(0,0,w,h);
           c.strokeStyle='#e3ba71';c.lineWidth=2;
           c.strokeRect(17,17,w-34,h-34);c.strokeRect(25,25,w-50,h-50);
           c.save();c.translate(w/2,h*.61);
           if(atlas){
             for(const r of [45,63,76]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
             for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
               c.save();c.rotate(a);c.beginPath();c.moveTo(0,-90);
               c.lineTo(13,-34);c.lineTo(0,-15);c.lineTo(-13,-34);c.closePath();c.stroke();c.restore();
             }
           }else{
             for(const [x,y,a,b] of [[-60,47,-21,-31],[2,50,45,-62],[-25,36,13,-70]]){
               c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-25,b+38,a,b);
               c.quadraticCurveTo(a+31,b+29,x,y);c.stroke();
             }
           }
           c.restore();
           c.fillStyle='#ffe2a3';c.textAlign='center';c.font='bold 36px Georgia';
           c.fillText(atlas?'ATLANTE':'ERBARIO',w/2,h*.27);
           c.font='18px Georgia';c.fillText(atlas?'CARTE E ROTTE':'FOGLIE E FIORI',w/2,h*.88);
         });
         const lid=new T.Mesh(new T.PlaneGeometry(W-.6,H-.6),new T.MeshStandardMaterial({map:coverArt,roughness:.91}));
         lid.position.z=.035;g.add(lid);
       }
     }
     const marks=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
     const uv=marks.geometry.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(uv.getX(i)-.5)*w)/roomWidth,(y+(uv.getY(i)-.5)*h)/roomDepth);
     if(zx)marks.rotation.y=-angle;
     if(zy)marks.rotation.x=angle;
     marks.position.set(x,y,z+.13);marks.renderOrder=1;marks.userData.noShadow=true;
     objects.add(marks);
   }
   objects.traverse(o=>{if(o.isMesh){o.castShadow=!o.userData.noShadow&&!o.material.transparent;o.receiveShadow=true}});
   return objects;
 }
 function furnish(k,shade,ao){
   const {T,root,box}=k;
   k.contactMap=ao;
   buildLayout=track=>layout(k,shade,track);
   const marks=new T.Mesh(new T.PlaneGeometry(roomWidth,roomDepth),new T.MeshBasicMaterial({map:floorMap,transparent:true,depthWrite:false}));
   marks.position.set(roomWidth/2,roomDepth/2,.51);marks.renderOrder=-1;root.add(marks);k.roomMarks=marks;
   const hallMarks=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:hallMap,transparent:true,depthWrite:false}));
   hallPlane=hallMarks;hallMarks.renderOrder=-1;root.add(hallMarks);
   k.hallMarks=hallMarks;
   box(k.bedroom,roomWidth/2,roomDepth+1,1.5,roomWidth,2,3,0xba8856,.5);
 }
 function create(k,scene,renderer){
   const {T,root}=k,cam=new T.OrthographicCamera(-1,1,1,-1,.1,1800);
   cam.up.set(0,0,1);
   const garage=new Map(),templates=new Map(),layouts=new Map();
   let activeLayout;
   const sightline=new T.Ray(),hit=new T.Vector3(),probe=new T.Vector3(),
     envelope=new T.Box3(),screen=new T.Vector3(),padding=new T.Vector3();
   function furniture(shown,track){
     const desired=new Map();
     for(const object of k.occluders){
       const {parent,bounds,meshes}=object;
       if(!parent.visible||(parent.parent===k.bedroom&&!k.bedroom.visible)||
         (parent.parent!==root&&parent.parent!==activeLayout&&parent.parent!==k.bedroom))continue;
       let opacity=1;
       for(const car of shown){
         if(track.surfaces&&car.position.z>15&&parent.userData.raisedFurniture)continue;
         probe.set(car.position.x,-car.position.y,car.position.z+2.4);
         screen.copy(probe).project(cam);
         if(Math.abs(screen.x)>1.12||Math.abs(screen.y)>1.12)continue;
         sightline.origin.copy(probe);
         const covers=margin=>sightline.intersectBox(
           envelope.copy(bounds).expandByVector(padding.set(margin,margin,0)),hit);
         if(covers(4)){opacity=.055;break}
         if(!covers(11))continue;
         let near=4,far=11;
         for(let i=0;i<5;i++){
           const middle=(near+far)/2;
           if(covers(middle))far=middle;
           else near=middle;
         }
         const t=(near-4)/7;
         opacity=Math.min(opacity,.055+.945*t*t*(3-2*t));
       }
       desired.set(parent,{object,opacity});
     }
     for(const [parent,{object,opacity:raw}] of desired){
       const {meshes}=object;
       let opacity=raw;
       // Fade the adjacent wall sections partway to keep the upper wall coherent.
       for(const neighbor of parent.userData.wallNeighbors||[]){
         opacity=Math.min(opacity,(1+(desired.get(neighbor)?.opacity??1))/2);
       }
       if(opacity===object.opacity)continue;
       object.opacity=opacity;
       for(const entry of meshes){
         const {mesh,opaque}=entry;
         if(opacity===1){mesh.material=opaque;continue}
         if(!entry.faded){
           entry.faded=opaque.clone();
           entry.faded.transparent=true;
           entry.faded.depthWrite=false;
           entry.faded.forceSinglePass=true;
         }
         entry.faded.opacity=opacity;
         mesh.material=entry.faded;
       }
     }
   }
   stage.addEventListener('webglcontextrestored',()=>{
     renderer.shadowMap.needsUpdate=true;
   });
   function grade(q,z,surfaces){
     for(const s of surfaces){
       if(!Array.isArray(s.z)||Math.abs(q.x-s.x)>s.w/2||Math.abs(q.y-s.y)>s.h/2)continue;
       const axis=s.axis==='y'?'y':'x',span=axis==='y'?s.h:s.w;
       const slope=(s.z[1]-s.z[0])/span;
       if(Math.abs(s.z[0]+slope*(q[axis]-s[axis]+span/2)-z)>1e-8)continue;
       return Math.atan(slope*(axis==='y'?Math.sin(q.a):Math.cos(q.a)));
     }
     return 0;
   }
   function car(q,id){
     const key=q.key+id;
     if(!garage.has(key)){
       const color=[0xffdf31,0x64e9ff,0xeb9dff,0xff836b,0x8fe37a,0xffa83b][id==='ghost'?0:id]??0xffdf31;
       const model=q.key+':'+color;
       if(!templates.has(model))templates.set(model,studioCar(T,q.key,unit,color));
       const body=templates.get(model).clone(),car=k.group(root);
       body.position.z=-body.geometry.boundingBox.min.z;
       if(id==='ghost'){
         body.traverse(mesh=>{
           if(!mesh.isMesh)return;
           mesh.material=mesh.material.clone();mesh.material.transparent=true;
           mesh.material.opacity*=.45;mesh.material.depthWrite=false;mesh.material.forceSinglePass=true;
           mesh.renderOrder=10+(mesh===body?0:1);
         });
       }else{
         const shadow=new T.Mesh(new T.PlaneGeometry(unit*1.36,unit*.68),new T.MeshBasicMaterial({map:k.contactMap,transparent:true,color:0x160c08,opacity:.93,depthWrite:false}));
         shadow.position.z=.14;car.add(shadow);
       }
       car.add(body);garage.set(key,car);
     }
     return garage.get(key);
   }
   return ({track,p,origin,scale,angle,tilt,w,h,dpr,cars,preview,route,target})=>{
     if(!layouts.has(track))layouts.set(track,buildLayout(track));
     const layout=layouts.get(track);
     if(layout!==activeLayout){
       if(activeLayout)activeLayout.visible=false;
       activeLayout=layout;layout.visible=true;
       k.setElevated(Boolean(track.surfaces));
       k.setPassage(Boolean(track.corridoio));
       k.roomMarks.visible=!track.corridoio;
       k.hallMarks.visible=Boolean(track.corridoio);
       if(track.corridoio){
         const [left,right,top,bottom]=houseBounds(track);
         k.hallMarks.scale.set(right-left,bottom-top,1);
         k.hallMarks.position.set((left+right)/2,(top+bottom)/2,.53);
       }
       renderer.shadowMap.needsUpdate=true;
     }
     const ratio=Math.min(dpr,Math.sqrt(1900000/(w*h)));
     if(stage.width!==Math.floor(w*ratio)||stage.height!==Math.floor(h*ratio)){
       renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
     }
     const r=unit/scale,x=X(p.x,track),y=Y(p.y,track),rise=Math.sqrt(1-tilt*tilt)*800;
     cam.left=-origin[0]*r;cam.right=(w-origin[0])*r;cam.top=origin[1]*r;cam.bottom=(origin[1]-h)*r;
     const focus=track.surfaces?surfaceHeight(p,track)*unit:0;
     cam.position.set(x+Math.sin(angle)*rise,-y-Math.cos(angle)*rise,focus+tilt*800);
     cam.lookAt(x,-y,focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();
     sightline.direction.set(Math.sin(angle)*rise,-Math.cos(angle)*rise,tilt*800).normalize();
     for(const m of garage.values())m.visible=false;
     const pose=(q,id)=>{
       const model=car(q,id),length=.68,dx=Math.cos(q.a)*length/2,dy=Math.sin(q.a)*length/2;
       const z=World.height(q,track.props,track.surfaces);
       const flight=track.surfaces&&q.z>z+.03;
       const height=(x,y)=>World.height({x,y},track.props,track.surfaces);
       const attitude=q.flight&&landingPose(q.flight);
       const pitch=attitude?.pitch??q.pitch??(track.surfaces
         ?flight?0:grade(q,z,track.surfaces)
         :z>0?Math.atan2(height(q.x+dx,q.y+dy)-height(q.x-dx,q.y-dy),length):0);
       model.visible=true;model.position.set(X(q.x,track),Y(q.y,track),surfaceHeight(q,track)*unit);
       model.rotation.set(0,-pitch,q.a+(q.visualYaw||0),'ZYX');
       // Swing the rear around the front axle. The shadow and collider stay on course.
       const body=model.children[model.children.length-1];
       const yaw=attitude?.yaw??0;
       body.rotation.set(attitude?.roll??0,0,yaw,'ZYX');
       body.scale.z=1-(attitude?.compression??0);
       body.position.set(.31*unit*(1-Math.cos(yaw)),-.31*unit*Math.sin(yaw),
         (attitude?.lift??0)*unit-body.geometry.boundingBox.min.z*body.scale.z);
       if(id!=='ghost')model.children[0].visible=!flight;
       return model;
     };
     const shown=cars.map(q=>pose(q,q.id));
     if(preview&&cars.length)shown.push(pose({...preview,key:cars[0].key},'ghost'));
     if(track.corridoio&&route){
       const sight=q=>({position:new T.Vector3(X(q.x,track),Y(q.y,track),surfaceHeight(q,track)*unit)});
       for(let i=0;i<=16;i++)shown.push(sight(route.at(i/16)));
       if(target)shown.push(sight(target));
     }
     furniture(shown,track);
     renderer.render(scene,cam);
   };
 }
 buildStudio(stage,{furnish,create}).then(fn=>{
   draw=fn;draw(latest);loading.remove();
 }).catch(e=>{loading.textContent='Impossibile caricare la cameretta 3D. Ricarica la pagina.';console.error(e)});
 function surfaceHeight(q,track){
   const z=track.surfaces&&q.z!=null?q.z:World.height(q,track.props,track.surfaces);
   if(track.corridoio)return z;
   const rug=Math.hypot((X(q.x,track)-98)/64,(Y(q.y,track)-142)/84.5)<1?.49/unit:0;
   return Math.max(z,rug);
 }
 return {tracks:[Volo,Perimetro,Bedroom,Incrocio,...Corridoio,...Fratello],markings,surfaceHeight,frameFloor:true,tilt:.79,
   angleForTrack:track=>track===Perimetro ? .07 : -.22,
   startFrameForTrack:track=>track===Volo?{width:310/unit,depth:304/unit,depthOffset:128/unit,offsetX:-18/unit,minScale:12,reserve:24}:null,
   startFrame:{width:300/unit,depth:225/unit,depthOffset:54/unit},
   draw(data){latest=data;if(draw)draw(data)}};
}
