// Dati audio del prototipo. File JS per funzionare anche da file:// senza server.
globalThis.RaceAudio = {
  master: .22,
  vehicle: 'monoposto',
  engines: {
    monoposto: {
      // Frequenza di partenza e di picco per ciascuna delle sei marce (Hz).
      start: [102,120,138,155,173,191],
      peak:  [211,242,273,305,336,368],
      // Rapporto di frequenza, volume, forma d'onda.
      layers: [[.5,.14,'triangle'],[1,.24,'triangle'],[2,.115,'sawtooth'],
               [3,.085,'sine'],[4.012,.045,'triangle'],[6,.022,'sine']],
      volume: 1.15, turboPitch: 1.12, cutoff: 2100
    }
  },
  shift: {volume:.28, pitch:310, step:24},
  limit: {volume:.18, pitch:700},
  crash: {volume:.6, pitch:150, pieces:5},
  finish: {
    bpm: 146,
    // Ogni nota è [inizio in battiti, nota MIDI, durata in battiti].
    voices: [
      {wave:'triangle',volume:.33,notes:[
        [0,74,.65],[.5,78,.6],[1,81,.8],[1.75,83,.4],[2,86,1.1],
        [3,81,.55],[3.5,85,.55],[4,86,2.4]]},
      {wave:'sine',volume:.22,notes:[
        [0,50,1.4],[1,57,1.3],[2,55,1.5],[3,57,1.2],[4,50,2.8],[4,62,2.5]]},
      {wave:'triangle',volume:.14,notes:[
        [0,66,.85],[1,69,.9],[2,71,1.2],[3,73,1],[4,78,2.2],[4,81,2.3],[4.12,93,1.5]]}
    ]
  }
};
