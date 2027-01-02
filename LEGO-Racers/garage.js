(() => {
 'use strict';
 const picker=document.querySelector('#trackPicker'), vehicle=document.querySelector('#vehicle'), track=document.querySelector('#track');
 if(!picker||!vehicle||!track)return;
 const stories={
  t1:{story:'Il furgoncino era nella scatola delle vacanze. Il bambino ci ha messo due sedili e una valigia gialla.',where:'Disponibile dall\'inizio',chapter:'Cameretta',guide:'In quarta conserva spazio per sterzare. Prepara la curva prima di accelerare.'},
  porsche964:{story:'Una 911 bianca, con lo spoiler che il bambino ha rimontato tre volte prima di mostrarlo agli amici.',where:'Scoperta in Incrocio',chapter:'Cameretta',guide:'Le marce medie aiutano a chiudere la curva. Sfrutta la quinta nei tratti liberi.'},
  monoposto:{story:'La Ferrari da corsa vive sul ripiano alto. Il bambino la tira fuori quando vuole disegnare una pista da campionato.',where:'Capitolo Soggiorno',chapter:'Soggiorno',guide:''},
  ferrari288gto:{story:'La Ferrari rossa ha trovato posto accanto alle macchinine da strada. Il bambino la porta in corridoio per il primo rettilineo lungo.',where:'Scoperta in A tutto gas',chapter:'Corridoio',guide:'Sul rettilineo sfrutta la sesta. Prepara per tempo l’inversione di sterzo nella chicane.'},
  mustang:{story:'La Mustang era la preferita del fratello maggiore. Prima di partire per l’università gliel’aveva affidata, con la raccomandazione di tenerla lontana dalla polvere. Ora il piccolo gliela porta per il primo giro nella sua camera.',where:'Scoperta in Tra letto e scrivania',chapter:'Camera del fratello',guide:'La Mustang ha quattro marce. Prepara la curva in terza e usa la quarta quando il rettilineo è libero.'}
 };
 const key='lego-racers-garage-acquired-v2';
 let acquired=new Set(['t1']), chosen=null, jingle, jingleActive=false;
 const watched=new WeakSet();
 const debutKey='lego-racers-gto-corridoio-debut-v1';
 try{
  for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(stories[id]&&id!=='monoposto')acquired.add(id);
  // Earlier versions marked the GTO acquired in Volo. Present its corridor debut once.
  if(localStorage.getItem(debutKey)!=='1')acquired.delete('ferrari288gto');
 }catch{}
 function remember(id){acquired.add(id);try{localStorage.setItem(key,JSON.stringify([...acquired]))}catch{}}
 function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
 const dialog=node('dialog','garage-dialog');dialog.setAttribute('aria-labelledby','garageTitle');
 const head=node('div','garage-head'), title=node('h2','', 'Garage'), close=node('button','garage-close','×');
 title.id='garageTitle';close.type='button';close.setAttribute('aria-label','Chiudi garage');head.append(title,close);
 const tabs=node('div','garage-tabs'), panel=node('section','garage-panel');
 dialog.append(head,tabs,panel);document.body.append(dialog);
 const open=node('button','garage-open','Garage · Veicoli');open.type='button';open.setAttribute('aria-haspopup','dialog');
 const intro=node('div','garage-entry');intro.append(open);picker.querySelector('.track-picker-heading').after(intro);
 function stopJingle(){if(jingleActive&&jingle){jingle.pause();jingle.currentTime=0}jingleActive=false}
 function enter(id){
  if(chosen===id)return;
  stopJingle();chosen=id;
  if(id==='ferrari288gto'&&window.Sfx?.enabled()){
   jingle??=new Audio('gto-jingle.m4a');
   jingleActive=true;jingle.play().catch(()=>{});
  }
  show(id);
 }
 function show(id){
  for(const b of tabs.children)if(b.dataset.id)b.setAttribute('aria-pressed',String(b.dataset.id===id));
  panel.replaceChildren();
  const spec=Vehicles[id], story=stories[id];
  panel.append(node('p','garage-kicker',story.where),node('h3','',spec?.name||'Ferrari 288 GTO'),node('p','garage-story',story.story));
  if(!spec){
   const portrait=node('img','garage-portrait');portrait.src='garage-gto.png';portrait.alt='Vista del modello Ferrari 288 GTO';
   panel.append(portrait,node('p','garage-note','In preparazione · non ancora guidabile'));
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
  panel.append(stats,node('p','garage-note',story.guide));
  for(const [index,target] of [[3,4.5],[4,5.5]].filter(([index])=>index<gears.length)){
   const [min,max,angle]=gears[index],distance=Math.max(min,Math.min(max,target));
   const offset=(angle*distance/max).toLocaleString('it-IT',{maximumFractionDigits:2});
   panel.append(node('p','garage-note','Marcia '+(index+1)+' · offset gratuito a '+distance.toLocaleString('it-IT')+' lunghezze: '+offset+'°'));
  }
  const use=node('button','garage-action',vehicle.value===id?'Veicolo selezionato':'Scegli per la gara');use.type='button';
  use.disabled=vehicle.disabled||vehicle.value===id||![...vehicle.options].some(o=>o.value===id);
  use.onclick=()=>{if(vehicle.disabled)return;vehicle.value=id;vehicle.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();};panel.append(use);
 }
 function tabsForGarage(){
  tabs.replaceChildren();
  for(const id of ['t1','porsche964','ferrari288gto','mustang','monoposto']){
   if(!acquired.has(id)){
    const slot=node('span','garage-slot','Posto libero');slot.setAttribute('aria-label','Veicolo non ancora acquisito');tabs.append(slot);continue;
   }
   const b=node('button','garage-tab',Vehicles[id].name);b.type='button';b.dataset.id=id;b.onclick=()=>enter(id);tabs.append(b);
  }
 }
 function launch(id){if(picker.open)picker.close();tabsForGarage();if(!dialog.open)dialog.showModal();enter(id)}
 open.onclick=()=>launch(acquired.has(vehicle.value)?vehicle.value:'t1');
 close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{stopJingle();chosen=null});
 // Track selection is a user gesture, so the discovery theme starts immediately.
 function discover(name){
  const id=RaceRoster.discovery(name);
  if(!id||acquired.has(id))return;
  if(id==='mustang'){remember('porsche964');remember('ferrari288gto')}
  if(id==='ferrari288gto')remember('porsche964');
  if(id==='ferrari288gto')try{localStorage.setItem(debutKey,'1')}catch{}
  remember(id);launch(id);
 }
 track.addEventListener('change',()=>discover(track.selectedOptions[0]?.textContent));
 window.addEventListener('lego-race-discovery',e=>discover(e.detail.track));
})();
