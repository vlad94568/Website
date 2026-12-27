/* ════════════════════════════════════════════════════════════════
   The first screen: words become a game. It is the only place on the
   site that uses text pictures, because it shows how the games get made.

   From left to right one picture goes through three stages:
     words     the game's own description, read from further down this page
     picture   the same grid of characters, now drawing the game
     game      the real footage
   The visitor moves the edge with the mouse or a finger. The names under it
   (.hero-games) each bring up their game, and it moves on by itself.

   Each .hero-games link: data-say = where its words are on this page,
   data-focus = the part of the picture to keep in view (x y, in %),
   data-gain = brightness before matching. The pictures sit in .scene,
   in the same order.

   How the picture is drawn: it is cut into cells the size of one character,
   six spots are measured in every cell and compared with the shape of all 95
   keyboard characters, and the best match is drawn in the cell's colour.
   (Method: https://alexharri.com/blog/ascii-rendering). It runs on the
   graphics card in two steps: pick the characters, then draw.
   Without WebGL the plain first picture shows.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const hero = document.querySelector('.hero'), scene = hero.querySelector('.scene'), canvas = scene.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;

  const FIRST = 32, COUNT = 95, PER_ROW = 16, ROWS = 6;
  // the six spots in a cell, x and y from the top left, and how wide each one looks
  const SPOTS = [[.30, .20], [.70, .15], [.30, .52], [.70, .48], [.30, .85], [.70, .80]], WIDE = .25;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STAY = 7000; // how long a game stays, in milliseconds

  /* ── Graphics card programs ── */
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // where a point on the screen falls in the picture
  const PLACE = `uniform sampler2D src; uniform vec4 box, crop; uniform vec2 size;
    vec2 uv(vec2 px){ return crop.xy + clamp((px - box.xy) / box.zw, 0., 1.) * crop.zw; }`;
  const PICK = `precision highp float; ${PLACE}
    uniform sampler2D shapes; uniform vec2 cell; uniform float gain, day;
    vec3 at(vec2 c){ return texture2D(src, uv(c * cell)).rgb; }
    /* half brightness, half strongest colour: dark blue and purple paint would vanish otherwise */
    float lum(vec2 c){ vec3 p = at(c); float l = pow(clamp(mix(dot(p, vec3(.30, .59, .11)), max(max(p.r, p.g), p.b), .5) * gain, 0., 1.), .85); return mix(l, 1. - l, day); }
    float spot(vec2 c){ return (lum(c) * 2. + lum(c + vec2(.16, .1)) + lum(c - vec2(.16, .1))) / 4.; }
    void main(){
      vec2 o = floor(gl_FragCoord.xy);
      vec3 a = vec3(spot(o + vec2(.30, .20)), spot(o + vec2(.70, .15)), spot(o + vec2(.30, .52)));
      vec3 b = vec3(spot(o + vec2(.70, .48)), spot(o + vec2(.30, .85)), spot(o + vec2(.70, .80)));
      /* sharpen: against the brightest spot next door, then within the cell */
      float up = max(lum(o + vec2(.3, -.3)), lum(o + vec2(.7, -.3))), dn = max(lum(o + vec2(.3, 1.3)), lum(o + vec2(.7, 1.3)));
      float lf = max(lum(o + vec2(-.4, .3)), lum(o + vec2(-.4, .7))), rt = max(lum(o + vec2(1.4, .3)), lum(o + vec2(1.4, .7)));
      vec3 na = max(a, vec3(max(up, lf), max(up, rt), lf)) + .001, nb = max(b, vec3(rt, max(dn, lf), max(dn, rt))) + .001;
      a *= pow(a / na, vec3(.7)); b *= pow(b / nb, vec3(.7));
      float m = max(max(max(a.x, a.y), a.z), max(max(b.x, b.y), b.z)) + .001;
      a *= pow(a / m, vec3(.6)); b *= pow(b / m, vec3(.6));
      /* a little grain, so flat areas are not one letter over and over */
      float grain = fract(sin(dot(o, vec2(12.9898, 78.233))) * 43758.5453);
      a *= .72 + .36 * grain; b *= .72 + .36 * grain;
      float best = 9., pick = 0.;
      for (int i = 0; i < ${COUNT}; i++) {
        float x = (float(i) + .5) / ${COUNT}.;
        vec3 d = texture2D(shapes, vec2(x, .25)).rgb - a, e = texture2D(shapes, vec2(x, .75)).rgb - b;
        float f = dot(d, d) + dot(e, e);
        if (f < best) { best = f; pick = float(i); }
      }
      vec3 c = (at(o + .5) * 2. + at(o + vec2(.25, .3)) + at(o + vec2(.75, .7))) / 4.;
      gl_FragColor = vec4(c, pick / 255.);
    }`;
  const DRAW = `precision highp float; ${PLACE}
    uniform sampler2D cells, atlas, words; uniform vec2 grid, cell; uniform vec3 paper, text; uniform float gain, day, toPicture, toGame, shade;
    float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
    float glyph(float n, vec2 in_){ vec2 g = vec2(mod(n, ${PER_ROW}.), floor(n / ${PER_ROW}.)); return texture2D(atlas, (g * cell + floor(in_) + .5) / (vec2(${PER_ROW}., ${ROWS}.) * cell)).a; }
    void main(){
      vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), o = floor(px / cell), in_ = px - o * cell;
      /* words.r = which character, words.a = 0 where the headline sits */
      vec4 w = texture2D(words, (o + .5) / grid);
      float x = (o.x + .5) / grid.x, loose = hash(o) - .5;
      float free = w.a * smoothstep(shade * .5, shade, px.y);
      vec4 c = texture2D(cells, (o + .5) / grid);
      vec3 hue = c.rgb * gain; hue = clamp(mix(vec3(dot(hue, vec3(.30, .59, .11))), hue, 1.4), 0., 1.); float top = max(max(hue.r, hue.g), hue.b) + .001;
      vec3 col;
      if (x + loose * .035 > toGame) {
        col = texture2D(src, uv(px)).rgb;
        col = mix(paper, col, free);
      } else if (x + loose * .05 > toPicture) {
        float t = glyph(floor(c.a * 255. + .5), in_);
        /* night: bright text on a dim wash of its own colour. day: dark ink on paper */
        vec3 lit = mix(hue, hue / top, .5) * 1.12, dim = mix(paper, hue, .16);
        vec3 dark = mix(text, hue * .5, .55), pale = mix(paper, hue, .22);
        col = mix(paper, mix(mix(dim, lit, t), mix(pale, dark, t), day), free);
      } else {
        /* the words pick up the game's colours just before they turn into the picture */
        float warm = smoothstep(toPicture - .17, toPicture, x) * step(box.x, px.x);
        vec3 plain = mix(paper, text, mix(.36, .5, day)), tint = mix(mix(hue, hue / top, .35), mix(text, hue * .6, .6), day);
        col = mix(mix(paper, hue, .14 * warm * free), mix(plain, tint, warm), glyph(floor(w.r * 255. + .5), in_) * free);
      }
      gl_FragColor = vec4(col, 1.);
    }`;
  function program(frag) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach(([type, code]) => {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  const pick = program(PICK), draw = program(DRAW);
  if (!pick || !draw) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  function texture(filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, filter));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    return t;
  }
  const put = (unit, t, ...image) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (image.length) gl.texImage2D(gl.TEXTURE_2D, 0, ...image); };
  const atlas = texture(gl.NEAREST), shapes = texture(gl.NEAREST), cells = texture(gl.NEAREST), words = texture(gl.NEAREST), frame = gl.createFramebuffer();

  /* ── The characters: drawn once, then measured at the six spots ── */
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  const upright = () => innerWidth < 700;
  let cw, ch, cols, rows; // one character in screen pixels, and how many fit
  function characters() {
    cw = Math.round((upright() ? 6 : 8) * dpr()); ch = Math.round((upright() ? 10 : 14) * dpr());
    const c = document.createElement('canvas'); c.width = cw * PER_ROW; c.height = ch * ROWS;
    const pen = c.getContext('2d', { willReadFrequently: true }), face = '"Overpass Mono", Consolas, Menlo, monospace';
    pen.font = `700 100px ${face}`;
    pen.font = `700 ${cw / pen.measureText('M').width * 100 * 1.06}px ${face}`;
    pen.textAlign = 'center'; pen.textBaseline = 'alphabetic'; pen.fillStyle = '#fff';
    const v = [];
    for (let i = 0; i < COUNT; i++) {
      const x = i % PER_ROW * cw, y = Math.floor(i / PER_ROW) * ch;
      pen.save(); pen.beginPath(); pen.rect(x, y, cw, ch); pen.clip();
      pen.fillText(String.fromCharCode(FIRST + i), x + cw / 2, y + ch * .77); pen.restore();
      const a = pen.getImageData(x, y, cw, ch).data;
      v.push(SPOTS.map(([sx, sy]) => {
        let sum = 0, n = 0;
        for (let r = 0; r < ch; r++) for (let q = 0; q < cw; q++) {
          const dx = (q + .5) / cw - sx, dy = ((r + .5) / ch - sy) * ch / cw;
          if (dx * dx + dy * dy < WIDE * WIDE * 1.7) { sum += a[(r * cw + q) * 4 + 3]; n++; }
        }
        return sum / n;
      }));
    }
    const most = SPOTS.map((_, k) => Math.max(...v.map(s => s[k])));
    const d = new Uint8Array(COUNT * 2 * 4);
    v.forEach((s, i) => s.forEach((n, k) => { d[((k > 2 ? COUNT : 0) + i) * 4 + k % 3] = n / most[k] * 255; }));
    put(1, shapes, gl.RGBA, COUNT, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    put(2, atlas, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  /* ── The games ── */
  const links = [...hero.querySelectorAll('.hero-games a')], media = [...scene.querySelectorAll('video, img')];
  const games = links.map((link, i) => {
    const m = media[i], g = { link, media: m, still: m, tex: texture(gl.LINEAR), fresh: true, gain: +link.dataset.gain || 1, focus: link.dataset.focus.split(' ').map(n => n / 100) };
    if (m.tagName === 'VIDEO') { g.still = new Image(); g.still.src = m.poster; }
    g.still.addEventListener('load', () => { g.fresh = dirty = true; });
    return g;
  });
  const usable = m => m.tagName === 'VIDEO' ? m.readyState > 1 && m.currentTime > 0 : m.complete && m.naturalWidth;
  // the visible text of the game's own section
  const say = g => [...document.querySelectorAll(g.link.dataset.say)].map(p => {
    const c = p.cloneNode(true); c.querySelectorAll('[hidden]').forEach(h => h.remove());
    return c.textContent.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'").replace(/[^ -~]/g, '');
  }).join(' ');

  let now = 0, since = 0, dirty = true, held = false, holding = false, seen = true, paper, text, day;

  /* The words, wrapped into the grid, with room left for the headline */
  function write() {
    const W = canvas.width, H = canvas.height;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    const d = new Uint8Array(cols * rows * 4), list = `${links[now].textContent}: ${say(games[now])}`.split(' ');
    let x = 0, y = 0, n = 0;
    while (y < rows) {
      const word = list[n++ % list.length];
      if (x + word.length > cols) { x = 0; y++; if (y >= rows) break; }
      for (const l of word) { if (x < cols) d[(y * cols + x) * 4] = l.charCodeAt(0) - FIRST; x++; }
      x++;
    }
    for (let i = 3; i < d.length; i += 4) d[i] = 255;
    const base = canvas.getBoundingClientRect(), k = dpr();
    hero.querySelectorAll('h1, .hero-text p').forEach(el => {
      const r = document.createRange(); r.selectNodeContents(el);
      const pad = [1.6, .6], lines = [...r.getClientRects()].filter(b => b.width), edge = (k, f) => f(...lines.map(b => b[k]));
      if (lines.length) {
        const b = { left: edge('left', Math.min), right: edge('right', Math.max), top: edge('top', Math.min), bottom: edge('bottom', Math.max) };
        const x0 = Math.floor((b.left - base.left) * k / cw - pad[0]), x1 = Math.ceil((b.right - base.left) * k / cw + pad[0]);
        const y0 = Math.floor((b.top - base.top) * k / ch - pad[1]), y1 = Math.ceil((b.bottom - base.top) * k / ch + pad[1]);
        for (let r = Math.max(0, y0); r < Math.min(rows, y1); r++) for (let c = Math.max(0, x0); c < Math.min(cols, x1); c++) d[(r * cols + c) * 4 + 3] = 0;
      }
    });
    put(4, words, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    dirty = true;
  }
  function fit() {
    const W = Math.round(canvas.clientWidth * dpr()), H = Math.round(canvas.clientHeight * dpr());
    if (W && H && (canvas.width !== W || canvas.height !== H)) { canvas.width = W; canvas.height = H; }
    if (W && H) write();
  }
  function colours() {
    const s = getComputedStyle(document.documentElement), rgb = n => { const h = s.getPropertyValue(n).trim(); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
    paper = rgb('--bg'); text = rgb('--text'); day = document.documentElement.dataset.theme === 'light' ? 1 : 0; dirty = true;
  }

  function paint(a, b, t) {
    const g = games[now], src = usable(g.media) ? g.media : g.still;
    if (!usable(src)) return;
    const W = canvas.width, H = canvas.height, left = upright() ? 0 : Math.round(W * .26);
    // like object-fit: cover, around the game's focus. Still pictures drift in slowly
    const mw = src.videoWidth || src.naturalWidth, mh = src.videoHeight || src.naturalHeight, bw = W - left;
    const z = Math.max(bw / mw, H / mh) * (src === g.still && !calm ? 1 + .06 * Math.min(1, t / STAY) : 1), w = bw / (mw * z), h = H / (mh * z);
    const crop = [Math.max(0, Math.min(1 - w, g.focus[0] - w / 2)), Math.max(0, Math.min(1 - h, g.focus[1] - h / 2)), w, h];
    put(0, g.tex);
    if (src.tagName === 'VIDEO' || g.fresh) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); g.fresh = false; }
    const shared = u => { gl.uniform1i(u.src, 0); gl.uniform4f(u.box, left, 0, bw, H); gl.uniform4fv(u.crop, crop); gl.uniform2f(u.cell, cw, ch); gl.uniform1f(u.gain, g.gain); gl.uniform1f(u.day, day); };

    put(3, cells, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cells, 0);
    gl.viewport(0, 0, cols, rows); gl.useProgram(pick.p); shared(pick.u);
    gl.uniform1i(pick.u.shapes, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(draw.p); shared(draw.u);
    const u = draw.u;
    gl.uniform1i(u.atlas, 2); gl.uniform1i(u.cells, 3); gl.uniform1i(u.words, 4);
    gl.uniform2f(u.size, W, H); gl.uniform2f(u.grid, cols, rows); gl.uniform3fv(u.paper, paper); gl.uniform3fv(u.text, text);
    gl.uniform1f(u.toPicture, a); gl.uniform1f(u.toGame, b); gl.uniform1f(u.shade, 96 * dpr());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = false;
  }

  /* ── Which game is up ── */
  // only the video that is up needs to run, and only while the first screen is in view
  const run = () => media.forEach((m, n) => { if (m.tagName === 'VIDEO') { if (n === now && seen && !stopped) m.play().catch(() => {}); else m.pause(); } });
  function show(i, t) {
    if (i === now && since) return;
    now = i; since = t || performance.now();
    links.forEach((l, n) => l.toggleAttribute('data-on', n === i));
    run();
    write();
  }
  links.forEach((l, i) => {
    l.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { holding = true; show(i); } });
    l.addEventListener('pointerleave', () => { holding = false; since = Math.max(since, performance.now() - STAY + 2500); });
    l.addEventListener('focus', () => { holding = true; show(i); });
    l.addEventListener('blur', () => { holding = false; });
  });
  let stopped = calm;
  const button = hero.querySelector('.hero-pause');
  const name = () => { button.textContent = stopped ? 'Play' : 'Pause'; };
  button.addEventListener('click', () => {
    stopped = !stopped; name(); since = Math.max(since, performance.now() - STAY + 2500); run();
  });

  /* ── The edge between text and game: follows the pointer ── */
  let begin = 1, edge = 1, aim = null; // where the picture and the game begin, 0 to 1 across
  const touch = matchMedia('(hover: none)').matches;
  hero.addEventListener('pointermove', e => { if (touch && e.pointerType === 'mouse') return; const b = canvas.getBoundingClientRect(); aim = e.clientY < b.bottom ? Math.max(.04, Math.min(1.05, (e.clientX - b.left) / b.width)) : null; });
  ['pointerleave', 'pointercancel'].forEach(n => hero.addEventListener(n, () => { aim = null; }));
  hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') aim = null; });

  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let last = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    if (!seen || t - last < 32) return;
    last = t;
    if (!since) show(0, t);
    if (!stopped && !holding && aim === null && t - since > STAY) show((now + 1) % games.length, t);
    const age = t - since, rest = upright() ? [.30, .60] : [.40, .68];
    // a new game starts as words, becomes a picture, then the game comes in from the right
    let a = calm ? rest[0] : 1.1 - (1.1 - rest[0]) * ease((age - 350) / 1300), b = calm ? rest[1] : 1.1 - (1.1 - rest[1]) * ease((age - 1100) / 1300);
    if (aim !== null && age > 1000) b = aim;
    // scrolling on finishes the game
    const gone = Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / (hero.offsetHeight * .6)));
    a -= gone * 1.2 * a; b -= gone * 1.2 * b; a = Math.min(a, b);
    const near = (from, to) => calm || age < 60 || Math.abs(to - from) < .001 ? to : from + (to - from) * .3;
    const s = near(begin, a), e = near(edge, b);
    if (s !== begin || e !== edge) dirty = true;
    begin = s; edge = e;
    const g = games[now], moves = !stopped && (g.media.tagName !== 'VIDEO' ? age < STAY : !g.media.paused);
    if (moves || dirty) paint(s, e, stopped ? 0 : age);
  }

  function start() {
    characters(); colours(); fit(); name();
    document.documentElement.classList.add('has-ascii');
    fit();
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; dirty = true; run(); }).observe(scene);
    new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    new ResizeObserver(fit).observe(canvas);
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; characters(); fit(); } });
    document.fonts.ready.then(fit);
    requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost', () => { seen = false; document.documentElement.classList.remove('has-ascii'); });
  // the characters need their font first, but never wait long for it
  Promise.race([document.fonts.load('700 20px "Overpass Mono"'), new Promise(r => setTimeout(r, 1500))]).then(start, start);
})();
