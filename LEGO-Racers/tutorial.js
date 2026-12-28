(() => {
  const panel=document.querySelector('#tutorial'), content=document.querySelector('#tutorialContent');
  const preference='lego-tutorial-dismissed';
  let phase='welcome', lesson=false, stage=0, selected=false, aimed=false, opened=false, flightGuide=false;
  const exercises=[
    {distance:1.4,offset:0,title:'Parti in prima',text:'Tocca la 1ª marcia, poi confermala. È l’unica disponibile alla partenza.'},
    {distance:1.54,offset:.89,title:'Sterza più stretto',text:'Resta in 1ª e porta la freccia poco oltre il limite laterale giallo, a destra. Tieni premuto: la curva più stretta consuma gomme.'},
    {distance:2.5,offset:0,title:'Usa il turbo',text:'Resta in 1ª e porta la freccia oltre il bordo esterno. Tieni premuto: il turbo aumenta la distanza e consuma benzina.'},
    {distance:.6,offset:0,title:'Frena',text:'Resta in 1ª e porta la freccia vicino alla macchina, oltre il limite interno. Tieni premuto: frenare riduce la distanza e consuma gomme.'}
  ];
  function show(title,body,options=''){content.innerHTML=`<span class="eyebrow">Scuola di guida</span><h2>${title}</h2><p>${body}</p>${options}`;panel.hidden=false}
  function view(target,gesture=false){window.TutorialView?.show({target,gesture})}
  function refresh(){window.LegoRace?.refresh()}
  function remember(){try{localStorage.setItem(preference,'1')}catch(_){}}
  function close(){const wasLesson=lesson;lesson=false;if(wasLesson)window.LegoRace?.enableDraft();phase='closed';panel.hidden=true;window.TutorialView?.clear();remember();refresh()}
  function welcome(){if(lesson){panel.hidden=false;return}lesson=false;phase='welcome';show('Pronti a partire?','Impara con due gare, oppure scegli subito la tua gara.','<div class="actions"><button class="action" data-do="first">INIZIA LA SCUOLA</button><button class="action secondary" data-do="free">GARA LIBERA</button></div>')}
  function first(){
    try{window.LegoRace.start({track:'Cameretta',laps:1,vehicle:'monoposto',players:2,singleModel:true,draft:false})}catch(_){show('Un momento','Attendi la fine della mossa e riprova.','<button class="action" data-do="first">RIPROVA</button>');return}
    lesson=true;stage=0;phase='intro';show('La plancia','Benzina e gomme indicano le risorse disponibili.','<button class="action" data-do="intro-gears">CONTINUA</button>');refresh();
  }
  function beginExercise(){selected=false;aimed=false;phase='gear';const e=exercises[stage];show(e.title,e.text,'<p class="hint">Tocca la 1ª marcia nei comandi.</p>');view('#gears button:first-child');refresh()}
  function aimPrompt(){const e=exercises[stage];phase='aim';show(stage===0?'Scegli la traiettoria':e.title,stage===0?'Tocca o trascina la freccia nella zona gialla. La distanza decide quanto avanzi; spostandola lateralmente scegli quanto sterzare. Segui il gesto mostrato.':e.text,'<p class="hint">Segui il gesto mostrato sulla pista.</p>');view('canvas',true);refresh()}
  function isValid(plan){if(!plan)return false;const e=exercises[stage];return Math.abs(plan.distance-e.distance)<.12&&Math.abs(plan.offset-e.offset)<.035&&(stage!==0||!plan.tireCost&&!plan.fuelCost)&&(stage!==1||plan.tireCost>0&&!plan.fuelCost)&&(stage!==2||plan.fuelCost>0&&!plan.tireCost)&&(stage!==3||plan.tireCost>0&&!plan.fuelCost)}
  window.Lesson={
    startLesson:n=>{if(n===1)first();else if(n===2)second();else if(n===3){
      window.LegoRace.start({track:'Volo',laps:1,vehicle:'monoposto',players:2});
      lesson=true;phase='flight';flightGuide=true;
      show('Verso il salto','Prima del bordo trascina la freccia verso la zona di atterraggio, puntando oltre il bordo. Avvicinati con una marcia adeguata. Durante il volo la macchina prosegue nella direzione scelta.','<button class="action" data-do="flight-start">INIZIA</button>');refresh();
    }}, openFree:close,
    blocksCanvas:()=>lesson&&['intro','gear','lock','vehicle','done','flight'].includes(phase),
    guided:()=>lesson&&['aim','move'].includes(phase),
    allowsGear:g=>!lesson||(['gear','lock'].includes(phase)?g===1:!['intro','aim','move','moving','vehicle','done'].includes(phase)),
    allowsGo:({locked,plan})=>!lesson||!['intro','gear','lock','aim','move','vehicle','done'].includes(phase)||(phase==='lock'&&!locked&&selected)||(phase==='move'&&locked&&aimed&&isValid(plan)),
    target:()=>lesson&&['aim','move'].includes(phase)?exercises[stage]:null,
    aimStage:()=>lesson&&['aim','move'].includes(phase)?stage:null,
    active:()=>lesson, phase:()=>phase, vehiclePhase:()=>phase==='vehicle'
  };
  function secondChoice(){phase='choice';show('Una nuova sfida','Nel Perimetro scegli il VW T1 dal selettore del gioco. Le sue marce e i suoi limiti sono diversi dalla F1.','<div class="actions"><button class="action" data-do="second">CONTINUA</button><button class="action secondary" data-do="free">ESCI DALLA SCUOLA</button></div>')}
  function second(){const level=document.querySelector('#aiLevel');if(level)level.value='normal';try{window.LegoRace.start({track:'Perimetro',laps:1,vehicle:'monoposto',players:3})}catch(_){show('Un momento','Attendi la fine della mossa e riprova.','<button class="action" data-do="second">RIPROVA</button>');return}lesson=true;phase='vehicle';opened=false;show('Scegli il VW T1','Apri il selettore dei veicoli e scegli VW T1. Ha cinque marce e limiti di guida propri.');view('#vehicle');refresh()}
  document.querySelector('#tutorialClose').addEventListener('click',close);
  document.querySelector('#tutorialOpen').addEventListener('click',welcome);
  content.addEventListener('click',e=>{const action=e.target.closest('[data-do]')?.dataset.do;if(action==='intro-gears'){show('Le sei marce','La F1 ha sei marce. Alla partenza scegli la prima.','<button class="action" data-do="begin">CONTINUA</button>')}if(action==='intro-aim'){show('Scegli la traiettoria','Dopo la conferma della marcia, usa la freccia per scegliere la traiettoria.','<button class="action" data-do="begin">CONTINUA</button>')}if(action==='flight-start'){phase='race';panel.hidden=true;window.TutorialView?.clear();refresh()}if(action==='begin')beginExercise();if(action==='first')first();if(action==='free')close();if(action==='second')second();if(action==='hide'){panel.hidden=true;window.TutorialView?.clear()}if(action==='flight'){flightGuide=true;show('Verso il salto','Prima del bordo trascina la freccia verso la zona di atterraggio, puntando oltre il bordo. La velocità e la distanza scelte determinano la traiettoria: avvicinati e prova una marcia adeguata.','<button class="action" data-do="hide">HO CAPITO</button>')}});
  window.addEventListener('lego-race-gear',e=>{if(!lesson||phase!=='gear'||e.detail.gear!==1)return;selected=true;phase='lock';show(exercises[stage].title,'Hai scelto la 1ª. Ora premi il pulsante giallo per confermarla.');view('#go');refresh()});
  window.addEventListener('lego-race-lock',()=>{if(lesson&&phase==='lock')aimPrompt()});
  window.addEventListener('lego-race-aim',e=>{if(!lesson||!['aim','move'].includes(phase))return;aimed=isValid(e.detail);if(aimed){phase='move';const cost=stage===1||stage===3?' Guarda la diminuzione indicata sul quadrante GOMME.':stage===2?' Guarda la diminuzione indicata sul quadrante BENZINA.':'';show('Traiettoria pronta','Hai scelto la traiettoria richiesta.'+cost+' Ora premi MUOVI.');view('#go')}else if(phase==='move'){phase='aim';aimPrompt()}refresh()});
  window.addEventListener('lego-race-move',e=>{if(flightGuide&&e.detail?.flightStart!=null){show('In volo','La direzione è quella scelta prima del bordo. Durante il volo la macchina prosegue; dopo l’atterraggio lascia spazio all’assestamento e usa la traiettoria disponibile per riprendere il controllo.','<button class="action" data-do="hide">HO CAPITO</button>');flightGuide=false}if(lesson&&phase==='move'){phase='moving';window.TutorialView?.clear();panel.hidden=true}});
  window.addEventListener('lego-race-turn',e=>{if(!lesson||phase!=='moving')return;if(stage<3){stage++;beginExercise()}else{phase='race';show('Continua la gara','Hai provato sterzo, frenata e turbo. Ora guida fino al traguardo: puoi scegliere liberamente le marce e le traiettorie.','<button class="action" data-do="hide">HO CAPITO</button>');refresh()}});
  window.addEventListener('lego-race-vehicle-open',()=>{if(lesson&&phase==='vehicle')opened=true});
  window.addEventListener('lego-race-vehicle',e=>{if(!lesson||phase!=='vehicle'||!opened||e.detail.vehicle!=='t1')return;phase='second';show('Segui la scia','Dietro un’altra auto, nella sua scia, ottieni fino a mezza lunghezza in più senza spendere benzina. La zona della scia appare dietro il veicolo davanti. Ora completa la gara.','<button class="action" data-do="hide">HO CAPITO</button>');window.TutorialView?.clear();refresh()});
  window.addEventListener('lego-race-finished',e=>{if(!lesson)return;if(e.detail.track==='Cameretta'&&phase==='race')secondChoice();else if(e.detail.track==='Perimetro'&&phase==='second'){phase='done';show('Scuola completata!','Ora puoi scegliere la prossima gara.','<button class="action" data-do="free">GARA LIBERA</button>')}});
  document.querySelector('#track').addEventListener('change',e=>{if(!lesson&&e.target.selectedOptions[0]?.textContent==='Volo'){show('Prova il salto','Vuoi una breve guida al salto di Volo?','<div class="actions"><button class="action" data-do="flight">GUIDAMI</button><button class="action secondary" data-do="free">GIOCA</button></div>')}});
  // During guided steps only the requested control and the explicit exit can receive input.
  function guard(e){
    if(!lesson||!['intro','gear','lock','aim','move','vehicle','flight','done','moving'].includes(phase))return;
    const t=e.target;
    if(t.closest?.('#tutorial'))return;
    if(phase==='gear'&&t.closest?.('#gears button:first-child'))return;
    if(phase==='lock'&&t.closest?.('#go'))return;
    if(phase==='move'&&t.closest?.('#go, canvas'))return;
    if(phase==='aim'&&t.closest?.('canvas'))return;
    if(phase==='vehicle'&&t.closest?.('#vehicle'))return;
    e.preventDefault();e.stopImmediatePropagation();
  }
  for(const type of ['pointerdown','click','keydown','wheel','change'])document.addEventListener(type,guard,{capture:true,passive:false});
  let dismissed=false;try{dismissed=localStorage.getItem(preference)==='1'}catch(_){}
})();
