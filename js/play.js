/* ════════════════════════════════════════════════════════════════
   Things to play with, all drawn in characters like the car on the
   first screen. One per section, and each shows what its section is about:

     1. CUT UP            a road to drive: weave and pass close
     2. Would You Rather  pick an answer, the crowd runs to its side
     3. AI workflow       words travel along the lines of the map
   (The portrait in About is in ascii.js, the song lanes in music.js.)

   They only run while on screen. With prefers-reduced-motion they stand
   still until the visitor uses them.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FACE = '"Overpass Mono", Consolas, Menlo, monospace';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, pickOne = a => a[Math.floor(Math.random() * a.length)];
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  const shade = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const watch = (el, f, margin) => new IntersectionObserver(e => f(e[e.length - 1].isIntersecting), { rootMargin: margin || '0px' }).observe(el);

  /* ── A small picture turned into characters, many times a second.
     It is drawn with 2 x 3 dots per character, and the character whose
     shape fits those six dots best is used. ── */
  function characters(ratio) {
    const w = 20, h = Math.round(w * ratio), c = document.createElement('canvas'), p = c.getContext('2d', { willReadFrequently: true }), all = [];
    c.width = w; c.height = h; p.font = `700 100px ${FACE}`; p.font = `700 ${w / p.measureText('M').width * 108}px ${FACE}`; p.textAlign = 'center';
    for (let i = 32; i < 127; i++) {
      p.clearRect(0, 0, w, h); p.fillText(String.fromCharCode(i), w / 2, h * .76);
      const d = p.getImageData(0, 0, w, h).data, ink = [0, 0, 0, 0, 0, 0];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ink[Math.floor(y / h * 3) * 2 + (x < w / 2 ? 0 : 1)] += d[(y * w + x) * 4 + 3];
      all.push(ink);
    }
    const most = [0, 1, 2, 3, 4, 5].map(k => Math.max(...all.map(a => a[k])));
    const shapes = all.map(a => a.map((n, k) => n / most[k])), known = new Map();
    return v => { // six brightnesses, 0 to 1
      const top = Math.max(...v);
      if (top < .07) return ' ';
      let key = 0; const q = v.map(n => { const l = Math.round(n * (.35 + .65 * n / top) * 7); key = key * 8 + l; return l / 7; });
      let text = known.get(key);
      if (!text) {
        let best = 99;
        shapes.forEach((s, i) => { let f = 0; for (let k = 0; k < 6; k++) f += (s[k] - q[k]) ** 2; if (f < best) { best = f; text = String.fromCharCode(32 + i); } });
        known.set(key, text);
      }
      return text;
    };
  }
  function screen(canvas, size) {
    const pen = canvas.getContext('2d'), small = document.createElement('canvas'), art = small.getContext('2d', { willReadFrequently: true });
    const s = { pen, art, cols: 0, rows: 0 }; let match;
    s.fit = () => {
      const k = dpr(), px = innerWidth < 700 ? size - 2 : size;
      s.cw = Math.round(px * k); s.ch = Math.round(px * 1.6 * k);
      s.cols = Math.ceil(canvas.clientWidth * k / s.cw); s.rows = Math.ceil(canvas.clientHeight * k / s.ch);
      canvas.width = Math.round(canvas.clientWidth * k); canvas.height = Math.round(canvas.clientHeight * k);
      small.width = s.W = s.cols * 2; small.height = s.H = s.rows * 3;
      match = characters(1.6);
      pen.font = `700 100px ${FACE}`; pen.font = `700 ${s.cw / pen.measureText('M').width * 108}px ${FACE}`; pen.textAlign = 'center';
    };
    s.put = (q, r, text, colour) => {
      if (text !== ' ') { pen.fillStyle = colour; pen.fillText(text, (q + .5) * s.cw, (r + .76) * s.ch); }
    };
    // over: Map of cell number → [character, colour], drawn in place of the picture
    s.show = over => {
      const d = art.getImageData(0, 0, s.W, s.H).data, v = [0, 0, 0, 0, 0, 0];
      pen.clearRect(0, 0, canvas.width, canvas.height);
      for (let r = 0; r < s.rows; r++) for (let q = 0; q < s.cols; q++) {
        const o = over && over.get(r * s.cols + q);
        if (o) { s.put(q, r, o[0], o[1]); continue; }
        let R = 0, G = 0, B = 0;
        for (let k = 0; k < 6; k++) {
          const i = ((r * 3 + (k >> 1)) * s.W + q * 2 + (k & 1)) * 4, a = d[i], b = d[i + 1], c = d[i + 2];
          v[k] = Math.min(1, (a * .3 + b * .59 + c * .11 + Math.max(a, b, c)) / 400); R += a; G += b; B += c;
        }
        const text = match(v), m = Math.max(R, G, B) + 1, want = 120 + 135 * Math.min(1, m / 900), z = n => Math.round(n / m * want / 16) * 16;
        s.put(q, r, text, text === ' ' ? '' : `rgb(${z(R)},${z(G)},${z(B)})`);
      }
    };
    return s;
  }

  /* ════ 1. The road ════
     Metres and seconds. The camera is at z = 0 and looks along +z. */
  (function road() {
    const box = document.getElementById('text-road'), canvas = box.querySelector('canvas'), score = box.querySelector('b'), button = box.querySelector('button');
    const LANE = 3.6, EDGE = LANE * 2, CAR_Z = 7.2, FAR = 170, WIDE = 1.85, LONG = 4.3, GREEN = '#b4ee2b';
    const s = screen(canvas, 8);
    // strips of equal pictures: the car from 7 angles, traffic from 4. m = metres across one picture
    const ART = { violet: [7, 3.544], sedan: [4, 3.886], hatch: [4, 3.741], van: [4, 4.622], pickup: [4, 4.622], citycar: [4, 3.449] };
    const KINDS = Object.keys(ART).slice(1);
    let ready = false, loading = false, on = false, stopped = calm, last = 0, raf = 0;
    let x = LANE / 2, vx = 0, speed = 46, far = 0, cars = [], notes = [], bits = [], down = 0, count = 0, aim = null, idle = 0, lane = 2, keys = 0, drag = null, F, HOR, CAM, cam = x;

    function load() {
      if (loading) return; loading = true;
      Promise.all(Object.keys(ART).map(k => new Promise((ok, no) => {
        const im = new Image(); im.onerror = no;
        im.onload = () => { // shrunk once, so that drawing it small stays cheap and clean
          const n = ART[k][0], w = 132, h = Math.round(im.naturalHeight / (im.naturalWidth / n) * w), c = document.createElement('canvas'), p = c.getContext('2d');
          c.width = w * n; c.height = h; p.imageSmoothingQuality = 'high'; p.drawImage(im, 0, 0, w * n, h);
          if (k === 'violet') { p.globalCompositeOperation = 'lighter'; p.globalAlpha = .9; p.drawImage(im, 0, 0, w * n, h); } // a dark car needs more light to read as text
          ART[k][2] = c; ART[k][3] = w; ART[k][4] = h; ok();
        };
        im.src = `assets/drive/${k}.webp`;
      }))).then(() => { ready = true; fit(); wake(); }).catch(() => { box.hidden = true; });
    }
    function fit() {
      if (!canvas.clientWidth) return;
      s.fit(); const slim = s.W < 200;
      HOR = s.H * .3; F = slim ? s.W * .95 : s.H * 1.75; CAM = slim ? s.H * .56 * CAR_Z / F : 2.3;
      if (ready) draw();
    }
    function restart() { cars = []; far = 45; x = LANE / 2; vx = 0; lane = 2; speed = 46; fill(); }
    function fill() {
      while (far < FAR) { // each row leaves at least two of the four lanes free
        const free = [0, 1, 2, 3], n = Math.random() < .35 ? 2 : 1;
        for (let i = 0; i < n; i++) cars.push({ k: pickOne(KINDS), x: (free.splice(Math.floor(Math.random() * free.length), 1)[0] - 1.5) * LANE + (Math.random() - .5) * .7, z: far + Math.random() * 5 });
        far += 24 + Math.random() * 14;
      }
    }
    function self() { // drives itself until someone takes over: into the neighbouring lane with the most room
      const room = l => Math.min(110, ...cars.filter(c => c.z > CAR_Z - 5 && Math.abs(c.x - (l - 1.5) * LANE) < 2.4).map(c => c.z - CAR_Z));
      if (room(lane) < 34) { const best = [lane - 1, lane, lane + 1].filter(l => l >= 0 && l < 4).sort((a, b) => room(b) - room(a))[0]; if (Math.abs(x - (lane - 1.5) * LANE) < 1.6) lane = best; }
      return (lane - 1.5) * LANE;
    }
    function step(dt) {
      if (down > 0) { down -= dt; bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 26 * dt; }); if (down <= 0) { bits = []; restart(); } return; }
      idle += dt; if (keys) { aim = clamp((aim === null ? x : aim) + keys * 11 * dt, -EDGE + 1, EDGE - 1); idle = 0; }
      if (idle > 5 && !drag) aim = null;
      const to = aim === null ? self() : aim, pull = clamp((to - x) * 5, -11, 11);
      vx += (pull - vx) * Math.min(1, dt * 9); x += vx * dt;
      const run = (speed = Math.min(62, speed + dt * .5)) - 23;
      road.dist = (road.dist || 0) + speed * dt; far -= run * dt;
      for (const c of cars) {
        const before = c.z; c.z -= run * dt;
        const gap = Math.abs(c.x - x) - WIDE;
        if (Math.abs(c.z - CAR_Z) < LONG && gap < 0) { crash(); return; }
        if (before >= CAR_Z && c.z < CAR_Z && gap < 2) { // the rule from the section above: under 2 m counts, under 90 cm double, under 40 cm triple
          count++; score.textContent = count;
          notes.push({ text: `${Math.round(gap * 100)} cm  +${gap < .4 ? 90 : gap < .9 ? 60 : 30}`, side: Math.sign(c.x - x), t: 0 });
        }
      }
      cars = cars.filter(c => c.z > 1.6); notes.forEach(n => { n.t += dt; }); notes = notes.filter(n => n.t < .9).slice(-2);
      fill(); cam += (x * .8 - cam) * Math.min(1, dt * 6);
    }
    function crash() { // the car comes apart into its characters
      const u = F / CAR_Z, cx = (s.W / 2 + (x - cam) * u) / 2, cy = (HOR + CAM * u) / 3, w = u * 1.1, h = u * .45;
      for (let i = 0; i < 150; i++) { const a = Math.random() * 6.28, p = 8 + Math.random() * 34; bits.push({ x: cx + (Math.random() - .5) * w, y: cy - Math.random() * h, vx: Math.cos(a) * p * 1.6, vy: Math.sin(a) * p * .7 - 14, text: pickOne('CUTUP#%&@$+x/\\'), colour: pickOne(['#a67cff', '#7a45e8', '#ebe6ee', '#ff8a3c']) }); }
      down = 1.5; count = 0; score.textContent = 0; notes = []; aim = null; drag = null;
    }
    const X = (wx, z) => s.W / 2 + (wx - cam) * F / z, Y = z => HOR + CAM * F / z;
    function sprite(k, n, wx, z, flip) {
      const [, m, im, w, h] = ART[k], a = s.art, u = F / z, W = m * u, H = W * h / w;
      a.save(); a.translate(X(wx, z), Y(z) + 1); if (flip) a.scale(-1, 1);
      a.drawImage(im, n * w, 0, w, h, -W / 2, -H, W, H); a.restore();
    }
    function draw() {
      const a = s.art, line = (wx, z0, z1, w, c) => { a.fillStyle = c; a.beginPath(); a.moveTo(X(wx - w, z0), Y(z0)); a.lineTo(X(wx + w, z0), Y(z0)); a.lineTo(X(wx + w, z1), Y(z1)); a.lineTo(X(wx - w, z1), Y(z1)); a.fill(); };
      const roll = road.dist || 0;
      a.imageSmoothingEnabled = true; a.imageSmoothingQuality = 'high'; a.globalAlpha = 1; a.fillStyle = '#000'; a.fillRect(0, 0, s.W, s.H);
      // tunnel lights overhead, wall lights at the side
      for (let z = FAR - roll % 14; z > 3; z -= 14) {
        a.globalAlpha = clamp(1.2 - z / 130, .15, 1); const u = F / z, y = Y(z) - 7.6 * u;
        a.fillStyle = '#bfe9ff'; [-2.6, 2.6].forEach(o => a.fillRect(X(o - .8, z), y, 1.6 * u, Math.max(.7, .16 * u)));
        a.fillStyle = '#2aa6b8'; [-1, 1].forEach(o => a.fillRect(X(o * (EDGE + 2.6), z) - .06 * u, Y(z) - 3.4 * u, Math.max(.8, .12 * u), 2.2 * u));
      }
      a.globalAlpha = .75; [-1, 1].forEach(o => line(o * (EDGE + .5), 2.5, FAR, .09, '#8a7f96'));
      a.globalAlpha = .8;
      for (let z = FAR - roll % 12; z > 2; z -= 12) [-LANE, 0, LANE].forEach(l => line(l, Math.max(2, z - 5), z, .09, '#cfc8d6'));
      a.globalAlpha = 1;
      const order = cars.slice().sort((p, q) => q.z - p.z);
      const me = () => {
        if (down > 0) return;
        const u = F / CAR_Z, g = a.createRadialGradient(0, 0, 0, 0, 0, u * 1.7);
        g.addColorStop(0, 'rgba(255,40,200,.75)'); g.addColorStop(1, 'rgba(255,40,200,0)');
        a.save(); a.translate(X(x, CAR_Z), Y(CAR_Z)); a.scale(1, .3); a.fillStyle = g; a.fillRect(-u * 2, -u * 2, u * 4, u * 4); a.restore();
        sprite('violet', clamp(Math.round(3 + vx / 11 * 3), 0, 6), x, CAR_Z);
      };
      let done = false;
      for (const c of order) {
        if (!done && c.z < CAR_Z) { me(); done = true; }
        const angle = Math.abs(Math.atan2(c.x - cam, c.z)) * 57.3;
        a.globalAlpha = clamp((FAR - c.z) / 60, 0, 1);
        sprite(c.k, angle < 5 ? 0 : angle < 16 ? 1 : angle < 30 ? 2 : 3, c.x, c.z, c.x > cam);
        const u = F / c.z; a.fillStyle = '#ff3b2f'; if (angle < 16) [-.68, .68].forEach(o => a.fillRect(X(c.x + o, c.z) - .1 * u, Y(c.z) - .85 * u, Math.max(1, .2 * u), Math.max(1, .13 * u)));
        a.globalAlpha = 1;
      }
      if (!done) me();
      const over = new Map(), cell = (q, r, t, c) => { if (q >= 0 && q < s.cols && r >= 0 && r < s.rows) over.set(r * s.cols + q, [t, c]); };
      notes.forEach(n => {
        const u = F / CAR_Z, mid = X(x, CAR_Z) / 2, r = Math.round((HOR + CAM * u - 1.9 * u) / 3 - n.t * 4), q = clamp(Math.round(mid + n.side * u * .75 - n.text.length / 2), 0, s.cols - n.text.length);
        [...n.text].forEach((t, i) => cell(q + i, r, t, GREEN));
      });
      bits.forEach(b => cell(Math.round(b.x), Math.round(b.y), b.text, b.colour));
      s.show(over);
    }
    function tick(t) {
      raf = 0; if (!on || stopped || !ready || document.hidden) return;
      raf = requestAnimationFrame(tick);
      if (t - last < 30) return;
      const dt = Math.min(.06, (t - last) / 1000); last = t; step(dt); draw();
    }
    function wake() { if (!raf && on && !stopped && ready) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function go() { if (stopped) { stopped = false; button.textContent = 'Pause'; wake(); } idle = 0; }

    const across = e => (e.clientX - canvas.getBoundingClientRect().left) / canvas.clientWidth;
    canvas.addEventListener('pointerdown', e => { if (e.button) return; go(); drag = { from: across(e), x }; canvas.setPointerCapture(e.pointerId); if (down <= 0) aim = x; });
    canvas.addEventListener('pointermove', e => { if (!drag || down > 0) return; idle = 0; aim = clamp(drag.x + (across(e) - drag.from) * (innerWidth < 700 ? 13 : 22), -EDGE + 1, EDGE - 1); });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; e.preventDefault(); go(); keys = k; });
    canvas.addEventListener('keyup', () => { keys = 0; }); canvas.addEventListener('blur', () => { keys = 0; });
    button.textContent = stopped ? 'Play' : 'Pause';
    button.addEventListener('click', () => { if (stopped) go(); else { stopped = true; button.textContent = 'Play'; } });
    document.addEventListener('visibilitychange', wake);
    restart(); watch(box, near => near && load(), '900px'); watch(canvas, v => { on = v; wake(); });
    let wide = 0; new ResizeObserver(() => { if (canvas.clientWidth !== wide) { wide = canvas.clientWidth; fit(); } }).observe(canvas);
    document.fonts.ready.then(fit);
  })();

  /* ════ 2. The crowd ════ */
  (function crowd() {
    const box = document.getElementById('crowd'), canvas = box.querySelector('canvas'), pen = canvas.getContext('2d'), sides = [...box.querySelectorAll('button')];
    const STAND = [' o ', '/|\\', '/ \\'], RUN = [[' o ', '/|\\', ' >\\'], [' o ', '/|\\', '/< ']], YAY = ['\\o/', ' | ', '/ \\'], CW = 7.4, CH = 12;
    let W = 0, H = 0, all = [], raf = 0, last = 0, on = false, clock = 0, chosen = -1;
    function fit() {
      const k = dpr(); W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return;
      canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); pen.setTransform(k, 0, 0, k, 0, 0);
      const n = clamp(Math.round(W / 30), 11, 38);
      if (all.length !== n) all = Array.from({ length: n }, (_, i) => ({ row: i % 3, side: -1, you: i === n - 1, wait: 0, pace: .8 + Math.random() * .5 }));
      place(); all.forEach(p => { p.x = p.to; }); draw();
    }
    function place() { // spread every group over its own ground
      [-1, 0, 1].forEach(side => {
        const g = all.filter(p => p.side === side), a = side < 0 ? W * .24 : side ? W * .55 : W * .03, b = side < 0 ? W * .76 : side ? W * .97 : W * .45;
        g.sort((p, q) => p.x - q.x).forEach((p, i) => { p.to = a + (b - a) * (i + .5) / g.length; });
      });
    }
    function draw() {
      const text = shade('--text'), soft = shade('--soft'), you = shade('--accent');
      pen.clearRect(0, 0, W, H); pen.font = `700 12.4px ${FACE}`; pen.textAlign = 'center';
      const cols = Math.floor(W / CW);
      ['#5a8bff', '#ff5f66'].forEach((c, n) => { pen.fillStyle = c; for (let q = 0; q < cols; q++) if (n ? q > cols * .53 : q < cols * .47) { pen.globalAlpha = chosen === n ? 1 : .7; pen.fillText('=', (q + .5) * CW, H - 5); pen.fillText('-', (q + .5) * CW, H - 15); } });
      all.slice().sort((p, q) => p.row - q.row || p.you - q.you).forEach(p => {
        const run = Math.abs(p.to - p.x) > 2 && p.wait <= 0, art = run ? RUN[Math.floor(p.x / 9) & 1] : p.you && p.side >= 0 && clock < 2.4 ? YAY : STAND;
        const left = Math.round(p.x / CW) * CW, y = H - 48 - (2 - p.row) * 14;
        pen.clearRect(left - CW * 1.5, y - 9, CW * 3, CH * 3); // the front rows hide the ones behind
        pen.globalAlpha = p.you ? 1 : .5 + p.row * .2; pen.fillStyle = p.you ? you : p.row === 2 ? text : soft;
        art.forEach((l, r) => [...l].forEach((ch, i) => { if (run && p.to < p.x) { i = 2 - i; ch = { '/': '\\', '\\': '/', '>': '<', '<': '>' }[ch] || ch; } if (ch !== ' ') pen.fillText(ch, left + (i - 1) * CW, y + r * CH); }));
        if (p.you) pen.fillText('v', left, y - CH);
      });
      pen.globalAlpha = 1;
    }
    function tick(t) {
      raf = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt; let busy = clock < 2.6;
      all.forEach(p => { if (p.wait > 0) { p.wait -= dt; busy = true; } else if (Math.abs(p.to - p.x) > 2) { busy = true; const d = p.to - p.x; p.x += Math.sign(d) * Math.min(Math.abs(d), W * .42 * p.pace * dt + 40 * dt); clock = Math.min(clock, p.you ? 0 : clock); } });
      draw(); if (busy && on) raf = requestAnimationFrame(tick);
    }
    function choose(n) {
      chosen = n; clock = 0; sides.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
      all.forEach(p => { p.side = p.you ? n : Math.random() < .5 ? 0 : 1; p.wait = p.you ? 0 : Math.random() * .7; }); place();
      if (calm) { all.forEach(p => { p.x = p.to; }); draw(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }
    sides.forEach((b, i) => b.addEventListener('click', () => choose(i)));
    canvas.addEventListener('click', e => choose(e.clientX - canvas.getBoundingClientRect().left < W / 2 ? 0 : 1));
    watch(canvas, v => { on = v; if (v && !raf && chosen >= 0 && !calm) { last = performance.now(); raf = requestAnimationFrame(tick); } });
    new ResizeObserver(() => { if (canvas.clientWidth !== W) fit(); }).observe(canvas);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts.ready.then(fit);
  })();

  /* ════ 3. The map ════ words go from me to Claude, to the tools, into the game and back */
  (function map() {
    const box = document.querySelector('.map'), me = box.querySelector('.me'), claude = box.querySelector('.claude'), game = box.querySelector('.game'), back = box.querySelector('.back');
    const list = box.querySelector('.tools'), tools = [...list.children], send = document.getElementById('map-send'), canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    const STEP = 9, MADE = ['code', 'props', 'pictures', 'music'];
    canvas.setAttribute('aria-hidden', 'true'); box.append(canvas); box.classList.add('has-text');
    let gap = null, lines = {}, runs = [], raf = 0, last = 0, first = true;
    function fit() {
      const o = box.getBoundingClientRect(), at = e => { const r = e.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top }; };
      gap = at(back.firstElementChild);
      const k = dpr(), M = at(me), C = at(claude), G = at(game), B = at(back), L = at(list), T = tools.map(at), tall = C.t > M.b;
      canvas.width = Math.round(o.width * k); canvas.height = Math.round(o.height * k); pen.setTransform(k, 0, 0, k, 0, 0);
      lines = tall ? { idea: [[M.x, M.b], [M.x, C.t]], out: [[[C.x, C.b], [C.x, L.t]]], into: [[[L.x, L.b], [L.x, G.t]]], back: null } : {
        idea: [[M.r, C.y], [C.l, C.y]],
        out: T.map(t => { const x = (C.r + t.l) / 2; return [[C.r, C.y], [x, C.y], [x, t.y], [t.l, t.y]]; }),
        into: T.map(t => { const x = (t.r + G.l) / 2; return [[t.r, t.y], [x, t.y], [x, G.y], [G.l, G.y]]; }),
        back: [[B.r, B.t], [B.r, B.b - 2], [B.l, B.b - 2], [B.l, B.t]]
      };
      draw();
    }
    // the places of the characters along a line, one every STEP pixels
    function along(p) {
      const out = [];
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / STEP)), flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
        for (let j = 0; j < n; j++) { const f = (j + (i === 1 ? .5 : 0)) / n; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, j === 0 && i > 1 && d > 4 ? '+' : flat ? '-' : '|']); }
      }
      return out;
    }
    function draw() {
      const o = box.getBoundingClientRect(), line = shade('--accent'), text = shade('--text'), used = new Set();
      pen.clearRect(0, 0, o.width, o.height); pen.font = `700 14px ${FACE}`; pen.textAlign = 'center'; pen.textBaseline = 'middle';
      const put = (p, t, c) => { if (p[0] > gap.l && p[0] < gap.r && p[1] > gap.t && p[1] < gap.b) return; const key = Math.round(p[0] / 4) + ',' + Math.round(p[1] / 4); if (used.has(key)) return; used.add(key); pen.fillStyle = c; pen.fillText(t, p[0], p[1]); };
      runs.forEach(r => r.at.forEach((p, i) => { const n = Math.floor(r.s) - i, w = r.word, up = p[2] === '|' && r.at[r.at.length - 1][1] < r.at[0][1]; if (n >= 0 && n < w.length) put(p, r.left || up ? w[n] : w[w.length - 1 - n], text); }));
      [lines.idea, ...lines.out, ...lines.into, lines.back].forEach(l => l && along(l).forEach((p, i, a) => put(p, l === lines.back && i === a.length - 1 ? '^' : p[2], line)));
    }
    const light = e => { e.classList.add('lit'); setTimeout(() => e.classList.remove('lit'), 420); };
    const go = (line, word, then, left) => { if (!line) { setTimeout(then, 500); return; } runs.push({ at: along(line), word, s: 0, then, left }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    function tick(t) {
      const dt = Math.min(.05, (t - last) / 1000); last = t; const over = [];
      runs = runs.filter(r => { r.s += dt * Math.max(16, r.at.length * .55); if (r.s < r.at.length + r.word.length) return true; over.push(r.then); return false; });
      over.forEach(f => f()); draw(); raf = runs.length ? requestAnimationFrame(tick) : 0;
    }
    let busy = false;
    function start() {
      if (busy) return; busy = true; light(me);
      const ending = () => go(lines.back, 'notes', () => { light(me); busy = false; }, true);
      go(lines.idea, 'idea', () => {
        light(claude); let left = lines.out.length;
        lines.out.forEach((l, i) => go(l, 'code', () => {
          if (lines.out.length > 1) light(tools[i]); else tools.forEach(light);
          go(lines.into[i], lines.out.length > 1 ? MADE[i] : 'parts', () => { if (!--left) { light(game); ending(); } });
        }));
      });
    }
    send.addEventListener('click', start);
    watch(box, v => { if (v && first && !calm) { first = false; start(); } }, '-30% 0px -30% 0px');
    new ResizeObserver(fit).observe(box);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts.ready.then(fit);
  })();
})();
