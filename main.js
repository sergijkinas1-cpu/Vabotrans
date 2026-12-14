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

  /* ---------- About + facts: variant switch (?about=a|b|c), reveal, counters ---------- */
  const abouts = [...document.querySelectorAll('[data-about]')];
  const pick = new URLSearchParams(location.search).get('about');
  if (pick && abouts.some(s => s.dataset.about === pick)) {
    abouts.forEach(s => { if (s.dataset.about !== pick) s.remove(); else s.id = 'about'; });
  }

  function countUp(el) {
    const to = +el.dataset.count, dur = 1400, t0 = performance.now();
    if (reduce) { el.textContent = to; return; }
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = 0;
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const sec = e.target;
    sec.classList.add('is-in');
    io.unobserve(sec);
    const delay = sec.dataset.about === 'a' && !mq.matches ? 1300 : 200;
    setTimeout(() => sec.querySelectorAll('[data-count]').forEach(countUp), delay);
  }), { threshold: 0.3 });
  document.querySelectorAll('[data-about]').forEach(s => {
    s.querySelectorAll('[data-count]').forEach(el => { if (!reduce) el.textContent = 0; });
    io.observe(s);
  });

  /* ---------- Variant A: tower crane drawn from the layout ---------- */
  const stage = document.getElementById('craneStage');
  if (stage) {
    const svg = stage.querySelector('.about-a__crane');
    const load = stage.querySelector('.about-a__load');
    const f = n => stage.querySelector(`[style*="grid-area:${n}"]`);
    const P = (d, delay, cls) => `<path pathLength="1" d="${d}" style="--d:${delay}s"${cls ? ` class="${cls}"` : ''}/>`;

    function lattice(x1, x2, yTop, yBot, step) {   // vertical mast, drawn bottom-up
      let d = `M${x1} ${yBot}V${yTop}M${x2} ${yBot}V${yTop}`, z = '';
      let y = yBot, left = true;
      z = `M${x1} ${y}`;
      while (y - step > yTop) { y -= step; z += `L${left ? x2 : x1} ${y}`; left = !left; }
      z += `L${left ? x2 : x1} ${yTop}`;
      let h = '';
      for (let yy = yBot; yy > yTop; yy -= step * 2) h += `M${x1} ${yy}H${x2}`;
      return [d, z + h];
    }
    function truss(xa, xb, yTop, yBot, step) {     // horizontal jib, drawn outward
      const dir = xb > xa ? 1 : -1;
      let chords = `M${xa} ${yTop}H${xb}M${xa} ${yBot}H${xb}`;
      let z = `M${xa} ${yBot}`, x = xa, up = true;
      while (dir * (xb - (x + dir * step)) > 0) { x += dir * step; z += `L${x} ${up ? yTop : yBot}`; up = !up; }
      z += `L${xb} ${up ? yTop : yBot}`;
      return [chords, z];
    }

    function drawCrane() {
      if (mq.matches) return;
      const W = stage.clientWidth, H = stage.clientHeight;
      const r = stage.getBoundingClientRect();
      const box = el => { const b = el.getBoundingClientRect(); return { l: b.left - r.left, r: b.right - r.left, t: b.top - r.top, b: b.bottom - r.top, w: b.width }; };
      const b1 = box(f('f1')), b3 = box(f('f3')), b4 = box(load);
      // the load is lifted while the animation waits: use its resting position
      const drop = parseFloat(getComputedStyle(load).getPropertyValue('--drop')) || 0;
      b4.t += drop; b4.b += drop;

      const mx = (b1.r + b3.l) / 2, mw = 22;          // mast centre, half width
      const jibT = 118, jibB = 146, apex = 26, ground = H - 1;
      const tipX = Math.min(W + 6, b4.r + 24);
      const cjEnd = b1.l + b1.w * 0.28;
      const trolleyX = (b4.l + b4.r) / 2;

      let out = '';
      const [mc, mz] = lattice(mx - mw, mx + mw, jibB + 12, ground - 10, 34);
      out += P(mc, 0) + P(mz, 0.15);
      out += P(`M${mx - mw - 40} ${ground}H${mx + mw + 40}M${mx - mw - 26} ${ground}V${ground - 10}H${mx + mw + 26}V${ground}`, 0);
      // slewing unit + cabin
      out += P(`M${mx - mw - 8} ${jibB}H${mx + mw + 8}V${jibB + 12}H${mx - mw - 8}Z`, 0.9);
      out += P(`M${mx + mw + 8} ${jibB + 2}h26v24h-26z M${mx + mw + 14} ${jibB + 8}h14v10h-14z`, 1.0);
      // cat-head (apex)
      out += P(`M${mx - mw} ${jibT}L${mx} ${apex}L${mx + mw} ${jibT}M${mx - mw * .55} ${jibT - 34}H${mx + mw * .55}M${mx - mw * .55} ${jibT - 34}L${mx + mw} ${jibT}M${mx + mw * .55} ${jibT - 34}L${mx - mw} ${jibT}M${mx - mw * .3} ${jibT - 66}H${mx + mw * .3}`, 1.0);
      // jib + counter-jib
      const [jc, jz] = truss(mx + mw, tipX, jibT, jibB, 30);
      out += P(jc + `M${tipX} ${jibT}V${jibB}`, 1.1) + P(jz, 1.25);
      const [cc, cz] = truss(mx - mw, cjEnd, jibT + 8, jibB, 30);
      out += P(cc + `M${cjEnd} ${jibT + 8}V${jibB}`, 1.1) + P(cz, 1.25);
      // counterweights
      const cwX = cjEnd + 6;
      out += P(`M${cwX} ${jibB}h22v40h-22z M${cwX + 26} ${jibB}h22v40h-22z M${cwX + 52} ${jibB}h22v40h-22z`, 1.4, 'cw');
      // pendant ties from the apex
      out += P(`M${mx} ${apex}L${mx + (tipX - mx) * .55} ${jibT}M${mx} ${apex}L${tipX - 10} ${jibT}M${mx} ${apex}L${cjEnd + 4} ${jibT + 8}`, 1.5);
      // trolley
      out += P(`M${trolleyX - 16} ${jibB}h32v10h-32z M${trolleyX - 9} ${jibB + 10}v4M${trolleyX + 9} ${jibB + 10}v4`, 1.6);
      // ground line
      out += P(`M0 ${ground}H${W}`, 0.05);

      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = out;
      // rope from the trolley down to the hook (hook top sits 90px above the load)
      load.style.setProperty('--rope', Math.max(40, b4.t - 90 - (jibB + 14)) + 'px');
    }
    new ResizeObserver(drawCrane).observe(stage);
    mq.addEventListener('change', drawCrane);
  }
})();
