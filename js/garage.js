/* ════════════════════════════════════════════════════════════════
   CUT UP section: the 11 cars, the near-miss demo, the trailer sound.
   Every number here is copied from the game's own files
   (cutup_economy, car_stats and highway_score, 2026-12-25).
   If you change the balance in the game, change it here too.

     id     — pictures: assets/work/garage/<id>.webp and <id>-s.webp (Blender)
     price  — cash, 0 = the free starter car
     level  — level needed to buy it
     to100  — seconds from 0 to 100 km/h
     top    — top speed in km/h
   ════════════════════════════════════════════════════════════════ */

/* ── CUT UP release switch ──
   Empty = not out yet: no play button, no code. On release day put the island
   code between the quotes and the whole page switches over. */
const CUT_UP_CODE = "";

const CARS = [
  { id: "ct", name: "Hot Hatch",      price: 0,      level: 1,  to100: 5.5, top: 240 },
  { id: "mc", name: "Muscle Coupe",   price: 8000,   level: 2,  to100: 5.1, top: 245 },
  { id: "ev", name: "Rally Sedan",    price: 15000,  level: 3,  to100: 4.6, top: 250 },
  { id: "sd", name: "Sport Sedan",    price: 20000,  level: 4,  to100: 4.3, top: 255 },
  { id: "gc", name: "Off Roader",     price: 35000,  level: 6,  to100: 3.8, top: 245 },
  { id: "a8", name: "Turbo Legend",   price: 45000,  level: 7,  to100: 4.4, top: 270 },
  { id: "tc", name: "Midnight Coupe", price: 55000,  level: 8,  to100: 3.6, top: 255 },
  { id: "gr", name: "Super Coupe",    price: 70000,  level: 10, to100: 3.3, top: 260 },
  { id: "vt", name: "Grand Tourer",   price: 90000,  level: 12, to100: 3.7, top: 280 },
  { id: "re", name: "Ducktail",       price: 140000, level: 17, to100: 2.9, top: 265 },
  { id: "hy", name: "Top Speed",      price: 350000, level: 28, to100: 2.6, top: 300 }
];

(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const num = n => n.toLocaleString('en-US');

  /* ── Release switch ── */
  if (CUT_UP_CODE) {
    document.querySelectorAll('.cutup-soon').forEach(e => { e.hidden = true; });
    document.querySelectorAll('.cutup-out').forEach(e => { e.hidden = false; });
    document.querySelectorAll('.cutup-link').forEach(a => { a.href = 'https://www.fortnite.com/@vladdev/' + CUT_UP_CODE; });
    document.querySelectorAll('.cutup-out .code').forEach(b => { b.dataset.code = b.textContent = CUT_UP_CODE; });
  }

  /* ── Garage ── */
  const big = $('garage-car'), list = $('garage-list');
  const src = c => `assets/work/garage/${c.id}.webp`;
  list.insertAdjacentHTML('beforeend', CARS.map((c, i) =>
    `<label><input type="radio" name="garage" value="${i}"${i ? '' : ' checked'}><img src="assets/work/garage/${c.id}-s.webp" alt="${c.name}" width="288" height="180" loading="lazy"></label>`).join(''));
  let picked;
  function show(i) {
    const c = CARS[i];
    // swap only once the new picture is there, so the tunnel never blinks
    const next = new Image();
    next.onload = () => { if (picked === c) { const swap = big.alt !== c.name; big.src = next.src; big.alt = c.name; if (swap && window.fromText) fromText(big.parentElement, big); } };
    picked = c; next.src = src(c);
    $('garage-name').textContent = c.name;
    $('garage-price').textContent = c.price ? num(c.price) + ' cash' : 'Free';
    $('garage-level').textContent = c.level;
    $('garage-to100').textContent = c.to100.toFixed(1) + ' s';
    $('garage-top').textContent = c.top + ' km/h';
  }
  list.addEventListener('change', e => {
    show(+e.target.value);
    // keep the picked car in view where the row scrolls sideways
    const l = e.target.parentElement;
    list.scrollTo({ left: l.offsetLeft - (list.clientWidth - l.offsetWidth) / 2 });
  });
  // fetch the rest once the garage is on screen, so clicking through is instant
  new IntersectionObserver((e, io) => {
    if (!e.some(x => x.isIntersecting)) return;
    io.disconnect(); CARS.forEach(c => { new Image().src = src(c); });
  }).observe(big);
  show(+(list.querySelector(':checked') || { value: 0 }).value);

  /* ── How close: the game's own rule at 250 km/h, first pass of a run ── */
  const near = $('near'), gap = $('near-gap');
  const FAR = +gap.max, STEP = +gap.step;
  // one Blender picture per STEP cm of gap: assets/work/near/<cm>.webp
  const view = $('near-view'), pen = view.getContext('2d'), shots = {};
  function shot(cm) {
    if (!shots[cm]) {
      const i = shots[cm] = new Image();
      i.onload = () => { if (cm === FAR - gap.value) pen.drawImage(i, 0, 0, view.width, view.height); };
      i.src = `assets/work/near/${cm}.webp`;
    }
    return shots[cm];
  }
  function pass() {
    const cm = FAR - gap.value;
    const tier = cm <= 0 ? 'crash' : cm <= 40 ? 'insane' : cm <= 90 ? 'close' : cm <= 200 ? 'near' : 'none';
    const [word, pay] = { crash: ['Crash', 'Run over'], insane: ['Insane', '+90'], close: ['Close', '+60'], near: ['Near miss', '+30'], none: ['Too far', '+0'] }[tier];
    near.style.setProperty('--gap', cm);
    if (near.dataset.seen) { const i = shot(cm); if (i.complete && i.naturalWidth) pen.drawImage(i, 0, 0, view.width, view.height); }
    near.dataset.tier = tier;
    $('near-word').textContent = word; $('near-pay').textContent = pay;
    $('near-cm').textContent = cm > 0 ? cm + ' cm' : '';
    gap.setAttribute('aria-valuetext', cm > 0 ? `${cm} centimetres away. ${word}, ${pay} cash` : 'Crash. The run is over');
  }
  gap.addEventListener('input', pass);
  // dragging anywhere on the picture moves the car by the same distance as the finger
  const scene = near.querySelector('.near-scene');
  let from = null;
  scene.addEventListener('pointerdown', e => { if (e.button) return; from = { x: e.clientX, v: +gap.value }; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', e => {
    if (!from) return;
    gap.value = from.v + (e.clientX - from.x) / scene.clientWidth * 629; pass(); // the picture is 629 cm wide at the bumpers
  });
  ['pointerup', 'pointercancel'].forEach(n => scene.addEventListener(n, () => { from = null; }));
  pass();
  // load the pictures only when the scene is close, the visible one first
  new IntersectionObserver((e, io) => {
    if (!e.some(x => x.isIntersecting)) return;
    io.disconnect(); near.dataset.seen = 1; pass();
    shot(FAR - gap.value).addEventListener('load', () => { for (let c = 0; c <= FAR; c += STEP) shot(c); }, { once: true });
  }, { rootMargin: '800px' }).observe(near);

  /* ── Trailer sound: off until asked, and never over NEON TIDE ── */
  const trailer = $('trailer'), sound = $('trailer-sound'), song = $('neon');
  const setSound = on => { trailer.muted = !on; sound.textContent = on ? 'Sound off' : 'Sound on'; };
  sound.addEventListener('click', () => {
    const on = trailer.muted;
    setSound(on);
    if (on) { song.pause(); trailer.currentTime = 0; delete trailer.dataset.stopped; trailer.play().catch(() => {}); }
  });
  song.addEventListener('play', () => setSound(false));
})();
