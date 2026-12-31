'use strict';
// Original brick-scale Carrera body. +X is the nose, Z is height.
function buildPorsche964({face}){
 const red=0xc91e25,bright=0xe52b30,darkRed=0x8c141c,black=0x22252b,
   tire=0x171a20,rim=0xb7bdc3,metal=0x707982,glass=0x243b50,shine=0x557485,
   lamp=0xffe6a3,tail=0xff3034;
 const poly=(v,c,n)=>{
   const a=v[1].map((x,i)=>x-v[0][i]),b=v[2].map((x,i)=>x-v[0][i]);
   const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   if(cross.reduce((s,x,i)=>s+x*n[i],0)<0)v=v.slice().reverse();
   face(v,c);
 };
 const box=(x,y,z,w,d,h,c)=>{
   const p=(a,b,k)=>[x+a*w/2,y+b*d/2,z+k*h];
   poly([p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],c,[0,0,1]);
   poly([p(-1,-1,0),p(1,-1,0),p(1,1,0),p(-1,1,0)],c,[0,0,-1]);
   for(const a of [-1,1])poly([p(a,-1,0),p(a,1,0),p(a,1,1),p(a,-1,1)],c,[a,0,0]);
   for(const b of [-1,1])poly([p(-1,b,0),p(1,b,0),p(1,b,1),p(-1,b,1)],c,[0,b,0]);
 };
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const stud=(x,y,z,r,h,c)=>{
   const ring=k=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z+k*h]);
   const a=ring(0),b=ring(1);
   poly(b,c,[0,0,1]);
   for(let i=0;i<12;i++){const j=(i+1)%12;poly([a[i],a[j],b[j],b[i]],c,[a[i][0]-x,a[i][1]-y,0])}
 };
 box(0,0,.62,10.6,3.8,.72,black);
 // Cross sections follow the wide rear hips and the lower front hood.
 const stations=[[-5.85,2.25,2.1,2.1],[-5.4,2.65,2.5,2.3],[-4.3,2.94,2.8,2.4],
   [-3.6,3.02,2.9,2.45],[-2.4,2.86,2.65,2.4],[-1.4,2.56,2.4,2.35],
   [0,2.5,2.35,2.3],[1.5,2.57,2.4,2.25],[3.3,2.76,2.65,2.2],
   [4.5,2.65,2.5,2.05],[5.35,2.32,2.12,1.9],[5.8,1.95,1.8,1.7]];
 const sample=x=>{
   let i=1;while(i<stations.length-1&&stations[i][0]<x)i++;
   const a=stations[i-1],b=stations[i],t=(x-a[0])/(b[0]-a[0]);
   return a.map((v,j)=>v+(b[j]-v)*t);
 };
 const wheels=[-3.65,3.55],wheelZ=1.13,arch=1.32;
 const xs=Array.from({length:65},(_,i)=>-5.85+11.65*i/64);
 const section=x=>{
   const [,w,shoulder,deck]=sample(x);
   let bottom=1.02;
   for(const cx of wheels)if(Math.abs(x-cx)<arch)
     bottom=Math.max(bottom,wheelZ+Math.sqrt(arch*arch-(x-cx)**2));
   const half=[[x,w,bottom],[x,w,Math.max(bottom+.06,shoulder-.37)],
     [x,w*.88,Math.max(bottom+.09,shoulder)],[x,w*.54,deck],[x,0,deck+.06]];
   return half.concat(half.slice(0,-1).reverse().map(([a,b,c])=>[a,-b,c]));
 };
 let prev=section(xs[0]);
 for(let i=1;i<xs.length;i++){
   const next=section(xs[i]);
   for(let j=0;j<next.length-1;j++){
     const q=[prev[j],prev[j+1],next[j+1],next[j]];
     const y=(q[0][1]+q[1][1])/2;
     poly(q,j===0||j===7?red:bright,[0,y*.3,1]);
   }
   prev=next;
 }
 for(const x of [xs[0],xs.at(-1)]){
   const ring=section(x);
   for(let j=0;j<ring.length-1;j++)poly([ring[j],ring[j+1],[x,ring[j+1][1],1.02],[x,ring[j][1],1.02]],red,[Math.sign(x),0,0]);
 }
 // Tires, inset alloy rims, five spokes and central hubs.
 for(const x of wheels)for(const side of [-1,1]){
   const y=side*2.33,r=1.1;
   const ring=(depth,radius)=>Array.from({length:24},(_,i)=>{
     const a=2*Math.PI*i/24;return [x+radius*Math.cos(a),y+side*depth,wheelZ+radius*Math.sin(a)];
   });
   const band=(d1,r1,d2,r2,c)=>{
     const a=ring(d1,r1),b=ring(d2,r2);
     for(let i=0;i<24;i++){
       const j=(i+1)%24;
       poly([a[i],a[j],b[j],b[i]],c,r1===r2?[a[i][0]-x,0,a[i][2]-wheelZ]:[0,side,0]);
     }
   };
   band(-.38,r,.32,r,tire);band(.32,r,.4,.87,black);
   band(.4,.87,.41,.69,rim);band(.41,.69,.415,.24,metal);
   for(let i=0;i<5;i++){
     const a=i*2*Math.PI/5,at=(r,t)=>[x+r*Math.cos(a+t),y+side*.435,wheelZ+r*Math.sin(a+t)];
     poly([at(.22,-.37),at(.68,-.14),at(.68,.14),at(.22,.37)],rim,[0,side,0]);
   }
   poly(ring(.45,.24),rim,[0,side,0]);poly(ring(.46,.11),darkRed,[0,side,0]);
 }
 // Cabin sections. The rear glass follows the falling 911 roofline.
 const cabin=[[-4.05,1.62,2.44,2.5],[-3.4,1.52,2.46,2.75],[-1.8,1.31,2.46,3.56],
   [-.65,1.25,2.44,3.68],[.55,1.22,2.4,3.55],[1.9,1.65,2.34,2.48]];
 const cabinRing=([x,top,base,z])=>[[x,-base,2.35],[x,-top,z],[x,0,z+.07],[x,top,z],[x,base,2.35]];
 for(let i=1;i<cabin.length;i++){
   const a=cabinRing(cabin[i-1]),b=cabinRing(cabin[i]);
   for(let j=0;j<4;j++){
     const q=[a[j],b[j],b[j+1],a[j+1]],side=j===0?-1:j===3?1:0;
     poly(q,red,[0,side,1]);
     if(side){
       // Continuous side glazing, with a single pillar between door and quarter light.
       const start=i===1?.40:i===3?.09:0,end=i===2?.91:i===5?.78:1;
       const at=(t,v)=>{
         const low=side<0?lerp(a[0],b[0],t):lerp(a[4],b[4],t);
         const high=side<0?lerp(a[1],b[1],t):lerp(a[3],b[3],t);
         const p=lerp(low,high,v);p[1]+=side*.018;p[2]+=.012;return p;
       };
       poly([at(start,.15),at(end,.15),at(end,.88),at(start,.88)],glass,[0,side,1]);
     }else if(i===2||i===5){
       const center=q.reduce((v,p)=>v.map((n,k)=>n+p[k]/4),[0,0,0]);
       const inset=q.map(p=>lerp(center,p,side?.81:.91).map((v,k)=>v+(k===2?.014:k===1?side*.012:0)));
       poly(inset,glass,[0,side,1]);
     }
   }
 }
 // Door handles, sill strips and engine grille.
 for(const side of [-1,1]){
   box(-.8,side*2.58,1.06,5.4,.13,.16,darkRed);
   box(-1.5,side*2.55,2.2,.72,.16,.13,metal);
   box(.8,side*2.54,2.08,.12,.08,.28,darkRed);
 }
 for(let x=-5.15;x<-4.1;x+=.21)box(x,0,2.4,.095,3.15,.055,black);
 box(-5.84,0,1.22,.13,3.9,.26,black);
 box(-5.86,0,1.65,.12,3.75,.28,tail);
 box(5.78,0,1.12,.15,3.65,.27,black);
 // Round headlamps set into the raised front wings.
 for(const side of [-1,1]){
   const x=5.1,y=side*1.76,z=2.19;
   const lampRing=(r,off)=>Array.from({length:24},(_,i)=>{
     const a=i*Math.PI/12,u=r*Math.cos(a),v=r*Math.sin(a);
     return [x-.76*v+.65*off,y+u,z+.65*v+.76*off];
   });
   const outer=lampRing(.48,0),inner=lampRing(.37,.035);
   for(let i=0;i<24;i++){const j=(i+1)%24;poly([outer[i],outer[j],inner[j],inner[i]],metal,[.65,0,.76])}
   poly(inner,lamp,[.65,0,.76]);
   box(5.55,side*1.65,1.85,.22,.59,.19,0xf28a25);
 }
 box(4.35,0,2.13,.24,.18,.045,0xe8b84c);
 for(const x of [-.85,.1])for(const y of [-.65,.65])stud(x,y,3.66,.25,.13,red);
}

function porsche964Car(T,unit,tint=false){
 const positions=[],colors=[],color=new T.Color(),bodyReds=new Set([0xc91e25,0xe52b30,0x8c141c]);
 buildPorsche964({face(vertices,c){
   if(tint&&bodyReds.has(c)){
     color.setHex(tint===true?0x9a37cd:tint);
     if(c===0x8c141c)color.multiplyScalar(.63);
   }else color.setHex(c);
   for(let i=2;i<vertices.length;i++)for(const p of [vertices[0],vertices[i-1],vertices[i]]){
     positions.push(p[0]*unit/12,p[1]*unit/12,p[2]*unit/12);
     colors.push(color.r,color.g,color.b);
   }
 }});
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();geo.computeBoundingBox();
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,roughness:.48}));
}
if(typeof module!=='undefined')module.exports={buildPorsche964,porsche964Car};
