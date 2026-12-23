// Dati audio del prototipo. File JS per funzionare anche da file:// senza server.
globalThis.RaceAudio = {
  master: .22,
  vehicle: 'monoposto',
  engines: {
    monoposto: {
      // Regime al via e intervallo di frequenze sotto carico (Hz).
      launch: 84,
      cruise: [176,198,219,238,254,270],
      peak:   [246,275,302,325,348,369],
      upshift: .82, downshift: 1.16,
      // Armoniche di scarico e trasmissione della monoposto.
      layers: [[.5,.16,'triangle'],[1,.26,'sawtooth'],[2,.13,'triangle'],
               [3.006,.095,'sine'],[4,.065,'sine'],[6.015,.028,'sine']],
      volume: 1.2, turboPitch: 1.1, cutoff: 2450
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
