'use strict';
// Small orthographic model. Units are stud pitches; x points towards the nose.
const BrickCar=(()=>{
 const faces=[],red=0xe5101b,dark=0x20232b,white=0xf5f2e7,yellow=0xffc510;
 function face(vertices,color){faces.push({vertices,color})}
 function tube(x,y,z,r,h,c,axis=false,n=20){
   const ring=(depth)=>Array.from({length:n},(_,i)=>{
     const a=2*Math.PI*i/n,u=r*Math.cos(a),v=r*Math.sin(a);
     return axis?[x+u,y-depth,z+v]:[x+u,y+v,z+depth];
   });
   const base=ring(0),top=ring(h);
   face(top,c);face(base.slice().reverse(),c);
   for(let i=0;i<n;i++){let j=(i+1)%n;face([base[i],base[j],top[j],top[i]],c)}
 }
 function block(x,y,z,w,d,h,c,studs=false){
   const a=w/2-.012,b=d/2-.012;
   const corners=[[-a,-b],[a,-b],[a,b],[-a,b]];
   const row=(s,k)=>corners.map(([u,v])=>[x+u*s,y+v*s,z+k]);
   const bottom=row(1,0),rim=row(1,h-.045),top=row(.96,h);
   face(top,c);
   for(let i=0;i<4;i++){
     let j=(i+1)%4;
     face([bottom[i],bottom[j],rim[j],rim[i]],c);face([rim[i],rim[j],top[j],top[i]],c);
   }
   if(studs)for(let i=.5;i<w;i++)for(let j=.5;j<d;j++)
     tube(x+i-w/2,y+j-d/2,z+h,.31,.19,c,false,12);
 }
 block(0,0,.54,10,2,.42,dark);
 block(-1,0,.94,6,2,.5,red);
 block(-2,0,1.44,2,2,.71,red,true);
 block(2,0,1.41,2,2,.48,red,true);
 block(4,0,.95,2,2,.46,red,true);
 block(5.5,0,.57,1,5,.42,white,true);
 block(-5,0,1,1,2,1.15,dark);
 block(-5,0,2.14,1,5,.45,dark,true);
 for(const s of [-1,1]){
   block(-.5,s*1.5,.75,3,1,.95,red,true);
   block(-.5,s*1.5,.89,3.04,1.05,.22,white);
   block(-5,s*2.5,1.74,1.3,.24,1,red);
   block(5.5,s*2.45,.59,1,.2,.72,red);
 }
 for(const x of [-3.6,3.5]){
   tube(x,2.4,1.18,.24,4.8,dark,true);
   for(const s of [-1,1]){
     const y=s*2.12;
     tube(x,y+.76,1.18,1.18,1.52,0x22232a,true,32);
     for(const side of [-1,1]){
       const edge=y+side*.76;
       tube(x,edge+.028,1.18,.85,.056,yellow,true);
       tube(x,edge+.04,1.18,.77,.08,dark,true);
       tube(x,edge+.055,1.18,.46,.11,0x777e89,true);
       tube(x,edge+.07,1.18,.25,.14,dark,true);
     }
   }
 }
 tube(0,0,1.41,.93,.48,dark);
 tube(0,0,1.89,.8,.82,yellow);
 tube(0,0,2.17,.82,.4,0x142033);
 tube(0,0,2.71,.69,.15,yellow);
 tube(0,0,2.86,.33,.15,yellow);
 const buffer=document.createElement('canvas'),pen=buffer.getContext('2d');
 let key='';
 function paint(angle,tilt,size){
   const id=[angle,tilt,size].join('/');
   if(id===key)return buffer;
   key=id;buffer.width=buffer.height=size;
   const image=pen.createImageData(size,size),pixels=image.data;
   const depth=new Float32Array(size*size).fill(-Infinity);
   const sin=Math.sin(angle),cos=Math.cos(angle),rise=Math.sqrt(1-tilt*tilt),k=size/16;
   function project([x,y,z]){
     const v=x*sin+y*cos;
     return [size/2+k*(x*cos-y*sin),size/2+k*(v*tilt-z*rise),v*rise+z*tilt];
   }
   for(const {vertices,color} of faces){
     const vs=vertices.map(project),[a,b,c]=vs;
     const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
     const nz=u[0]*v[1]-u[1]*v[0];if(nz<=0)continue;
     const nx=k*(u[1]*v[2]-u[2]*v[1]),ny=k*(u[2]*v[0]-u[0]*v[2]);
     const length=Math.hypot(nx,ny,nz);
     const diffuse=Math.max(0,(-.44*nx-.74*ny+.5*nz)/length);
     const specular=68*Math.pow(Math.max(0,(-.26*nx-.43*ny+.86*nz)/length),24);
     const rgb=[16,8,0].map(shift=>((color>>shift)&255)*(.53+.65*diffuse)+specular);
     for(let i=2;i<vs.length;i++){
       const [x0,y0,z0]=a,[x1,y1,z1]=vs[i-1],[x2,y2,z2]=vs[i];
       const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
       if(den<1e-6)continue;
       const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(size-1,Math.max(x0,x1,x2));
       const start=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),end=Math.min(size-1,Math.max(y0,y1,y2));
       for(let y=start;y<=end;y++)for(let x=left;x<=right;x++){
         const p=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/den;
         const q=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/den;
         if(p<0||q<0||p+q>1.000001)continue;
         const z=p*z0+q*z1+(1-p-q)*z2,j=y*size+x;
         if(depth[j]>=z)continue;
         depth[j]=z;pixels[4*j]=rgb[0];pixels[4*j+1]=rgb[1];pixels[4*j+2]=rgb[2];pixels[4*j+3]=255;
       }
     }
   }
   pen.putImageData(image,0,0);return buffer;
 }
 return {paint};
})();
