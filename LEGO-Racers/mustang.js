'use strict';
// Mustang geometry uses one race length as its longitudinal unit.
let mustangGeometry;
const mustangUnits=new Map();
function mustangCar(T,unit,tint=false){
 if(!mustangGeometry){
  const source=MustangRace.build(T),sets=[[],[]];
  source.traverse(o=>{if(o.isMesh)sets[o.material.transparent?1:0].push(o)});
  mustangGeometry=sets.map(parts=>{
   let count=0;for(const p of parts)count+=p.geometry.attributes.position.count;
   const positions=new Float32Array(count*3),colors=new Float32Array(count*3);
   let k=0;
   for(const p of parts){
    const a=p.geometry.attributes.position,c=p.material.color;
    for(let i=0;i<a.count;i++){
     positions[k]=a.getX(i)/38;positions[k+1]=a.getY(i)/38;positions[k+2]=a.getZ(i)/38;
     colors[k]=c.r;colors[k+1]=c.g;colors[k+2]=c.b;k+=3;
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));
   g.setAttribute('color',new T.BufferAttribute(colors,3));return g;
  });
 }
 let geo=mustangUnits.get(unit);
 if(!geo){geo=mustangGeometry.map(g=>{const a=g.clone();a.scale(unit,unit,unit);a.computeBoundingBox();return a});mustangUnits.set(unit,geo);}
 const body=new T.Mesh(geo[0],new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,flatShading:true}));
 const glass=new T.Mesh(geo[1],new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.5,depthWrite:false,shininess:110}));
 glass.userData.noShadow=true;glass.renderOrder=1;body.add(glass);return body;
}
if(typeof module!=='undefined')module.exports={mustangCar};
