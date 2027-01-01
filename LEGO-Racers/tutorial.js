(() => {
  const panel=document.querySelector('#tutorial'), content=document.querySelector('#tutorialContent');
  const preference='lego-tutorial-dismissed';
  function restoreVehicle(){}
  let phase='welcome', lesson=false, stage=0, selected=false, aimed=false, opened=false, flightGuide=false;
  const exercises=[
    {gear:1,distance:2.05,offset:.12,title:'Parti in prima',text:'Porta la freccia verso il bersaglio ad almeno 2 lunghezze per rendere disponibile la seconda.'},
    {gear:2,distance:3.05,offset:.12,title:'Passa in seconda',text:'Accompagna la curva e raggiungi almeno 3 lunghezze per preparare la terza. I bordi curvi mostrano fin dove puoi sterzare a ogni distanza.'},
    {gear:3,distance:3.1,offset:-.35,title:'Passa in terza',text:'Accompagna la curva e resta entro 3,2 lunghezze per poter tornare in seconda.'},
    {gear:2,distance:1.65,offset:0,title:'Frena in seconda',text:'Riduci la distanza sotto il minimo della seconda e tieni premuto brevemente per frenare.'}
  ];
  function show(title,body,options=''){content.innerHTML=`<span class="eyebrow">Scuola di guida ${lesson&&['gear','lock','aim','move','moving'].includes(phase)?' · '+String(stage+1).padStart(2,'0')+' / 04':''}</span><h2>${title}</h2><p>${body}</p>${options}`;panel.hidden=false}
  function view(target,gesture=false){window.TutorialView?.show({target,gesture})}
  function refresh(){window.LegoRace?.refresh()}
  function remember(){try{localStorage.setItem(preference,'1')}catch(_){}}
  function close(){restoreVehicle();document.body?.classList.remove('guided-school','vehicle-selection');const wasLesson=lesson;lesson=false;if(wasLesson)window.LegoRace?.enableDraft();phase='closed';panel.hidden=true;window.TutorialView?.clear();remember();refresh()}
  function welcome(){if(lesson){panel.hidden=false;return}lesson=false;phase='welcome';show('Pronti a partire?','Impara con due gare, oppure scegli subito la tua gara.','<div class="actions"><button class="action" data-do="first">INIZIA LA SCUOLA</button><button class="action secondary" data-do="free">GARA LIBERA</button></div>')}
  function first(){
    lesson=true;document.body?.classList.add('guided-school');
    try{window.LegoRace.start({track:'Cameretta',laps:1,vehicle:'t1',players:1,singleModel:true,draft:false,solo:true})}catch(_){lesson=false;document.body?.classList.remove('guided-school');show('Un momento','Attendi la fine della mossa e riprova.','<button class="action" data-do="first">RIPROVA</button>');return}
    lesson=true;stage=0;beginExercise();
  }
  function aimPrompt(){const e=exercises[stage];phase='aim';show(stage===1?'Imposta la curva':e.title,e.text+' Trascina verso il bersaglio.');view('canvas',true);refresh()}
  function isValid(plan){
    if(!plan)return false;
    const e=exercises[stage],d=plan.distance;
    const nextShift=stage===0?d>=2:stage===1?d>=3:stage===2?d<=3.2:true;
    return nextShift&&Math.abs(d-e.distance)<.19&&Math.abs(plan.offset-e.offset)<.10&&(stage!==3||plan.tireCost>0);
  }
  function flight(){
    restoreVehicle();document.body.classList.remove('guided-school','vehicle-selection');
    lesson=false;window.LegoRace.start({track:'Volo',laps:1,vehicle:'ferrari288gto',players:2});
    lesson=true;phase='flight';flightGuide=true;
    show('Verso il salto','Prima del bordo trascina la freccia verso la zona di atterraggio, puntando oltre il bordo. Avvicinati con una marcia adeguata. Durante il volo la macchina prosegue nella direzione scelta.','<button class="action" data-do="flight-start">INIZIA</button>');refresh();
  }
  function third(){
    try{window.LegoRace.start({track:'Incrocio',laps:1,vehicle:'porsche964',players:3})}
    catch(_){show('Un momento','Attendi la fine della mossa e riprova.','<button class="action" data-do="third">RIPROVA</button>');return}
    lesson=true;phase='third';
    show('La Porsche in pista','In Incrocio prova le marce medie della 911 Turbo. Prepara la traiettoria prima dell’incrocio e osserva il traffico.','<button class="action" data-do="hide">HO CAPITO</button>');
    refresh();window.dispatchEvent(new CustomEvent('lego-race-discovery',{detail:{track:'Incrocio'}}));
  }
  window.Lesson={
    startLesson:n=>{if(n===1)first();else if(n===2)second();else if(n===3)third();else if(n===4)flight();
}, openFree:close,
    blocksCanvas:()=>lesson&&['intro','gear','lock','vehicle','done','flight'].includes(phase),
    guided:()=>lesson&&['aim','move'].includes(phase),
    allowsGear:g=>!lesson||(['gear','lock'].includes(phase)?g===exercises[stage].gear:!['intro','aim','move','moving','vehicle','done'].includes(phase)),
    allowsGo:({locked,plan})=>!lesson||!['intro','gear','lock','aim','move','vehicle','done'].includes(phase)||(phase==='lock'&&!locked&&selected)||(phase==='move'&&locked&&aimed&&isValid(plan)),
    target:()=>lesson&&['aim','move'].includes(phase)?exercises[stage]:null,
    aimStage:()=>lesson&&['aim','move'].includes(phase)?stage:null,
    active:()=>lesson, phase:()=>phase, vehiclePhase:()=>phase==='vehicle'
  };
  function beginExercise(){selected=false;aimed=false;phase='gear';const g=exercises[stage].gear;show('Tocca la '+g+'ª marcia','Prepara la prossima mossa con la '+g+'ª marcia.');view('#gears button:nth-child('+g+')');refresh()}
  function secondChoice(){phase='choice';show('Una nuova sfida','Nel Perimetro guida il VW T1 e prova la scia dietro agli avversari.','<div class="actions"><button class="action" data-do="second">CONTINUA</button><button class="action secondary" data-do="free">ESCI DALLA SCUOLA</button></div>')}
  function second(){const level=document.querySelector('#aiLevel');if(level)level.value='normal';try{window.LegoRace.start({track:'Perimetro',laps:1,vehicle:'t1',players:3})}catch(_){show('Un momento','Attendi la fine della mossa e riprova.','<button class="action" data-do="second">RIPROVA</button>');return}lesson=true;phase='second';show('Segui la scia','Dietro un’altra auto, nella sua scia, ottieni fino a mezza lunghezza in piu senza spendere benzina. La zona della scia appare dietro il veicolo davanti. Ora completa la gara.','<button class="action" data-do="hide">HO CAPITO</button>');refresh()}
  document.querySelector('#tutorialClose').addEventListener('click',close);
  document.querySelector('#tutorialOpen').addEventListener('click',welcome);
  document.addEventListener('click',e=>{
    const action=e.target.closest('[data-do]')?.dataset.do;
    if(action==='third')third();
    if(action==='flight-start')window.dispatchEvent(new CustomEvent('lego-race-discovery',{detail:{track:'Volo'}}));
  });
  content.addEventListener('click',e=>{const action=e.target.closest('[data-do]')?.dataset.do;if(action==='intro-gears'){show('Le cinque marce','Il VW T1 ha cinque marce. Alla partenza scegli la prima.','<button class="action" data-do="begin">CONTINUA</button>')}if(action==='intro-aim'){show('Scegli la traiettoria','Dopo la conferma della marcia, usa la freccia per scegliere la traiettoria.','<button class="action" data-do="begin">CONTINUA</button>')}if(action==='flight-start'){lesson=false;phase='race';panel.hidden=true;window.TutorialView?.clear();refresh()}if(action==='begin')beginExercise();if(action==='flight-lesson')flight();if(action==='first')first();if(action==='free')close();if(action==='second')second();if(action==='hide'){panel.hidden=true;window.TutorialView?.clear()}if(action==='flight'){flightGuide=true;show('Verso il salto','Prima del bordo trascina la freccia verso la zona di atterraggio, puntando oltre il bordo. La velocità e la distanza scelte determinano la traiettoria: avvicinati e prova una marcia adeguata.','<button class="action" data-do="hide">HO CAPITO</button>')}});
  window.addEventListener('lego-race-gear',e=>{if(!lesson||phase!=='gear'||e.detail.gear!==exercises[stage].gear)return;selected=true;phase='lock';show(exercises[stage].title,'Hai scelto la 1ª. Ora premi il pulsante giallo per confermarla.');view('#go');refresh()});
  window.addEventListener('lego-race-lock',()=>{if(lesson&&phase==='lock')aimPrompt()});
  window.addEventListener('lego-race-aim',e=>{if(!lesson||!['aim','move'].includes(phase))return;aimed=isValid(e.detail);if(aimed){phase='move';const cost=stage===3?' Guarda la diminuzione indicata sul quadrante GOMME.':'';show('Traiettoria pronta','Hai scelto la traiettoria richiesta.'+cost+' Ora premi MUOVI.');view('#go')}else if(phase==='move'){phase='aim';aimPrompt()}refresh()});
  window.addEventListener('lego-race-move',e=>{if(flightGuide&&e.detail?.flightStart!=null){show('In volo','La direzione è quella scelta prima del bordo. Durante il volo la macchina prosegue; dopo l’atterraggio lascia spazio all’assestamento e usa la traiettoria disponibile per riprendere il controllo.','<button class="action" data-do="hide">HO CAPITO</button>');flightGuide=false}if(lesson&&phase==='move'){phase='moving';window.TutorialView?.clear();panel.hidden=true}});
  window.addEventListener('lego-race-turn',e=>{if(!lesson||phase!=='moving')return;if(stage<3){stage++;beginExercise()}else{phase='race';show('Continua la gara','Hai provato il cambio e la frenata. Per stringere una curva, trascina oltre il limite laterale giallo e tieni premuto brevemente. Consumi gomme. Ora guida fino al traguardo.','<button class="action" data-do="hide">HO CAPITO</button>');refresh()}});
  window.addEventListener('lego-race-vehicle-open',()=>{if(lesson&&phase==='vehicle')opened=true});
  window.addEventListener('lego-race-vehicle',e=>{if(!lesson||phase!=='vehicle'||e.detail.vehicle!=='t1')return;restoreVehicle();document.body.classList.remove('vehicle-selection','guided-school');phase='second';show('Segui la scia','Dietro un’altra auto, nella sua scia, ottieni fino a mezza lunghezza in più senza spendere benzina. La zona della scia appare dietro il veicolo davanti. Ora completa la gara.','<button class="action" data-do="hide">HO CAPITO</button>');window.TutorialView?.clear();refresh()});
  window.addEventListener('lego-race-finished',e=>{
    if(!lesson)return;
    if(e.detail.track==='Cameretta'&&phase==='race')secondChoice();
    else if(e.detail.track==='Perimetro'&&phase==='second'){
      phase='done';show('La terza gara','In Incrocio scopri la Porsche 911 Turbo.','<div class="actions"><button class="action" data-do="third">CONTINUA</button><button class="action secondary" data-do="free">GARA LIBERA</button></div>');
    }else if(e.detail.track==='Incrocio'&&phase==='third'){
      phase='done';show('La quarta gara','In Volo trovi la Ferrari 288 GTO e provi il salto.','<div class="actions"><button class="action" data-do="flight-lesson">CONTINUA</button><button class="action secondary" data-do="free">GARA LIBERA</button></div>');
    }
  });
  document.querySelector('#track').addEventListener('change',e=>{if(!lesson&&e.target.selectedOptions[0]?.textContent==='Volo'){show('Prova il salto','Vuoi una breve guida al salto di Volo?','<div class="actions"><button class="action" data-do="flight">GUIDAMI</button><button class="action secondary" data-do="free">GIOCA</button></div>')}});
  // During guided steps only the requested control and the explicit exit can receive input.
  function guard(e){
    if(!lesson||!['intro','gear','lock','aim','move','vehicle','flight','done','moving'].includes(phase))return;
    const t=e.target;
    if(e.type==='keydown'||e.type==='keyup'||e.type==='wheel'){e.preventDefault();e.stopImmediatePropagation();return}
    if(['flight','done'].includes(phase)&&t.closest?.('#tutorialContent [data-do]'))return;
    if(t.closest?.('#tutorialClose')&&e.type==='click')return;
    if(phase==='gear'&&t.closest?.('#gears button:nth-child('+exercises[stage].gear+')'))return;
    if(phase==='lock'&&t.closest?.('#go'))return;
    if(phase==='move'&&t.closest?.('#go, canvas'))return;
    if(phase==='aim'&&t.closest?.('canvas'))return;
    if(phase==='vehicle'&&t.closest?.('#vehicle,.lesson-vehicle-field'))return;
    e.preventDefault();e.stopImmediatePropagation();
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel','click','keydown','keyup','wheel','change','input'])document.addEventListener(type,guard,{capture:true,passive:false});
  let dismissed=false;try{dismissed=localStorage.getItem(preference)==='1'}catch(_){}
})();
