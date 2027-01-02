const World=(()=>{
 function rampBonus(jump,dropCm){return Math.max(0,jump?.bonus??((jump?.bonusPerCm??0)*dropCm));}
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
 const carRadius=.235,carAxle=.27;
 function carReach(angle,dx,dy){
   return carRadius+carAxle*Math.abs(Math.sin(angle)*dx-Math.cos(angle)*dy);
 }
 function cornerCurb(o,dx,dy,unit){
   const inner=['ball','blocks'].includes(o.type)?Math.min(o.w,o.h)/2:
     Math.min(o.w/(2*Math.abs(dy)),o.h/(2*Math.abs(dx)));
   return {inner,outer:inner+3/unit};
 }
 function furnish(circuit){
   const [l,r,t,b]=circuit.bounds;
   for(const [type,x,y,w,h] of [
     ['wall',(l+r)/2,t-.25,r-l+.5,.2],['wall',r+.25,(t+b)/2,.2,b-t+.5],
     ['wall',l-.25,(t+b)/2,.2,b-t+.5],['wall',(l+r)/2,b+.25,r-l+.5,.2],
     ['bed',l+4.6,t+2,8.85,3.8],['shelf',r-6,t+.85,9,1.35],
     ['shelf',l+6,b-.8,8,1.3],['wardrobe',r-18.5,t+1.4,6.6,2.65]
   ])circuit.props.push({type,x,y,w,h,cutdown:type==='wall'&&(x<l||y>b)});
   return circuit;
 }
 function legs(o){
   return [-1,1].flatMap(j=>[-1,1].map(i=>({x:o.x+i*o.w*.42,y:o.y+j*o.h*.42,w:.17,h:.17})));
 }
 function surfaceHeight(p,surfaces){
   let z=0;
   for(const s of surfaces){
     const x=p.x-s.x,y=p.y-s.y;
     if(Math.abs(x)>s.w/2+1e-9||Math.abs(y)>s.h/2+1e-9)continue;
     const u=s.axis==='y'?y/s.h+.5:x/s.w+.5;
     const h=Array.isArray(s.z)?s.z[0]+(s.z[1]-s.z[0])*clamp(u,0,1):s.z;
     z=Math.max(z,h);
   }
   return z;
 }
 function height(p,props,surfaces){
   if(surfaces)return surfaceHeight(p,surfaces);
   let z=0;
   for(const o of props){
     if(o.type!=='bridge'||!(o.w>0&&o.h>0)||Math.abs(p.y-o.y)>o.h/2)continue;
     const t=(p.x-o.x)/o.w+.5;
     if(t<0||t>1)continue;
     z=Math.max(z,(o.z??1)*Math.min(1,t/.3,(1-t)/.3));
   }
   return z;
 }
 function rect(x,y,o,r){
   const dx=x-o.x,dy=y-o.y;
   const corner=o.corner??0,w=o.w/2-corner,h=o.h/2-corner;
   const nx=dx-clamp(dx,-w,w),ny=dy-clamp(dy,-h,h);
   const d=Math.hypot(nx,ny);
   if(d>=r+corner)return;
   if(d>1e-10)return {x:nx/d,y:ny/d};
   const ax=o.w/2-Math.abs(dx),ay=o.h/2-Math.abs(dy);
   return ax<ay?{x:dx<0?-1:1,y:0}:{x:0,y:dy<0?-1:1};
 }
 function circle(x,y,o,r){
   const radius=o.radius??Math.min(o.w,o.h)/2;
   const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy);
   if(d<radius+r)return {x:d?dx/d:1,y:d?dy/d:0};
 }
 function jumpOpening(p,jump){
   if(!jump)return false;
   const xAxis=jump.axis==='x';
   return xAxis?Math.cos(p.a)>0&&p.x<=jump.x+1e-8&&Math.abs(p.y-jump.y)+carReach(p.a,1,0)<=jump.width/2:
     Math.sin(p.a)>0&&p.y<=jump.y+1e-8&&Math.abs(p.x-jump.x)+carReach(p.a,0,1)<=jump.width/2;
 }
 function edgeContact(p,surfaces,jump){
   const ax=carAxle*Math.cos(p.a),ay=carAxle*Math.sin(p.a);
   for(const s of surfaces){
     if(Math.abs(p.x-s.x)>s.w/2+.51||Math.abs(p.y-s.y)>s.h/2+.51)continue;
     for(const horizontal of [false,true]){
       const center=horizontal?s.y:s.x,out=horizontal?s.h/2:s.w/2;
       const along=horizontal?s.x:s.y,half=horizontal?s.w/2:s.h/2;
       const normalCoord=horizontal?p.y:p.x,alongCoord=horizontal?p.x:p.y;
       const normalAxle=horizontal?ay:ax,alongAxle=horizontal?ax:ay;
       for(const edge of [center-out,center+out]){
         if(Math.abs(normalCoord-edge)>.51)continue;
         const xJump=jump?.axis==='x';
         const opening=jump&&horizontal!==xJump&&Math.abs(edge-(xJump?jump.x:jump.y))<1e-8&&normalCoord<=edge+1e-8;
         for(const shift of [1,0,-1]){
           const side=alongCoord+shift*alongAxle;
           let near=clamp(side,along-half+1e-5,along+half-1e-5);
           // The aperture is open to each part of the footprint as it
           // reaches the edge. Takeoff is validated on the centre crossing.
           const jumpSide=xJump?jump?.y:jump?.x;
           if(opening&&Math.abs(near-jumpSide)<jump.width/2)
             near=jumpSide+(near<jumpSide?-1:1)*jump.width/2;
           if(Math.hypot(side-near,normalCoord+shift*normalAxle-edge)>=carRadius)continue;
           // A common edge is drivable where the adjacent surfaces meet at the same height.
           const low=horizontal?{x:near,y:edge-1e-5}:{x:edge-1e-5,y:near};
           const high=horizontal?{x:near,y:edge+1e-5}:{x:edge+1e-5,y:near};
           if(Math.abs(surfaceHeight(low,surfaces)-surfaceHeight(high,surfaces))<.001)continue;
           const sign=normalCoord<edge?-1:1;
           return horizontal?{x:0,y:sign}:{x:sign,y:0};
         }
       }
     }
   }
 }
 function contact(p,props,surfaces,jump){
   const edge=surfaces&&edgeContact(p,surfaces,jump);
   if(edge)return edge;
   for(const o of props){
     if(surfaces&&o.driveSurface)continue;
     if(!(o.w>0&&o.h>0)||Math.abs(p.x-o.x)>o.w/2+.6||Math.abs(p.y-o.y)>o.h/2+.6)continue;
     if(o.type==='solid'){
       const z=p.z??height(p,props,surfaces);
       // The vehicle can pass below or above a raised object.
       if(z>=o.z1-1e-9||z+.36<=o.z0+1e-9)continue;
     }
     const supports=o.supports??((o.type==='table'||o.type==='chair')?legs(o):null);
     for(const shift of [carAxle,0,-carAxle]){
       const x=p.x+shift*Math.cos(p.a),y=p.y+shift*Math.sin(p.a);
       let n;
       if(supports){
         for(const s of supports){
           n=s.radius?circle(x,y,s,carRadius):rect(x,y,s,carRadius);
           if(n)return n;
         }
       }else if(o.type==='bridge'){
         // The ramps open at the two ends. Their sides and the platform are solid.
         const side=o.y+(y>=o.y?1:-1)*o.h/2;
         if(x>o.x-o.w/2&&x<o.x+o.w/2&&Math.abs(y-side)<carRadius)
           return {x:0,y:(p.y>=o.y?1:-1)*(Math.abs(p.y-o.y)>o.h/2?1:-1)};
       }else if(['clay','ball','blocks','bear'].includes(o.type)||(o.type==='solid'&&o.radius)){
         n=circle(x,y,o,carRadius);
       }else n=rect(x,y,o,carRadius);
       if(n)return n;
     }
   }
 }
 return {legs,height,contact,furnish,carReach,cornerCurb,jumpOpening,rampBonus};
})();
if(typeof module!=='undefined')module.exports=World;
