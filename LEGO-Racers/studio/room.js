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
 for(const y of [177,270])box(root,381,y,104,15,7,208,trim,.65);
 const door=group(root,384,268);door.rotation.z=Math.PI/2;
 box(door,-42,0,101,84,4,202,trim,.7);
 for(const z of [49,147])for(const x of [-21,-63]){
   box(door,x,-2,z,32,1,80,0xe4ccab,.6);
   box(door,x,-2.7,z,27,1,74,trim,.5);
 }
 ball(door,-76,-5,97,3.8,4,3.8,0xb58133);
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
 if(k.race){k.race.furnish(k.sceneKit??k,shade,ao);return}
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
   if(name==='mustang')return mustangCar(T,s,tint);
   if(name==='porsche964')return porsche964Car(T,s,tint);
   // The GTO export spans 1.298 race units. Normalize to the same
   // one-length footprint as the Porsche before converting to centimetres.
   if(name==='ferrari288gto')s/=1.298;
   const raw=atob(CarShells[name]),data=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
   const count=raw.length/21,pos=new Float32Array(count*9),colors=new Float32Array(count*9),color=new T.Color();
   for(let i=0;i<count;i++){
     const p=i*21;
     color.setRGB(data.getUint8(p+18)/255,data.getUint8(p+19)/255,data.getUint8(p+20)/255,T.SRGBColorSpace);
     if(tint&&(name==='monoposto'?color.r>.16&&color.g<.08&&color.b<.08:color.g>.25&&color.r<.05))color.setHex(tint===true?0x9a37cd:tint);
     for(let j=0;j<9;j++){
       // Match the 0.47-wide collision footprint after normalizing length.
       const width=name==='ferrari288gto'&&j%3===1?.47/(.690/1.298):1;
       pos[i*9+j]=data.getInt16(p+2*j,true)*.001*s*width;
     }
     for(let j=0;j<3;j++)color.toArray(colors,9*i+3*j);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeBoundingBox();
   const body=new T.Mesh(geo,new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,vertexColors:true,roughness:.43}));
   if(name==='ferrari288gto'){
     // Louvres on the rear deck, following the flat surface of the export.
     const material=new T.MeshStandardMaterial({color:0x302529,roughness:.57});
     const vent=new T.BoxGeometry(.006*s,.25*s*.47/(.690/1.298),.003*s);
     for(let i=0;i<6;i++){
       const slat=new T.Mesh(vent,material);
       slat.position.set((-.515+i*.013)*s,0,.261*s);body.add(slat);
     }
   }
   return body;
}
