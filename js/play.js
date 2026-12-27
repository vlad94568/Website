/* ════════════════════════════════════════════════════════════════
   The idea behind the whole page: everything here starts as text and
   turns into a game. This file draws it, in the characters of the car on
   the first screen:

     1. Text turns into the game   every game picture arrives as characters
     The line                      joins the sections, words travel down it
     2. Would You Rather           pick an answer, the crowd does it
     3. AI workflow                words travel along the lines of the map
   (The cars and the portrait are in ascii.js, the song lanes in music.js.)

   Things only run while on screen. With prefers-reduced-motion nothing
   moves and the pictures are simply there.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FACE = '"Overpass Mono", Consolas, Menlo, monospace';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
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

  /* ════ 1. Text turns into the game ════
     Every game picture arrives as characters. The light from the first
     screen passes over it once, and behind the light is the real picture. */
  let match;
  const INK = '#170c0d';
  // reads `img` into characters for a canvas that lies over `box`
  function letters(box, img, like, bright) {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return null;
    match = match || characters(1.6);
    const c = document.createElement('canvas'), p = c.getContext('2d'), k = dpr(), css = W > 1000 ? 9 : W > 500 ? 7 : 5, cw = Math.round(css * k), ch = Math.round(css * 1.6 * k);
    c.className = 'as-text'; c.width = Math.round(W * k); c.height = Math.round(H * k); c.setAttribute('aria-hidden', 'true');
    const cols = Math.ceil(c.width / cw), rows = Math.ceil(c.height / ch), small = document.createElement('canvas'), a = small.getContext('2d', { willReadFrequently: true });
    small.width = cols * 2; small.height = rows * 3;
    // the same crop as object-fit: cover
    const w = cols * cw / k, h = rows * ch / k, z = Math.max(W / img.naturalWidth, H / img.naturalHeight), pos = getComputedStyle(like).objectPosition.split(' ').map(n => parseFloat(n) / 100);
    a.imageSmoothingQuality = 'high'; a.scale(small.width / w, small.height / h);
    a.drawImage(img, (W - img.naturalWidth * z) * pos[0], (H - img.naturalHeight * z) * pos[1], img.naturalWidth * z, img.naturalHeight * z);
    const d = a.getImageData(0, 0, small.width, small.height).data, cells = [], v = [0, 0, 0, 0, 0, 0];
    p.font = `700 100px ${FACE}`; p.font = `700 ${cw / p.measureText('M').width * 108}px ${FACE}`; p.textAlign = 'center';
    const put = (e, colour) => { p.fillStyle = INK; p.fillRect(e.q * cw, e.r * ch, cw, ch); p.fillStyle = colour; p.fillText(e.text, (e.q + .5) * cw, (e.r + .76) * ch); };
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      let R = 0, G = 0, B = 0;
      for (let n = 0; n < 6; n++) {
        const i = ((r * 3 + (n >> 1)) * small.width + q * 2 + (n & 1)) * 4, x = d[i], y = d[i + 1], b = d[i + 2];
        v[n] = Math.min(1, (x * .3 + y * .59 + b * .11 + Math.max(x, y, b)) / (bright ? 170 : 460)); R += x; G += y; B += b;
      }
      const m = Math.max(R, G, B) + 1, want = bright ? 170 + 85 * Math.min(1, m / 500) : 110 + 145 * Math.min(1, m / 1100), e = { q, r, text: match(v), colour: `rgb(${[R, G, B].map(n => Math.round(n / m * want)).join()})`, at: q / cols + r / rows * .18 + Math.random() * .05, s: 0 };
      cells.push(e);
    }
    return { c, p, cols, cells, put, clear: e => p.clearRect(e.q * cw, e.r * ch, cw, ch) };
  }
  // the whole picture as characters, then the light sweeps them away
  function cover(box, img, like) {
    const l = letters(box, img, like); if (!l) return null;
    const { c, p, cells, put, clear } = l;
    p.fillStyle = INK; p.fillRect(0, 0, c.width, c.height);
    cells.forEach(e => { if (e.text !== ' ') put(e, e.colour); });
    c.sweep = time => {
      const start = performance.now();
      const step = t => {
        const x = -.05 + (t - start) / time * 1.45;
        for (const e of cells) {
          if (e.s === 0 && e.at < x) { e.s = 1; put(e, '#fff'); }
          else if (e.s === 1 && e.at < x - .07) { e.s = 2; clear(e); }
        }
        if (x < 1.35 && c.isConnected) requestAnimationFrame(step); else { c.remove(); c.width = 0; }
      };
      requestAnimationFrame(step);
    };
    box.querySelectorAll('.as-text').forEach(o => o.remove());
    like.after(c);
    return c;
  }
  // for a picture that has just been swapped (garage, build steps)
  window.fromText = (box, img) => {
    if (calm) return;
    const go = () => { try { const c = cover(box, img, img); if (c) c.sweep(700); } catch (e) { /* the browser won't let a script read the picture: just show it */ } };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  };
  if (!calm) document.fonts.ready.then(() => {
    document.querySelectorAll('.open, .film, .garage-show, .end, .wyr-video, .build-view, .clip, .game-pic').forEach(box => {
      const pic = box.querySelector('video, img'); let c = null, seen = 0, done = false;
      const io = new IntersectionObserver(e => {
        const on = e[e.length - 1].isIntersecting; seen = on ? seen || performance.now() : 0;
        if (on && c && !done) { done = true; io.disconnect(); c.sweep(1300); }
      }, { rootMargin: '-22% 0px -22% 0px' });
      new IntersectionObserver((e, near) => {
        if (!e.some(x => x.isIntersecting)) return;
        near.disconnect();
        const img = new Image(); img.src = pic.poster || pic.currentSrc || pic.src;
        img.decode().then(() => {
          if (seen && performance.now() - seen > 350) return; // someone is already looking at it: leave it alone
          c = cover(box, img, pic); if (seen && c) { done = true; io.disconnect(); c.sweep(1300); }
        }).catch(() => {});
      }, { rootMargin: '900px' }).observe(box);
      io.observe(box);
    });
  });

  /* ── Wireframe / paint slider: while you drag, the car around the handle is
     characters. The faster the drag, the more of it ── */
  (function slider() {
    const box = document.getElementById('compare'), pic = box.querySelector('img'), range = box.querySelector('input'), REST = 0;
    let l = null, wide = REST, x = .5, raf = 0, last = 0;
    function make() {
      if (l) l.c.remove(); l = null;
      try { l = letters(box, pic, pic, true); } catch (e) { return; }
      if (!l) return;
      box.querySelector('.compare-line').before(l.c); draw();
    }
    function draw() {
      if (!l) return;
      for (const e of l.cells) {
        const d = Math.abs((e.q + .5) / l.cols - x), n = (e.at * 97) % 1, on = d < wide * (.45 + n * .75), s = !on ? 0 : d < wide * .22 ? 2 : 1;
        if (e.s === s) continue;
        e.s = s; if (s) l.put(e, s === 2 ? '#fff' : e.colour); else l.clear(e);
      }
    }
    function tick(t) {
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      wide += (REST - wide) * Math.min(1, dt * 2.6); if (wide - REST < .002) wide = REST;
      draw(); raf = wide > REST ? requestAnimationFrame(tick) : 0;
      if (!raf && l) l.p.clearRect(0, 0, l.c.width, l.c.height); // no specks left behind
    }
    range.addEventListener('input', () => {
      const to = range.value / 100; wide = calm ? REST : Math.min(.24, wide + .035 + Math.abs(to - x) * 1.2); x = to;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    let w = 0;
    const go = () => { if (pic.complete && pic.naturalWidth && box.clientWidth !== w) { w = box.clientWidth; make(); } };
    document.fonts.ready.then(() => { go(); pic.addEventListener('load', go); new ResizeObserver(go).observe(box); });
  })();

  /* ════ The line ════
     It runs down the whole page (.rail) and joins the sections, like the lines
     of the AI map. Now and then a word of the work travels down it. */
  (function line() {
    const rails = [...document.querySelectorAll('.hero, main > section, .follow')].map(s => { const r = document.createElement('div'); r.className = 'rail'; r.setAttribute('aria-hidden', 'true'); s.prepend(r); return r; });
    // on the first screen it starts just under the text
    const hero = document.querySelector('.hero'), text = hero.querySelector('.hero-text p');
    const start = () => { rails[0].style.top = Math.round(text.getBoundingClientRect().bottom - hero.getBoundingClientRect().top + 30) + 'px'; };
    new ResizeObserver(start).observe(text); new ResizeObserver(start).observe(hero); document.fonts.ready.then(start);
    if (calm) return;
    const WORDS = ['idea', 'code', 'props', 'music', 'notes'], CELL = 15; let n = 0;
    // a word crosses the whole screen, also where one section ends and the next begins:
    // every section on screen gets its own copy, cut off at its edges
    function run() {
      const far = innerHeight, on = document.hidden ? [] : rails.filter(r => { const b = r.getBoundingClientRect(); return b.top < far * 1.1 && b.bottom > 0; });
      if (!on.length) { setTimeout(run, 900); return; }
      const text = [...WORDS[n++ % WORDS.length]].map(l => `<b>${l}</b>`).join(''), steps = Math.ceil(far * 1.15 / CELL);
      const runs = on.map(r => {
        const w = document.createElement('i'), from = Math.round((-far * .02 - r.getBoundingClientRect().top) / CELL) * CELL;
        w.innerHTML = text; r.append(w);
        return w.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${from + steps * CELL}px)` }], { duration: steps * 52, easing: `steps(${steps})` }).finished.then(() => w.remove());
      });
      Promise.all(runs).then(() => setTimeout(run, 700));
    }
    setTimeout(run, 1500);
  })();

  /* ════ 2. The crowd ════ */
  (function crowd() {
    const box = document.getElementById('crowd'), canvas = box.querySelector('canvas'), pen = canvas.getContext('2d'), sides = [...box.querySelectorAll('button')];
    const STAND = [' o ', '/|\\', '/ \\'], RUN = [[' o ', '/|\\', ' >\\'], [' o ', '/|\\', '/< ']], YAY = ['\\o/', ' | ', '/ \\'], SLIDE = [[' o ', '<|\\', '/ >'], [' o ', '/|>', ' |\\']], CW = 7.4, CH = 12;
    let W = 0, H = 0, all = [], raf = 0, last = 0, on = false, time = 0, chosen = -1;
    function fit() {
      const k = dpr(); W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return;
      canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); pen.setTransform(k, 0, 0, k, 0, 0);
      const n = clamp(Math.round(W / 27), 11, 40);
      if (all.length !== n) all = Array.from({ length: n }, (_, i) => ({ row: i % 3, side: -1, you: i === n - 1, wait: 0, seed: Math.random() * 6, pace: .8 + Math.random() * .5 }));
      place(); all.forEach(p => { p.x = p.to; }); draw();
    }
    function place() { // spread every group over its own ground
      [-1, 0, 1].forEach(side => {
        const g = all.filter(p => p.side === side), a = side < 0 ? W * .24 : side ? W * .55 : W * .03, b = side < 0 ? W * .76 : side ? W * .97 : W * .45;
        g.sort((p, q) => p.x - q.x).forEach((p, i) => { p.to = a + (b - a) * (i + .5) / g.length; });
      });
    }
    // who hops, hops. Who moonwalks slides backwards, there and back over their own ground
    const alive = p => chosen >= 0 && p.wait <= 0 && Math.abs(p.to - p.x) <= 2;
    function draw() {
      const text = shade('--text'), soft = shade('--soft'), you = shade('--accent');
      pen.clearRect(0, 0, W, H); pen.font = `700 12.4px ${FACE}`; pen.textAlign = 'center';
      const cols = Math.floor(W / CW);
      sides.forEach((b, n) => { pen.fillStyle = getComputedStyle(b).getPropertyValue('--side'); for (let q = 0; q < cols; q++) if (n ? q > cols * .53 : q < cols * .47) { pen.globalAlpha = chosen === n ? 1 : .7; pen.fillText('=', (q + .5) * CW, H - 5); pen.fillText('-', (q + .5) * CW, H - 15); } });
      all.slice().sort((p, q) => p.row - q.row || p.you - q.you).forEach(p => {
        const run = Math.abs(p.to - p.x) > 2 && p.wait <= 0, live = alive(p), up = live && p.side === 0 ? Math.abs(Math.sin(time * 5 * p.pace + p.seed)) : 0, moon = live && p.side === 1 ? Math.sin(time * .9 * p.pace + p.seed) : 0;
        const back = live && p.side === 1 && Math.cos(time * .9 * p.pace + p.seed) > 0;
        const art = run ? RUN[Math.floor(p.x / 9) & 1] : p.side === 0 && live ? (up > .5 ? YAY : STAND) : p.side === 1 && live ? SLIDE[Math.floor(time * 4 * p.pace + p.seed) & 1] : STAND;
        const left = Math.round(clamp(p.x + moon * 26, CW * 2, W - CW * 2) / CW) * CW, y = H - 48 - (2 - p.row) * 14 - Math.round(up * 2) * 6, flip = run ? p.to < p.x : back;
        pen.clearRect(left - CW * 1.5, y - 9, CW * 3, CH * 3); // the front rows hide the ones behind
        pen.globalAlpha = p.you ? 1 : .5 + p.row * .2; pen.fillStyle = p.you ? you : p.row === 2 ? text : soft;
        art.forEach((l, r) => [...l].forEach((ch, i) => { if (flip) { i = 2 - i; ch = { '/': '\\', '\\': '/', '>': '<', '<': '>' }[ch] || ch; } if (ch !== ' ') pen.fillText(ch, left + (i - 1) * CW, y + r * CH); }));
        if (p.you) pen.fillText('v', left, y - CH);
      });
      pen.globalAlpha = 1;
    }
    function tick(t) {
      raf = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; time += dt;
      all.forEach(p => { if (p.wait > 0) p.wait -= dt; else if (Math.abs(p.to - p.x) > 2) { const d = p.to - p.x; p.x += Math.sign(d) * Math.min(Math.abs(d), W * .42 * p.pace * dt + 40 * dt); } });
      draw(); if (on) raf = requestAnimationFrame(tick);
    }
    function choose(n) {
      chosen = n; sides.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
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
    const list = box.querySelector('.tools'), tools = [...list.children], canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    const STEP = 9, MADE = ['code', 'props', 'pictures', 'music'];
    canvas.setAttribute('aria-hidden', 'true'); box.append(canvas); box.classList.add('has-text');
    let gap = null, lines = {}, runs = [], raf = 0, last = 0;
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
    // one round after another for as long as the map is on screen
    let busy = false, on = false;
    function start() {
      if (busy || !on || calm) return; busy = true; light(me);
      const ending = () => go(lines.back, 'notes', () => { light(me); busy = false; setTimeout(start, 900); }, true);
      go(lines.idea, 'idea', () => {
        light(claude); let left = lines.out.length;
        lines.out.forEach((l, i) => go(l, 'code', () => {
          if (lines.out.length > 1) light(tools[i]); else tools.forEach(light);
          go(lines.into[i], lines.out.length > 1 ? MADE[i] : 'parts', () => { if (!--left) { light(game); ending(); } });
        }));
      });
    }
    watch(box, v => { on = v; start(); }, '-15% 0px -15% 0px');
    new ResizeObserver(fit).observe(box);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts.ready.then(fit);
  })();
})();
