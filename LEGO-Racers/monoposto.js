'use strict';
function monoposto({block,tube}){
 const red=0xe5101b,dark=0x20232b,white=0xf5f2e7,yellow=0xffc510;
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
}
