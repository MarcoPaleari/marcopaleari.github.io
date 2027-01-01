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
          [1, 2.2, 50], [2, 3.4, 37.5], [3.2, 4.7, 27.5],
          [4.5, 6, 20], [5.8, 7.3, 12.5], [7.1, 8.8, 7.5]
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
      get model() { return gtoModel ??= sheetModel("gto.webp", ({block,tube}) => {
        block(0,0,.7,10.8,4.6,.65,0x20232b);
        block(0,0,1.3,11.8,5.3,.85,0xc71924);
        block(-.6,0,2.1,5.5,4.1,1.4,0x263e50);
        block(-.6,0,3.5,3.7,3.6,.22,0xc71924);
        for (const x of [-3.1,3.1]) for (const s of [-1,1])
          tube(x,s*2.35+.4,1.05,1.05,.8,0x202124,true,20);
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
