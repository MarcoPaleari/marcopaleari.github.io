(() => {
  const panel = document.querySelector('#tutorial');
  const content = document.querySelector('#tutorialContent');
  const preference = 'lego-tutorial-dismissed';
  let phase = 'welcome';
  let lesson = false;
  const diagram = `<svg class="diagram" viewBox="0 0 220 70" role="img" aria-label="Traiettoria curva: trascina il bersaglio lungo la fascia"><path d="M18 60 A100 100 0 0 1 159 14 L143 35 A74 74 0 0 0 44 60Z" fill="#d7b05a" opacity=".32" stroke="#e9c574" stroke-width="2"/><path d="M29 60 Q65 6 148 24" fill="none" stroke="#ffe49a" stroke-width="3" stroke-dasharray="5 5"/><path d="m139 16 11 8-12 5" fill="none" stroke="#ffe49a" stroke-width="3"/><circle cx="150" cy="24" r="8" fill="none" stroke="#fff" stroke-width="2"/><path d="M190 56 160 30m0 0 3 12m-3-12 12 3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
  function show(title, body, options = '') {
    content.innerHTML = `<span class="eyebrow">Scuola di guida</span><h2>${title}</h2>${body}${options}`;
    panel.hidden = false;
  }
  function remember() { try { localStorage.setItem(preference, '1'); } catch (_) {} }
  function close() { lesson = false; panel.hidden = true; remember(); }
  function welcome() {
    phase = 'welcome'; lesson = false;
    show('Pronti a partire?', '<p>Impara a guidare con due gare brevi, oppure scegli subito la tua gara.</p>', '<div class="actions"><button class="action" data-do="first">INIZIA LA SCUOLA</button><button class="action secondary" data-do="free">GARA LIBERA</button></div>');
  }
  function first() {
    try { window.LegoRace.start({track:'Cameretta', laps:1, vehicle:'monoposto', players:2, singleModel:true}); }
    catch (_) { show('Un momento', '<p>Attendi la fine della mossa prima di iniziare la scuola.</p>', '<div class="actions"><button class="action" data-do="first">RIPROVA</button></div>'); return; }
    lesson = true; phase = 'gear';
    show('Scegli una marcia', '<p>La marcia decide quanto lontano puoi arrivare. Tocca una marcia disponibile.</p><p class="hint">Tocca una marcia nei comandi</p>');
  }
  function secondChoice() {
    lesson = false; phase = 'choice';
    show('Una nuova sfida', '<p>Nel Perimetro corri un giro contro due piloti. Il VW T1 azzurro è pronto a scendere in pista: scegli il tuo veicolo.</p>', '<div class="vehicles"><button data-do="f1"><img src="f1-compact.webp" alt="">Ferrari F1</button><button data-do="t1"><img src="t1-compact.webp" alt="">VW T1</button></div><div class="actions"><button class="action secondary" data-do="free">GARA LIBERA</button></div>');
  }
  function second(vehicle) {
    try { window.LegoRace.start({track:'Perimetro', laps:1, vehicle, players:3, singleModel:false}); }
    catch (_) { show('Un momento', '<p>Attendi la fine della mossa e riprova.</p>', '<div class="actions"><button class="action" data-do="choice">SCEGLI VEICOLO</button></div>'); return; }
    lesson = true; phase = 'second';
    show('Perimetro', '<p>Ora prova da solo: scegli la marcia, mira e muovi. Buona gara!</p>', '<div class="actions"><button class="action secondary" data-do="hide">HO CAPITO</button></div>');
  }
  document.querySelector('#tutorialClose').addEventListener('click', close);
  document.querySelector('#tutorialOpen').addEventListener('click', welcome);
  content.addEventListener('click', event => {
    const action = event.target.closest('[data-do]')?.dataset.do;
    if (action === 'first') first();
    if (action === 'free') close();
    if (action === 'choice') secondChoice();
    if (action === 'f1') second('monoposto');
    if (action === 't1') second('t1');
    if (action === 'hide') panel.hidden = true;
  });
  window.addEventListener('lego-race-gear', () => {
    if (!lesson || phase !== 'gear') return;
    phase = 'lock'; show('Conferma la marcia', '<p>Premi il pulsante giallo per confermare la marcia scelta.</p><p class="hint">Premi il pulsante giallo nei comandi</p>');
  });
  window.addEventListener('lego-race-lock', () => {
    if (!lesson || phase !== 'lock') return;
    phase = 'aim'; show('Disegna la traiettoria', `${diagram}<p>Trascina il bersaglio nella fascia: scegli direzione e distanza della mossa.</p><p class="hint">Trascina il bersaglio sulla pista</p>`);
  });
  window.addEventListener('lego-race-aim', () => {
    if (!lesson || phase !== 'aim') return;
    phase = 'move'; show('Pronto a muovere', '<p>Quando la traiettoria ti convince, premi MUOVI.</p><p class="hint">Premi MUOVI nei comandi</p>');
  });
  window.addEventListener('lego-race-move', () => {
    if (!lesson || phase !== 'move') return;
    phase = 'curve'; show('Affronta la curva', `${diagram}<p>Segui il percorso e adatta direzione e distanza a ogni turno. In curva una marcia più bassa ti lascia più controllo.</p><p class="hint">Continua fino al traguardo!</p>`);
  });
  window.addEventListener('lego-race-finished', event => {
    if (!lesson) return;
    if (event.detail.track === 'Cameretta') { phase = 'between'; show('Prima gara completata!', '<p>Hai imparato le basi. Il prossimo giro è sul Perimetro, con tre piloti.</p>', '<div class="actions"><button class="action" data-do="choice">CONTINUA</button><button class="action secondary" data-do="free">GARA LIBERA</button></div>'); }
    else if (event.detail.track === 'Perimetro') { lesson = false; phase = 'done'; remember(); show('Scuola completata!', '<p>Ora scegli la tua prossima gara: prova Incrocio o Volo dal menu dei circuiti.</p>', '<div class="actions"><button class="action" data-do="free">GARA LIBERA</button></div>'); }
  });
  let dismissed = false; try { dismissed = localStorage.getItem(preference) === '1'; } catch (_) {}
  if (!dismissed && !/^#replay=/.test(location.hash)) welcome();
})();
