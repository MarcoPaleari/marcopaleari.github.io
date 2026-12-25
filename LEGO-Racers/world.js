const World=(()=>{
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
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
   const nx=dx-clamp(dx,-o.w/2,o.w/2),ny=dy-clamp(dy,-o.h/2,o.h/2);
   const d=Math.hypot(nx,ny);
   if(d>=r)return;
   if(d>1e-10)return {x:nx/d,y:ny/d};
   const ax=o.w/2-Math.abs(dx),ay=o.h/2-Math.abs(dy);
   return ax<ay?{x:dx<0?-1:1,y:0}:{x:0,y:dy<0?-1:1};
 }
 function contact(p,props){
   const r=.235;
   for(const o of props){
     if(!(o.w>0&&o.h>0)||Math.abs(p.x-o.x)>o.w/2+.6||Math.abs(p.y-o.y)>o.h/2+.6)continue;
     for(const shift of [.27,0,-.27]){
       const x=p.x+shift*Math.cos(p.a),y=p.y+shift*Math.sin(p.a);
       let n;
       if(o.type==='table'||o.type==='chair'){
         for(const leg of legs(o)){n=rect(x,y,leg,r);if(n)return n}
       }else if(o.type==='bridge'){
         // The ramps open at the two ends. Their sides and the platform are solid.
         {
           const side=o.y+(y>=o.y?1:-1)*o.h/2;
           if(x>o.x-o.w/2&&x<o.x+o.w/2&&Math.abs(y-side)<r)
             return {x:0,y:Math.sign(p.y-o.y)*(Math.abs(p.y-o.y)>o.h/2?1:-1)};
         }
       }else if(['clay','ball','bear'].includes(o.type)){
         const radius=Math.min(o.w,o.h)/2,dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy);
         if(d<radius+r)n={x:d?dx/d:1,y:d?dy/d:0};
       }else n=rect(x,y,o,r);
       if(n)return n;
     }
   }
 }
 return {legs,height,contact,furnish};
})();
if(typeof module!=='undefined')module.exports=World;
