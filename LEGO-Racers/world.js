const World=(()=>{
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
 const carRadius=.235,carAxle=.27;
 function carReach(angle,dx,dy){
   return carRadius+carAxle*Math.abs(Math.sin(angle)*dx-Math.cos(angle)*dy);
 }
 function cornerCurb(o,dx,dy,unit){
   const inner=o.type==='ball'?Math.min(o.w,o.h)/2:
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
 function height(p,props){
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
 function contact(p,props){
   for(const o of props){
     if(!(o.w>0&&o.h>0)||Math.abs(p.x-o.x)>o.w/2+.6||Math.abs(p.y-o.y)>o.h/2+.6)continue;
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
       }else if(['clay','ball','bear'].includes(o.type)){
         n=circle(x,y,o,carRadius);
       }else n=rect(x,y,o,carRadius);
       if(n)return n;
     }
   }
 }
 return {legs,height,contact,furnish,carReach,cornerCurb};
})();
if(typeof module!=='undefined')module.exports=World;
