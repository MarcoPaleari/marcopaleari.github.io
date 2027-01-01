// Ferrari 288 GTO, Mrs.ForgivingHose, LEGO Ideas. Geometry interpreted
// from the eight supplied photographs. Dimensions are in stud pitches.
window.buildGTO = function (THREE) {
  const car = new THREE.Group();
  const red = 0xc71924, bright = 0xd5222d, dark = 0x17171a;
  const rubber = 0x202124, silver = 0xaab0b5, black = 0x111215;
  const materials = new Map();
  function mat(c, metal = 0) {
    const key = c + ':' + metal;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({
      color: c, roughness: metal ? .35 : .48, metalness: metal
    }));
    return materials.get(key);
  }
  function add(g, c, metal = 0) {
    const m = new THREE.Mesh(g, mat(c, metal));
    car.add(m);
    return m;
  }
  function box(x,y,z,a,b,c,color,metal=0) {
    const m = add(new THREE.BoxGeometry(a,b,c),color,metal);
    m.position.set(x,y,z);
    return m;
  }
  const V = p => new THREE.Vector3(...p);
  // Bevelled quadrilateral tile, with a narrow joint along its boundary.
  function tile(points, color, depth=.15, gap=.018, bevel=.045) {
    const p = points.map(V);
    const mid = p.reduce((a,b)=>a.add(b),new THREE.Vector3()).multiplyScalar(.25);
    const n = new THREE.Vector3().subVectors(p[1],p[0])
      .cross(new THREE.Vector3().subVectors(p[3],p[0])).normalize();
    const inset = (v,d,h) => {
      const dir = mid.clone().sub(v);
      return v.clone().addScaledVector(dir,Math.min(.22,d/dir.length())).addScaledVector(n,h);
    };
    const rings = [p.map(v=>inset(v,gap,0)),p.map(v=>inset(v,gap+bevel,bevel ? .035 : 0)),
      p.map(v=>inset(v,gap,-depth))];
    const pos = [];
    function tri(a,b,c) { for(const v of [a,b,c]) pos.push(v.x,v.y,v.z); }
    const [a,b,c] = rings;
    tri(b[0],b[1],b[2]); tri(b[0],b[2],b[3]);
    tri(c[2],c[1],c[0]); tri(c[3],c[2],c[0]);
    for(let i=0;i<4;i++) {
      let j=(i+1)%4;
      tri(a[i],a[j],b[j]); tri(a[i],b[j],b[i]);
      tri(c[i],c[j],a[j]); tri(c[i],a[j],a[i]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.computeVertexNormals();
    return add(g,color);
  }
  function rod(a,b,r,color,metal=0) {
    const p=V(a),q=V(b),d=q.clone().sub(p);
    const m=add(new THREE.CylinderGeometry(r,r,d.length(),12),color,metal);
    m.position.copy(p.add(q).multiplyScalar(.5));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    return m;
  }
  // Underframe and recessed cabin floor
  box(0,0,1.15,34,13,.8,dark);
  box(0,0,2.1,29,12,1.15,black);
  box(0,0,3.0,13,12,.45,dark);
  // Longitudinal section stations: x, half width, shoulder, centre height.
  const stations = [
    [-19,7.9,8.35,8.3],[-17,8.5,8.45,8.4],[-14,8.75,8.3,8.2],
    [-11,8.7,7.9,7.7],[-8,8.25,7.65,7.4],[-5,7.65,7.25,7.1],
    [0,7.6,7.05,6.9],[5,7.9,7.15,7.05],[8,8.4,7.2,6.9],
    [11,8.45,7.0,6.7],[14,8.15,6.25,5.9],[17,7.65,5.05,4.75],
    [19,6.8,4.2,4.05]
  ];
  function section(x) {
    for(let i=1;i<stations.length;i++) if(x<=stations[i][0]) {
      const a=stations[i-1],b=stations[i],t=(x-a[0])/(b[0]-a[0]);
      return a.slice(1).map((v,k)=>v+(b[k+1]-v)*t);
    }
    return stations[stations.length-1].slice(1);
  }
  // Fender tops and bonnet, laid in separate strips of tiles.
  const intervals = [-19,-17,-14,-11,-8,-5,0,5,8,11,14,17,19];
  for(let i=0;i<intervals.length-1;i++) {
    let a=intervals[i],b=intervals[i+1];
    const [wa,ha,ca]=section(a),[wb,hb,cb]=section(b);
    for(const s of [-1,1]) {
      const innerA = a < -5 ? 5.3 : a < 8 ? 5.7 : 4.9;
      const innerB = b <= -5 ? 5.3 : b <= 8 ? 5.7 : 4.9;
      const points=[[a,s*innerA,ca],[b,s*innerB,cb],[b,s*wb,hb],[a,s*wa,ha]];
      if(s<0) points.reverse();
      tile(points, i%4===0 ? bright : red);
    }
    if(a>=8 || b<=-17) {
      for(let j=0;j<4;j++) {
        let u=-1+j*.5,v=u+.5;
        tile([[a,u*4.9,ca],[b,u*4.9,cb],[b,v*4.9,cb],[a,v*4.9,ca]],red);
      }
    }
  }
  const axles=[-11.1,10.4], radius=2.85, wheelZ=radius;
  // Side tiles cut around the circular wheel openings.
  function archBottom(x) {
    let z=1.05;
    for(const c of axles) {
      const d=x-c, r=3.12;
      if(Math.abs(d)<r) z=Math.max(z,wheelZ+Math.sqrt(r*r-d*d));
    }
    return z;
  }
  const cuts=[-19,-18,-17,-15,-13,-11.1,-9,-7,-6,-5,-2,1,4,7,8,10.4,13,14,16,18,19];
  for(const s of [-1,1]) {
    for(let i=0;i<cuts.length-1;i++) {
      const a=cuts[i],b=cuts[i+1], [wa,ha]=section(a),[wb,hb]=section(b);
      // Sample the lower arc so the fender follows the tire.
      const steps=Math.ceil((b-a)/.45);
      for(let k=0;k<steps;k++) {
        const x=a+(b-a)*k/steps, y=a+(b-a)*(k+1)/steps;
        const [wx,hx]=section(x),[wy,hy]=section(y);
        const lowX=archBottom(x),lowY=archBottom(y);
        const taper = (x,z) => z < 2 ? Math.min(1,Math.max(0,(-x-14)/5))*.65 +
          Math.min(1,Math.max(0,(x-15)/4))*.45 : 0;
        const pts=[[x,s*(wx-taper(x,lowX)),lowX],[y,s*(wy-taper(y,lowY)),lowY],
          [y,s*wy,hy],[x,s*wx,hx]];
        if(s>0) pts.reverse();
        tile(pts,red,.2,k===0 ? .014 : 0,0);
      }
      // Door and lower sill mouldings, interrupted at the arches.
      if(archBottom((a+b)/2)<3.35 && archBottom(a)<3.5 && archBottom(b)<3.5) {
        const pts=[[a,s*(wa+.035),3.35],[b,s*(wb+.035),3.35],
          [b,s*(wb+.035),3.67],[a,s*(wa+.035),3.67]];
        if(s>0) pts.reverse();
        tile(pts,dark,.08,.008);
      }
    }
    // Vertical door seams and recessed intake ahead of rear wheel.
    for(const x of [-4.7,4.8]) {
      const [w,h]=section(x);
      box(x,s*(w+.025),(h+1.15)/2,.045,.06,h-1.15,dark);
    }
    const side=s*7.75;
    box(-5.65,side,5.7,1.55,.14,1.15,black);
    for(let k=0;k<3;k++) {
      const m=box(-6.2+k*.53,side+s*.09,5.7,.24,.18,1.12,red);
      m.rotation.y=-.12;
    }
    // Tail cooling slats
    box(-17.1,s*8.55,5.45,3.55,.18,2.65,black);
    for(let k=0;k<3;k++) box(-18.3+k*1.12,s*8.7,5.45,.53,.3,2.45,red);
    box(6.7,s*8.23,6.45,.58,.12,.76,0xe8c13b);
    box(6.7,s*8.31,6.47,.16,.05,.38,dark);
    const recess=[[ -4.1,s*7.78,5.65],[3.6,s*7.9,5.65],
      [4.1,s*7.9,6.3],[-3.4,s*7.78,6.3]];
    if(s>0) recess.reverse();
    tile(recess,0x821019,.07);
  }
  // Cabin pillars, roof and rear flying buttresses.
  for(const s of [-1,1]) {
    const side = pts => tile(s>0 ? pts : pts.slice().reverse(),red,.3);
    side([[7,s*6.25,7.1],[5.8,s*6.1,7.15],[-.1,s*5.05,10.75],[1.0,s*5.05,10.75]]);
    const pillar=[[-4.8,s*6.7,7.2],[-3.65,s*6.5,7.2],[-3.6,s*5.15,10.75],[-4.8,s*5.15,10.75]];
    tile(s>0 ? pillar : pillar.reverse(),dark,.3);
    side([[-16.7,s*6.3,8.15],[-7.6,s*6.7,7.65],[-4.8,s*5.15,10.75],[-6.3,s*5.2,10.65]]);
    tile([[-16.7,s*6.3,8.15],[-6.3,s*5.2,10.65],
      [-5.0,s*4.15,10.55],[-15.6,s*4.7,8.2]],bright,.24);
    box(5.2,s*7.1,7.45,.5,1.6,.25,dark);
    box(5.15,s*7.9,7.65,1.15,.85,.58,red);
    box(4.56,s*7.9,7.66,.08,.69,.38,silver,.45);
  }
  for(let j=0;j<8;j++) {
    const y=-5.15+j*10.3/8, yn=y+10.3/8;
    tile([[-5.2,y,10.78],[.95,y,10.78],[.95,yn,10.78],[-5.2,yn,10.78]],bright,.25);
  }
  // Windscreen frame, open side windows and black cockpit.
  rod([.85,-5.1,10.55],[.85,5.1,10.55],.15,red);
  rod([6.7,-6.2,7.15],[6.7,6.2,7.15],.18,red);
  box(4.65,0,6.35,2.1,11,1.0,dark);
  for(const s of [-1,1]) {
    box(-1.9,s*2.7,4.0,4.1,3.4,.85,black);
    const seat=box(-4,s*2.7,6.1,.85,3.35,4.2,dark);
    seat.rotation.y=-.13;
    box(-4.1,s*2.7,8.05,.9,2.3,1.1,black);
  }
  rod([2.8,-2.8,5.8],[3.6,-2.8,6.7],.16,dark);
  const steering=add(new THREE.TorusGeometry(.8,.13,8,24),dark);
  steering.position.set(2.8,-2.8,6.1); steering.rotation.y=Math.PI/2;
  // Recessed engine grille and red central cover.
  box(-11,0,7.68,10.4,9.3,.25,black);
  for(let i=0;i<15;i++) box(-15.8+i*.65,0,7.86,.13,9,.12,dark);
  for(let i=0;i<10;i++) box(-11,-4.2+i*.93,7.92,9.5,.1,.1,dark);
  box(-10.2,0,8.3,6.4,2.2,.65,red);
  // Raised trailing lip.
  for(let j=0;j<6;j++) {
    let y=-8.1+j*2.7;
    tile([[-19.1,y,8.46],[-17.1,y,8.45],[-17.1,y+2.7,8.45],[-19.1,y+2.7,8.46]],red,.25);
  }
  // Front fascia, pop-up lamps and lower clear lamps.
  box(19.05,0,3.65,.85,13.8,.85,dark);
  box(18.8,0,2.27,.55,13.5,.9,black);
  for(let j=0;j<6;j++) {
    const y=-6.85+j*13.7/6, yn=y+13.7/6;
    tile([[19.45,y,1.05],[19.45,yn,1.05],[18.85,yn,1.85],[18.85,y,1.85]],red,.22);
  }
  for(const s of [-1,1]) {
    box(19.12,s*4.4,2.25,.22,2.6,.85,silver,.25);
    for(let k=0;k<3;k++) box(19.25,s*(3.55+k*.85),2.25,.12,.68,.61,0xd3d5cd);
    // Raised round lamps above the black bumper.
    const housing=box(14.65,s*5.45,6.18,1.25,1.75,1.55,red);
    housing.rotation.y=-.22;
    rod([15.12,s*5.45,6.65],[15.4,s*5.45,6.65],.96,dark);
    rod([15.39,s*5.45,6.65],[15.48,s*5.45,6.65],.78,silver,.5);
    rod([15.48,s*5.45,6.65],[15.52,s*5.45,6.65],.44,0xcbd0cc,.3);
  }
  // Bonnet vents and small yellow badge.
  for(const s of [-1,1]) for(let i=0;i<5;i++)
    box(11.9+i*.42,s*3.4,6.6-i*.15,.15,1.45,.08,dark);
  box(17.2,0,4.78,.53,.42,.09,0xe5bd45);
  // Rear panel, four round tail lights, bumper and paired exhausts.
  box(-18.85,0,5.55,.45,15.7,4.6,red);
  box(-19.1,0,3.25,.7,16,.85,dark);
  for(const s of [-1,1]) {
    const pts=[[-19.1,s*7.9,3.0],[-16.1,s*8.6,3.0],
      [-16.1,s*8.4,1.1],[-18.2,s*7.4,1.3]];
    if(s<0) pts.reverse();
    tile(pts,red,.25);
  }
  for(const s of [-1,1]) {
    for(let k=0;k<2;k++) {
      const y=s*(4.4+k*2.15);
      rod([-19.08,y,6.25],[-19.4,y,6.25],.89,dark);
      rod([-19.4,y,6.25],[-19.51,y,6.25],.72,k ? 0xdb5428 : 0xa81019);
    }
    for(let k=0;k<2;k++) {
      const y=s*(3.3+k*1.05);
      rod([-17.9,y,1.6],[-19.8,y,1.6],.39,silver,.6);
      rod([-19.81,y,1.6],[-19.84,y,1.6],.26,black);
    }
  }
  box(-19.5,0,3.2,.12,3,.8,0xe0bb51);
  // Tires and five-spoke dished rims.
  for(const x of axles) for(const s of [-1,1]) {
    const y=s*7.45;
    rod([x,y-s*1.05,wheelZ],[x,y+s*1.05,wheelZ],2.65,rubber);
    const tire=add(new THREE.TorusGeometry(2.28,.57,10,40),rubber);
    tire.position.set(x,y,wheelZ); tire.rotation.x=Math.PI/2;
    const face=y+s*1.08;
    rod([x,face-s*.18,wheelZ],[x,face,wheelZ],1.99,silver,.55);
    rod([x,face,wheelZ],[x,face+s*.04,wheelZ],1.63,0x535960,.4);
    const rim=add(new THREE.TorusGeometry(1.76,.18,8,32),silver,.55);
    rim.position.set(x,face+s*.05,wheelZ); rim.rotation.x=Math.PI/2;
    const innerRim=add(new THREE.TorusGeometry(1.45,.09,8,32),silver,.55);
    innerRim.position.set(x,face+s*.06,wheelZ); innerRim.rotation.x=Math.PI/2;
    for(let k=0;k<5;k++) {
      const a=k*Math.PI*2/5+.3;
      const spoke=box(x+Math.sin(a)*.95,face+s*.09,wheelZ+Math.cos(a)*.95,
        .56,.26,1.6,silver,.55);
      spoke.rotation.y=a;
      const tip=box(x+Math.sin(a)*1.48,face+s*.10,wheelZ+Math.cos(a)*1.48,
        .75,.25,.35,silver,.55);
      tip.rotation.y=a;
    }
    rod([x,face,wheelZ],[x,face+s*.23,wheelZ],.48,silver,.55);
    for(let k=0;k<32;k++) {
      const a=k*Math.PI*2/32;
      const tread=box(x+Math.sin(a)*2.77,y,wheelZ+Math.cos(a)*2.77,
        .17,1.65,.13,rubber);
      tread.rotation.y=a;
    }
  }
  return car;
};


;(function(root){
 let audio;
 function stop(){if(audio){audio.pause();audio.currentTime=0}}
 function play(){stop();audio=audio||new Audio(new URL('gto-jingle.m4a',document.baseURI).href);return audio.play().catch(()=>{});}
 function mount(container){
  const T=root.THREE;
  if(!T||!container)return ()=>{};
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return ()=>{}}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,5000);
  camera.up.set(0,0,1);
  const model=root.buildGTO(T);scene.add(model);
  const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),span=Math.max(size.x,size.y,size.z);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const floor=new T.Mesh(new T.PlaneGeometry(span*40,span*40),new T.MeshStandardMaterial({color:0xbdbdbd,roughness:.9}));
  floor.position.z=bounds.min.z-span*.002;floor.receiveShadow=true;scene.add(floor);
  scene.add(new T.HemisphereLight(0xffffff,0xdddddd,2));
  for(const [x,y,z,p] of [[1,-1.5,2.5,3],[-1,1,2,1.8]]){
   const l=new T.DirectionalLight(0xffffff,p);l.position.copy(center).add(new T.Vector3(x,y,z).multiplyScalar(span));
   l.target.position.copy(center);scene.add(l,l.target);
   if(p===3){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:span*.1,far:span*8});l.shadow.camera.updateProjectionMatrix();l.shadow.normalBias=span*.001}
  }
  container.appendChild(renderer.domElement);
  const canvas=renderer.domElement;canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';
  const target=center.clone();let az=.66,el=.47,dist=span*1.9,dirty=true,frame=0,dead=false;
  function draw(){if(dead)return;frame=requestAnimationFrame(draw);if(!dirty)return;dirty=false;
   camera.position.copy(target).add(new T.Vector3(Math.cos(az)*Math.cos(el),Math.sin(az)*Math.cos(el),Math.sin(el)).multiplyScalar(dist));camera.lookAt(target);renderer.render(scene,camera);}
  function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
  const ro=new ResizeObserver(resize);ro.observe(container);
  const pts=new Map();
  function pinch(){const [a,b]=pts.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0}
  function down(e){canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY})}
  function move(e){const a=pts.get(e.pointerId);if(!a)return;const old=pinch(),dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
   if(pts.size===1){az-=dx*.008;el=Math.max(.035,Math.min(1.56,el+dy*.008))}
   else if(old&&pinch())dist=Math.max(span*.7,Math.min(span*6,dist*old/pinch()));dirty=true}
  function up(e){pts.delete(e.pointerId)}
  function wheel(e){e.preventDefault();dist=Math.max(span*.7,Math.min(span*6,dist*Math.exp(e.deltaY*.001)));dirty=true}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('wheel',wheel,{passive:false});
  resize();draw();
  return ()=>{dead=true;cancelAnimationFrame(frame);ro.disconnect();renderer.dispose();floor.geometry.dispose();floor.material.dispose();canvas.remove()};
 }
 root.GarageGTO={mount,play,stop};
})(window);
