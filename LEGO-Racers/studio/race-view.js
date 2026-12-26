'use strict';
// Track units are car lengths. Only the renderer works in centimetres.
function makeRoom3D(stage){
 const {unit,startX,startY}=Bedroom;
 const X=x=>startX+x*unit,Y=y=>startY+y*unit;
 const roomWidth=380,roomDepth=352,pixelsPerCm=3;
 const loading=document.querySelector('#loading');
 let draw,latest,buildLayout;
 const paint=document.createElement('canvas'),ink=paint.getContext('2d');
 paint.width=roomWidth*pixelsPerCm;paint.height=roomDepth*pixelsPerCm;
 const map=new THREE.CanvasTexture(paint);
 map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;
 let lastMarkings,lastCircuit;
 function markings(next,wake){
   const key=[turn,next,locked,wake?scale:0,finished].join('/');
   if(circuit===lastCircuit&&key===lastMarkings)return;
   lastCircuit=circuit;lastMarkings=key;
   ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,paint.width,paint.height);
   const density=unit*pixelsPerCm;
   ink.setTransform(density,0,0,density,startX*pixelsPerCm,startY*pixelsPerCm);
   chalk(ink);drawCourse(ink,next,density);
   if(wake)wake(ink);
   map.needsUpdate=true;
 }
 function layout(k,shade,props){
   const {T,root,group,box,tex}=k;
   const objects=group(root);
   for(const prop of props){
     const {type}=prop;
     if(!['stack','book','box','ball'].includes(type))continue;
     const x=X(prop.x),y=Y(prop.y),w=unit*prop.w,h=unit*prop.h;
     const g=group(objects,x,y,0);
     shade(x,y,.18,w*1.6,h*1.6,.6,0,objects);
     if(type==='ball'){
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
   }
   objects.traverse(o=>{if(o.isMesh){o.castShadow=!o.userData.noShadow&&!o.material.transparent;o.receiveShadow=true}});
   return objects;
 }
 function furnish(k,shade,ao){
   const {T,root,box}=k;
   k.contactMap=ao;
   buildLayout=props=>layout(k,shade,props);
   const marks=new T.Mesh(new T.PlaneGeometry(roomWidth,roomDepth),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
   marks.position.set(roomWidth/2,roomDepth/2,.51);marks.renderOrder=-1;root.add(marks);
   box(root,roomWidth/2,roomDepth+1,1.5,roomWidth,2,3,0xba8856,.5);
 }
 function create(k,scene,renderer){
   const {T,root}=k,cam=new T.OrthographicCamera(-1,1,1,-1,.1,1800);
   cam.up.set(0,0,1);
   const garage=new Map(),templates=new Map(),layouts=new Map();
   let activeLayout;
   stage.addEventListener('webglcontextrestored',()=>{
     renderer.shadowMap.needsUpdate=true;
   });
   function car(q,id){
     const key=q.key+id;
     if(!garage.has(key)){
       const model=q.key+(id===2?'tint':'');
       if(!templates.has(model))templates.set(model,studioCar(T,q.key,unit,id===2));
       const body=templates.get(model).clone(),car=k.group(root);
       body.position.z=-body.geometry.boundingBox.min.z;
       if(id===3){
         body.material=body.material.clone();body.material.transparent=true;
         body.material.opacity=.29;body.material.depthWrite=false;body.material.forceSinglePass=true;
       }else{
         const shadow=new T.Mesh(new T.PlaneGeometry(unit*1.36,unit*.68),new T.MeshBasicMaterial({map:k.contactMap,transparent:true,color:0x160c08,opacity:.93,depthWrite:false}));
         shadow.position.z=.14;car.add(shadow);
       }
       car.add(body);garage.set(key,car);
     }
     const car=garage.get(key);
     const x=X(q.x),y=Y(q.y);
     car.visible=true;car.position.set(x,y,Math.hypot((x-98)/64,(y-142)/84.5)<1?.49:0);car.rotation.z=q.a;
   }
   return ({track,p,origin,scale,angle,tilt,w,h,dpr,cars,preview})=>{
     if(!layouts.has(track.props))layouts.set(track.props,buildLayout(track.props));
     const layout=layouts.get(track.props);
     if(layout!==activeLayout){
       if(activeLayout)activeLayout.visible=false;
       activeLayout=layout;layout.visible=true;
       renderer.shadowMap.needsUpdate=true;
     }
     const ratio=Math.min(dpr,Math.sqrt(1900000/(w*h)));
     if(stage.width!==Math.floor(w*ratio)||stage.height!==Math.floor(h*ratio)){
       renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
     }
     const r=unit/scale,x=X(p.x),y=Y(p.y),rise=Math.sqrt(1-tilt*tilt)*800;
     cam.left=-origin[0]*r;cam.right=(w-origin[0])*r;cam.top=origin[1]*r;cam.bottom=(origin[1]-h)*r;
     cam.position.set(x+Math.sin(angle)*rise,-y-Math.cos(angle)*rise,tilt*800);
     cam.lookAt(x,-y,0);cam.updateProjectionMatrix();
     for(const m of garage.values())m.visible=false;
     for(const q of cars)car(q,q.id);
     if(preview)car({...preview,key:cars[0].key},3);
     renderer.render(scene,cam);
   };
 }
 buildStudio(stage,{furnish,create}).then(fn=>{
   draw=fn;draw(latest);loading.remove();
 }).catch(e=>{loading.textContent='Impossibile caricare la cameretta 3D. Ricarica la pagina.';console.error(e)});
 return {tracks:[Perimetro,Bedroom,Incrocio],markings,frameFloor:true,tilt:.79,
   angleForTrack:track=>track===Perimetro ? .07 : -.22,
   startFrame:{width:300/unit,depth:225/unit,depthOffset:54/unit},
   draw(data){latest=data;if(draw)draw(data)}};
}
