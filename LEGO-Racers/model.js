'use strict';
// Small orthographic model. Units are stud pitches; x points towards the nose.
function buildVehicle(build){
 const faces=[];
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
 build({block,tube,face});
 const buffer=document.createElement('canvas'),pen=buffer.getContext('2d');
 let key='';
 function paint(angle,tilt,size){
   const id=[angle,tilt,size].join('/');
   if(id===key)return buffer;
   key=id;buffer.width=buffer.height=size;
   const image=pen.createImageData(size,size),pixels=image.data;
   const depth=new Float32Array(size*size).fill(-Infinity);
   const sin=Math.sin(angle),cos=Math.cos(angle),rise=Math.sqrt(1-tilt*tilt),k=size/20;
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
}

// Both sheets use 64 stud pitches per frame, with 100 views at the race tilt.
function sheetModel(url,build){
 const sheet=new Image(),frame=document.createElement('canvas');
 const compact=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<600;
 const sizePx=compact?240:480;
 frame.width=frame.height=sizePx;
 const ctx=frame.getContext('2d');
 let last=-1,ready=false,fallback;
 const model={paint(angle,tilt,size){
   if(!sheet.src){
     sheet.onload=()=>{ready=true;model.onready?.()};
     sheet.src=compact?url.replace('.webp','-compact.webp'):url;
   }
   if(!ready||tilt!==.68)return (fallback??=buildVehicle(build)).paint(angle,tilt,size);
   const index=(Math.round(angle*50/Math.PI)%100+100)%100;
   if(last!==index){
     ctx.clearRect(0,0,sizePx,sizePx);
     ctx.drawImage(sheet,index%10*sizePx,Math.floor(index/10)*sizePx,sizePx,sizePx,0,0,sizePx,sizePx);
     last=index;
   }
   return frame;
 }};
 return model;
}
