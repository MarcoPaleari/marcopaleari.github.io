// Wax crayon marks in a 256 × 96 label, with the top toward the jump.
const RampInk=(()=>{
 const digits={
   '+':[[[.12,.52],[.87,.48]],[[.48,.13],[.53,.88]]],
   '1':[[[.17,.30],[.54,.12],[.50,.88]],[[.19,.9],[.85,.88]]],
   '2':[[[.13,.27],[.30,.12],[.68,.11],[.87,.29],[.76,.46],[.18,.87],[.88,.89]]],
   '3':[[[.13,.17],[.63,.11],[.84,.27],[.53,.48],[.82,.58],[.82,.78],[.58,.91],[.13,.84]]]
 };
 function draw(ctx,bonus){
   let seed=139;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   const chars=('+'+bonus).split('');
   const width=72,gap=12,left=(256-(chars.length*(width+gap)-gap))/2;
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
   chars.forEach((ch,i)=>{
     const paths=digits[ch]||digits['3'];
     for(const path of paths){
       const pts=path.map(([x,y])=>[left+i*(width+gap)+x*width,8+y*80]);
       for(let pass=0;pass<4;pass++){
         ctx.beginPath();
         pts.forEach(([x,y],j)=>ctx[j?'lineTo':'moveTo'](x+(rand()-.5)*3,y+(rand()-.5)*3));
         const wax=ch==='+'?['#22518e','#2864ad','#3980c0','#294d91']:
           i%2===0?['#226344','#298153','#3e9559','#245d42']:['#a72926','#be342a','#d54432','#a32c25'];
         ctx.strokeStyle=wax[pass];
         ctx.globalAlpha=.72;ctx.lineWidth=7-pass*.8;ctx.stroke();
       }
       for(let j=1;j<pts.length;j++)for(let n=0;n<65;n++){
         const t=rand(),a=pts[j-1],b=pts[j];
         ctx.globalAlpha=.65;ctx.fillStyle=rand()<.5?'#e78253':'#9b251e';
         ctx.fillRect(a[0]+(b[0]-a[0])*t+(rand()-.5)*8,a[1]+(b[1]-a[1])*t+(rand()-.5)*8,1+rand()*2,1+rand()*2);
       }
     }
   });
   ctx.restore();
 }
 return {draw};
})();
