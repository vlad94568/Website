/* ════════════════════════════════════════════════════════════════
   First screen: one light behind the letters. Blender pictures, one per
   light position (metres left or right of the middle), and the two
   nearest ones are blended, so the light glides.
   Point or drag and the light follows. It moves once by itself when the
   page opens, then waits. Nothing moves with prefers-reduced-motion.

     dir      — folder in assets/work/light/, files are <position>.webp
     reach    — furthest position left and right
     at, per  — where position 0 sits across the picture, and how far one
                metre moves it (both as a share of the width)
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const SETS = {
    wide: { dir: 'wide', reach: 12, at: .518, per: .0298 },
    tall: { dir: 'tall', reach: 6, at: .512, per: .063 }
  };
  const stage = document.getElementById('stage'), hero = stage.parentElement;
  const canvas = stage.querySelector('canvas'), pen = canvas.getContext('2d');
  const upright = matchMedia('(max-aspect-ratio: 1/1)');
  let set, shots, now, goal, raf = 0, seen = true, opening = 0;

  const ready = p => shots[p] && shots[p].complete && shots[p].naturalWidth;
  // nearest loaded picture at or beyond p, going in direction d
  const find = (p, d) => { while (Math.abs(p) <= set.reach && !ready(p)) p += d; return Math.abs(p) <= set.reach ? p : null; };

  function draw() {
    let a = find(Math.floor(now), -1), b = find(Math.floor(now) + 1, 1);
    if (a === null) a = b;
    if (b === null) b = a;
    if (a === null) return;
    pen.globalAlpha = 1; pen.drawImage(shots[a], 0, 0);
    if (b !== a) { pen.globalAlpha = Math.min(1, Math.max(0, (now - a) / (b - a))); pen.drawImage(shots[b], 0, 0); }
  }
  function tick(t) {
    raf = 0;
    if (opening) {
      const k = Math.min(1, (t - opening) / 4200), ease = 1 - Math.pow(1 - k, 3);
      now = -set.reach + ease * set.reach; goal = 0;
      if (k === 1) opening = 0;
    } else now += (goal - now) * .09;
    draw();
    if (seen && (opening || Math.abs(goal - now) > .004)) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && seen && shots && ready(0)) raf = requestAnimationFrame(tick); };

  function load(p) {
    return new Promise(done => {
      const i = shots[p] = new Image();
      i.onload = i.onerror = done;
      i.src = `assets/work/light/${set.dir}/${p}.webp`;
    });
  }
  function start() {
    const mine = set = upright.matches ? SETS.tall : SETS.wide;
    shots = {}; now = goal = 0; opening = 0;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    const all = []; for (let p = -set.reach; p <= set.reach; p++) all.push(p);
    // every third picture first: enough for the opening move
    Promise.all(all.filter(p => p % 3 === 0).map(load)).then(() => {
      if (set !== mine || !ready(0)) return;
      canvas.width = shots[0].naturalWidth; canvas.height = shots[0].naturalHeight;
      return Promise.all(all.filter(p => p % 3).map(load)).then(() => {
        if (set !== mine) return;
        if (scrollY < innerHeight / 2) { opening = performance.now(); now = -set.reach; }
        draw(); wake();
      });
    });
  }

  function aim(e) {
    if (!shots || !ready(0)) return;
    const box = stage.getBoundingClientRect();
    const p = ((e.clientX - box.left) / box.width - set.at) / set.per;
    goal = Math.max(-set.reach, Math.min(set.reach, p));
    opening = 0; wake();
  }
  hero.addEventListener('pointermove', aim);
  hero.addEventListener('pointerdown', aim);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }).observe(hero);
  upright.addEventListener('change', start);
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
