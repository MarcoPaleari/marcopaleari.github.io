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
 function cover(group,w,h,z,title,color){
   const c=document.createElement('canvas');c.width=512;c.height=320;const a=c.getContext('2d');
   a.fillStyle=color;a.fillRect(0,0,512,320);
   a.strokeStyle='#ffda8b';a.lineWidth=4;a.strokeRect(16,16,480,288);
   for(let j=1;j<=52;j++){a.fillStyle='#ffebae';a.beginPath();a.arc(30+j*71%452,34+j*j*37%252,1+j%3,0,7);a.fill()}
   a.fillStyle='#ffa549';a.beginPath();a.arc(262,149,91,0,7);a.fill();
   a.strokeStyle='#ffe594';a.lineWidth=11;a.beginPath();a.ellipse(262,149,159,36,-.32,0,7);a.stroke();
   a.fillStyle='#be3928';a.fillRect(53,194,406,70);a.fillStyle='#fff4ce';a.font='italic 900 48px Arial';a.textAlign='center';a.fillText(title,256,247);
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
     const seat=type==='chair',height=seat?1.14:1.75;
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
       book(upper,-w*.16,-h*.12,height+.2,w*.49,h*.38,.15,0x278779);
       box(upper,-w*.16,-h*.12,height+.355,w*.28,h*.16,.01,0xfff0cf);
       const pot=toy3D({type:'clay',w:.58,h:.58},kit);pot.position.set(w*.3,-h*.29,height+.19);upper.add(pot);
       for(let i=0;i<3;i++){
         const pencil=toy3D({type:'pencil',w:w*.58,h:.095},kit);
         pencil.position.set(w*.04+i*.07,h*.2+i*.14,height+.19);pencil.rotation.z=.09*i-.13;upper.add(pencil);
       }
     }
   }else if(type==='bridge')bridge(group,o);
   else if(type==='book'||type==='stack'){
     let top=0;
     for(let i=0;i<(type==='book'?1:4);i++){
       const b=new T.Group();b.rotation.z=i===3?0:(i%2?.025:-.03);group.add(b);
       top=book(b,0,0,top,w,h,.207,colors[i]);
     }
     cover(group,w,h,top,'COSMO','#204b78');
   }else if(type==='game'){
     box(group,0,0,.16,w*.975,h*.975,.32,0xd95636,.035);
     box(group,0,0,.375,w,h,.145,0x184761,.035);
     cover(group,w,h,.45,'ORBITA','#1a446b');
   }else if(type==='box'){
     box(group,0,0,.54,w,h,1.08,0xb8844b,.04);
     box(group,0,0,1.12,w+.012,h+.012,.14,0xd69f5e,.023);
     for(const i of [-1,1])box(group,0,i*h*.5,.6,w*.16,.012,1.19,0xe7be82);
     box(group,0,0,1.193,w*.16,h,.012,0xf7cc8c);
     box(group,-w*.24,0,1.198,w*.23,h*.28,.012,0xffedce);
   }else group.add(toy3D(o,kit));
   shadow(group,-.09,.12,w*1.54,h*1.54);
   group.position.set(o.x,o.y,0);
   return group;
 }
 function walls(parent,o){
   const {w,h,type}=o;
   if(type==='bed'){
     box(parent,0,0,.49,w,h,.98,0xb67142,.08);
     box(parent,0,0,1.08,w,h,.51,0xffedcc,.19);
     box(parent,0,0,1.39,w*.98,h*1.01,.24,0x325687,.11);
     for(const side of [-1,1])box(parent,side*(w/2-.08),0,1,.16,h,side<0?2.45:1.75,0x98562d,.065);
     box(parent,-w*.31,0,1.65,w*.24,h*.78,.43,0xfff1da,.21);
     for(let i=0;i<5;i++)box(parent,(i-1)*.86,0,1.511,.09,h,.012,0x92bbc4);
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
     if(o.cutdown){box(parent,0,0,.12,w,h,.24,0xffdb9c);return}
     box(parent,0,0,2.4,w,h,4.8,0x78a9ad);
     box(parent,0,0,.2,w+.06,h+.06,.4,0xffe6bc);
     box(parent,0,0,1.42,w+.065,h+.065,.11,0xf8d5a5);
     if(w>h){
       for(let i=-1;i<=1;i++){
         const x=i*w*.29;
         box(parent,x,.12,3,4.35,.2,2.7,0xf8e4ba);
         box(parent,x,.24,3,4,.09,2.38,0x94dafa);
         box(parent,x,.3,3,.11,.08,2.45,0xfaf1d9);
         box(parent,x,.3,3,4,.08,.08,0xfaf1d9);
         box(parent,x,.37,1.66,4.65,.62,.13,0xffe5bc,.025);
       }
     }
   }
 }
 const shells=new Map();
 function shell(name,tint){
   const id=name+(tint?'2':'');
   if(shells.has(id))return shells.get(id);
   const raw=atob(CarShells[name]),count=raw.length/21;
   const pos=new Float32Array(count*9),colors=new Float32Array(count*9),color=new T.Color();
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),data=new DataView(bytes.buffer);
   for(let i=0;i<count;i++){
     const ptr=i*21,r=bytes[ptr+18],g=bytes[ptr+19],b=bytes[ptr+20];
     if(tint&&((name==='monoposto'&&r>110&&r>2*g)||(name==='t1'&&g>140&&r<50)))color.setHex(0x9733ce);
     else color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace);
     for(let j=0;j<9;j++)pos[i*9+j]=data.getInt16(ptr+j*2,true)*.001;
     for(let j=0;j<3;j++)color.toArray(colors,9*i+3*j);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   const material=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,vertexColors:true,roughness:.58});
   const mesh=new T.Mesh(geo,material);shells.set(id,mesh);return mesh;
 }
 const garage=new Map(),rooms=new Map();
 function car(key,id){
   const name=key+id;
   if(garage.has(name))return garage.get(name);
   const root=new T.Group(),body=shell(key,id===2).clone();body.receiveShadow=true;
   root.add(body);world.add(root);
   if(id===3){
     body.material=body.material.clone();body.material.transparent=true;body.material.opacity=.24;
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
       if(['bed','shelf','wall'].includes(o.type))walls(obj,o);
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
       for(let z=0;z<=(o.type==='chair'?2.9:2.4);z+=.35){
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
     const group=car(cars[0].key,3);group.visible=true;position(group,preview,track.props);
   }
   renderer.render(scene,camera);
 }
 return {draw,renderer};
}
