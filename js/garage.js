/* ════════════════════════════════════════════════════════════════
   CUT UP section: the 11 cars and the trailer sound.
   Every number here is copied from the game's own files
   (cutup_economy and car_stats, 2026-12-25).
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
