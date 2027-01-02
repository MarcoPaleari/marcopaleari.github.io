'use strict';
// Stable world coordinates: X and Y on the floor, Z up. Mirror Y only at the scene root.
function makeRoom3D(canvas){
 const T=THREE;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,450);
 camera.up.set(0,0,1);
 const world=new T.Group();world.scale.y=-1;scene.add(world);
 const light=new T.DirectionalLight(0xffedcd,2.25);
 light.position.set(6,4,10);scene.add(light,light.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 light.castShadow=true;
 const resolution=matchMedia('(pointer:coarse)').matches?1024:2048;
 light.shadow.mapSize.set(resolution,resolution);
 Object.assign(light.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:80});
 light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00015;light.shadow.normalBias=.018;
 const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.34,color:0x321c11}));
 ground.receiveShadow=true;ground.renderOrder=-3;scene.add(ground);
 let lastShadow='';
 scene.add(new T.HemisphereLight(0xfffaff,0xe3c4b8,1.8)).children.at(-1).position.set(0,0,1);
 const rim=new T.DirectionalLight(0xbde2ff,1.1);rim.position.set(-5,-1,4);scene.add(rim);
 const materials=new Map(),geometries=new Map();
 function mat(color){
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.58}));
   return materials.get(color);
 }
 function shape(parent,geo,x,y,z,color){
   const mesh=new T.Mesh(geo,color.isMaterial?color:mat(color));
   mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 function cached(id,make){
   if(!geometries.has(id))geometries.set(id,make());
   return geometries.get(id);
 }
 function box(parent,x,y,z,w,d,h,color,r=0){
   const geo=cached([w,d,h,r].join('/'),()=>r?new RoundedBoxGeometry(w,d,h,1,r):new T.BoxGeometry(w,d,h));
   return shape(parent,geo,x,y,z,color);
 }
 function sphere(parent,x,y,z,w,d,h,color){
   const m=shape(parent,cached('ball',()=>new T.SphereGeometry(1,20,14)),x,y,z,color);
   m.scale.set(w,d,h);return m;
 }
 function cylinder(parent,x,y,z,top,bottom,height,color,n=24){
   const geo=cached(['cyl',top,bottom,height,n].join('/'),()=>new T.CylinderGeometry(top,bottom,height,n).rotateX(Math.PI/2));
   return shape(parent,geo,x,y,z,color);
 }
 const kit={box,sphere,mat,cylinder};
 const shade=document.createElement('canvas');shade.width=shade.height=96;
 const sh=shade.getContext('2d'),g=sh.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#fff');g.addColorStop(.58,'#ffffffaa');g.addColorStop(1,'#ffffff00');
 sh.fillStyle=g;sh.fillRect(0,0,96,96);
 const soft=new T.CanvasTexture(shade);
 function shadow(group,x,y,w,h,opacity=.52){
   const mesh=shape(group,cached('plane',()=>new T.PlaneGeometry()),x,y,.004,new T.MeshBasicMaterial({map:soft,color:0x301909,transparent:true,opacity,depthWrite:false}));
   mesh.scale.set(w,h,1);mesh.renderOrder=-2;return mesh;
 }
 const colors=[0xd55539,0x12687e,0xe4a32b,0x244882,0x539d84];
 function book(group,x,y,z,w,h,d,color){
   box(group,x,y,z+d*.49,w*.978,h*.95,d*.84,0xffe6bc,.012);
   for(const side of [.07,.93])box(group,x,y,z+side*d,w,h,.14*d,color,.012);
   box(group,x-w*.47,y,z+d/2,.065*w,h,d,color,.023);
   for(const j of [-.35,.35])box(group,x-w*.47,y+j*h,z+d/2,.07*w,.032*h,d+.004,0xf5c15e,.009);
   return z+d;
 }
 function cover(group,w,h,z,index){
   const designs=[
     ['ALPI','#204b78','#f7bd65','#8ac4c3','mountain'],
     ['ABISSI','#123e58','#f7d58a','#46b4ba','sea'],
     ['BOTANICA','#365d42','#f6d79a','#8dbd70','plant'],
     ['AUTOMI','#883d40','#ffce79','#e89969','robot'],
     ['METEORA','#343064','#ffbd68','#b39be3','space'],
     ['CORSA','#a33825','#ffe4a0','#ef9061','race'],
     ['ISOLE','#16716d','#ffdc91','#89d1a1','island']
   ];
   const [title,color,gold,accent,kind]=designs[((index%designs.length)+designs.length)%designs.length];
   const c=document.createElement('canvas');c.width=512;c.height=320;const a=c.getContext('2d');
   a.fillStyle=color;a.fillRect(0,0,512,320);
   const rect=(x,y,w,h,col)=>{a.fillStyle=col;a.fillRect(x,y,w,h)};
   const disc=(x,y,r,col)=>{a.fillStyle=col;a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill()};
   const poly=(pts,col)=>{a.fillStyle=col;a.beginPath();pts.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.closePath();a.fill()};
   rect(22,18,8,284,gold);
   a.save();a.beginPath();a.rect(42,57,446,201);a.clip();
   if(kind==='mountain'){
     disc(362,100,39,gold);
     poly([[40,247],[163,82],[277,246]],accent);
     poly([[123,136],[163,82],[202,139],[165,124],[150,144]],'#fff0d4');
     poly([[181,258],[299,114],[447,258]],'#527ba1');
     poly([[265,155],[299,114],[337,157],[302,145]],'#f7e5c4');
     poly([[42,232],[131,207],[222,248],[333,218],[490,244],[490,265],[42,265]],'#183e59');
   }else if(kind==='sea'){
     for(let i=0;i<5;i++){a.strokeStyle=accent;a.lineWidth=3;a.beginPath();a.moveTo(40,105+i*34);a.bezierCurveTo(170,70+i*34,310,140+i*34,500,96+i*34);a.stroke()}
     poly([[139,163],[220,119],[321,136],[378,161],[320,184],[220,194]],gold);
     poly([[151,163],[106,126],[109,199]],gold);disc(329,153,6,color);
   }else if(kind==='plant'){
     for(let i=0;i<7;i++){
       const x=99+i*49,y=228-(i%3)*15;
       a.strokeStyle=gold;a.lineWidth=4;a.beginPath();a.moveTo(x,y);a.lineTo(x+12,91+(i%3)*13);a.stroke();
       for(let j=0;j<3;j++)for(const s of [-1,1]){
         a.fillStyle=accent;a.beginPath();a.ellipse(x+s*12,120+j*29,19,7,s*-.55,0,7);a.fill();
       }
     }
   }else if(kind==='robot'){
     rect(191,102,138,99,gold);rect(206,116,108,46,color);
     disc(230,139,12,accent);disc(288,139,12,accent);
     rect(230,176,58,8,color);rect(251,77,8,25,gold);disc(255,73,9,accent);
     rect(209,207,96,44,accent);rect(170,209,29,39,gold);rect(316,209,29,39,gold);
   }else if(kind==='space'){
     for(let i=0;i<35;i++)disc(49+i*71%430,63+i*i*31%187,1+i%3,'#e5d6fa');
     disc(267,157,67,accent);a.strokeStyle=gold;a.lineWidth=9;a.beginPath();a.ellipse(267,157,113,24,-.3,0,7);a.stroke();
   }else if(kind==='race'){
     for(let i=0;i<9;i++)for(let j=0;j<2;j++)rect(62+i*45,72+j*18,23,18,(i+j)%2?gold:color);
     poly([[123,202],[153,164],[222,154],[247,130],[309,132],[345,165],[393,178],[400,205]],gold);
     disc(182,204,21,color);disc(345,204,21,color);disc(182,204,9,accent);disc(345,204,9,accent);
   }else{
     disc(353,103,34,gold);
     poly([[50,235],[139,152],[190,179],[255,120],[354,221],[480,241]],accent);
     for(let i=0;i<4;i++)rect(45,235+i*6,442,2,gold);
   }
   a.restore();
   rect(42,48,446,3,gold);rect(42,265,446,3,gold);
   a.fillStyle=gold;a.font='bold 34px Georgia';a.textAlign='center';a.fillText(title,264,42);
   a.fillStyle='#fff1d2';a.font='bold 17px Arial';a.fillText(kind==='race'?'GRAN PREMIO':'COLLANA  •  '+String(index+1).padStart(2,'0'),264,293);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;
   const top=shape(group,cached('plane',()=>new T.PlaneGeometry()),0,0,z+.003,new T.MeshStandardMaterial({map:tex}));
   top.scale.set(w*.91,h*.94,1);
 }
 function bridge(group,o){
   const {w,h,z}=o;
   for(let i=0;i<3;i++)book(group,0,0,i*z/3,.4*w,h,z/3,colors[i]);
   // Solid triangular plywood wedges. The road surface matches World.height exactly.
   for(const sign of [-1,1]){
     const a=sign*w*.5,b=sign*w*.2;
     const profile=new T.Shape();profile.moveTo(a,0);profile.lineTo(b,0);profile.lineTo(b,z);profile.closePath();
     const geo=new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false});geo.rotateX(Math.PI/2);
     shape(group,geo,0,h/2,0,0xce9053);
     const angle=Math.atan2(z,.3*w),length=Math.hypot(z,.3*w);
     for(const side of [-1,1]){
       const rail=box(group,sign*w*.35,side*h*.46,z*.5+.006,length,h*.055,.013,0xffedbc);
       rail.rotation.y=sign*angle;
     }
   }
   for(const side of [-1,1])box(group,0,side*h*.46,z+.006,w*.4,h*.055,.013,0xffedbc);
   for(let j=-1;j<=1;j++)box(group,j*w*.135,0,z+.004,w*.07,.038,.009,0xffedbc);
 }
 function furnish(o){
   const {w,h,type}=o,group=new T.Group();
   if(type==='table'||type==='chair'){
     const seat=type==='chair',height=seat?1.47:w>5?3.1:1.96;
     for(const leg of World.legs(o)){
       const x=leg.x-o.x,y=leg.y-o.y;
       box(group,x,y,height/2,leg.w,leg.h,height,0xbb7541,.027);
       box(group,x,y,.07,.18,.18,.14,0x435f68,.015);
       shadow(group,x,y,.57,.53,.76);
     }
     const upper=new T.Group();group.add(upper);group.userData.upper=upper;
     box(upper,0,0,height-.06,w*.9,h*.9,.2,0x9b5736,.03);
     box(upper,0,0,height+.09,w,h,.2,seat?0xce5544:0xf0b875,.085);
     if(seat){
       for(const side of [-1,1])box(upper,side*w*.42,-h*.42,height+.82,.18,.18,1.62,0xa73729,.03);
       for(const z of [.86,1.35])box(upper,0,-h*.42,height+z,w,.17,.37,0xe5624c,.055);
       box(upper,0,.08,height+.245,w*.87,h*.74,.16,0xe9a456,.07);
     }else{
       if(w>5){
         const x=w*.38,z=height+.2;
         cylinder(upper,x,0,z+.045,.4,.42,.09,0x246174);
         cylinder(upper,x,0,z+.66,.039,.039,1.3,0xe39c42);
         cylinder(upper,x,0,z+1.35,.24,.56,.58,0xffae3e);
         sphere(upper,x,0,z+1.1,.19,.19,.19,0xfff1bc);
       }
       book(upper,-w*.16,-h*.12,height+.2,Math.min(1.38,w*.49),Math.min(1,h*.38),.15,0x278779);
       box(upper,-w*.16,-h*.12,height+.355,Math.min(.78,w*.28),Math.min(.44,h*.16),.01,0xfff0cf);
       const pot=toy3D({type:'clay',w:.44,h:.44},kit);pot.position.set(w*.3,-h*.29,height+.19);upper.add(pot);
       for(let i=0;i<3;i++){
         const pencil=toy3D({type:'pencil',w:.84,h:.055},kit);
         pencil.position.set(w*.04+i*.07,h*.2+i*.102,height+.19);pencil.rotation.z=.09*i-.13;upper.add(pencil);
       }
     }
   }else if(type==='bridge')bridge(group,o);
   else if(type==='book'||type==='stack'){
     let top=0;
     for(let i=0;i<(type==='book'?1:4);i++){
       const b=new T.Group();b.rotation.z=i===3?0:(i%2?.025:-.03);group.add(b);
       const index=Math.abs(Math.round(o.x*20))+i*3;
       const palette=[0x204b78,0x12687e,0x365d42,0x883d40,0x343064,0xa33825,0x16716d];
       top=book(b,0,0,top,w,h,.207,palette[index%palette.length]);
       if(type==="book"||i===3)cover(b,w,h,top,index);
     }
   }else if(type==='game'){
     box(group,0,0,.16,w*.975,h*.975,.32,0xd95636,.035);
     box(group,0,0,.375,w,h,.145,0x184761,.035);
     cover(group,w,h,.45,5);
   }else if(type==='box'){
     box(group,0,0,.54,w,h,1.08,0xb8844b,.04);
     box(group,0,0,1.12,w+.012,h+.012,.14,0xd69f5e,.023);
     for(const i of [-1,1])box(group,0,i*h*.5,.6,w*.16,.012,1.19,0xe7be82);
     box(group,0,0,1.193,w*.16,h,.012,0xf7cc8c);
     box(group,-w*.24,0,1.198,w*.23,h*.28,.012,0xffedce);
   }else if(!['bed','shelf','wall','wardrobe'].includes(type))group.add(toy3D(o,kit));
   shadow(group,-.09,.12,w*1.54,h*1.54);
   group.position.set(o.x,o.y,0);
   return group;
 }
 function walls(parent,o){
   const {w,h,type}=o;
   if(type==='wardrobe'){
     box(parent,0,0,3.55,w,h,7.1,0xc28350,.085);
     for(const side of [-1,1]){
       box(parent,side*w*.246,h/2,3.66,w*.483,.12,6.51,0xffe6bf,.05);
       box(parent,side*w*.246,h/2+.065,4.35,w*.395,.02,4.4,0xe9c69c);
       sphere(parent,side*.33,h/2+.18,3,.12,.13,.12,0x1b5462);
     }
     box(parent,0,0,7.12,w+.21,h+.14,.22,0xe3ac6f,.055);
   }else if(type==='bed'){
     box(parent,0,0,.49,w,h,.98,0xb67142,.08);
     box(parent,0,0,1.08,w,h,.51,0xffedcc,.19);
     box(parent,0,0,1.39,w*.98,h*1.01,.24,0x325687,.11);
     for(const side of [-1,1])box(parent,side*(w/2-.08),0,1,.16,h,side<0?2.45:1.75,0x98562d,.065);
     box(parent,-w*.31,0,1.65,w*.24,h*.78,.43,0xfff1da,.21);
     box(parent,w*.164,0,1.548,w*.65,h*1.025,.29,0x21798a,.14);
     box(parent,-w*.13,0,1.687,.56,h*1.03,.15,0x96d5ce,.07);
     for(let i=0;i<6;i++)for(let j=-1;j<=1;j++){
       const x=w*(i*.088-.04),y=j*h*.309+(i%2?.15:-.15);
       for(const a of [0,Math.PI/3,-Math.PI/3])box(parent,x,y,1.701,.29,.048,.009,0xffde96).rotation.z=a;
     }
   }else if(type==='shelf'){
     for(const z of [.12,1.3,2.52])box(parent,0,0,z,w,h,.14,0xe8a968,.03);
     for(let j=0;j<=4;j++)box(parent,(w-.1)*(j/4-.5),0,1.3,.1,h,2.48,0xb17644,.025);
     for(let j=0;j<4;j++){
       const x=w*(j/4-.375);
       box(parent,x,.03,.64,w*.207,h*.94,.88,colors[(j+1)%5],.065);
       box(parent,x,h*.5, .76,.43,.045,.095,0x302a31,.02);
       for(let i=0;i<6;i++){
         const height=.59+((i*3+j)%5)*.11;
         box(parent,x+(i-2.5)*w*.03,0,1.37+height/2,w*.029,h*.75,height,colors[(i+j)%5],.02);
       }
     }
   }else{
     if(o.cutdown){box(parent,0,0,.12,w,h,.24,0xffdb9c);box(parent,0,0,-.32,w+.07,h+.07,.66,0x93542b);return}
     box(parent,0,0,3.7,w,h,7.4,0x83b3b3);
     box(parent,0,0,7.34,w+.1,h+.1,.18,0xffe6bc);
     box(parent,0,0,.2,w+.06,h+.06,.4,0xffe6bc);
     box(parent,0,0,1.42,w+.065,h+.065,.11,0xf8d5a5);
     if(w>h){
       for(const x of (w>45?[-w*.35,-3,w*.38]:[-w*.31,0])){
         box(parent,x,.12,4.9,5.9,.2,3.9,0xf8e4ba);
         box(parent,x,.24,4.9,5.6,.09,3.6,0xa4e5fc);
         box(parent,x,.3,4.9,.12,.08,3.65,0xfaf1d9);
         box(parent,x,.3,5.38,5.6,.08,.11,0xfaf1d9);
         box(parent,x,.37,2.96,6.3,.62,.13,0xffe5bc,.025);
         box(parent,x,.49,7,7.1,.1,.1,0x73432a);
         for(const side of [-1,1])for(let i=0;i<5;i++)
           cylinder(parent,x+side*(2.33+i*.235),.49,4.83,.156,.186,4.27,i%2?0xd0673d:0xf39755,10);
       }
     }else{
       box(parent,-.14,0,3.48,.21,4.55,6.96,0xffefcf);
       box(parent,-.28,0,3.36,.15,4.16,6.72,0xb57445);
       for(const z of [1.73,4.94])box(parent,-.378,0,z,.06,3.46,2.65,0xca8b57);
       sphere(parent,-.54,-1.62,3.25,.16,.13,.13,0xf5bd45);
     }
   }
 }
 const shells=new Map();
 function shell(name,id){
   if(name==='mustang'){
     const mesh=mustangCar(T,1);return mesh;
   }
   const tint=[0xffdf31,0x64e9ff,0xeb9dff,0xff836b,0x8fe37a,0xffa83b][id]??0xffdf31;
   const cacheKey=name+':'+id;
   if(shells.has(cacheKey))return shells.get(cacheKey);
   const raw=atob(CarShells[name]),count=raw.length/21;
   const pos=new Float32Array(count*9),colors=new Float32Array(count*9),color=new T.Color();
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),data=new DataView(bytes.buffer);
   for(let i=0;i<count;i++){
     const ptr=i*21,r=bytes[ptr+18],g=bytes[ptr+19],b=bytes[ptr+20];
     if(((name==='monoposto'&&r>110&&r>2*g)||(name==='t1'&&g>140&&r<50)))color.setHex(tint);
     else color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace);
     for(let j=0;j<9;j++)pos[i*9+j]=data.getInt16(ptr+j*2,true)*.001;
     for(let j=0;j<3;j++)color.toArray(colors,9*i+3*j);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   const material=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,vertexColors:true,roughness:.58});
   const mesh=new T.Mesh(geo,material);return mesh;
 }
 const garage=new Map(),rooms=new Map();
 function car(key,id){
   const name=key+id;
   if(garage.has(name))return garage.get(name);
   const root=new T.Group(),body=shell(key,id==='ghost'?0:id).clone();body.receiveShadow=true;
   root.add(body);world.add(root);
   if(id==='ghost'){
     body.traverse(mesh=>{if(!mesh.isMesh)return;mesh.material=mesh.material.clone();mesh.material.transparent=true;mesh.material.opacity*=.24;mesh.material.depthWrite=false;mesh.material.forceSinglePass=true;});
     body.material.depthWrite=false;body.material.forceSinglePass=true;
   }else shadow(root,-.025,.035,1.34,.73,.85);
   garage.set(name,root);return root;
 }
 function position(o,p,props){
   const height=(d)=>World.height({x:p.x+d*Math.cos(p.a),y:p.y+d*Math.sin(p.a)},props);
   const f=height(.31),b=height(-.31);
   o.position.set(p.x,p.y,Math.max(height(0),(f+b)/2)+.014);
   o.rotation.set(0,-Math.atan2(f-b,.62),p.a,'ZYX');
 }
 function draw({track,p,scale,origin,angle,tilt,w,h,dpr,cars,preview}){
   if(renderer.getContext().isContextLost())return;
   const ratio=Math.min(dpr,Math.sqrt(3000000/(w*h)));
   if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
     renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
   }
   const rise=Math.sqrt(1-tilt*tilt),sin=Math.sin(angle),cos=Math.cos(angle);
   camera.left=-origin[0]/scale;camera.right=(w-origin[0])/scale;
   camera.top=origin[1]/scale;camera.bottom=-(h-origin[1])/scale;
   camera.position.set(p.x+sin*rise*185,-p.y-cos*rise*185,tilt*185);
   camera.lookAt(p.x,-p.y,0);camera.updateProjectionMatrix();
   if(!rooms.has(track)){
     const root=new T.Group();world.add(root);rooms.set(track,root);
     for(const o of track.props){
       const obj=furnish(o);
       if(['bed','shelf','wall','wardrobe'].includes(o.type))walls(obj,o);
       if(obj.userData.upper)obj.userData.upper.traverse(m=>{if(m.material){
         m.material=m.material.clone();m.material.transparent=true;
       }});
       obj.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
       obj.userData.prop=o;root.add(obj);
     }
   }
   for(const [key,root] of rooms)root.visible=key===track;
   const centerX=Math.round(p.x/6)*6,centerY=Math.round(p.y/6)*6;
   const shadowKey=track.name+centerX+'/'+centerY;
   if(lastShadow!==shadowKey){
     light.target.position.set(centerX,-centerY,0);
     light.position.set(centerX+14,-centerY+11,24);
     renderer.shadowMap.needsUpdate=true;lastShadow=shadowKey;
   }
   for(const obj of rooms.get(track).children){
     const o=obj.userData.prop,dx=o.x-p.x,dy=o.y-p.y;
     const x=origin[0]+scale*(dx*cos-dy*sin),y=origin[1]+scale*tilt*(dx*sin+dy*cos);
     const pad=(o.w+o.h+3)*scale;
     obj.visible=(Math.abs(dx)<20&&Math.abs(dy)<20)||(x>-pad&&x<w+pad&&y>-pad&&y<h+pad);
     const upper=obj.userData.upper;
     if(!obj.visible||!upper)continue;
     const fade=cars.some(q=>{
       for(let z=0;z<=(o.type==='chair'?3.2:3.65);z+=.35){
         const d=z*rise/tilt;
         if(Math.abs(q.x+d*sin-o.x)<o.w/2+.38&&Math.abs(q.y+d*cos-o.y)<o.h/2+.38)return true;
       }
       return false;
     });
     upper.traverse(m=>{if(m.material){
       m.material.opacity=fade ? .22 : 1;m.material.depthWrite=!fade;
     }});
   }
   for(const root of garage.values())root.visible=false;
   for(const q of cars){
     const group=car(q.key,q.id);group.visible=true;
     position(group,q,track.props);
   }
   if(preview){
     const group=car(cars[0].key,'ghost');group.visible=true;position(group,preview,track.props);
   }
   renderer.render(scene,camera);
 }
 return {draw,renderer};
}

