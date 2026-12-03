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

  /* ---------- Crane hook ----------
     The crane column is sticky (pinned to the top of the viewport). While the
     section scrolls, the rope pays out so the hook travels step by step from
     card 01 to card 04. */
  const how = document.querySelector('.how');
  const sticky = document.querySelector('.crane__sticky');
  const rope = document.querySelector('.crane__rope');
  const hook = document.querySelector('.crane__hook');
  const steps = [...document.querySelectorAll('.step')];
  const mq = window.matchMedia('(max-width: 900px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PULLEY_Y = 320;   // rope start inside .crane__sticky (matches CSS)
  const ROPE_X = 279;     // rope x inside .crane__sticky (matches CSS)
  const HOOK_X = 0.493;   // rope attach point on the hook image (fraction of width)
  const HOOK_GRIP = 0.62; // part of the hook aligned with a card's centre
  const MIN_ROPE = 60;
  const HOLD = 0.2;       // pause on each card

  let current = null, raf = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function layoutHook() {
    hook.style.left = (ROPE_X - hook.offsetWidth * HOOK_X) + 'px';
  }

  function targetLength() {
    const vh = window.innerHeight;
    const r = how.getBoundingClientRect();
    const range = Math.max(1, how.offsetHeight - vh);
    const p = Math.min(1, Math.max(0, -r.top / range));
    const centres = steps.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height / 2; });
    const n = centres.length - 1;
    const t = p * n;
    const i = Math.min(n - 1, Math.floor(t));
    let f = Math.min(1, Math.max(0, (t - i - HOLD) / (1 - 2 * HOLD)));
    const y = centres[i] + (centres[i + 1] - centres[i]) * ease(f);  // viewport y of the target
    const pulley = sticky.getBoundingClientRect().top + PULLEY_Y;
    return { len: Math.max(MIN_ROPE, y - pulley - hook.offsetHeight * HOOK_GRIP), centres, pulley };
  }

  function render() {
    raf = 0;
    if (mq.matches) return;
    const { len, centres, pulley } = targetLength();
    if (current === null || reduce) current = len;
    const delta = len - current;
    current += delta * 0.2;
    if (Math.abs(delta) < 0.3) current = len;
    const sway = Math.max(-3, Math.min(3, -delta * 0.04));
    rope.style.transform = `scaleY(${(current + 6) / 100})`;
    hook.style.transform = `translate3d(0, ${current}px, 0) rotate(${sway}deg)`;
    // highlight the card the hook is next to
    const hy = pulley + current + hook.offsetHeight * HOOK_GRIP;
    let best = 0, bd = Infinity;
    centres.forEach((c, i) => { const d = Math.abs(c - hy); if (d < bd) { bd = d; best = i; } });
    steps.forEach((s, i) => s.classList.toggle('is-active', i === best));
    if (current !== len) raf = requestAnimationFrame(render);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(render); };
  function onResize() {
    current = null;
    if (mq.matches) { steps.forEach(s => s.classList.remove('is-active')); return; }
    layoutHook(); kick();
  }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', onResize);
  mq.addEventListener('change', onResize);
  if (hook.complete) onResize(); else hook.addEventListener('load', onResize);
  document.fonts && document.fonts.ready.then(onResize);
})();
