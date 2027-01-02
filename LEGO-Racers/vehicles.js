(function (root) {
  "use strict";
  let f1Model, t1Model, porscheModel, gtoModel;
  const Vehicles = {
    monoposto: {
      name: "Ferrari F1",
      get model() { return f1Model ??= sheetModel("f1.webp", monoposto); },
      audio: "monoposto",
      drive: {
        // [min lunghezze, max lunghezze, angolo di offset in gradi]
        gears: [
          [1, 2.2, 50], [2, 3.4, 37.5], [3.2, 4.7, 25],
          [4.6, 6, 17], [5.95, 7.3, 10], [7.25, 8.8, 6]
        ],
        // Costi in punti percentuali; estensioni in lunghezze o gradi.
        turbo: { cost: 10, extra: 1 },
        brake: { cost: 10, extra: 1 },
        steer: { cost: 5, extra: 7.5 }
      }
    },
    t1: {
      name: "VW T1",
      get model() { return t1Model ??= sheetModel("t1.webp", camper); },
      audio: "t1",
      drive: {
        gears: [
          [1, 2.1, 52.5], [1.8, 3.1, 40], [2.7, 4.1, 30],
          [3.7, 5.1, 22.5], [4.7, 6.1, 14]
        ],
        turbo: { cost: 10, extra: 1 },
        brake: { cost: 10, extra: 1 },
        steer: { cost: 5, extra: 7.5 }
      }
    },
    ferrari288gto: {
      name: "Ferrari 288 GTO",
      get model() { return gtoModel ??= sheetModel("gto.webp", ({block,tube,face}) => {
        const red=0xc71924,light=0xe52b34,dark=0x20232b,glass=0x263e50;
        block(0,0,.7,10.8,4.6,.65,dark);
        block(0,0,1.3,11.8,5.3,.85,red);
        block(-.6,0,2.1,5.5,4.1,.35,red);
        face([[2.15,-2,2.45],[2.15,2,2.45],[.5,1.75,3.65],[.5,-1.75,3.65]],glass);
        face([[-3.4,2,2.45],[-3.4,-2,2.45],[-2.2,-1.75,3.65],[-2.2,1.75,3.65]],dark);
        for(const s of [-1,1]){
          const side=[[-3.4,s*2,2.45],[2.15,s*2,2.45],[.5,s*1.75,3.65],[-2.2,s*1.75,3.65]];
          face(s>0?side.reverse():side,glass);
          block(-2.2,s*2.08,2.35,.2,.17,1.08,red);
          block(-3.8,s*2.65,1.75,1.45,.12,.43,dark);
          block(4.8,s*1.65,2.15,.85,.85,.13,light);
          block(-5.65,s*1.7,1.85,.22,.85,.32,0xad281e);
        }
        block(-.85,0,3.65,2.8,3.6,.22,light);
        for(let x=-5.3;x<-3.5;x+=.32)block(x,0,2.16,.14,3.2,.09,dark);
        for (const x of [-3.65,3.65]) for (const s of [-1,1]){
          tube(x,s*2.35+.4,1.05,1.05,.8,dark,true,20);
          tube(x,s*2.35+.42,1.05,.6,.84,0x92999d,true,20);
        }
      }); },
      audio: "ferrari288gto",
      drive: {
        gears: [
          [1, 2.1, 51], [1.9, 3.3, 38], [3.1, 4.5, 28],
          [4.3, 5.7, 20.5], [5.5, 6.9, 14], [6.7, 7.9, 10]
        ],
        turbo: { cost: 10, extra: 1 },
        brake: { cost: 10, extra: 1 },
        steer: { cost: 5, extra: 7.5 }
      }
    },
    mustang: {
      name: "Ford Mustang 10265",
      get model() { return this._model ??= sheetModel("mustang-race.webp", ({block,tube})=>{
        block(0,0,.7,12,5,.9,0x193232);block(0,0,1.5,12,5,1,0x193232);
        block(-.5,0,2.5,5,4,1.2,0x263e50);block(-.5,0,3.7,3.5,3.8,.2,0x193232);
        for(const x of [-3.8,3.8])for(const y of [-2.5,2.5])tube(x,y,1,1,.7,0x20232b,true);
      }); },
      audio: "mustang",
      drive: {
        gears: [[1,2.8,52],[2.6,4.2,34],[4,6.2,21],[5.9,7.3,12]],
        turbo: {cost:10,extra:1}, brake: {cost:10,extra:1}, steer: {cost:5,extra:7.5}
      }
    },
    porsche964: {
      name: "Porsche 911 Turbo",
      get model() { return porscheModel ??= sheetModel('turbo-race.webp',buildPorsche964); },
      audio: "porsche964",
      drive: {
        gears: [
          [1, 2.1, 51], [1.9, 3.2, 39], [3, 4.3, 29],
          [4.1, 5.4, 22], [5.2, 6.7, 15]
        ],
        turbo: { cost: 10, extra: 1 },
        brake: { cost: 10, extra: 1 },
        steer: { cost: 5, extra: 7.5 }
      }
    }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Vehicles;
  else root.Vehicles = Vehicles;
})(globalThis);

