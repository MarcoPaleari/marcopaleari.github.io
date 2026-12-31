'use strict';
async function buildStudio(canvas,race){
 const T=THREE,notice=document.querySelector('output');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,3,2000);
 scene.background=new T.Color(0x43332a);camera.up.set(0,0,1);
 function place(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
 function group(p,...xyz){return place(p,new T.Group(),...xyz)}
 const root=group(scene);root.scale.y=-1;
 const materials=new Map(),geos=new Map();
 function mat(c){
   if(c.isMaterial)return c;
   if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));
   return materials.get(c);
 }
 function tex(w,h,fn){
   const el=document.createElement('canvas');el.width=w;el.height=h;fn(el.getContext('2d'),w,h);
   const map=new T.CanvasTexture(el);map.flipY=false;map.colorSpace=T.SRGBColorSpace;return map;
 }
 const grain=tex(512,256,(c,w,h)=>{
   c.fillStyle='#ffefd7';c.fillRect(0,0,w,h);
   for(let j=0;j<1100;j++){
     c.beginPath();const y=Math.random()*h,a=Math.random()*6;
     for(let i=0;i<=w;i+=8)c.lineTo(i,y+Math.sin(i*.022+a)*1.3+Math.sin(i*.008)*3);
     c.strokeStyle='rgba(100,48,20,'+Math.random()*.14+')';c.lineWidth=.2+Math.random();c.stroke();
   }
 });
 function wood(c){
   const key='wood'+c;
   if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,map:grain,roughness:.46,bumpMap:grain,bumpScale:.035}));
   return materials.get(key);
 }
 function mesh(p,key,fn,c,...xyz){
   if(!geos.has(key))geos.set(key,fn());
   return place(p,new T.Mesh(geos.get(key),mat(c)),...xyz);
 }
 function box(p,x,y,z,w,d,h,c,r=0){
   return mesh(p,[w,d,h,r].join('/'),()=>r?new RoundedBoxGeometry(w,d,h,1,r):new T.BoxGeometry(w,d,h),c,x,y,z)
 }
 function ball(p,x,y,z,w,d,h,c){
   const m=mesh(p,'sphere',()=>new T.SphereGeometry(1,20,12),c,x,y,z);m.scale.set(w,d,h);return m;
 }
 function rod(p,a,b,r,c,top=r){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   const m=mesh(p,'rod'+top/r,()=>new T.CylinderGeometry(top/r,1,1,16),c,...a);
   m.position.addScaledVector(v,.5);m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
 }
 const loader=new T.TextureLoader();
 const [floor,art]=await Promise.all((race?['floor.png','studio/art.png']:['../floor.png','art.png']).map(f=>loader.loadAsync(f)));
 for(const map of [floor,art]){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4}
 const occluders=[],variants=[];
 function variant(object,update){
   object.userData.trackVariant=true;
   variants.push(elevated=>update(object,elevated));
   update(object,false);
 }
 function setElevated(elevated){
   for(const update of variants)update(elevated);
   for(const o of occluders){
     o.parent.updateWorldMatrix(true,true);
     o.bounds.makeEmpty();
     for(const {mesh} of o.meshes){
       if(!mesh.visible)continue;
       o.bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
     }
   }
 }
 function occluder(parent,keep=[]){
   if(!race)return;
   parent.updateWorldMatrix(true,true);
   const bounds=new T.Box3(),meshes=[];
   parent.traverse(o=>{
     if(!o.isMesh||o.material.transparent||keep.some(s=>s===o||s.getObjectById(o.id)))return;
     o.geometry.computeBoundingBox();
     bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
     o.userData.fadesForCars=true;
     meshes.push({mesh:o,opaque:o.material});
   });
   if(meshes.length)occluders.push({parent,bounds,meshes,opacity:1});
 }
 const bedroom=group(root);
 const k={T,root,bedroom,box,ball,rod,group,wood,mat,tex,floor,art,race,occluder,occluders,variant,setElevated,
   setPassage:enabled=>{bedroom.visible=!enabled}};
 const bedroomKit={...k,root:bedroom,sceneKit:k};
 buildRoom(bedroomKit);buildBed(bedroomKit);buildDesk(bedroomKit);buildShelf(bedroomKit);
 root.traverse(o=>{if(o.isMesh){o.castShadow=!o.userData.noShadow&&!o.material.transparent;o.receiveShadow=true}});
 // Batch static copies of matching geometry and material in room coordinates.
 root.updateMatrixWorld(true);
 const batches=new Map(),inv=root.matrixWorld.clone().invert();
 root.traverse(m=>{
   if(!m.isMesh||m.material.transparent||m.userData.fadesForCars||Array.isArray(m.material)||m.isInstancedMesh)return;
   for(let p=m;p&&p!==root;p=p.parent)if(p.userData.trackVariant)return;
   const key=m.material.id+'/'+m.geometry.id+'/'+m.castShadow;
   if(!batches.has(key))batches.set(key,[]);batches.get(key).push(m);
 });
 for(const a of batches.values())if(a.length>2){
   const m=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);
   m.castShadow=a[0].castShadow;m.receiveShadow=true;
   a.forEach((v,i)=>{m.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,v.matrixWorld));v.removeFromParent()});bedroom.add(m);
 }
 const sky=new T.HemisphereLight(0xfff8ec,0xffd5a5,1.15);sky.position.set(0,0,1);scene.add(sky);
 const fill=new T.DirectionalLight(0xfff5e9,1.45);fill.position.set(130,-310,520);fill.target.position.set(190,-155,0);
 fill.castShadow=true;fill.shadow.mapSize.set(1024,1024);
 Object.assign(fill.shadow.camera,{left:-255,right:255,bottom:-218,top:218,near:1,far:820});
 fill.shadow.camera.updateProjectionMatrix();fill.shadow.normalBias=.22;fill.shadow.bias=-.0002;
 scene.add(fill,fill.target);
 const sun=new T.DirectionalLight(0xffebc8,4.2);sun.position.set(301,260,325);sun.target.position.set(156,-172,0);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-291,right:291,bottom:-260,top:260,near:1,far:940});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.14;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
 for(const [x,y,z] of [[129,-22,82],[278,-28,103]]){
   const lamp=new T.PointLight(0xffb05b,1350,75,2);lamp.position.set(x,y,z);scene.add(lamp);
 }
 if(race){
   renderer.shadowMap.needsUpdate=true;
   return race.create(k,scene,renderer);
 }
 const pointers=new Map(),focus=new T.Vector3();let zoom=1,dirty=false;
 function draw(){dirty=false;renderer.render(scene,camera)}
 function schedule(){if(!dirty){dirty=true;requestAnimationFrame(draw)}}
 function frame(){
   const distance=Math.max(561,Math.min(670,665/camera.aspect));
   camera.zoom=zoom;camera.updateProjectionMatrix();
   camera.position.copy(focus).addScaledVector(new T.Vector3(.107,-.78,.755).normalize(),distance);
   camera.lookAt(focus);camera.updateMatrixWorld();schedule();
 }
 function reset(){pointers.clear();zoom=1;focus.set(192,-130,40);frame()}
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(2350000/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();frame();
 }
 function point(x,y){
   const d=new T.Vector3(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2,.4).unproject(camera).sub(camera.position).normalize();
   return camera.position.clone().addScaledVector(d,-camera.position.z/d.z);
 }
 function move(x,y,u,v,s){
   const a=point(x,y);zoom=T.MathUtils.clamp(zoom*s,1,5.5);frame();
   focus.add(a.sub(point(u,v)));focus.x=T.MathUtils.clamp(focus.x,42,349);focus.y=T.MathUtils.clamp(focus.y,-256,-36);frame();
 }
 function gesture(){
   const [a,b=a]=pointers.values();
   return [(a.x+b.x)/2,(a.y+b.y)/2,Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))];
 }
 canvas.onpointerdown=e=>{if(e.isPrimary)pointers.clear();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 canvas.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return;
   const [x,y,d]=gesture();pointers.set(e.pointerId,e);const [u,v,l]=gesture();move(x,y,u,v,l/d);
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 window.onblur=()=>pointers.clear();
 canvas.onwheel=e=>{e.preventDefault();move(e.x,e.y,e.x,e.y,Math.exp(-e.deltaY*.0015))};
 const home=document.querySelector('button');home.onpointerdown=reset;home.onclick=reset;
 window.addEventListener('resize',resize);
 canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;schedule()});
 renderer.shadowMap.needsUpdate=true;resize();reset();draw();notice.hidden=true;
 console.info('Studio',renderer.info.render.calls,renderer.info.render.triangles);
}
if(document.querySelector('output'))buildStudio(document.querySelector('canvas')).catch(e=>{
 document.querySelector('output').textContent='Scena non disponibile. Controlla che WebGL sia attivo.';console.error(e)
});
