(() => {
  const api = window.LegoReplay;
  if (!api) return;
  const dialog = document.querySelector('#replays');
  const list = document.querySelector('#replayList');
  const message = document.querySelector('#replayMessage');
  const controls = document.querySelector('#replayControls');
  const say = text => { message.textContent = text; };
  const button = (label, action) => {
    const el = document.createElement('button'); el.textContent = label;
    el.addEventListener('click', async () => {
      try { await action(); } catch (error) { say(error.message || 'Operazione non riuscita.'); }
    });
    return el;
  };
  function render() {
    list.replaceChildren();
    const records = api.list();
    if (!records.length) {
      const empty = document.createElement('li'); empty.textContent = 'Nessuna gara salvata.'; list.append(empty);
    }
    for (const record of records) {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const date = new Date(record.createdAt);
      const track = record.trackName || `Circuito ${record.track + 1}`;
      title.textContent = `${track} · ${Number.isNaN(date.getTime()) ? '' : date.toLocaleString('it-IT')}`;
      item.append(title,
        button('RIVEDI', () => { api.play(record.id); dialog.close(); }));
      if (window.LegoCloud?.available()) item.append(button('CONDIVIDI', async () => {
        const url = await window.LegoCloud.share(api.load(record.id));
        try { await navigator.clipboard.writeText(url); say('Link copiato.'); }
        catch { prompt('Copia il link della gara:', url); }
      }));
      list.append(item);
    }
  }
  const pause = button('PAUSA', () => { const s = api.status(); s.paused ? api.resume() : api.pause(); });
  const seek = document.createElement('input'); seek.type = 'range'; seek.min = '0'; seek.setAttribute('aria-label', 'Scegli movimento');
  const pilot = document.createElement('select'); pilot.setAttribute('aria-label','Camera replay');
  const followTarget=()=>pilot.value==='leader'?'leader':Number(pilot.value);
  pilot.addEventListener('change',()=>api.follow(followTarget()));
  const follow = button('SEGUI',()=>api.follow(followTarget()));
  seek.addEventListener('input', () => api.seek(Number(seek.value)));
  controls.insertBefore(pilot, controls.lastElementChild);
  controls.insertBefore(follow, controls.lastElementChild);
  controls.insertBefore(pause, controls.lastElementChild); controls.insertBefore(seek, controls.lastElementChild);
  let selectedTarget;
  const update = status => {
    render();
    controls.hidden = !status.playing;
    document.querySelector('#replayNotice').hidden = status.backup !== 'error';
    if (status.backup === 'error') say('Salvataggio online non riuscito.');
    pause.textContent = status.paused ? 'RIPRENDI' : 'PAUSA';
    if(pilot.options.length!==status.pilots+1){
      pilot.replaceChildren();
      const leader=document.createElement('option');leader.value='leader';leader.textContent='Leader';pilot.append(leader);
      for(let i=0;i<status.pilots;i++){
        const option=document.createElement('option');option.value=String(i);
        option.textContent=i===0?'Giocatore':'Pilota '+(i+1);pilot.append(option);
      }
    }
    const target=status.mode==='leader'?'leader':String(status.pilot);
    if(selectedTarget!==target||!status.playing){pilot.value=target;selectedTarget=target}
    follow.disabled=!status.playing;
    seek.max = String(Math.max(0, status.total - 1)); seek.value = String(status.index);
  };
  api.onChange(update);
  document.querySelector('#replaysOpen').addEventListener('click', () => { say(window.LegoCloud?.available() ? '' : 'Salvataggio online non disponibile.'); render(); dialog.showModal(); });
  document.querySelector('#replaysClose').addEventListener('click', () => dialog.close());
  document.querySelector('#replayStop').addEventListener('click', () => api.stop());
  const restore = document.querySelector('#replayRestore');
  restore.disabled = !window.LegoCloud?.available();
  restore.addEventListener('click', async () => {
    try {
      const records = await window.LegoCloud.restore();
      for (const record of records) api.import(record);
      render(); say(records.length ? 'Gare caricate.' : 'Nessuna gara online.');
    } catch (error) { say(error.message || 'Caricamento non riuscito.'); }
  });
  const match = location.hash.match(/^#replay=([a-f0-9]{64})$/);
  if (match && window.LegoCloud?.available()) {
    render(); dialog.showModal(); say('Hai ricevuto una gara condivisa.');
    const importButton = button('IMPORTA GARA CONDIVISA', async () => {
      const record = await window.LegoCloud.importLink(location.href);
      api.import(record);
      await window.LegoCloud.backup(record);
      history.replaceState(null, '', location.pathname + location.search); importButton.remove(); render(); say('Gara importata.');
    });
    document.querySelector('.replay-actions').append(importButton);
  }
})();
