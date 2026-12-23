// Units: car lengths. Gates are crossed in the direction (dx,dy).
const Circuit={
 gates:[
  [5,0,1,0,5],[31,0,1,0,6],[45.5,8,0,1,3.8],
  [38,16,-1,0,5],[28,13.5,-1,0,3.6],[5,16,-1,0,6],[0,0,1,0,5]
 ].map(([x,y,dx,dy,width])=>({x,y,dx,dy,width})),
 props:[
  ['book',2,3.6,3,2],['brick',4,-3.3,1.8,.9],['pencil',9,2.4,5,.45],
  ['box',17,-3.5,4,3],['book',24,3.2,3,2],['brick',31,-4,2,1],
  ['pencil',35,3.6,6,.45],['box',41.5,4.6,4,4],['brick',47.9,8,1,2],
  ['book',42,8,3,2.4],['pencil',48.5,12,.45,5],['brick',44,13,2,1],
  ['book',38,12,3,2],['box',36,19.5,3,2],['pencil',32,12,.5,4],
  ['book',28,16.9,4,2.6],['brick',28,11,2,1],['box',23,12,3,3],
  ['pencil',20,18.3,6,.45],['book',13,14,3,2],['box',6,11,4,3],
  ['brick',4,19.7,2,1],['book',-1,12,3,2],['box',-7,14,3,3],
  ['pencil',-2,7,.5,5],['brick',-6,4,1,2],['book',-2,-3.7,3,2]
 ].map(([type,x,y,w,h])=>({type,x,y,w,h}))
};
if(typeof module!=='undefined')module.exports=Circuit;
