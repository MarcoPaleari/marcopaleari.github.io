(() => {
 const select = document.querySelector('#track');
 const open = document.querySelector('#trackPickerOpen');
 const current = document.querySelector('#trackPickerCurrent');
 const dialog = document.querySelector('#trackPicker');
 const cards = document.querySelector('#trackPickerCards');
 document.querySelector('#trackPickerTitle').textContent = 'Selezione gara';
 const freeTitle=document.querySelector('#freeRaceTitle');
 if(freeTitle)freeTitle.textContent='Gare libere';
 const descriptions = {
  Cameretta: 'Un giro tra i giochi della stanza.',
  'Fuori dalla porta': 'Un breve giro dalla cameretta al corridoio e ritorno.',
  'A tutto gas': 'Un lungo rettilineo nel corridoio per accelerare e sorpassare.',
  'Da camera a camera': 'Attraversa il corridoio e gira nelle due camere prima del ritorno.',
  'Tra letto e scrivania': 'Entra nella camera del fratello e gira attorno al libro vicino al letto.',
  'Il giro della sedia': 'Dopo la sedia affronta una S tra i due libri centrali.',
  Perimetro: 'Giro intorno alla cameretta. Consigliato VW T1.',
  Incrocio: 'Due passaggi che si incontrano al centro.',
  Volo: 'Salta dalla scrivania e risali sul letto.',
  Parquet: 'Un circuito veloce sul pavimento.',
  'Doppio anello': 'Due anelli collegati in un unico giro.'
 };
 const svgNS = 'http://www.w3.org/2000/svg';
 function element(name, attrs) {
  const node = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
 }
 function preview(track) {
  const [left, right, top, bottom] = track.bounds;
  const svg = element('svg', {viewBox: `${left} ${top} ${right-left} ${bottom-top}`, 'aria-hidden': 'true'});
  svg.append(element('path', {d: track.line, class: 'track-preview-road'}));
  svg.append(element('path', {d: track.line, class: 'track-preview-line'}));
  for (const [x, y, angle] of track.arrows.filter((_, i) => i % Math.max(1, Math.ceil(track.arrows.length / 5)) === 0)) {
   svg.append(element('path', {d: 'M-0.7 -0.5 L0.5 0 L-0.7 0.5', transform: `translate(${x} ${y}) rotate(${angle * 180 / Math.PI})`, class: 'track-preview-arrow'}));
  }
  svg.append(element('circle', {cx: 0, cy: 0, r: 0.7, class: 'track-preview-start'}));
  return svg;
 }
 function sync() {
  current.textContent = select.selectedOptions[0]?.textContent || 'Circuito';
  open.disabled = select.disabled;
  for (const card of cards.children) {
   if (!card.dataset.value) continue;
   const selected = card.dataset.value === select.value;
   card.setAttribute('aria-pressed', String(selected));
   card.querySelector('.track-card-status').textContent = selected ? '✓ Scelta' : 'Scegli pista';
  }
  if (select.disabled && dialog.open) dialog.close();
 }
 // The select remains authoritative, including rejected changes and lesson locks.
 const order = ['Cameretta', 'Perimetro', 'Incrocio', 'Volo', 'Fuori dalla porta', 'A tutto gas', 'Da camera a camera', 'Tra letto e scrivania', 'Il giro della sedia'];
 [...select.options].sort((a, b) => {
  const ai = order.indexOf(a.textContent), bi = order.indexOf(b.textContent);
  return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
 }).forEach((option, index) => {
  const data = tracks[Number(option.value)];
  const card = document.createElement('button');
  card.type = 'button'; card.className = 'track-card'; card.dataset.value = option.value;
  const art = document.createElement('div'); art.className = 'track-card-art'; art.append(preview(data));
  const name = document.createElement('strong'); name.textContent = String(index + 1).padStart(2, '0') + ' · ' + data.name;
  const description = document.createElement('span'); description.className = 'track-card-description'; description.textContent = descriptions[data.name] || '';
  const status = document.createElement('span'); status.className = 'track-card-status';
  card.append(art, name, description, status);
  card.addEventListener('click', () => {
   if (select.disabled) return;
   window.Lesson?.openFree();
   select.value = option.value;
   select.dispatchEvent(new Event('change', {bubbles: true}));
   sync(); dialog.close();
  });
  if (data.corridoio && !cards.querySelector('[data-chapter="corridoio"]')) {
   const title = document.createElement('h4'); title.dataset.chapter = 'corridoio';
   title.className = 'track-chapter'; title.textContent = 'Corridoio'; cards.append(title);
  }
  if(data.name==='Da camera a camera'||data.name==='Tra letto e scrivania'){
   const title=document.createElement('h4');title.dataset.chapter='fratello';
   title.className='track-chapter';title.textContent='Camera del fratello maggiore';cards.append(title);
  }
  cards.append(card);
 });
 const lessons = document.querySelector('#trackPickerLessons');
 if (lessons) {
  const choices = [
   ['01', 'Guida di base', 'Cameretta'],
   ['02', 'VW T1 e scia', 'Perimetro'],
   ['03', 'Porsche e incroci', 'Incrocio'],
   ['04', 'Porsche e salto', 'Volo']
  ];
  choices.forEach(([number, title, description], index) => {
   const button = document.createElement('button');
   button.type = 'button'; button.className = 'lesson-card';
   const heading = document.createElement('strong'); heading.textContent = `${number} · ${title}`;
   const detail = document.createElement('span'); detail.textContent = description;
   button.append(heading, detail);
   button.addEventListener('click', () => {
    if (select.disabled) return;
    dialog.close();
    window.Lesson.startLesson(index + 1);
    sync();
   });
   lessons.append(button);
  });
 }
 open.addEventListener('click', () => { if (!select.disabled) { sync(); dialog.showModal(); } });
 document.querySelector('#trackPickerClose').addEventListener('click', () => dialog.close());
 select.addEventListener('change', sync);
 new MutationObserver(sync).observe(select, {attributes: true, attributeFilter: ['disabled']});
 window.TrackPicker = {sync};
 sync();
 if (lessons && !/^#(?:replay|room)=/.test(location.hash)) {
  if (!select.disabled) dialog.showModal();
 }
})();
