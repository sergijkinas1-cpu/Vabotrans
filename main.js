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
     .crane__pin starts right under the boom's pulley and is position:sticky, so once
     it reaches the top of the screen the rope's top end stays there with no script
     involved. The script only moves the hook inside the pin (and stretches the rope
     to it), easing towards the scroll position, so it lowers smoothly past the
     cards and stops next to card 04. */
  const crane = document.querySelector('.crane');
  const pin = document.querySelector('.crane__pin');
  const rope = document.querySelector('.crane__rope');
  const hook = document.querySelector('.crane__hook');
  const steps = [...document.querySelectorAll('.step')];
  const mq = window.matchMedia('(max-width: 900px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ROPE_X = 279;     // rope x inside .crane (matches CSS)
  const HOOK_X = 0.493;   // rope attach point on the hook image (fraction of width)
  const ROPE_LEN = 190;   // rope length as hung in the design
  const HOOK_GRIP = 0.62; // part of the hook that stops next to card 04's centre
  const TAU = 0.12;       // easing time constant, s

  let curY = null, lastT = 0, raf = 0;

  function target() {
    const S = window.scrollY, vh = window.innerHeight;
    const pr = pin.getBoundingClientRect();
    const pinNatural = crane.getBoundingClientRect().top + S + parseFloat(getComputedStyle(pin).marginTop); // pin top before sticking (offsetTop moves while sticky)
    const hh = hook.offsetHeight;
    const last = steps[steps.length - 1].getBoundingClientRect();
    const lastCentre = last.top + S + last.height / 2;
    const startDoc = pinNatural + ROPE_LEN;
    const endDoc = lastCentre - hh * HOOK_GRIP;
    const maxS = document.documentElement.scrollHeight - vh;
    const sEnd = Math.max(pinNatural + 1, Math.min(maxS, lastCentre - vh * 0.55));
    const p = Math.min(1, Math.max(0, (S - pinNatural) / (sEnd - pinNatural)));
    const doc = startDoc + (endDoc - startDoc) * (p + p * p - p * p * p);   // tied to the scroll, slows to a soft stop: no lag, no bounce
    return { v: doc - S, pinTop: pr.top, hh, moving: p > 0 && p < 1 };          // v = hook top in screen coords
  }

  let curV = null;
  function frame(t) {
    raf = 0;
    if (mq.matches) return;
    const { v: tv, pinTop, hh, moving } = target();
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    curV = tv;   // follows the scroll directly, so it moves exactly as smoothly as the page
    const y = curV - pinTop;

    rope.style.transform = `scaleY(${(y + 8) / 100})`;
    hook.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;

    const hy = curV + hh * HOOK_GRIP;
    let best = 0, bd = Infinity;
    steps.forEach((s, i) => { const b = s.getBoundingClientRect(); const d = Math.abs(b.top + b.height / 2 - hy); if (d < bd) { bd = d; best = i; } });
    steps.forEach((s, i) => s.classList.toggle('is-active', i === best));

    if (curV !== tv) raf = requestAnimationFrame(frame);
    else lastT = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function onResize() {
    curV = null;
    if (mq.matches) { steps.forEach(s => s.classList.remove('is-active')); return; }
    hook.style.left = (ROPE_X - hook.offsetWidth * HOOK_X) + 'px';
    kick();
  }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', onResize);
  mq.addEventListener('change', onResize);
  if (hook.complete) onResize(); else hook.addEventListener('load', onResize);
  document.fonts && document.fonts.ready.then(onResize);


  /* ---------- Hero: +105 counts up on load ---------- */
  const heroCount = document.querySelector('[data-hero-count]');
  if (heroCount && !reduce) {
    const to = +heroCount.dataset.heroCount, t0 = performance.now() + 300;
    heroCount.textContent = 0;
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1600));
      heroCount.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- About: reveal + counters when the block scrolls into view ---------- */
  const about = document.querySelector('.about-b');
  if (about) {
    const counters = [...about.querySelectorAll('[data-count]')];
    if (!reduce) counters.forEach(el => el.textContent = 0);
    const countUp = el => {
      const to = +el.dataset.count, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1500); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      about.classList.add('is-in'); io.disconnect();
      if (!reduce) setTimeout(() => counters.forEach(countUp), 250);
    }), { threshold: 0.25 });
    io.observe(about);
  }

  /* ---------- Lead form: simple validation + thank-you (no backend yet) ---------- */
  const lf = document.getElementById('lead-form');
  if (lf) lf.addEventListener('submit', ev => {
    ev.preventDefault();
    const name = lf.elements.name, phone = lf.elements.phone;
    const okName = name.value.trim().length > 1, okPhone = phone.value.replace(/\D/g, '').length >= 10;
    name.classList.toggle('is-err', !okName); phone.classList.toggle('is-err', !okPhone);
    if (!okName || !okPhone) return;
    lf.querySelector('.ff__ok').hidden = false; lf.reset();
  });
  /* ---------- Footer: contacts row spans exactly the nav («Головна» … «Контакти») ---------- */
  const ffNav = document.querySelector('.ff__nav'), ff = document.querySelector('.ff');
  const alignRow = () => { if (!ffNav || !ff) return;
    const a = ffNav.firstElementChild.getBoundingClientRect(), b = ffNav.lastElementChild.getBoundingClientRect();
    ff.style.setProperty('--navw', (Math.abs(b.top - a.top) < 2 ? b.right - a.left : ffNav.getBoundingClientRect().width) + 'px'); };
  const ffPh = document.querySelector('.ff__phone'), ffName = document.querySelector('#lead-form input');
  const fitPhone = () => { if (!ffPh || !ffName) return; ffPh.style.fontSize = '';
    if (innerWidth <= 1000) return;
    const fs = parseFloat(getComputedStyle(ffPh).fontSize), r = ffPh.getBoundingClientRect(), t = ffName.getBoundingClientRect().right - r.left;
    if (r.width > 0) ffPh.style.fontSize = (fs * t / r.width).toFixed(2) + 'px'; };
  const alignAll = () => { fitPhone(); };
  alignAll(); window.addEventListener('resize', alignAll); document.fonts && document.fonts.ready.then(alignAll);
})();
