// Units: car lengths. Gates are crossed in the direction (dx,dy).
const Circuit={
 name:'Parquet',
 // Racing line anchors [x, y, heading in degrees, suggested gear].
 lineAI:[[0,0,0,0],
  [2.5,0,0,1],
  [6,0,0,2],
  [10.5,0,0,3],
  [16,0,0,4],
  [22.5,0,0,5],
  [30,0,0,6],
  [35,0,0,5],
  [39,0,0,4],
  [42,0,0,3],
  [44,0,0,2],
  [45.5,1.5,90,1],
  [45.5,4.5,90,2],
  [45.5,8.5,90,3],
  [45.5,12,90,3],
  [45.5,14.5,90,2],
  [44,16,180,1],
  [41,16,180,2],
  [37,16,180,3],
  [34,16,180,2],
  [31,14.757,225,2],
  [28,13.515,180,2],
  [25,14.757,135,2],
  [22,16,180,2],
  [18,16,180,3],
  [13,16,180,4],
  [7,16,180,5],
  [2,16,180,4],
  [-1,16,180,3],
  [-2.5,16,180,2],
  [-4,14.5,270,1],
  [-4,11.5,270,2],
  [-4,7.5,270,3],
  [-4,4,270,3],
  [-4,1.5,270,2],
  [-2.5,0,360,1],
  [0.5,0,360,2]],
 bounds:[-8,49,-7,21],
 line:'M0 0H41 Q45.5 0 45.5 4.5 V12 Q45.5 16 41.5 16 H34 C31 16 31 13.5 28 13.5 S25 16 22 16 H0 Q-4 16 -4 12 V4 Q-4 0 0 0 Z',
 arrows:[[1.7,0,0],[17,0,0],[39,0,0],[43.9,.85,.63],[45.5,4,1.57],[45.5,11,1.57],[44.5,15,2.4],[41,16,3.14],[34,16,3.14],[31,14.7,3.8],[25,14.7,2.5],[21,16,3.14],[16,16,3.14],[10,16,3.14],[1,16,3.14],[-3,15,3.95],[-4,10,-1.57],[-4,5,-1.57],[-3,1,-.8]],
 // The bisector points along travel. +1 leaves the landmark on the
 // driver's right, -1 on the left. Only the finish has two endpoints.
 gates:[
   [43.5,2.6,45,1,'Scatola'],
   [45,13.5,135,1,'Cavallino'],
   [28,15.6,180,-1,'Libro'],
   [-2.5,13,225,1,'Quaderno'],
   [-2.24,3.36,315,1,'Pallone']
 ].map(([x,y,degrees,turn,name])=>{
   const a=degrees*Math.PI/180;
   return {x,y,dx:Math.cos(a),dy:Math.sin(a),turn,name};
 }).concat({x:0,y:0,dx:1,dy:0,width:5}),
 // One unit is a model car (roughly 20 cm). Keep the long straight open.
 props:[
  ['table',3.65,0,2.55,4.55],['bridge',8,0,5,3.6,.39],
  // Reading corner and toys next to the bed.
  ['ball',-1.6,4,1.52,1.52],['bear',2.1,-3.45,1.85,1.85],
  ['book',-1.85,12.5,1.3,1],['brick',-1.21,11.67,.22,.11],
  ['box',-.2,10.8,1.85,1.43],
  // A desk against the wall, with a pulled-out chair.
  ['table',17.6,-5.24,6.1,2.95],['chair',15.55,-2.62,2,2],
  ['stack',17.4,-3.08,1.38,1.04],['pencil',18.7,-2.68,.88,.054],
  ['pencil',18.94,-2.52,.79,.05],
  // The play area sits in the middle, away from both straights.
  ['bear',22.4,7.2,2.15,2.15],['ball',24.4,8.35,1.14,1.14],
  ['game',31,8.25,2.12,1.42],['clay',30.35,9.52,.44,.44],
  ['brick',25.3,8.05,.2,.1],['brick',25.51,7.82,.1,.2],
  ['brick',25.24,7.75,.2,.1],
  // Each turn has one physical landmark. No parallel rows of props.
  ['box',42.3,3.6,2.4,2],['horse',43.2,12.5,3.6,2],
  ['book',28,16.14,1.6,1.08]
 ].map(([type,x,y,w,h,z])=>({type,x,y,w,h,z}))
};
(typeof module==='undefined'?World:require('./world')).furnish(Circuit);
if(typeof module!=='undefined')module.exports=Circuit;
