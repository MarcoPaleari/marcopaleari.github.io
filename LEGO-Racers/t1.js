'use strict';
// Six studs across. The upright front and split windshield point along +X.
function camper({block,tube,face}){
 const teal=0x00b8b2,deep=0x03787c,cream=0xfff4d6,glass=0x244764,black=0x1e222b,silver=0xb7c7cc;
 block(0,0,.6,10.8,4.4,.62,black);
 block(0,0,1.54,11,5.5,1.4,teal);
 block(0,0,2.93,11,5.5,.25,cream);
 block(0,0,3.15,10.9,5.35,1.52,cream);
 for(const s of [-1,1]){
   block(.1,2.48*s,.79,4.1,.55,.83,teal);
   for(const x of [-4.94,4.94])block(x,2.42*s,.79,1.1,.65,.83,teal);
   for(const x of [-3.24,3.24]){
     const y=2.37*s;
     tube(x,y+.51,1.04,1.04,1.02,black,true,28);
     tube(x,y+.54,1.04,.69,1.08,cream,true);
     tube(x,y+.57,1.04,.43,1.14,silver,true);
   }
   for(const x of [-4,-1.45,1.1,3.75]){
     block(x,2.68*s,3.26,2.26,.1,1.28,glass);
     block(x,2.69*s,4.31,2.08,.12,.1,0x88bfcc);
   }
   block(2.42,2.75*s,1.58,.05,.05,1.32,deep);
   block(2.87,2.78*s,2.55,.47,.09,.11,silver);
   block(5.47,s*1.29,3.26,.19,2.31,1.29,glass);
   block(-5.45,s*1.27,3.31,.14,2.23,1.12,glass);
   block(-5.53,s*2.13,1.52,.16,.53,.74,0xcf2012);
   block(5.53,s*2.03,1.75,.24,.63,.61,cream);
   block(5.56,s*2.07,2.57,.18,.49,.21,0xff9612);
   block(5.12,s*2.93,3.16,.39,.39,.43,black);
   block(5.67*s,0,.78,.47,5.84,.46,cream);
 }
 // Front V, badge and split windscreen centre pillar.
 block(5,0,.98,1,4,.65,teal);
 face([[5.56,-2.61,3.12],[5.56,0,1.32],[5.56,2.61,3.12]],cream);
 block(5.6,0,2.19,.12,.58,.52,deep);
 block(5.68,0,2.29,.08,.28,.29,cream);
 block(0,0,4.65,11,5.6,.37,cream);
 block(0,0,5,10,5,.3,cream,true);
 // Luggage rack with a leather case and a rolled blue sleeping bag.
 for(const s of [-1,1]){
   block(-1.9,s*1.99,5.54,5,.16,.23,silver);
   block(-1.9+2.42*s,0,5.54,.16,4,.23,silver);
 }
 block(-2.87,0,5.48,2.35,3.6,.92,0xb85d24);
 for(const y of [-1.12,1.12])block(-2.87,y,5.49,2.4,.18,.98,0x633319);
 tube(-.68,1.78,6,.56,3.56,0x1977cc,true);
 for(const y of [-1.1,1.1])tube(-.68,y+.13,6,.59,.26,cream,true);
}
