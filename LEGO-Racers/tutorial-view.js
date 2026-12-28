(() => {
 const panel=document.querySelector('#tutorial'), layer=document.createElement('div');
 layer.id='tutorialGuide';layer.hidden=true;layer.setAttribute('aria-hidden','true');
 layer.innerHTML='<div class="tutorial-ring"></div><div class="tutorial-pointer">➜</div><div class="tutorial-ghost"></div>';
 document.querySelector('main').appendChild(layer);
 const ring=layer.querySelector('.tutorial-ring'),pointer=layer.querySelector('.tutorial-pointer'),ghost=layer.querySelector('.tutorial-ghost');
 let options=null,frame=0;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function draw(){
  if(!options)return;
  const target=document.querySelector(options.target),r=target?.getBoundingClientRect();
  if(!r||!r.width||!r.height){layer.hidden=true;frame=requestAnimationFrame(draw);return}
  layer.hidden=false;
  const point=options.gesture&&window.LegoRace?.tutorialTarget?.();
  const box=point?{left:point.x-14,top:point.y-14,right:point.x+14,bottom:point.y+14,width:28,height:28}:r;
  ring.style.cssText='left:'+(box.left-4)+'px;top:'+(box.top-4)+'px;width:'+(box.width+8)+'px;height:'+(box.height+8)+'px';
  pointer.style.left=clamp((box.left+box.right)/2,20,innerWidth-20)+'px';
  pointer.style.top=Math.max(0,box.top-36)+'px';
  const gesture=!!point&&Number.isFinite(point.dx)&&Number.isFinite(point.dy);
  ghost.hidden=!gesture;
  pointer.classList.toggle('tutorial-gesture',gesture);
  if(gesture){
   ghost.style.left=(point.x+point.dx)+'px';ghost.style.top=(point.y+point.dy)+'px';
   pointer.style.setProperty('--dx',point.dx+'px');pointer.style.setProperty('--dy',point.dy+'px');
  }
  panel.style.left='';panel.style.top='';
  frame=requestAnimationFrame(draw);
 }
 function clear(){options=null;cancelAnimationFrame(frame);layer.hidden=true;panel.classList.remove('tutorial-guiding');panel.style.left='';panel.style.top=''}
 window.TutorialView={show(value){clear();options=value;panel.classList.add('tutorial-guiding');draw()},clear};
})();
