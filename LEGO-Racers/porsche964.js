'use strict';
// Turbo coupé, built on a 36-stud chassis. Saved vehicle ID remains porsche964.
function buildPorsche964({face}){
 const ivory=0xded8cb,light=0xe8e1d3,shade=0xbeb8aa,seam=0x938e82,
   rubber=0x22252a,black=0x292c30,chrome=0xc3c7c7,steel=0x707778,
   glass=0x263e50,glint=0x587184,red=0xc8272b,amber=0xf09529,lamp=0xc2d5d9,
   leather=0x96532f,hide=0xb87848;
 // Convert the construction grid into the existing 12-unit vehicle envelope.
 function poly(v,c,n){
   const a=v[1].map((x,i)=>x-v[0][i]),b=v[2].map((x,i)=>x-v[0][i]);
   const cr=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   if(cr.reduce((s,x,i)=>s+x*n[i],0)<0)v=v.slice().reverse();
   face(v.map(([x,y,z])=>[x/3,y*(16.92/17)/3,z/3]),c);
 }
 function box(x,y,z,w,d,h,c){
   const p=(a,b,k)=>[x+a*w/2,y+b*d/2,z+k*h];
   for(const k of [0,1])poly([p(-1,-1,k),p(1,-1,k),p(1,1,k),p(-1,1,k)],c,[0,0,k?1:-1]);
   for(const a of [-1,1])poly([p(a,-1,0),p(a,1,0),p(a,1,1),p(a,-1,1)],c,[a,0,0]);
   for(const b of [-1,1])poly([p(-1,b,0),p(1,b,0),p(1,b,1),p(-1,b,1)],c,[0,b,0]);
 }
 function plate(x,y,z,w,d,h,c,studs=false){
   box(x,y,z,w-.035,d-.035,h,c);
   if(studs)for(let i=.5;i<w;i++)for(let j=.5;j<d;j++)
     stud(x-w/2+i,y-d/2+j,z+h,.30,.18,c);
 }
 function stud(x,y,z,r,h,c){
   const ring=k=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z+k*h]);
   const a=ring(0),b=ring(1);
   poly(b,c,[0,0,1]);
   for(let i=0;i<12;i++){const j=(i+1)%12;poly([a[i],a[j],b[j],b[i]],c,[a[i][0]-x,a[i][1]-y,0])}
 }
 function cutplate(x,y,z,w,d,h,cut,c){
   const outline=[[-w/2+cut,-d/2],[w/2-cut,-d/2],[w/2,-d/2+cut],[w/2,d/2-cut],
     [w/2-cut,d/2],[-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]];
   const a=outline.map(([u,v])=>[x+u,y+v,z]),b=a.map(([u,v,k])=>[u,v,k+h]);
   poly(b,c,[0,0,1]);
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;
     poly([a[i],a[j],b[j],b[i]],c,[a[i][0]-x,a[i][1]-y,0]);
   }
 }
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 // Layered plates and frame rails, visible in the wheel openings.
 plate(0,0,1.05,33,12,.40,black);
 plate(0,0,1.45,31,11,.40,steel);
 for(const y of [-4.6,4.6])plate(0,y,1.85,30,1,.42,black);
 plate(0,0,2.2,33,10.4,.42,shade);
 const axles=[-9.6,9.6],wheelZ=2.74,r=2.68;
 // Tires and five-spoke period wheels, recessed into the arches.
 for(const x of axles)for(const s of [-1,1]){
   const y=s*7.03;
   const ring=(d,rad)=>Array.from({length:32},(_,i)=>{
     const a=2*Math.PI*i/32;return [x+rad*Math.cos(a),y+s*d,wheelZ+rad*Math.sin(a)];
   });
   function band(d1,r1,d2,r2,c){
     const a=ring(d1,r1),b=ring(d2,r2);
     for(let i=0;i<32;i++){const j=(i+1)%32;
       poly([a[i],a[j],b[j],b[i]],c,r1===r2?[a[i][0]-x,0,a[i][2]-wheelZ]:[0,s,0]);
     }
   }
   band(-1.3,r,1.3,r,rubber);band(1.3,r,1.33,1.90,black);
   band(1.33,1.90,1.35,1.70,chrome);band(1.35,1.70,1.36,.38,black);
   for(let i=0;i<5;i++){
     const a=i*2*Math.PI/5,pt=(rr,t)=>[x+rr*Math.cos(a+t),y+s*1.39,wheelZ+rr*Math.sin(a+t)];
     poly([pt(.35,-.5),pt(1.25,-.28),pt(1.62,-.13),pt(1.62,.13),
       pt(1.25,.28),pt(.35,.5)],steel,[0,s,0]);
   }
   poly(ring(1.41,.4),chrome,[0,s,0]);poly(ring(1.43,.17),black,[0,s,0]);
 }
 // The outer wings are separate two-stud curved pieces. Their lower edges
 // follow the wheel openings, with a thin lip around each arch.
 const stations=[
   [-18,5.7,4.4,6.1],[-16,7.3,5.0,6.7],[-13,8.05,5.55,7.0],
   [-9,8.12,5.55,6.85],[-6,7.7,5.65,6.35],[0,7.55,5.7,6.15],
   [5,7.8,5.2,6.4],[9,8.12,4.85,7.1],[12,8.08,4.65,7.3],
   [15,7.8,4.45,7.0],[17,7.0,4.35,6.2],[18,5.8,4.25,5.2]
 ];
 function shape(x){
   let i=1;while(i<stations.length-1&&stations[i][0]<x)i++;
   const a=stations[i-1],b=stations[i];return lerp(a,b,(x-a[0])/(b[0]-a[0]));
 }
 function bottom(x){
   let z=2.05;
   for(const a of axles)if(Math.abs(x-a)<3.00)z=Math.max(z,wheelZ+Math.sqrt(3.00**2-(x-a)**2));
   return z;
 }
 for(const s of [-1,1]){
   for(let x=-18;x<18;x+=2){
     const l=x+.018,h=x+2-.018,sl=shape(l),sh=shape(h);
     const low=Array.from({length:9},(_,i)=>{
       const xx=l+(h-l)*i/8;return [xx,s*shape(xx)[1],bottom(xx)];
     });
     // Each segment has a separate side and upper shoulder, leaving visible seams.
     const upper=low.map(([xx,y])=>[xx,y,shape(xx)[3]-.33]);
     for(let i=0;i<8;i++){
       poly([low[i],low[i+1],upper[i+1],upper[i]],ivory,[0,s,0]);
       const lip=([xx,y,z],h)=>[xx,y+s*.025,z+h];
       if(low[i][2]>2.1&&low[i+1][2]>2.1)
         poly([lip(low[i],0),lip(low[i+1],0),lip(low[i+1],.18),lip(low[i],.18)],shade,[0,s,0]);
     }
     const out1=[l,s*sl[1],sl[3]-.33],out2=[h,s*sh[1],sh[3]-.33];
     const in1=[l,s*(sl[1]-1.45),sl[3]],in2=[h,s*(sh[1]-1.45),sh[3]];
     poly([out1,out2,in2,in1],light,[0,s,1]);
     poly([in1,in2,[h,s*4.25,sh[2]],[l,s*4.25,sl[2]]],ivory,[0,0,1]);
     for(const [xx,st] of [[l,sl],[h,sh]])
       poly([[xx,s*st[1],bottom(xx)],[xx,s*st[1],st[3]-.33],
         [xx,s*(st[1]-1.45),st[3]],[xx,s*4.25,st[2]],[xx,s*4.25,2.05]],shade,[xx===l?-1:1,0,0]);
   }
   // Narrow rocker panels and chrome belt line.
   plate(0,s*7.55,2.06,12,.38,.35,black);
   plate(0,s*7.61,2.41,12,.32,.22,black);
   box(-.4,s*7.57,5.73,10.5,.12,.16,black);
   box(-2.2,s*7.67,5.43,1.5,.22,.21,chrome);
   box(4.0,s*7.72,4.35,.14,.13,1.22,seam);
   box(-5.3,s*7.73,4.25,.12,.13,1.35,seam);
 }
 // Low bonnet between tall wings. Tiles are independent, with fine joints.
 for(let x=6;x<18;x+=3){
   const a=x+.02,b=x+3-.02,za=shape(a)[2],zb=shape(b)[2];
   for(const s of [-1,1]){
     poly([[a,0,za+.11],[b,0,zb+.11],[b,s*4.25,zb],[a,s*4.25,za]],light,[0,0,1]);
   }
 }
 // Staggered plates down the bonnet, with exposed studs in small groups.
 for(const x of [7.4,10.4,13.4,15.9]){
   const z=shape(x-1)[2]+.12;
   plate(x,0,z,2.7,3.8,.18,ivory);
   if(x===7.4||x===13.4)for(const y of [-1.25,-.25,.75])
     stud(x-.65,y,z+.18,.29,.18,ivory);
 }
 for(const s of [-1,1])for(const x of [-13,-11,-5,-3,1,3,7,9,11,13]){
   const st=shape(x),y=s*(st[1]-1.15);
   // Short rows along the crown of the wing.
   stud(x,y,st[3]-.08,.29,.18,ivory);
 }
 // Rear engine lid, stepped tile joints and inset ventilation slots.
 for(let x=-18;x< -11;x+=2){
   const a=x+.02,b=Math.min(x+2-.02,-11),za=shape(a)[2],zb=shape(b)[2];
   poly([[a,-4.25,za],[b,-4.25,zb],[b,4.25,zb],[a,4.25,za]],ivory,[0,0,1]);
 }
 for(let x=-16.6;x< -12.1;x+=.42){
   const z=shape(x)[2]+.025;
   box(x,0,z,.17,6.0,.045,black);
 }
 for(const s of [-1,1]){
   box(-17.88,s*4.55,3.55,.22,2.25,.68,red);
   box(-17.95,s*2.15,3.55,.18,1.4,.68,amber);
   box(17.75,s*4.3,3.78,.22,1.35,.52,amber);
 }
 box(-17.75,0,2.68,.46,14.4,.48,black);
 box(17.78,0,2.63,.43,14.4,.48,black);
 for(const s of [-1,1]){
   box(-17.25,s*7.03,2.68,1.65,.55,.48,black);
   box(17.23,s*7.03,2.63,1.65,.55,.48,black);
 }
 box(-17.94,0,3.15,.12,3,.83,black);
 box(17.93,0,3.16,.11,10.7,.91,black);
 for(const s of [-1,1]){
   box(17.99,s*4.25,3.36,.12,1.63,.43,amber);
   box(17.99,s*2.35,3.36,.12,1.35,.43,0xe9bc68);
 }
 for(let z=3.37;z<3.96;z+=.18)box(18.00,0,z,.075,2.9,.052,steel);
 // Oval-mounted round headlights tilted up into the front wings.
 for(const s of [-1,1]){
   const x=16.70,y=s*6.05,z=6.23;
   const ring=(rad,off)=>Array.from({length:28},(_,i)=>{
     const a=2*Math.PI*i/28,u=rad*Math.cos(a),v=rad*Math.sin(a);
     return [x-.80*v+.60*off,y+u,z+.60*v+.80*off];
   });
   const a=ring(1.30,0),b=ring(1.05,.08);
   const back=a.map(([x,y,z])=>[x-1.0,y,z-.42]);
   for(let i=0;i<28;i++){const j=(i+1)%28;
     poly([back[i],back[j],a[j],a[i]],ivory,[0,s,1]);
     poly([a[i],a[j],b[j],b[i]],chrome,[.6,0,.8]);
   }
   poly(b,lamp,[.6,0,.8]);poly(ring(.65,.10),0xd6e0df,[.6,0,.8]);
 }
 // Cabin frame. Each glazed panel is inset into a separate pillar frame.
 const cabin=[[-12.0,4.7,5.75],[-10,4.6,7.18],[-7.6,4.35,9.06],
   [-5.7,4.13,10.15],[-3.4,4.05,10.62],[0,4.02,10.63],
   [2.4,4.18,10.12],[6.5,4.95,5.85]];
 const ring=([x,w,z])=>[[x,-5.7,5.85],[x,-w,z],[x,0,z+.19],[x,w,z],[x,5.7,5.85]];
 for(let i=1;i<cabin.length;i++){
   const a=ring(cabin[i-1]),b=ring(cabin[i]);
   for(let j=0;j<4;j++){
     const side=j===0?-1:j===3?1:0;
     const q=[a[j],b[j],b[j+1],a[j+1]];
     poly(q,ivory,[0,side,1]);
     if(side){
       const base=side<0?0:4,top=side<0?1:3;
       const at=(t,v)=>{
         const lo=lerp(a[base],b[base],t),hi=lerp(a[top],b[top],t),p=lerp(lo,hi,v);
         p[1]+=side*.035;p[2]+=.02;return p;
       };
       if(i>=2&&i<=7){
         const t0=i===2?.22:i===5?.08:0,t1=i===4?.91:i===7?.91:1;
         poly([at(t0,.16),at(t1,.16),at(t1,.87),at(t0,.87)],glass,[0,side,1]);
         if(i===5){
           const trim=(t,v)=>at(t,v).map((n,k)=>n+(k===1?side*.025:k===2?.02:0));
           poly([trim(.12,.19),trim(.53,.19),trim(.46,.45),trim(.21,.45)],leather,[0,side,1]);
           poly([trim(.22,.45),trim(.43,.45),trim(.40,.58),trim(.25,.58)],hide,[0,side,1]);
         }
         if(i===4)poly([at(.82,.16),at(.91,.16),at(.91,.87),at(.82,.87)],chrome,[0,side,1]);
       }
     }else if(i===2||i===3||i===7){
       const center=q.reduce((v,p)=>v.map((n,k)=>n+p[k]/4),[0,0,0]);
       const inset=q.map(p=>lerp(center,p,.94).map((v,k)=>k===1&&p[1]===0?0:v+(k===2?.028:0)));
       poly(inset,glass,[0,0,1]);
     }
   }
 }
 // Curved roof tiles and a few exposed studs make the build scale legible.
 for(const x of [-4.6,-2.6,-.6]){
   plate(x,0,10.72,2,7.2,.12,light);
   for(const y of [-2.5,-1.5,1.5,2.5])stud(x-.5,y,10.84,.30,.18,light);
 }
 // Small chrome mirrors sit inside the physical width.
 for(const s of [-1,1]){
   box(4.65,s*7.15,6.05,.20,1.15,.18,chrome);
   box(4.65,s*7.69,6.17,.82,.59,.48,chrome);
 }
 // The Turbo's broad rear wing, with a raised black rubber lip.
 for(const s of [-1,1]){
   plate(-11.8,s*4.4,6.05,2.1,1.1,.52,ivory);
   box(-14.6,s*3.4,4.95,.85,.85,1.62,black);
   box(-15.2,s*5.7,6.13,3.8,.58,.42,black);
 }
 cutplate(-15.5,0,6.53,4.7,15.3,.28,.8,black);
 cutplate(-15.35,0,6.82,3.8,13.5,.19,.7,ivory);
 for(let x=-16.7;x< -13.6;x+=.45)box(x,0,7.01,.16,6.5,.06,black);
 for(const s of [-1,1])for(const x of [-16.5,-15.5,-14.5])
   stud(x,s*5.45,7.01,.29,.18,ivory);
 for(const s of [-1,1]){
   box(-15.55,s*7.55,6.79,4.8,.46,.43,black);
   box(-17.75,s*3.8,6.78,.42,7.6,.47,black);
 }
 // Cognac seat backs and headrests seen through the tinted quarter glass.
 for(const s of [-1,1]){
   const y=s*2.35;
   plate(-1.9,y,5.84,2.5,2.5,.55,leather);
   box(-3.0,y,6.30,.65,2.45,2.35,leather);
   box(-3.04,y,8.52,.68,1.52,.68,hide);
   // A narrow warm reflection at the lower side glazing suggests the trim.
   poly([[-3.4,s*5.47,6.26],[-.8,s*5.47,6.26],
     [-1.4,s*5.18,6.82],[-3.1,s*5.18,6.82]],leather,[0,s,1]);
 }
}
function porsche964Car(T,unit,tint=false){
 const positions=[],colors=[],color=new T.Color();
 buildPorsche964({face(vertices,c){
   color.setHex(c);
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
