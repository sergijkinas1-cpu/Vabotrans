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
     1. The hook hangs from the boom and scrolls with the page.
     2. When the rope's top reaches the top of the screen, the rope "catches"
        on it: from then on it runs from the screen edge down to the hook,
        and the hook is lowered smoothly past the cards.
     3. It reaches card 04 by the time 04 is in view, stops there and
        scrolls away with it.
     Only a very light sway is added, from scroll speed. */
  const crane = document.querySelector('.crane');
  const rope = document.querySelector('.crane__rope');
  const hook = document.querySelector('.crane__hook');
  const steps = [...document.querySelectorAll('.step')];
  const mq = window.matchMedia('(max-width: 900px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PULLEY_Y = 320;   // rope start under the boom, inside .crane (matches CSS)
  const ROPE_X = 279;     // rope x inside .crane (matches CSS)
  const HOOK_X = 0.493;   // rope attach point on the hook image (fraction of width)
  const ROPE_LEN = 190;   // rope length as hung in the design
  const HOOK_GRIP = 0.62; // part of the hook that stops next to card 04's centre

  let curY = null, lastT = 0, sway = 0, swayV = 0, raf = 0;
  const TAU = 0.16;       // smoothing time constant, s: the hook glides after the scroll

  // where the hook should be for the current scroll position (in .crane coordinates)
  function target() {
    const c = crane.getBoundingClientRect();
    const hh = hook.offsetHeight;
    const S = window.scrollY, vh = window.innerHeight;
    const top = c.top + S;
    const last = steps[steps.length - 1].getBoundingClientRect();
    const lastCentre = last.top + S + last.height / 2;
    const startDoc = top + PULLEY_Y + ROPE_LEN;
    const endDoc = lastCentre - hh * HOOK_GRIP;
    const maxS = document.documentElement.scrollHeight - vh;
    const sPin = top + PULLEY_Y;
    const sEnd = Math.max(sPin + 1, Math.min(maxS, lastCentre - vh * 0.55));
    let p = Math.min(1, Math.max(0, (S - sPin) / (sEnd - sPin)));
    p = p * p * (3 - 2 * p);                           // ease in/out: soft start and soft stop
    return { y: startDoc + (endDoc - startDoc) * p - top, cTop: c.top, hh };
  }

  function frame(t) {
    raf = 0;
    if (mq.matches) return;
    const { y: ty, cTop, hh } = target();
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    if (curY === null || reduce) curY = ty;
    const prev = curY;
    curY += (ty - curY) * (1 - Math.exp(-dt / TAU));   // frame-rate independent glide
    if (Math.abs(ty - curY) < 0.05) curY = ty;
    const y = curY;

    // the rope top stays well above the screen edge once the pulley has scrolled away,
    // so its end is never seen moving
    const ropeTop = Math.max(PULLEY_Y, -cTop - 400);
    rope.style.transform = `translate3d(0, ${ropeTop}px, 0) scaleY(${(y - ropeTop + 8) / 100})`;

    // very light pendulum sway from the hook's own (already smoothed) speed
    if (!reduce) {
      const v = (y - prev) / Math.max(dt, 0.001) / 60;
      swayV += (-v * 0.01 - sway) * 0.05;
      swayV *= 0.9;
      sway = Math.max(-0.8, Math.min(0.8, sway + swayV));
    }
    hook.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${sway.toFixed(3)}deg)`;

    const hy = cTop + y + hh * HOOK_GRIP;
    let best = 0, bd = Infinity;
    steps.forEach((s, i) => { const b = s.getBoundingClientRect(); const d = Math.abs(b.top + b.height / 2 - hy); if (d < bd) { bd = d; best = i; } });
    steps.forEach((s, i) => s.classList.toggle('is-active', i === best));

    if (curY !== ty || Math.abs(sway) > 0.003 || Math.abs(swayV) > 0.003) raf = requestAnimationFrame(frame);
    else lastT = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function onResize() {
    curY = null;
    if (mq.matches) { steps.forEach(s => s.classList.remove('is-active')); return; }
    hook.style.left = (ROPE_X - hook.offsetWidth * HOOK_X) + 'px';
    hook.style.transformOrigin = `${HOOK_X * 100}% 0`;
    kick();
  }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', onResize);
  mq.addEventListener('change', onResize);
  if (hook.complete) onResize(); else hook.addEventListener('load', onResize);
  document.fonts && document.fonts.ready.then(onResize);

})();
