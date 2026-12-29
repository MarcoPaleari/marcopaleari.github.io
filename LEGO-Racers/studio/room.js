function buildRoom(k){
 const {T,root,box,ball,rod,group,wood,mat,tex,floor,art}=k;
 const trim=0xfff0d9,sage=0x9ca78a,ivory=0xefdcc3;
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(3.2,2);
 const boards=new T.MeshStandardMaterial({map:floor,bumpMap:floor,bumpScale:.18,roughness:.48});
 box(root,250,176,-1.5,500,352,3,boards);
 function wall(x,y,w,d,h=235){
   box(root,x,y,43,w,d,86,sage);
   box(root,x,y,(h+86)/2,w,d,h-86,ivory);
   box(root,x,y,5,w+3,d+3,10,trim,.38);
   box(root,x,y,10,w+3.4,d+3.4,1.3,trim,.42);
 }
 wall(-5,171,10,342);wall(76,-5,152,10);wall(348,-5,64,10);
 wall(234,-5,164,10,87);box(root,234,-5,220,164,10,30,ivory);
 wall(385,89,10,178);wall(385,306,10,74);wall(496,176,8,352);
 const passage=group(root);passage.visible=false;k.passage=passage;
 for(const y of [177,270])box(root,381,y,104,15,7,208,trim,.65);
 const door=group(root,384,268);door.rotation.z=k.race?Math.PI/2:-2.98;
 box(door,-42,0,101,84,4,202,trim,.7);
 for(const z of [49,147])for(const x of [-21,-63]){
   box(door,x,-2,z,32,1,80,0xe4ccab,.6);
   box(door,x,-2.7,z,27,1,74,trim,.5);
 }
 ball(door,-76,-5,97,3.8,4,3.8,0xb58133);
 k.setPassage=enabled=>{
   passage.visible=enabled;
   door.rotation.z=enabled?0:Math.PI/2;
 };
 // The passage is only shown on the two corridor tracks.
 {
   const floorMap=floor.clone();
   floorMap.repeat.set(3.2*750/500,2*175/352);floorMap.needsUpdate=true;
   const parquet=new T.MeshStandardMaterial({color:0xd9cbb9,map:floorMap,bumpMap:floorMap,bumpScale:.18,roughness:.48});
   box(passage,875,452.5,-1.5,750,175,3,parquet);
   const linkMap=floor.clone();
   linkMap.repeat.set(3.2*120/500,2*188/352);linkMap.needsUpdate=true;
   const linkWood=new T.MeshStandardMaterial({color:0xd9cbb9,map:linkMap,bumpMap:linkMap,bumpScale:.18,roughness:.48});
   box(passage,440,446,-1.5,120,188,3,linkWood);
   function hallWall(parent,x,y,w,d,height=235){
     box(parent,x,y,43,w,d,86,sage);
     box(parent,x,y,(height+86)/2,w,d,height-86,ivory);
     box(parent,x,y,5,w+2,d+2,10,trim,.38);
     box(parent,x,y,10,w+2.5,d+2.5,1.3,trim,.42);
     box(parent,x,y,height-.8,w+2,d+2,1.6,trim,.38);
   }
   hallWall(passage,496,358.5,8,13);
   hallWall(passage,875,365,750,8);
   // The near wall is cut at skirting height to keep the race visible.
   box(passage,815,540,5,870,6,10,sage,.5);
   box(passage,815,540,10.5,870,7,1.5,trim,.45);
   const west=group(passage);
   hallWall(west,380,446,7,188);
   function panel(parent,x,y,rotation,width){
     const p=group(parent,x,y);p.rotation.z=rotation;
     box(p,0,0,104,width+9,4,208,trim,.6);
     box(p,0,-2.5,101,width,2,200,wood(0xa96938),.6);
     for(const z of [49,148]){
       box(p,0,-3.7,z,width-12,1.1,83,wood(0xb87e4c),.45);
       box(p,0,-4.3,z,width-17,.7,77,wood(0xc58b57),.4);
     }
     ball(p,width*.36,-6,98,2.7,3.8,2.7,0xb58133);
   }
   panel(west,384.3,437,Math.PI/2,76);
   k.occluder(west);
   // Framed landscapes, in the same warm palette as the apartment.
   function landscape(x,y,z,index,w,h){
     const p=group(passage,x,y,z);p.rotation.x=-Math.PI/2;
     box(p,0,0,0,w+5,h+5,2,wood(0x87532e),.7);
     box(p,0,0,1.1,w+2,h+2,.5,0xc49b54,.25);
     const map=tex(384,288,(c,W,H)=>{
       const sky=c.createLinearGradient(0,0,0,H);
       sky.addColorStop(0,['#97b9bb','#c1ab90','#97b1ad'][index%3]);
       sky.addColorStop(.58,'#ecd3a1');sky.addColorStop(1,'#a8794e');
       c.fillStyle=sky;c.fillRect(0,0,W,H);
       c.fillStyle='#ffe0a2';c.beginPath();c.arc(W*.72,H*.24,19,0,7);c.fill();
       for(let layer=0;layer<4;layer++){
         c.fillStyle=['#a3a99a','#849889','#71816b','#69704f'][layer];
         c.beginPath();c.moveTo(0,H);
         for(let j=0;j<=32;j++){
           const yy=H*(.4+layer*.13)+Math.sin(j*.36+index*2+layer)*H*.085+Math.sin(j*.87+layer)*H*.024;
           c.lineTo(j*W/32,yy);
         }
         c.lineTo(W,H);c.closePath();c.fill();
       }
       for(let j=0;j<800;j++){
         const xx=(j*173+index*29)%W,yy=(j*97)%H;
         c.fillStyle=j%2?'#fff1c21c':'#57452b17';
         c.fillRect(xx,yy,3+j%7,1);
       }
     });
     const art=new T.Mesh(new T.PlaneGeometry(w-2,h-2),new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide}));
     art.position.z=1.42;p.add(art);
     for(const s of [-1,1]){
       box(p,s*(w/2+1.5),0,1.6,1.2,h+4,.8,0xbd9045,.2);
       box(p,0,s*(h/2+1.5),1.6,w+4,1.2,.8,0xbd9045,.2);
     }
   }
   landscape(662,369.3,145,0,48,38);
   landscape(852,369.3,149,1,63,43);
   landscape(1000,369.3,147,2,39,48);
   // Entrance door and a shallow console fixed against the far wall.
   panel(passage,1194,369.7,Math.PI,70);
   const console=group(passage,1090,374);
   box(console,0,0,78,61,17,3.5,wood(0x91582e),.8);
   box(console,0,0,81,65,19,2.1,wood(0xb47c46),.75);
   box(console,0,-1,74,56,14,6,wood(0x9e6637),.6);
   for(const x of [-18,18]){
     box(console,x,-8,64,3,7,18,0x956039,.5);
     ball(console,x,6.6,74,1.6,1.7,1.6,0xc69b48);
   }
   ball(console,15,0,88,5.1,4.7,6.2,0x377b77);
   box(console,15,0,93,4.5,4.5,2,0x4d8c83,.6);
   for(let j=0;j<7;j++){
     const dx=Math.cos(j*2.4)*7,dy=Math.sin(j*2.4)*5,z=100+j%3*3;
     rod(console,[15,0,93],[15+dx,dy,z],.33,0x587044);
     ball(console,15+dx,dy,z,2.5,2.3,2.4,j%2?0xf0c491:0xe9a98b);
   }
   k.occluder(console);
   const occlusion=tex(128,128,c=>{
     const g=c.createRadialGradient(64,64,5,64,64,64);
     g.addColorStop(0,'#fff');g.addColorStop(.55,'#ffffffaa');g.addColorStop(1,'#ffffff00');
     c.fillStyle=g;c.fillRect(0,0,128,128);
   });
   function contact(x,y,w,d,opacity){
     const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
       map:occlusion,color:0x43250f,transparent:true,opacity,depthWrite:false
     }));
     m.position.set(x,y,.12);m.renderOrder=-2;passage.add(m);
   }
   contact(875,370,750,28,.65);contact(815,535,870,24,.55);
   contact(387,445,25,188,.64);contact(1090,378,78,32,.65);
   // Brass wall lights with opal shades.
   for(const x of [560,755,930,1140]){
     box(passage,x,370.3,172,7,2.1,14,0xa37a39,.65);
     rod(passage,[x,370,169],[x,379,173],.75,0xb38b43);
     ball(passage,x,379,178,4.2,4.2,5.6,new T.MeshStandardMaterial({
       color:0xffe6b1,emissive:0xffad59,emissiveIntensity:.42
     }));
     box(passage,x,379,173,6.2,6.2,1.3,0xb28b42,.6);
   }
   const runner=tex(1024,256,(c,W,H)=>{
     c.fillStyle='#794734';c.fillRect(0,0,W,H);
     for(const [inset,col] of [[3,'#c4a26b'],[7,'#3b5f62'],[15,'#d5a774'],[20,'#9b4e38'],[27,'#c49b67'],[31,'#633d36']]){
       c.strokeStyle=col;c.lineWidth=inset===15?6:3;c.strokeRect(inset,inset,W-2*inset,H-2*inset);
     }
     for(let x=45;x<W-40;x+=35)for(const y of [19,H-19]){
       c.fillStyle='#e2bc82';c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-3,-3,6,6);c.restore();
     }
     for(let x=75;x<W-50;x+=85){
       c.save();c.translate(x,H/2);
       for(const [r,col] of [[29,'#c99a63'],[24,'#315a5c'],[15,'#a45b42'],[6,'#e1b977']]){
         c.fillStyle=col;c.beginPath();c.moveTo(-r*.76,0);c.lineTo(0,-r*1.35);c.lineTo(r*.76,0);c.lineTo(0,r*1.35);c.closePath();c.fill();
       }
       for(const sign of [-1,1])for(const y of [-54,54]){
         c.fillStyle='#c39865';c.beginPath();c.ellipse(sign*22,y,6,3,sign*.6,0,7);c.fill();
       }
       c.restore();
     }
     for(let j=0;j<22000;j++){
       c.fillStyle=j%2?'#f8e4b319':'#281b171d';c.fillRect(j*97%W,j*53%H,2,1);
     }
   });
   const rug=new T.Mesh(new T.PlaneGeometry(466,80),new T.MeshStandardMaterial({map:runner,roughness:1,bumpMap:runner,bumpScale:.07}));
   rug.position.set(826,454,.21);passage.add(rug);
   for(const x of [593,1059])for(let y=417;y<=491;y+=3){
     box(passage,x+(x<800?-1.5:1.5),y,.16,3,1,.22,0xc2a177);
   }
 }
 function print(parent,index,x,y,z,w,h,rot=0,tilt=0){
   const map=art.clone();map.repeat.set((index===4?2:1)/3-.008,.49);
   map.offset.set((index%3)/3+.004,index<3?.505:.005);map.needsUpdate=true;
   const obj=group(parent,x,y,z);obj.rotation.z=rot;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
   m.rotation.x=Math.PI/2;m.rotation.z=tilt;obj.add(m);m.userData.noShadow=true;
   if(index!==4)for(const i of [-1,1])for(const j of [-1,1]){
     const a=i*(w/2-2),b=j*(h/2-1);
     box(obj,a*Math.cos(tilt)-b*Math.sin(tilt),.17,b*Math.cos(tilt)+a*Math.sin(tilt),4.8,.12,1.6,0xd7b781,.07).rotation.y=i*j*.38;
   }
 }
 print(root,4,234,-3,146,165,120);
 // Shadow-only foliage beyond the glazing. Keep the centre of the window clear.
 const leaves=tex(512,512,c=>{
   let seed=341;
   const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
   for(let i=0;i<165;i++){
     const x=rnd()*512,y=rnd()*512;
     if(x>102&&x<405&&y>95&&rnd()<.85)continue;
     for(let j=0;j<7;j++){
       c.beginPath();c.ellipse(x+rnd()*40,y+rnd()*36,4+rnd()*10,2+rnd()*4,rnd()*Math.PI,0,Math.PI*2);c.fill();
     }
   }
 });
 const foliage=new T.Mesh(new T.PlaneGeometry(173,130),new T.MeshBasicMaterial({map:leaves,alphaTest:.5,colorWrite:false,depthWrite:false,side:T.DoubleSide}));
 foliage.rotation.x=Math.PI/2;foliage.position.set(238,-12,155);root.add(foliage);
 // The ceiling stops direct sunlight spilling over the top of the cutaway.
 const ceiling=new T.Mesh(new T.PlaneGeometry(390,130),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}));
 ceiling.position.set(190,-2,299);ceiling.rotation.x=Math.PI/2;root.add(ceiling);
 for(const x of [152,234,316])box(root,x,0,145,5,11,120,trim,.4);
 for(const z of [87,145,205])box(root,234,0,z,169,10,5,trim,.5);
 for(const x of [193,275])box(root,x,0,145,1.7,5,119,trim);
 for(const z of [115,175])box(root,234,0,z,165,5,1.7,trim);
 box(root,234,4,85,174,21,3.5,trim,.42);
 const linen=new T.MeshStandardMaterial({color:0xfff8ec,side:T.DoubleSide,transparent:true,opacity:.75,roughness:1});
 for(const side of [-1,1]){
   const g=new T.PlaneGeometry(33,215,64,18),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=p.getY(i)+108;
     p.setXYZ(i,234+side*79+x*(1.07-z*.001),5+3*Math.cos(.98*x+z*.007)+Math.sin(z*.04),z+.53*Math.cos(x));
   }
   g.computeVertexNormals();root.add(new T.Mesh(g,linen));
 }
 print(root,0,.52,162,132,62,86,-Math.PI/2);
 print(root,1,.48,99,148,34,41,-Math.PI/2,.095);
 print(root,2,.48,107,104,32,31,-Math.PI/2,-.12);
 print(root,3,.48,67,113,36,26,-Math.PI/2,.06);
 print(root,1,379.7,117,145,35,43,Math.PI/2,-.1);
 const plane=group(root,59,48,150);plane.rotation.z=.52;plane.rotation.x=.15;
 ball(plane,0,0,0,17,3.3,3.3,0xb33e23);
 for(const z of [-2,6]){
   box(plane,4,0,z,8,42,1.25,0xfab832,.6);
   for(const y of [-15,15])rod(plane,[4,y,-2],[4,y,6],.38,0x563325);
 }
 ball(plane,-13,0,2,3.6,.6,5,0xf0af32);
 ball(plane,-13,0,0,4,8,.6,0xe9a735);
 ball(plane,17,0,0,.5,1,8,0x4e2c17);ball(plane,17.4,0,0,1.4,1.4,1.4,0xffbd36);
 for(const x of [-8,7])rod(plane,[x,0,2],[x,0,110],.065,0xb7a385);
 const flag=tex(512,210,(c,w,h)=>{
   c.fillStyle='#9e3422';c.beginPath();c.moveTo(0,0);c.lineTo(w,h/2);c.lineTo(0,h);c.fill();
   c.fillStyle='#fce3a7';c.beginPath();c.arc(98,105,66,0,7);c.fill();
   c.strokeStyle='#a33022';c.lineWidth=5;c.setLineDash([6,3]);
   for(const x of [22,174]){c.beginPath();c.arc(x,106,52,x<90?-1:2.14,x<90?1:4.14);c.stroke()}
 });
 const pennant=new T.Mesh(new T.PlaneGeometry(71,32),new T.MeshStandardMaterial({map:flag,alphaTest:.5,side:T.DoubleSide}));
 pennant.position.set(105,1,151);pennant.rotation.x=Math.PI/2;root.add(pennant);
 const ao=tex(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64);
   g.addColorStop(0,'#fff');g.addColorStop(.42,'#ffffffc0');g.addColorStop(.76,'#ffffff40');g.addColorStop(1,'#ffffff00');
   c.fillStyle=g;c.fillRect(0,0,128,128);
 });
 function shade(x,y,z,w,h,opacity,a=0,parent=root){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:ao,color:0x240e06,transparent:true,opacity,depthWrite:false}));
   m.position.set(x,y,z);m.rotation.z=a;parent.add(m);
   return m;
 }
 for(const args of [[49,108,.56,169,306,.75],[53,190,.57,107,49,.55],[131,24,.13,90,90,.74],
   [232,29,.11,229,118,.57],[361,92,.14,75,208,.72],
   [232,34,76.12,146,64,.18],[128,23,59.32,54,49,.24],[53,77,51,39,22,.45]])shade(...args);
 const chairShadow=group(root);
 shade(229,96,.12,80,74,.38,0,chairShadow);
 for(const x of [-18.3,18.3])for(const y of [-15.6,15.6]){
   shade(232+x*.971+y*.238,94+y*.971-x*.238,.09,12,10,.8,0,chairShadow);
 }
 if(k.race)k.variant(chairShadow,(o,elevated)=>{o.position.set(elevated?-4:0,elevated?-6:0,0)});
 if(k.race){k.race.furnish(k,shade,ao);return}
 shade(111,250,.1,49,32,.65);
 const ramp=group(root,111,250);ramp.rotation.z=-.22;
 const cover=.23,pages=2,bookHeight=pages+2*cover,edge=14;
 let upper;
 for(const i of [0,1]){
   const b=group(ramp,0,0,i*bookHeight);b.rotation.z=i*.22;
   box(b,0,0,bookHeight/2,27,19,pages,0xfbeac8,.15);
   for(const z of [cover/2,bookHeight-cover/2])box(b,0,0,z,edge*2,20,cover,i?0x296675:0xb96340,.08);
   upper=b;
 }
 // Fold a single sheet at the top notebook's edge, in its local frame.
 const profile=new T.Shape(),end=35.5,thickness=.47;
 profile.moveTo(edge-5.5,bookHeight);
 profile.lineTo(edge,bookHeight);
 profile.lineTo(end,-bookHeight);
 profile.lineTo(end,-bookHeight+.08);
 profile.lineTo(end-1.6,-bookHeight+1.6*2*bookHeight/(end-edge)+thickness);
 profile.lineTo(edge,bookHeight+thickness);
 profile.lineTo(edge-5.5,bookHeight+thickness);
 profile.closePath();
 const sheet=new T.ExtrudeGeometry(profile,{depth:17,bevelEnabled:false});
 sheet.rotateX(Math.PI/2);sheet.translate(0,8.5,0);
 upper.add(new T.Mesh(sheet,mat(0xbf884b)));
 for(const [x,y,c] of [[121,272,0x1265b8],[118,276,0xffb915],[126,274,0xd93319]]){
   box(root,x,y,.55,3.2,1.6,1,c,.08);
   for(let a=0;a<4;a++)for(const b of [-.4,.4])rod(root,[x+a*.8-1.2,y+b,1],[x+a*.8-1.2,y+b,1.24],.25,c);
 }
 for(const [name,x,y,a,s] of [['monoposto',212,240,-.42,25],['t1',282,187,.36,28]]){
   const body=studioCar(T,name,s);
   body.position.set(x,y,-body.geometry.boundingBox.min.z);body.rotation.z=a;root.add(body);
   shade(x,y,.06,s*1.42,s*.8,.79,a);shade(x,y,.08,s*1.07,s*.55,.84,a);
 }
}
function studioCar(T,name,s,tint=false){
   const raw=atob(CarShells[name]),data=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
   const count=raw.length/21,pos=new Float32Array(count*9),colors=new Float32Array(count*9),color=new T.Color();
   for(let i=0;i<count;i++){
     const p=i*21;
     color.setRGB(data.getUint8(p+18)/255,data.getUint8(p+19)/255,data.getUint8(p+20)/255,T.SRGBColorSpace);
     if(tint&&(name==='monoposto'?color.r>.16&&color.g<.08&&color.b<.08:color.g>.25&&color.r<.05))color.setHex(tint===true?0x9a37cd:tint);
     for(let j=0;j<9;j++)pos[i*9+j]=data.getInt16(p+2*j,true)*.001*s;
     for(let j=0;j<3;j++)color.toArray(colors,9*i+3*j);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeBoundingBox();
   const body=new T.Mesh(geo,new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,vertexColors:true,roughness:.43}));
   return body;
}
