/* ════════════════════════════════════════════════════════════════
   Words in, games out. Pictures and videos inside .ascii are redrawn live
   as coloured text, and the text turns back into the real picture when you
   reach it. That is how the games get made, so it is the look of the site.

   How it works: the picture is cut into cells the size of one character.
   In every cell six spots are measured and compared with the shape of all
   95 keyboard characters, and the best match is drawn in the cell's colour.
   (Method: https://alexharri.com/blog/ascii-rendering). It runs on the
   graphics card in two steps: pick the characters, then draw them.

   On the .ascii element:
     data-turn   "point"  the text opens up around the mouse or finger
                 "whole"  the whole picture turns, on mouse, focus, or in the
                          middle of the screen on a phone
                 "scroll" turns as it scrolls up into view
     data-gain   brightness before matching (night footage needs about 2)
     data-clear  the text thins out on the left (at the bottom on a phone) and
                 behind the menu, to keep words readable
     data-night  always light text on this dark colour, also in Day
   Without WebGL the plain pictures show.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const holders = [...document.querySelectorAll('.ascii')];
  const sheet = document.createElement('canvas');
  const gl = sheet.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !holders.length) return;

  const FIRST = 32, COUNT = 95, PER_ROW = 16, ROWS = 6;
  // the six spots in a cell, x and y from the top left, and how wide each one looks
  const SPOTS = [[.30, .20], [.70, .15], [.30, .52], [.70, .48], [.30, .85], [.70, .80]], WIDE = .25;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;

  /* ── Graphics card programs ── */
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const PICK = `precision highp float;
    uniform sampler2D src, shapes; uniform vec2 grid; uniform vec4 crop; uniform float gain, day; uniform vec4 clear;
    float keep(vec2 u){ return (clear.x > 0. ? smoothstep(clear.y, clear.z, u.x) : clear.x < 0. ? 1. - smoothstep(clear.y, clear.z, u.y) : 1.) * (clear.w > 0. ? smoothstep(clear.w * .45, clear.w, u.y) : 1.); }
    vec3 at(vec2 c){ return texture2D(src, crop.xy + clamp(c / grid, 0., 1.) * crop.zw).rgb; }
    /* half brightness, half strongest colour: dark blue and purple paint would vanish otherwise */
    float lum(vec2 c){ vec3 p = at(c); float l = pow(clamp(mix(dot(p, vec3(.30, .59, .11)), max(max(p.r, p.g), p.b), .5) * gain, 0., 1.), .85); return mix(l, 1. - l, day) * keep(c / grid); }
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
  const DRAW = `precision highp float;
    uniform sampler2D cells, atlas; uniform vec2 grid, cell, size, point; uniform vec3 paper, ink; uniform float gain, day, radius, whole; uniform vec4 clear;
    float keep(vec2 u){ return (clear.x > 0. ? smoothstep(clear.y, clear.z, u.x) : clear.x < 0. ? 1. - smoothstep(clear.y, clear.z, u.y) : 1.) * (clear.w > 0. ? smoothstep(clear.w * .45, clear.w, u.y) : 1.); }
    float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), o = floor(px / cell), in_ = px - o * cell;
      vec4 c = texture2D(cells, (o + .5) / grid);
      float k = keep((o + .5) / grid);
      float open = max(whole, (1. - smoothstep(radius * .45, radius, distance((o + .5) * cell, point))) * step(.5, radius) * k);
      if (open > hash(o) * .97 + .015) { gl_FragColor = vec4(0.); return; }
      float n = floor(c.a * 255. + .5);
      vec2 g = vec2(mod(n, ${PER_ROW}.), floor(n / ${PER_ROW}.));
      float t = texture2D(atlas, (g * cell + floor(in_) + .5) / (vec2(${PER_ROW}., ${ROWS}.) * cell)).a;
      vec3 hue = c.rgb * gain; hue = clamp(mix(vec3(dot(hue, vec3(.30, .59, .11))), hue, 1.45), 0., 1.); float top = max(max(hue.r, hue.g), hue.b) + .001;
      /* night: glowing text on a dim wash of its own colour. day: dark ink on paper */
      vec3 lit = mix(hue, hue / top, .45) * 1.12, dim = mix(paper, hue, .20 * k);
      vec3 dark = mix(ink, hue * .55, .55), pale = mix(paper, hue, .26 * k);
      gl_FragColor = vec4(mix(mix(dim, lit, t), mix(pale, dark, t), day), 1.);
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
  const use = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const atlas = texture(gl.NEAREST), shapes = texture(gl.NEAREST), cells = texture(gl.NEAREST), frame = gl.createFramebuffer();

  /* ── The characters: drawn once, then measured at the six spots ── */
  let cw, ch; // one character, in screen pixels
  function characters() {
    const dpr = Math.min(devicePixelRatio || 1, 2), small = innerWidth < 700;
    cw = Math.round((small ? 5 : 6) * dpr); ch = Math.round((small ? 8 : 10) * dpr);
    const c = document.createElement('canvas'); c.width = cw * PER_ROW; c.height = ch * ROWS;
    const pen = c.getContext('2d', { willReadFrequently: true }), face = '"Overpass Mono", Consolas, Menlo, monospace';
    pen.font = `700 100px ${face}`;
    pen.font = `700 ${cw / pen.measureText('M').width * 100 * 1.12}px ${face}`;
    pen.textAlign = 'center'; pen.textBaseline = 'alphabetic'; pen.fillStyle = '#fff';
    const v = [];
    for (let i = 0; i < COUNT; i++) {
      const x = i % PER_ROW * cw, y = Math.floor(i / PER_ROW) * ch;
      pen.save(); pen.beginPath(); pen.rect(x, y, cw, ch); pen.clip();
      pen.fillText(String.fromCharCode(FIRST + i), x + cw / 2, y + ch * .8); pen.restore();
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
    use(1, shapes); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COUNT, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    use(2, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  /* ── The pictures ── */
  const items = holders.map(el => {
    const media = el.querySelector('video, img'), canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true'); media.after(canvas);
    const it = { el, media, canvas, pen: canvas.getContext('2d'), tex: texture(gl.LINEAR), still: media, seen: false, dirty: true,
      turn: el.dataset.turn, gain: +el.dataset.gain || 1, whole: 0, goal: 0, radius: 0, reach: 0, x: 0, y: 0, tx: 0, ty: 0 };
    if (media.tagName === 'VIDEO') { it.still = new Image(); it.still.src = media.poster; }
    it.still.addEventListener('load', () => { it.dirty = true; });
    return it;
  });
  const usable = m => m.tagName === 'VIDEO' ? m.readyState > 1 && m.currentTime > 0 : m.complete && m.naturalWidth;

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  let paper, ink, day;
  function colours() {
    const s = getComputedStyle(document.documentElement), rgb = n => hex(s.getPropertyValue(n).trim());
    paper = rgb('--bg'); ink = rgb('--ink'); day = document.documentElement.dataset.theme === 'light' ? 1 : 0;
    items.forEach(i => { i.dirty = true; });
  }

  function paint(it) {
    const src = usable(it.media) ? it.media : it.still;
    if (!usable(src)) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(it.canvas.clientWidth * dpr), H = Math.round(it.canvas.clientHeight * dpr);
    if (!W || !H) return;
    if (it.canvas.width !== W || it.canvas.height !== H) { it.canvas.width = W; it.canvas.height = H; }
    if (it.whole > .99) { it.pen.clearRect(0, 0, W, H); it.dirty = false; return; }
    if (sheet.width < W || sheet.height < H) { sheet.width = Math.max(sheet.width, W); sheet.height = Math.max(sheet.height, H); }
    const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
    // same crop as object-fit: cover
    const mw = src.videoWidth || src.naturalWidth, mh = src.videoHeight || src.naturalHeight, z = Math.max(W / mw, H / mh);
    const [ox, oy] = getComputedStyle(it.media).objectPosition.split(' ').map(n => parseFloat(n) / 100);
    const w = W / (mw * z), h = H / (mh * z), full = [cols * cw / W * w, rows * ch / H * h];
    const night = it.el.dataset.night, light = night ? 0 : day;
    const small = innerWidth < 700, c = it.el.dataset.clear, clear = c === 'left' && !small ? [1, .14, .52, 150 * dpr / H] : c ? [-1, .62, .98, 130 * dpr / H] : [0, 0, 0, 0];

    use(0, it.tex);
    if (src === it.media && src.tagName === 'VIDEO' || it.dirty) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    use(3, cells);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cells, 0);
    gl.viewport(0, 0, cols, rows); gl.useProgram(pick.p);
    let u = pick.u;
    gl.uniform1i(u.src, 0); gl.uniform1i(u.shapes, 1); gl.uniform2f(u.grid, cols, rows);
    gl.uniform4f(u.crop, (1 - w) * ox, (1 - h) * oy, full[0], full[1]);
    gl.uniform1f(u.gain, it.gain); gl.uniform1f(u.day, light); gl.uniform4fv(u.clear, clear);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(draw.p);
    u = draw.u;
    gl.uniform1i(u.cells, 3); gl.uniform1i(u.atlas, 2); gl.uniform2f(u.grid, cols, rows); gl.uniform2f(u.cell, cw, ch); gl.uniform2f(u.size, W, H);
    gl.uniform2f(u.point, it.x * dpr, it.y * dpr); gl.uniform1f(u.radius, it.radius * dpr); gl.uniform1f(u.whole, it.whole);
    gl.uniform3fv(u.paper, night ? hex(night) : paper); gl.uniform3fv(u.ink, ink); gl.uniform1f(u.gain, it.gain); gl.uniform1f(u.day, light); gl.uniform4fv(u.clear, clear);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    it.pen.clearRect(0, 0, W, H);
    it.pen.drawImage(sheet, 0, sheet.height - H, W, H, 0, 0, W, H);
    it.dirty = false;
  }

  /* ── Turning text into the game ── */
  items.forEach(it => {
    const at = e => { const b = it.canvas.getBoundingClientRect(); it.tx = e.clientX - b.left; it.ty = e.clientY - b.top; };
    if (it.turn === 'point') {
      const area = it.el.closest('header') || it.el;
      area.addEventListener('pointermove', e => { if (!it.reach) { at(e); it.x = it.tx; it.y = it.ty; } at(e); it.reach = Math.min(210, it.canvas.clientWidth * .3); });
      area.addEventListener('pointerleave', () => { it.reach = 0; });
      area.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') it.reach = 0; });
      area.addEventListener('pointercancel', () => { it.reach = 0; });
    } else if (it.turn === 'whole') {
      const link = it.el.closest('a') || it.el, set = on => () => { it.goal = on; };
      if (touch) new IntersectionObserver(e => { it.goal = e[e.length - 1].isIntersecting ? 1 : 0; }, { rootMargin: '-38% 0px -38% 0px' }).observe(it.el);
      else { link.addEventListener('pointerenter', set(1)); link.addEventListener('pointerleave', set(0)); }
      link.addEventListener('focus', set(1)); link.addEventListener('blur', set(0));
    }
  });

  /* ── 24 pictures a second, only for what is on screen ── */
  let last = 0, io;
  function tick(t) {
    requestAnimationFrame(tick);
    if (t - last < 40) return;
    last = t;
    items.forEach(it => {
      if (!it.seen) return;
      if (it.turn === 'scroll') {
        const top = it.el.getBoundingClientRect().top / innerHeight;
        it.goal = Math.max(0, Math.min(1, (.62 - top) / .5));
      }
      const step = (from, to, k) => calm || Math.abs(to - from) < .004 ? to : from + (to - from) * k;
      const whole = step(it.whole, it.goal, it.turn === 'scroll' ? .5 : .22), radius = Math.abs(it.reach - it.radius) < 1 ? it.reach : step(it.radius, it.reach, .22);
      const x = step(it.x, it.tx, .35), y = step(it.y, it.ty, .35);
      if (whole !== it.whole || radius !== it.radius || (radius && (x !== it.x || y !== it.y))) it.dirty = true;
      Object.assign(it, { whole, radius, x, y });
      const moving = it.media.tagName === 'VIDEO' && !it.media.paused && it.whole < 1;
      // a browser that won't let a script read the picture gets the plain picture
      if (moving || it.dirty) try { paint(it); } catch (e) { it.canvas.remove(); it.seen = false; io.unobserve(it.el); }
    });
  }

  function start() {
    characters(); colours();
    io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.el === e.target); it.seen = e.isIntersecting; it.dirty = true; }), { rootMargin: '80px' });
    items.forEach(i => io.observe(i.el));
    new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const sizes = new ResizeObserver(es => es.forEach(e => { items.find(i => i.canvas === e.target).dirty = true; }));
    items.forEach(i => sizes.observe(i.canvas));
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; characters(); items.forEach(i => { i.dirty = true; }); } });
    document.documentElement.classList.add('has-ascii');
    requestAnimationFrame(tick);
  }
  sheet.addEventListener('webglcontextlost', () => { items.forEach(i => i.canvas.remove()); items.length = 0; document.documentElement.classList.remove('has-ascii'); });
  // the characters need their font first, but never wait long for it
  Promise.race([document.fonts.load('700 20px "Overpass Mono"'), new Promise(r => setTimeout(r, 1500))]).then(start, start);
})();
