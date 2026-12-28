(() => {
  const panel = document.querySelector('#tutorial');
  const layer = document.createElement('div');
  layer.id = 'tutorialGuide';
  layer.hidden = true;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="tutorial-ring"></div><div class="tutorial-pointer">▼</div><div class="tutorial-hand">☛</div>';
  document.querySelector('main').appendChild(layer);
  const ring = layer.querySelector('.tutorial-ring');
  const pointer = layer.querySelector('.tutorial-pointer');
  const hand = layer.querySelector('.tutorial-hand');
  let options = null, frame = 0;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  function placePanel(rect) {
    if (panel.hidden) return;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight;
    const footer = document.querySelector('footer').getBoundingClientRect();
    const spots = [[12, 72], [vw - w - 12, 72], [12, vh - h - 12], [vw - w - 12, vh - h - 12]];
    const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    let best, score = Infinity;
    for (const [x0, y0] of spots) {
      const x = clamp(x0, 4, Math.max(4, vw - w - 4)), y = clamp(y0, 4, Math.max(4, vh - h - 4));
      const box = {left:x, top:y, right:x+w, bottom:y+h};
      const value = overlap(box, {left:rect.left-24, top:rect.top-24, right:rect.right+24, bottom:rect.bottom+24}) * 10 + overlap(box, footer);
      if (value < score) { score = value; best = {x, y}; }
    }
    panel.style.left = `${best.x}px`; panel.style.top = `${best.y}px`;
  }
  function draw() {
    if (!options) return;
    const element = typeof options.target === 'string' ? document.querySelector(options.target) : options.target;
    let rect = element && element.getBoundingClientRect();
    const point = options.gesture && window.LegoRace && window.LegoRace.tutorialTarget?.();
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      rect = {left:point.x-20, top:point.y-20, right:point.x+20, bottom:point.y+20, width:40, height:40};
    }
    if (rect && rect.width && rect.height && (!options.gesture || point)) {
      layer.hidden = false;
      ring.style.left = `${rect.left-5}px`; ring.style.top = `${rect.top-5}px`;
      ring.style.width = `${rect.width+10}px`; ring.style.height = `${rect.height+10}px`;
      pointer.style.left = `${clamp((rect.left+rect.right)/2, 16, window.innerWidth-16)}px`;
      pointer.style.top = `${Math.max(3, rect.top-30)}px`;
      pointer.hidden = !!options.gesture;
      hand.hidden = !options.gesture;
      if (options.gesture) {
        hand.style.left = `${point.x}px`; hand.style.top = `${point.y}px`;
        hand.style.setProperty('--gesture-x', `${point.dx ?? 45}px`);
        hand.style.setProperty('--gesture-y', `${point.dy ?? -25}px`);
      }
      placePanel(rect);
    } else layer.hidden = true;
    frame = requestAnimationFrame(draw);
  }
  function clear() {
    options = null; cancelAnimationFrame(frame); layer.hidden = true;
    panel.style.left = ''; panel.style.top = '';
  }
  window.TutorialView = {show(value) { clear(); options = value; draw(); }, clear};
})();
