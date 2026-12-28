(() => {
  const panel = document.querySelector('#tutorial');
  const content = document.querySelector('#tutorialContent');
  const layer = document.createElement('div');
  layer.id = 'tutorialGuide';
  layer.hidden = true;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="tutorial-ring"></div><div class="tutorial-pointer">➜</div><div class="tutorial-hand">☛</div>';
  document.querySelector('main').appendChild(layer);
  const ring = layer.querySelector('.tutorial-ring');
  const pointer = layer.querySelector('.tutorial-pointer');
  const hand = layer.querySelector('.tutorial-hand');
  let options = null, frame = 0;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

  // Original, self-contained illustrations: the same road makes each lesson legible at a glance.
  function illustrate() {
    const title = content.querySelector('h2')?.textContent || '';
    if (!title || content.querySelector('.tutorial-art')) return;
    const lower = title.toLowerCase();
    const dashboard = /plancia|quadranti/.test(lower);
    const gears = /sei marce|cambio/.test(lower);
    const trajectory = /scegli la traiettoria|gesto/.test(lower);
    const isVW = /vw|scia|sfida/.test(lower);
    const jump = /volo|salto/.test(lower);
    const brake = /fren/.test(lower);
    const turbo = /turbo/.test(lower);
    const turn = /stret|sterz/.test(lower);
    const gear = /prima|parti/.test(lower);
    const eyebrow = content.querySelector('.eyebrow');
    if (eyebrow && (dashboard || gears || trajectory)) eyebrow.textContent = `Scuola di guida · ${dashboard ? '1' : gears ? '2' : '3'} / 3`;
    const label = jump ? 'SALTO' : brake ? 'FRENA' : turbo ? 'TURBO' : turn ? 'STERZA' : isVW ? 'SCIA' : gear ? '1ª MARCIA' : 'SCUOLA DI GUIDA';
    const arrow = jump ? 'M138 130 Q190 42 261 78' : turn ? 'M146 126 Q174 63 240 60' : brake ? 'M145 135 L170 107' : 'M145 133 L238 66';
    const vehicle = isVW
      ? '<path d="M104 116 L119 83 Q123 75 137 75 L164 75 Q176 76 181 87 L188 116 Z" fill="#f3bb35" stroke="#3b2521" stroke-width="5"/><path d="M126 85 H163 L170 99 H119 Z" fill="#89d8e6" stroke="#3b2521" stroke-width="3"/><path d="M146 77 V116" stroke="#3b2521" stroke-width="3"/><circle cx="146" cy="108" r="5" fill="#fff1cd"/>'
      : '<path d="M114 116 L123 93 L119 88 L127 82 L138 83 L145 71 L153 83 L165 82 L173 88 L169 93 L178 116 L168 120 L160 111 L132 111 L124 120 Z" fill="#ef4e36" stroke="#3b2521" stroke-width="5"/><path d="M137 99 Q145 83 153 99 Z" fill="#82d6e5" stroke="#3b2521" stroke-width="3"/><path d="M113 100 H102 M178 100 H189" stroke="#282a30" stroke-width="10" stroke-linecap="round"/>';
    const art = document.createElement('div');
    art.className = 'tutorial-art';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = `<svg viewBox="0 0 300 160" role="presentation"><defs><linearGradient id="lessonSky" x2="0" y2="1"><stop stop-color="#54c8e3"/><stop offset="1" stop-color="#b6ecdf"/></linearGradient><marker id="lessonArrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#ffe35e"/></marker></defs><rect width="300" height="160" rx="14" fill="url(#lessonSky)"/><circle cx="257" cy="30" r="15" fill="#fff0a7"/><path d="M0 107 Q45 77 88 96 T178 91 T300 88 V160 H0Z" fill="#70be83"/><path d="M38 160 Q80 107 123 61 Q150 32 197 0 H281 Q215 32 185 72 Q151 120 135 160Z" fill="#59636c"/><path d="M80 160 Q112 106 151 61 Q173 33 225 0" fill="none" stroke="#f7edc9" stroke-width="3" stroke-dasharray="12 10" opacity=".8"/><path d="M38 160 Q80 107 123 61 Q150 32 197 0 M135 160 Q151 120 185 72 Q215 32 281 0" fill="none" stroke="#fff4da" stroke-width="5"/>${jump ? '<path d="M210 59 L256 47 L269 53 L224 69 Z" fill="#e6af4c" stroke="#70452d" stroke-width="3"/>' : ''}${isVW ? '<path d="M158 130 L205 143 M165 118 L215 127" stroke="#fff8c6" stroke-width="5" stroke-linecap="round" opacity=".8"/>' : ''}${vehicle}<path d="${arrow}" fill="none" stroke="#73420b" stroke-width="10" stroke-linecap="round" opacity=".5"/><path d="${arrow}" fill="none" stroke="#ffe35e" stroke-width="6" stroke-linecap="round" marker-end="url(#lessonArrow)"/><rect x="12" y="12" width="${Math.min(150, label.length * 8 + 22)}" height="26" rx="13" fill="#22313a" opacity=".92"/><text x="23" y="30" fill="#fff4d8" font-family="system-ui,sans-serif" font-size="12" font-weight="900" letter-spacing="1">${label}</text></svg>`;
    if (dashboard || gears || trajectory) {
      const scene = dashboard
        ? `<rect x="20" y="22" width="260" height="116" rx="18" fill="#27343b" stroke="#e1bb62" stroke-width="4"/><circle cx="78" cy="79" r="37" fill="#16252c" stroke="#e9c66c" stroke-width="4"/><circle cx="152" cy="79" r="37" fill="#16252c" stroke="#e9c66c" stroke-width="4"/><path d="M78 80 L94 59 M152 80 L142 56" stroke="#ffcf4c" stroke-width="5" stroke-linecap="round"/><text x="51" y="127" fill="white" font-size="10" font-weight="bold">GOMME</text><text x="125" y="127" fill="white" font-size="10" font-weight="bold">BENZINA</text><rect x="205" y="42" width="53" height="28" rx="8" fill="#f7cb48"/><text x="216" y="61" font-size="12" font-weight="bold">GO</text><text x="201" y="102" fill="white" font-size="11" font-weight="bold">MARCIA</text>`
        : gears ? `<rect width="300" height="160" rx="14" fill="#35454c"/><path d="M30 114 H133 M165 114 H270" stroke="#f6df9e" stroke-width="8" stroke-dasharray="12 8"/><path d="M40 95 Q70 34 130 82" fill="none" stroke="#f6c847" stroke-width="6" marker-end="url(#lessonArrow)"/><path d="M168 82 H261" fill="none" stroke="#f6c847" stroke-width="6" marker-end="url(#lessonArrow)"/><circle cx="55" cy="45" r="24" fill="#f6c847"/><circle cx="198" cy="45" r="24" fill="#f6c847"/><text x="47" y="53" font-size="23" font-weight="900">1</text><text x="190" y="53" font-size="23" font-weight="900">6</text><text x="23" y="145" fill="white" font-size="13" font-weight="bold">CORTA · CURVA</text><text x="165" y="145" fill="white" font-size="13" font-weight="bold">LUNGA · DRITTA</text>`
        : `<rect width="300" height="160" rx="14" fill="#40545b"/><path d="M30 145 Q85 40 270 25" fill="none" stroke="#a5b2ae" stroke-width="70"/><path d="M35 145 Q90 45 270 30" fill="none" stroke="#fff1c7" stroke-width="3" stroke-dasharray="12 9"/><circle cx="85" cy="112" r="15" fill="#ed4b37" stroke="#372925" stroke-width="4"/><path class="lesson-demo-arrow" d="M85 112 Q135 50 217 49" fill="none" stroke="#ffe35e" stroke-width="7" marker-end="url(#lessonArrow)"/><text x="145" y="130" fill="white" font-size="15" font-weight="bold">TRASCINA ➜</text>`;
      art.querySelector('svg').innerHTML = `<defs><marker id="lessonArrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#ffe35e"/></marker></defs>${scene}`;
    }
    content.querySelector('h2').insertAdjacentElement('afterend', art);
  }
  new MutationObserver(illustrate).observe(content, {childList:true});
  illustrate();
  function placePanel(rect) {
    if (panel.hidden) return;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight;
    const footer = document.querySelector('footer')?.getBoundingClientRect() || {left:0,right:0,top:0,bottom:0};
    const bottom = clamp(footer.top - h - 12, 4, vh - h - 4);
    const spots = [[10, bottom], [vw-w-10, bottom], [10, 64], [vw-w-10, 64]];
    const overlap = (a,b) => Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    let best, score = Infinity;
    for (const [x0,y0] of spots) {
      const x=clamp(x0,4,Math.max(4,vw-w-4)), y=clamp(y0,4,Math.max(4,vh-h-4));
      const box={left:x,top:y,right:x+w,bottom:y+h};
      const value=overlap(box,{left:rect.left-32,top:rect.top-32,right:rect.right+32,bottom:rect.bottom+32})*10+overlap(box,footer)*10 + (y < bottom ? 1 : 0);
      if(value<score){score=value;best={x,y}}
    }
    panel.style.left=`${best.x}px`; panel.style.top=`${best.y}px`;
  }
  function draw() {
    if (!options) return;
    const element = typeof options.target === 'string' ? document.querySelector(options.target) : options.target;
    let rect = element && element.getBoundingClientRect();
    const point = options.gesture && window.LegoRace && window.LegoRace.tutorialTarget?.();
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) rect={left:point.x-20,top:point.y-20,right:point.x+20,bottom:point.y+20,width:40,height:40};
    if (rect && rect.width && rect.height && (!options.gesture || point)) {
      layer.hidden=false;
      ring.style.left=`${rect.left-5}px`; ring.style.top=`${rect.top-5}px`;
      ring.style.width=`${rect.width+10}px`; ring.style.height=`${rect.height+10}px`;
      pointer.style.left=`${clamp((rect.left+rect.right)/2,16,window.innerWidth-16)}px`;
      pointer.style.top=`${Math.max(3,rect.top-38)}px`;
      pointer.hidden=!!options.gesture; hand.hidden=!options.gesture;
      if(options.gesture){hand.style.left=`${point.x}px`;hand.style.top=`${point.y}px`;hand.style.setProperty('--gesture-x',`${point.dx ?? 45}px`);hand.style.setProperty('--gesture-y',`${point.dy ?? -25}px`)}
      placePanel(rect);
    } else layer.hidden=true;
    frame=requestAnimationFrame(draw);
  }
  function clear(){options=null;cancelAnimationFrame(frame);layer.hidden=true;panel.classList.remove('tutorial-guiding');panel.style.left='';panel.style.top=''}
  window.TutorialView={show(value){clear();options=value;panel.classList.add('tutorial-guiding');draw()},clear};
})();
