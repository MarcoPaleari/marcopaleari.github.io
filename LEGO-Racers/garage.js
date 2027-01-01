(() => {
 'use strict';
 const picker=document.querySelector('#trackPicker'), vehicle=document.querySelector('#vehicle'), track=document.querySelector('#track');
 if(!picker||!vehicle||!track)return;
 const stories={
  t1:{story:'Il furgoncino era nella scatola delle vacanze. Il bambino ci ha messo due sedili e una valigia gialla.',where:'Disponibile dall’inizio',chapter:'Cameretta'},
  porsche964:{story:'Una 911 bianca, con lo spoiler che il bambino ha rimontato tre volte prima di mostrarlo agli amici.',where:'Scoperta in Corridoio',chapter:'Corridoio'},
  monoposto:{story:'La Ferrari da corsa vive sul ripiano alto. Il bambino la tira fuori quando vuole disegnare una pista da campionato.',where:'Capitolo Soggiorno',chapter:'Soggiorno'},
  gto:{story:'La Ferrari rossa ha trovato posto accanto alle macchinine da strada. Il bambino aspetta il momento giusto per provarla sul parquet.',where:'Anteprima · A tutto gas',chapter:'Corridoio'}
 };
 const key='lego-racers-garage-discovered';
 let seen=new Set(['t1']), chosen='t1', cleanup=null, mounted=false;
 const watched=new WeakSet();
 try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(stories[id])seen.add(id)}catch{}
 function remember(id){seen.add(id);try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}}
 function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
 const dialog=node('dialog','garage-dialog');dialog.setAttribute('aria-labelledby','garageTitle');
 const head=node('div','garage-head'), title=node('h2','', 'Garage'), close=node('button','garage-close','×');
 title.id='garageTitle';close.type='button';close.setAttribute('aria-label','Chiudi garage');head.append(title,close);
 const tabs=node('div','garage-tabs'), panel=node('section','garage-panel');
 dialog.append(head,tabs,panel);document.body.append(dialog);
 const open=node('button','garage-open','Garage · Veicoli');open.type='button';open.setAttribute('aria-haspopup','dialog');
 const intro=node('div','garage-entry');intro.append(open);picker.querySelector('.track-picker-heading').after(intro);
 const notice=node('aside','garage-notice');notice.hidden=true;notice.setAttribute('role','status');
 const noticeText=node('span'), noticeOpen=node('button','','Apri garage'), dismiss=node('button','','×');
 noticeOpen.type=dismiss.type='button';dismiss.setAttribute('aria-label','Chiudi scoperta');notice.append(noticeText,noticeOpen,dismiss);document.body.append(notice);
 let noticeId=null;
 function clearPreview(){window.GarageGTO?.stop();if(typeof cleanup==='function')cleanup();cleanup=null;mounted=false}
 function show(id){
  clearPreview();chosen=id;
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
  panel.replaceChildren();
  const spec=Vehicles[id], story=stories[id];
  panel.append(node('p','garage-kicker',story.where),node('h3','',spec?.name||'Ferrari 288 GTO'),node('p','garage-story',story.story));
  if(!spec){
   const stage=node('div','garage-stage');panel.append(stage);
   if(window.GarageGTO){cleanup=GarageGTO.mount(stage);mounted=true}
   else stage.textContent='Anteprima del modello in preparazione';
   const sound=node('button','garage-action','Ascolta il jingle');sound.type='button';
   sound.disabled=!mounted||!window.Sfx?.enabled();
   sound.onclick=()=>{if(window.Sfx?.enabled())GarageGTO.play()};panel.append(sound,node('p','garage-note','In preparazione · non ancora guidabile'));
   return;
  }
  const portrait=node('canvas','garage-portrait');portrait.width=portrait.height=240;
  portrait.setAttribute('aria-label','Vista del modello '+spec.name);
  const model=spec.model;
  function draw(){const ctx=portrait.getContext('2d');ctx.clearRect(0,0,240,240);ctx.drawImage(model.paint(-.75,.68,240),0,0,240,240)}
  if(!watched.has(model)){
   const previous=model.onready;
   model.onready=()=>{previous?.();if(dialog.open&&chosen===id)show(id)};
   watched.add(model);
  }
  draw();panel.append(portrait);
  const gears=spec.drive.gears, top=gears.at(-1)[1];
  const stats=node('dl','garage-stats');
  for(const [label,value] of [['Marce',String(gears.length)],['Massimo in marcia',top.toLocaleString('it-IT')+' lunghezze']]){
   stats.append(node('dt','',label),node('dd','',value));
  }
  panel.append(stats);
  for(const [index,distance] of [[3,4.5],[4,5.5]]){
   const [,max,angle]=gears[index];
   const offset=(angle*distance/max).toLocaleString('it-IT',{maximumFractionDigits:2});
   panel.append(node('p','garage-note','Marcia '+(index+1)+' · offset gratuito a '+distance.toLocaleString('it-IT')+' lunghezze: '+offset+'°'));
  }
  const use=node('button','garage-action',vehicle.value===id?'Veicolo selezionato':'Scegli per la gara');use.type='button';
  use.disabled=vehicle.disabled||vehicle.value===id;
  use.onclick=()=>{if(vehicle.disabled)return;vehicle.value=id;vehicle.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();};panel.append(use);
 }
 for(const [id,story] of Object.entries(stories)){
  const b=node('button','garage-tab',Vehicles[id]?.name||'Ferrari 288 GTO');b.type='button';b.dataset.id=id;b.onclick=()=>{remember(id);show(id)};tabs.append(b);
 }
 function launch(id){if(picker.open)picker.close();if(!dialog.open)dialog.showModal();remember(id);show(id);notice.hidden=true}
 open.onclick=()=>launch(vehicle.value in stories?vehicle.value:'t1');
 close.onclick=()=>dialog.close();dialog.addEventListener('close',clearPreview);
 noticeOpen.onclick=()=>{
  const id=noticeId||'t1';launch(id);
  if(id==='gto'&&window.Sfx?.enabled())window.GarageGTO?.play();
 };
 dismiss.onclick=()=>{notice.hidden=true};
 // Native dialogs are painted above the page. Keep the notice in their
 // top layer while open, and return it to the page when they close.
 function placeNotice(){if(picker.open)intro.after(notice);else document.body.append(notice)}
 picker.addEventListener('close',placeNotice);
 track.addEventListener('change',()=>{
  const name=track.selectedOptions[0]?.textContent;
  const id=name==='Fuori dalla porta'?'porsche964':name==='A tutto gas'?'gto':null;
  if(!id||seen.has(id))return;
  remember(id);noticeId=id;noticeText.textContent='Scoperta · '+(Vehicles[id]?.name||'Ferrari 288 GTO');notice.hidden=false;
  placeNotice();queueMicrotask(placeNotice);
 });
})();
