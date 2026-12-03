(() => {
  'use strict';
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- Chamfered outline frames ---------- */
  // btn: cut top-left + bottom-right corners
  // tab: left part raised by `s` px (card / step shape from the design)
  function shapePath(el, w, h) {
    const t = el.dataset.frame;
    const o = 0.5; // half-pixel so 1px strokes are crisp
    if (t === 'btn') {
      const c = +(el.dataset.cut || 12);
      return `M${c+o} ${o}H${w-o}V${h-c-o}L${w-c-o} ${h-o}H${o}V${c+o}Z`;
    }
    const s = +(el.dataset.s || 21);
    const d = +(el.dataset.d || 42);
    const a = Math.round(w * +(el.dataset.a || 0.384));
    const b = Math.round(w * +(el.dataset.b || 0.6));
    return `M${o} ${o}H${a}L${a+d} ${s+o}H${w-o}V${h-o}H${b+d}L${b} ${h-s-o}H${o}Z`;
  }
  function draw(el) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    let svg = el.querySelector(':scope > svg.frame');
    if (!svg) {
      svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('class', 'frame');
      svg.setAttribute('aria-hidden', 'true');
      svg.appendChild(document.createElementNS(SVGNS, 'path'));
      el.prepend(svg);
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.firstChild.setAttribute('d', shapePath(el, w, h));
  }
  const frames = [...document.querySelectorAll('[data-frame]')];
  const ro = new ResizeObserver(entries => entries.forEach(e => draw(e.target)));
  frames.forEach(el => { draw(el); ro.observe(el); });

  /* ---------- Mobile menu ---------- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a')) { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); }
  });

  /* ---------- Crane hook: pinned section, hook descends step by step ---------- */
  const how = document.querySelector('.how');
  const pin = document.querySelector('.how__pin');
  const boom = document.querySelector('.crane__boom');
  const rope = document.querySelector('.crane__rope');
  const hook = document.querySelector('.crane__hook');
  const steps = [...document.querySelectorAll('.step')];
  const mq = window.matchMedia('(max-width: 900px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // geometry of the placeholder boom image (fractions of its rendered box)
  const PULLEY_X = 0.858;   // rope x
  const PULLEY_Y = 0.985;   // rope starts at bottom of pulley block
  const HOOK_X = 0.52;      // rope attach point on the hook image
  const HOOK_GRIP = 0.62;   // part of the hook aligned with a step's centre

  let geo = null, current = null, target = 0, raf = 0;

  function measure() {
    if (mq.matches) { geo = null; return; }
    const pr = pin.getBoundingClientRect();
    const br = boom.getBoundingClientRect();
    const hw = hook.offsetWidth, hh = hook.offsetHeight;
    const x = br.left - pr.left + br.width * PULLEY_X;
    const y0 = br.top - pr.top + br.height * PULLEY_Y;
    const minLen = br.height * 0.42; // rope length as drawn in the design
    const stops = steps.map(s => {
      const r = s.getBoundingClientRect();
      const centre = r.top - pr.top + r.height / 2;
      return Math.max(minLen, centre - y0 - hh * HOOK_GRIP);
    });
    for (let i = 1; i < stops.length; i++) stops[i] = Math.max(stops[i], stops[i - 1]);
    geo = { x, y0, hw, hh, stops };
    hook.style.left = (x - hw * HOOK_X) + 'px';
    rope.style.left = (x - 1) + 'px';
    rope.style.top = y0 + 'px';
    hook.style.top = y0 + 'px';
  }

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function progress() {
    const r = how.getBoundingClientRect();
    const total = how.offsetHeight - window.innerHeight;
    return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  }

  // progress -> rope length, with a short hold on each step ("step by step")
  function lengthFor(p) {
    const st = geo.stops, n = st.length - 1;
    const t = p * n;
    const i = Math.min(n - 1, Math.floor(t));
    let f = t - i;
    const HOLD = 0.18;
    f = Math.min(1, Math.max(0, (f - HOLD) / (1 - 2 * HOLD)));
    return st[i] + (st[i + 1] - st[i]) * ease(f);
  }

  function render() {
    raf = 0;
    if (!geo) return;
    if (current === null || reduce) current = target;
    const delta = target - current;
    current += delta * 0.14;
    if (Math.abs(delta) < 0.1) current = target;
    const sway = Math.max(-4, Math.min(4, -delta * 0.06));
    rope.style.transform = `scaleY(${(current + 2) / 100})`;
    hook.style.transform = `translate3d(0, ${current}px, 0) rotate(${sway}deg)`;
    // active step = the one the hook is closest to
    let best = 0, bd = Infinity;
    geo.stops.forEach((s, i) => { const d = Math.abs(s - current); if (d < bd) { bd = d; best = i; } });
    steps.forEach((s, i) => s.classList.toggle('is-active', i === best));
    if (current !== target) raf = requestAnimationFrame(render);
  }

  function onScroll() {
    if (!geo) return;
    target = lengthFor(progress());
    if (!raf) raf = requestAnimationFrame(render);
  }
  function onResize() {
    measure();
    current = null;
    if (geo) { target = lengthFor(progress()); render(); }
    else { steps.forEach(s => s.classList.remove('is-active')); rope.style.transform = hook.style.transform = ''; }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  mq.addEventListener('change', onResize);
  const ready = () => onResize();
  if (boom.complete && hook.complete) ready(); else { boom.addEventListener('load', ready); hook.addEventListener('load', ready); }
  document.fonts && document.fonts.ready.then(ready);
})();
