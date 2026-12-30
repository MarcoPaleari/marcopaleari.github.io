(function(){
 'use strict';
 const header=document.querySelector('main > header'),toggle=document.querySelector('#hudToggle');
 const settings=document.querySelector('#hudSettings'),turnEl=document.querySelector('#turn');
 const mobile=matchMedia('(max-width: 740px), (max-height: 520px) and (pointer: coarse)');
 let live=false,open=false;
 function layout(){
   const bottom=header.getBoundingClientRect().bottom;
   const panelBottom=open&&mobile.matches?settings.getBoundingClientRect().bottom:bottom;
   document.documentElement.style.setProperty('--hud-bottom',bottom+'px');
   document.documentElement.style.setProperty('--hud-tools-top',panelBottom+'px');
 }
 function refresh(){
   const active=mobile.matches&&live;
   if(!active)open=false;
   document.body.classList.toggle('hud-open',open);
   toggle.disabled=!active;
   toggle.setAttribute('aria-expanded',String(open));
   toggle.setAttribute('aria-label',open?'Chiudi impostazioni gara':'Apri impostazioni gara');
   layout();
 }
 function close(){if(open){open=false;refresh()}}
 toggle.addEventListener('click',()=>{if(mobile.matches&&live){open=!open;refresh()}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){close();toggle.focus()}});
 document.addEventListener('pointerdown',e=>{if(open&&!header.contains(e.target)&&!document.querySelector('#tools').contains(e.target))close()});
 document.querySelector('#trackPickerOpen').addEventListener('click',close);
 mobile.addEventListener('change',refresh);
 if(typeof ResizeObserver!=='undefined'){
   const observer=new ResizeObserver(layout);observer.observe(header);observer.observe(settings);
 }else window.addEventListener('resize',layout);
 window.RaceHud={sync(lap,laps,position,count,turn,started){
   live=started;
   const key=[lap,laps,position,count,turn].join('/');
   if(turnEl.dataset.key!==key||!turnEl.querySelector('.hudLap')){
     turnEl.dataset.key=key;
     turnEl.replaceChildren();
     for(const [cls,value,label] of [
       ['hudLap','Giro '+lap+'/'+laps,'Giro '+lap+' di '+laps],
       ['hudPosition',position+'°/'+count,'Posizione '+position+' di '+count],
       ['hudTurn','T'+turn,'Turno '+turn]
     ]){
       const el=document.createElement('span');el.className=cls;el.textContent=value;
       el.setAttribute('aria-label',label);turnEl.append(el);
     }
   }
   refresh();
 }};
})();
