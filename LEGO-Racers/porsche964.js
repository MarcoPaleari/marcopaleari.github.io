'use strict';
// Saved vehicle ID remains porsche964. The race uses a shared opaque shell and glazing.
let turboGeometry;
const turboUnits=new Map();
function porsche964Car(T,unit,tint=false){
 if(!turboGeometry){
   const source=TurboRace.build(T);
   source.updateMatrixWorld(true);
   const sets=[[],[]];
   source.traverse(o=>{if(o.isMesh)sets[o.material.transparent?1:0].push(o)});
   const point=new T.Vector3(),col=new T.Color();
   turboGeometry=sets.map(parts=>{
     let count=0;
     for(const p of parts)count+=p.geometry.index?.count??p.geometry.attributes.position.count;
     const positions=new Float32Array(count*3),colors=new Float32Array(count*3);
     let offset=0;
     for(const p of parts){
       const g=p.geometry,attr=g.attributes.position,index=g.index;
       const n=index?.count??attr.count;
       col.copy(p.material.color);
       for(let i=0;i<n;i++){
         point.fromBufferAttribute(attr,index?index.getX(i):i).applyMatrix4(p.matrixWorld);
         positions[offset]=point.x/38;
         positions[offset+1]=point.y*.47/(2*8.559);
         positions[offset+2]=point.z/38;
         colors[offset]=col.r;colors[offset+1]=col.g;colors[offset+2]=col.b;
         offset+=3;
       }
     }
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.BufferAttribute(positions,3));
     geo.setAttribute('color',new T.BufferAttribute(colors,3));
     geo.computeVertexNormals();
     return geo;
   });
 }
 let geometries=turboUnits.get(unit);
 if(!geometries){
   geometries=turboGeometry.map(g=>{
     const scaled=g.clone();scaled.scale(unit,unit,unit);scaled.computeBoundingBox();return scaled;
   });
   turboUnits.set(unit,geometries);
 }
 const body=new T.Mesh(geometries[0],new T.MeshStandardMaterial({
   vertexColors:true,side:T.DoubleSide,roughness:.48,flatShading:true
 }));
 const glass=new T.Mesh(geometries[1],new T.MeshPhongMaterial({
   vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.45,
   depthWrite:false,shininess:110,specular:0x333333
 }));
 glass.userData.noShadow=true;
 glass.renderOrder=1;body.add(glass);
 return body;
}
// Lightweight loading fallback for the 2D sprite sheet.
function buildPorsche964({block,tube}){
 const white=0xe6e1d5,black=0x20232b,glass=0x263e50;
 block(0,0,.7,10.8,4.6,.65,black);
 block(0,0,1.3,11.8,5.3,.85,white);
 block(-.6,0,2.1,5.5,4.1,1.4,glass);
 block(-.6,0,3.5,3.7,3.6,.22,white);
 block(-5.3,0,2.6,1.1,5.3,.32,black);
 for(const x of [-3.1,3.1])for(const s of [-1,1])
   tube(x,s*2.35+.4,1.05,1.05,.8,black,true,20);
}
if(typeof module!=='undefined')module.exports={porsche964Car};
