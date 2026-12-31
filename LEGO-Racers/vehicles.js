(function (root) {
  "use strict";
  let f1Model, t1Model, porscheModel;
  const Vehicles = {
    monoposto: {
      name: "Ferrari F1",
      get model() { return f1Model ??= sheetModel("f1.webp", monoposto); },
      audio: "monoposto",
      drive: {
        // [min lunghezze, max lunghezze, angolo di offset in gradi]
        gears: [
          [1, 2.2, 50], [2, 3.2, 37.5], [3, 4.2, 27.5],
          [4, 5.2, 20], [5, 6.2, 12.5], [6, 7.2, 7.5]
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
