/* ════════════════════════════════════════════════════════════════
   Pictures drawn in coloured characters: the car on the first screen
   (.hero-car), the 11 cars in the AI section (.lineup) and the portrait
   in About (.portrait).

   The picture is cut into cells the
   size of one character. In every cell six spots are measured and compared
   with the shape of all 95 keyboard characters, and the best match is drawn
   in the cell's colour. (Method: https://alexharri.com/blog/ascii-rendering)

   The only movement: a light passes over the picture now and then. On the
   portrait the light follows the mouse or finger. With
   prefers-reduced-motion it only moves when the visitor moves it. Without JavaScript the plain
   picture shows.
   ════════════════════════════════════════════════════════════════ */
function asciiPicture(box, follow, wait) {
  'use strict';
  wait = wait || 0; // set for the cars in the row: they turn into the real car and back, one after the other
  const img = box.querySelector('img'), canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d'), FACE = '"Overpass Mono", Consolas, Menlo, monospace';
  const PASS = 5200, WAIT = 5200; // the light takes this long to cross, then rests, in milliseconds
  // the six spots in a cell: x and y from the top left
  const SPOTS = [[.28, .2], [.72, .2], [.28, .5], [.72, .5], [.28, .8], [.72, .8]], X = 4, Y = 6;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let blank = [], paper = '', hand = null, cw, ch, cols, rows, cells = [], shapes, seen = true, day, begin = 0, last = 0;

  const measure = (value, w, h) => SPOTS.map(([sx, sy]) => {
    let sum = 0, n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + .5) / w - sx, dy = (y + .5) / h - sy;
      if (dx * dx < .07 && dy * dy < .035) { sum += value(x, y); n++; }
    }
    return sum / n;
  });

  /* how much ink every character has at the six spots */
  function characters() {
    const c = document.createElement('canvas'), w = 24, h = Math.round(24 * ch / cw), p = c.getContext('2d', { willReadFrequently: true });
    c.width = w; c.height = h; p.textAlign = 'center'; p.font = font(w);
    shapes = [];
    for (let i = 32; i < 127; i++) {
      p.clearRect(0, 0, w, h); p.fillText(String.fromCharCode(i), w / 2, h * .76);
      const d = p.getImageData(0, 0, w, h).data;
      shapes.push({ text: String.fromCharCode(i), ink: measure((x, y) => d[(y * w + x) * 4 + 3] / 255, w, h) });
    }
    const most = SPOTS.map((_, k) => Math.max(...shapes.map(s => s.ink[k])));
    shapes.forEach(s => { s.ink = s.ink.map((n, k) => n / most[k]); });
  }
  const font = w => { pen.font = `700 100px ${FACE}`; return `700 ${w / pen.measureText('M').width * 108}px ${FACE}`; };

  /* read the picture: brightness at the six spots and one colour per cell */
  function read() {
    const c = document.createElement('canvas'), w = c.width = cols * X, h = c.height = rows * Y, p = c.getContext('2d', { willReadFrequently: true });
    p.imageSmoothingQuality = 'high'; p.drawImage(img, 0, 0, w, h);
    const d = p.getImageData(0, 0, w, h).data, light = new Float32Array(w * h), all = [];
    for (let i = 0; i < light.length; i++) {
      const [r, g, b, a] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3] / 255];
      light[i] = (r * .3 + g * .59 + b * .11 + Math.max(r, g, b)) / 510;
      if (a > .9) all.push(light[i]);
    }
    all.sort((a, b) => a - b);
    const low = all[Math.floor(all.length * .02)], high = all[Math.floor(all.length * .97)];
    cells = []; blank = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const at = (x, y) => (r * Y + y) * w + q * X + x;
      const solid = measure((x, y) => d[at(x, y) * 4 + 3] / 255, X, Y);
      if (Math.max(...solid) < .12) { if (wait) blank.push({ q, r, off: -1 }); continue; }
      const lit = measure((x, y) => Math.pow(Math.max(0, Math.min(1, (light[at(x, y)] - low) / (high - low))), .75), X, Y);
      let sum = [0, 0, 0], n = .001;
      for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = at(x, y) * 4, a = d[i + 3] / 255; for (let k = 0; k < 3; k++) sum[k] += d[i + k] * a; n += a; }
      cells.push({ q, r, solid, lit, hue: sum.map(v => v / n), was: -1 });
    }
  }

  function put(c, glow) {
    // the brightest spot in the cell sets the level, the others are pushed away from it so edges stay sharp
    // (by day it works the other way round, like ink on paper: dark parts get the heavy letters)
    const v = c.lit.map((l, k) => c.solid[k] * Math.min(1, day ? .3 + Math.pow(1 - l, 1.2) * (.8 + .6 * glow) : .2 + l * (.78 + 1.5 * glow)));
    const top = Math.max(...v) + .001;
    let best = 9, text = ' ';
    for (const s of shapes) {
      let f = 0;
      for (let k = 0; k < 6; k++) { const e = v[k] * Math.pow(v[k] / top, .8) - s.ink[k]; f += e * e; }
      if (f < best) { best = f; text = s.text; }
    }
    pen.clearRect(c.q * cw, c.r * ch, cw, ch);
    if (wait) { pen.fillStyle = paper; pen.fillRect(c.q * cw, c.r * ch, cw, ch); }
    if (day) { pen.fillStyle = `rgba(${c.hue.map(Math.round).join()},${.38 * Math.min(...c.solid)})`; pen.fillRect(c.q * cw, c.r * ch, cw, ch); } // the paint under the letters
    if (text === ' ') return;
    const m = Math.max(...c.hue) + 1, level = c.lit.reduce((a, b) => a + b) / 6;
    const want = day ? 15 + 135 * level + 60 * glow : Math.min(255, 135 + 140 * level + 110 * glow);
    const white = day ? 0 : Math.min(.75, glow * .5 * level + Math.max(0, level - .75));
    pen.fillStyle = `rgb(${c.hue.map(h => Math.round((h / m * want) * (1 - white) + 255 * white)).join()})`;
    pen.fillText(text, (c.q + .5) * cw, (c.r + .76) * ch);
  }
  function draw(at) {
    for (const c of cells) {
      const d = hand ? Math.hypot(c.q / cols - hand[0], c.r / rows - hand[1]) / .2 : (c.q / cols + (c.r / rows) * .18 - at) / .1, glow = d * d > 6 ? 0 : Math.exp(-d * d);
      if (Math.abs(glow - c.was) > .02 || (glow === 0 && c.was !== 0)) { put(c, glow); c.was = glow; }
    }
  }

  /* the swipe: x is how far the light has come. Behind it is the real car
     (the picture under the canvas), or the characters again on the way back */
  function swipe(x, back) {
    const reach = c => c.q / cols + c.r / rows * .18 + (c.n = c.n || Math.random() * .07);
    for (const c of cells) {
      const d = x - reach(c), real = back ? d < 0 : d > .1, glow = !real && d > 0 && d < .1 ? 1 : 0, now = real ? 2 : glow;
      if (c.now === now) continue;
      c.now = now; if (real) pen.clearRect(c.q * cw, c.r * ch, cw, ch); else put(c, glow);
    }
    for (const c of blank) {
      const real = back ? x < reach(c) : x > reach(c) + .1;
      if (c.off === real) continue;
      c.off = real; pen.clearRect(c.q * cw, c.r * ch, cw, ch); if (!real) { pen.fillStyle = paper; pen.fillRect(c.q * cw, c.r * ch, cw, ch); }
    }
  }
  const still = () => { if (wait) swipe(-.1); else draw(-9); };

  function fit() {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = box.clientWidth, H = W * img.naturalHeight / img.naturalWidth;
    if (!W || !H) return;
    const size = W < 500 ? 4 : 6;
    cw = Math.round(size * dpr); ch = Math.round(size * 1.6 * dpr);
    cols = Math.floor(W * dpr / cw); rows = Math.floor(H * dpr / ch);
    canvas.width = cols * cw; canvas.height = rows * ch;
    if (!shapes || shapes.ratio !== ch / cw) { characters(); shapes.ratio = ch / cw; }
    pen.font = font(cw); pen.textAlign = 'center';
    read(); still();
  }
  function tick(t) {
    requestAnimationFrame(tick);
    if (!seen || t - last < 40) return;
    last = t;
    if (wait) { // characters, swipe, real car, swipe back
      const age = (t + 20000 - wait) % 9000;
      if (age < 3400) swipe(-.1); else if (age < 4500) swipe(-.1 + (age - 3400) / 1100 * 1.6); else if (age < 7900) { swipe(1.5); pen.clearRect(0, 0, canvas.width, canvas.height); } else swipe(-.1 + (age - 7900) / 1100 * 1.6, true);
      return;
    }
    begin = begin || t + 900;
    const age = (t - begin) % (PASS + WAIT);
    draw(age < 0 || age > PASS ? -9 : -.3 + age / PASS * 1.8);
  }
  function theme() { day = document.documentElement.dataset.theme === 'light'; paper = getComputedStyle(box.closest('section, header')).backgroundColor; cells.forEach(c => { c.was = -1; c.now = -1; }); blank.forEach(c => { c.off = -1; }); if (cells.length) still(); }

  Promise.all([img.decode(), Promise.race([document.fonts.load('700 20px "Overpass Mono"'), new Promise(r => setTimeout(r, 1500))])]).then(() => {
    theme(); fit(); // throws if the browser won't let a script read the picture: then the picture stays
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', img.alt);
    if (wait) { if (calm) return; img.after(canvas); canvas.setAttribute('aria-hidden', 'true'); } else img.replaceWith(canvas);
    new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let wide = box.clientWidth; new ResizeObserver(() => { if (box.clientWidth !== wide) { wide = box.clientWidth; fit(); } }).observe(box);
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(box);
    if (follow) {
      const move = e => { const b = canvas.getBoundingClientRect(); hand = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; if (calm) draw(-9); };
      const off = () => { hand = null; begin = performance.now() + 1500; if (calm) draw(-9); };
      canvas.addEventListener('pointerdown', move); canvas.addEventListener('pointermove', move);
      ['pointerleave', 'pointercancel'].forEach(n => canvas.addEventListener(n, off));
    }
    if (!calm) requestAnimationFrame(tick);
  }).catch(() => {});
}
asciiPicture(document.querySelector('.hero-car'));
asciiPicture(document.querySelector('.portrait'), true);
// each car swipes a little after the one before
document.querySelectorAll('.lineup span').forEach((el, i) => asciiPicture(el, false, 1 + i * 170));
