/* Reuse the studio furniture at the footprints defined by the house plan. */
function houseFurniture(k) {
  const {T,group}=k;
  if(k.houseFurnitureTemplates)return k.houseFurnitureTemplates;
  const source=new T.Group(), exclusions=new Map();
  const kit={...k,root:source,race:false,occluder:(parent,keep=[])=>exclusions.set(parent,keep)};
  const {bed}=buildBed(kit);
  const {desk,bedside,bedsideLamp,clock,chair}=buildDesk(kit);
  let timingPages;
  function timingPage(side) {
    if(!timingPages)timingPages=[0,1].map(n=>k.tex(400,400,(c,w,h)=>{
      c.fillStyle='#f6e8cb';c.fillRect(0,0,w,h);
      c.strokeStyle='#b8c5bd';c.lineWidth=1;
      for(let i=20;i<390;i+=18){c.beginPath();c.moveTo(i,15);c.lineTo(i,385);c.moveTo(15,i);c.lineTo(385,i);c.stroke()}
      c.strokeStyle=n?'#a44735':'#405b79';c.lineWidth=n?3:2;
      c.font='italic 22px serif';c.fillStyle=c.strokeStyle;c.fillText(n?'Il mio giro':'Tempi sul giro',36,49);
      for(let j=0;j<3;j++){c.beginPath();c.ellipse(108+j*94,105,24,17,-.1,0,Math.PI*2);c.stroke()}
      c.beginPath();c.moveTo(63,305);c.bezierCurveTo(22,192,132,165,208,206);
      c.bezierCurveTo(333,245,359,166,350,260);c.bezierCurveTo(341,350,136,358,63,305);c.stroke();
      c.font='italic 18px serif';c.fillText(n?'curva qui':'1   2   3',n?198:46,375);
    }));
    return timingPages[side];
  }
  function copy(parent,original,brother=false) {
    const omitted=new Set(exclusions.get(original)||[]), keep=[];
    function clone(node) {
      if(brother&&['Volpina di peluche','Cesto sottoletto','Tappeto ovale intrecciato'].includes(node.name))return null;
      const out=node.clone(false);
      if(brother&&node.name==='Pagina del quaderno'&&node.parent?.parent?.name==='Quaderno aperto'){
        out.material=node.material.clone();
        out.material.map=timingPage(node.parent.position.x<0?0:1);
      }
      if(omitted.has(node))keep.push(out);
      for(const child of node.children){const c=clone(child);if(c)out.add(c)}
      return out;
    }
    const result=clone(original);parent.add(result);return keep;
  }
  source.traverse(o=>{if(o.isMesh){o.castShadow=!o.userData.noShadow&&!o.material.transparent;o.receiveShadow=true}});
  function batchStatic(instance) {
    instance.updateWorldMatrix(true,true);
    const inverse=instance.matrixWorld.clone().invert(),batches=new Map();
    instance.traverse(o=>{
      if(!o.isMesh||o.material.transparent||o.userData.fadesForCars||Array.isArray(o.material))return;
      const key=o.geometry.id+'/'+o.material.id+'/'+o.castShadow;
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(o);
    });
    for(const a of batches.values())if(a.length>2){
      const mesh=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);
      mesh.castShadow=a[0].castShadow;mesh.receiveShadow=true;
      a.forEach((v,i)=>{mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,v.matrixWorld));v.removeFromParent()});
      instance.add(mesh);
    }
  }
  const specs={
    bed:{anchor:[52.5,105],size:[105,210],parts:[bed]},
    desk:{anchor:[232.5,37],size:[137,62],parts:[desk]},
    nightstand:{anchor:[129,28],size:[48,44],parts:[bedside,bedsideLamp,clock]},
    chair:{anchor:[232,94],size:[44,41],parts:[chair]}
  };
  return k.houseFurnitureTemplates={
    mount(parent,type,x,y,w,h,brother) {
      const spec=specs[type];if(!spec)return null;
      const instance=group(parent,x,y),offset=group(instance,-spec.anchor[0],-spec.anchor[1]);
      instance.scale.set(w/spec.size[0],h/spec.size[1],1);
      instance.userData.raisedFurniture=type==='bed'||type==='chair'||type==='desk'||type==='nightstand';
      const keep=[];
      for(const part of spec.parts)keep.push(...copy(offset,part,brother));
      k.occluder(instance,keep);
      batchStatic(instance);
      return instance;
    }
  };
}
if(typeof module!=='undefined')module.exports=houseFurniture;
