// Room driver preferences. The engine defines all legal distances, angles and gears.
// Apex distances and trafficMargin are in car lengths. TurnIn delays the apex
// within the bend, and exitGear rewards carrying a higher gear out of a bend.
// Smoothness penalizes a change from the previous steering angle; corrections
// adds a penalty when steering reverses. Zero keeps both penalties inactive.
// TrafficPenalty controls how strongly the driver leaves room ahead of rivals.
const RoomDrivers={
 1:{
   apex:{inside:.85,wide:0,turnIn:0},
   exitGear:.12,
   cleanliness:{smoothness:0,corrections:0},
   caution:{trafficMargin:.82,trafficPenalty:3}
 },
 2:{
   apex:{inside:.25,wide:1.55,turnIn:1.3},
   exitGear:.34,
   cleanliness:{smoothness:0,corrections:0},
   caution:{trafficMargin:.82,trafficPenalty:3}
 }
};
if(typeof module!=='undefined')module.exports=RoomDrivers;
