/* ════════════════════════════════════════════════════════════════
   The drivable road in the CUT UP section. A tiny browser take: weave
   through traffic, pass close for cash. The cars are renders of the
   real CUT UP models (assets/drive/).

   Two modes:
     cruise — the car drives itself behind the text
     play   — the visitor drives; only then are keys captured
   Units are metres and seconds. Camera sits at z = 0 looking along +z.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const canvas = document.getElementById('road');
  const hero = document.getElementById('stage');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Tuning ── */
  const LANE = 3.6, LANES = 4, HALF = LANE * LANES / 2;
  const CAM_H = 2.15, CAR_Z = 7.2, FAR = 260;
  const CRUISE = 40, V_MIN = 30, V_START = 44, V_TOP = 82;
  const STEER_V = 10.5, STEER_RATE = 8;
  const LANE_SPEED = [27, 25, 23, 21];
  const HIT_X = 1.72, HIT_Z = 4.1, NEAR_X = 3.0;
  const COMBO_TIME = 2.6;
  const FONT = '"Overpass", sans-serif';

  /* ── Sprites: strips of equal frames. m = metres across one frame ── */
  const PLAYER = {
    violet: { w: 630, h: 343, m: 3.544, lamp: .43 },
    lime:   { w: 624, h: 318, m: 3.510, lamp: .43 },
    orange: { w: 612, h: 338, m: 3.443, lamp: .43 }
  };
  const TRAFFIC = {
    sedan:     { w: 480, h: 230, m: 3.886, lamp: [.60, .82] },
    hatch:     { w: 462, h: 243, m: 3.741, lamp: [.62, .84] },
    wagon:     { w: 480, h: 254, m: 3.886, lamp: [.62, .84] },
    minivan:   { w: 480, h: 290, m: 3.886, lamp: [.78, 1.0] },
    van:       { w: 480, h: 322, m: 4.622, lamp: [.84, .95] },
    pickup:    { w: 480, h: 251, m: 4.622, lamp: [.84, .95] },
    citycar:   { w: 426, h: 271, m: 3.449, lamp: [.66, .95] },
    crossover: { w: 480, h: 299, m: 3.886, lamp: [.82, .85] }
  };
  const KINDS = Object.keys(TRAFFIC);
  const ANGLES = [0, 10, 22, 38];
  function load(set) {
    Object.keys(set).forEach(k => {
      const im = new Image();
      im.onload = async () => { set[k].img = window.createImageBitmap ? await createImageBitmap(im).catch(() => im) : im; if (still && mode === 'cruise') draw(); };
      im.src = 'assets/drive/' + k + '.webp';
    });
  }

  /* ── State ── */
  let W = 0, H = 0, F = 0, HOR = 0, VX = 0, dpr = 1;
  let mode = 'cruise', carKind = 'violet', visible = true, last = 0, raf = 0;
  let dist = 0, speed = CRUISE, px = LANE / 2, pvx = 0, camX = px, bend = 0, bendSum = 0;
  let traffic = [], spawnIn = 0, pops = [], shake = 0, time = 0, playMix = 0;
  let cash = 0, combo = 0, comboLeft = 0, runTime = 0, aiLane = 2, wreck = 0;
  let best = 0, maxDpr = 1.5, slow = 0;
  try { best = +localStorage.getItem('cutup-best') || 0; } catch (e) {}
  const keys = { left: false, right: false, up: false, down: false };
  const laneX = i => -HALF + LANE * (i + .5);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  /* ── Projection ── */
  const X = (x, z) => VX + (x - camX + bend * z * z) * F / z;
  const Y = (y, z) => HOR + (CAM_H - y) * F / z;

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    buildSky();
    if (still && mode === 'cruise') draw();
  }
  const isWide = () => W > 820 || W > H * 1.4;          // desktop, or a phone held sideways
  function layout() {
    const wide = isWide();
    F = Math.min(H * 1.12, W * 1.28);
    if (!wide) F = Math.min(H * .8, W * 1.32);
    HOR = H * (wide ? .47 : .60);
    if (!wide) HOR = lerp(HOR, H * .5, playMix);
    VX = W * lerp(wide ? .64 : .5, .5, playMix);
  }

  /* ── Sky and skyline, painted once per resize ── */
  let sky, windows;
  function buildSky() {
    const c = document.createElement('canvas'); c.width = 1800; c.height = 420;
    const g = c.getContext('2d');
    // two silhouette rows, base at the bottom edge
    [[.6, 150, '#7a3a3f', 46], [1, 210, '#3b2136', 60]].forEach(([, maxH, col, step], row) => {
      let x = -20, i = 0;
      while (x < 1820) {
        const w = step * (.6 + hash(i + row * 90) * .9);
        const h = maxH * (.18 + Math.pow(hash(i * 3.3 + row * 40), 1.7) * .82);
        g.fillStyle = col; g.fillRect(x, 420 - h, w, h);
        if (hash(i * 7.7 + row) > .72) g.fillRect(x + w / 2 - 1, 420 - h - 22, 2, 22);
        for (let wy = 420 - h + 8; wy < 412; wy += 9)
          for (let wx = x + 5; wx < x + w - 5; wx += 7)
            if (hash(wx * 1.3 + wy * 2.1 + row) > .76) {
              g.fillStyle = `rgba(255,${190 + hash(wx) * 40 | 0},120,${row ? .75 : .4})`; g.fillRect(wx, wy, 3, 4);
            }
        x += w + hash(i * 1.9) * 10; i++;
      }
    });
    sky = c;
    windows = [0, 1, 2].map(k => {
      const t = document.createElement('canvas'); t.width = 180; t.height = 480;
      const q = t.getContext('2d'); q.fillStyle = ['#251828', '#1f1626', '#2c1c2b'][k]; q.fillRect(0, 0, 180, 480);
      for (let y = 10; y < 470; y += 14) for (let x = 8; x < 170; x += 14)
        if (hash(x * 3.1 + y * 1.7 + k * 55) > .68) {
          q.fillStyle = hash(x + y * k) > .3 ? 'rgba(255,196,120,.9)' : 'rgba(190,200,255,.6)'; q.fillRect(x, y, 8, 6);
        }
      return t;
    });
  }

  /* ── Helpers for the scene ── */
  function quad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
  }
  /* vertical or flat ribbon that follows the bend */
  function ribbon(xa, ya, xb, yb, z0, z1, steps) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) { const z = z0 * Math.pow(z1 / z0, i / steps); ctx.lineTo(X(xa, z), Y(ya, z)); }
    for (let i = steps; i >= 0; i--) { const z = z0 * Math.pow(z1 / z0, i / steps); ctx.lineTo(X(xb, z), Y(yb, z)); }
    ctx.closePath(); ctx.fill();
  }
  /* soft light: one pre-painted sprite per colour */
  const glows = {};
  function glow(x, y, r, col, a) {
    if (r < .6) return;
    let c = glows[col];
    if (!c) {
      c = glows[col] = document.createElement('canvas'); c.width = c.height = 128;
      const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.35, `rgba(${col},.35)`); g.addColorStop(1, `rgba(${col},0)`);
      q.fillStyle = g; q.fillRect(0, 0, 128, 128);
    }
    const old = ctx.globalAlpha; ctx.globalAlpha = Math.min(1, old * a);
    ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = old;
  }

  const SIGN_GAP = 330;

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, HOR);
    g.addColorStop(0, '#2b2140'); g.addColorStop(.35, '#6b3a5c'); g.addColorStop(.68, '#c25a43');
    g.addColorStop(.9, '#f5953a'); g.addColorStop(1, '#ffc15e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HOR + 1);
    const sx = VX - bendSum * .25 + W * .03, sy = HOR - H * .052, r = Math.max(15, H * .028);
    ctx.globalCompositeOperation = 'lighter';
    glow(sx, sy, H * .62, '255,150,60', .5); glow(sx, sy, r * 4, '255,214,140', .8);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff3d2'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
    if (sky) {
      const h = H * .30, w = h * 1800 / 420; let x = (VX - w / 2 - bendSum * .5) % w; if (x > 0) x -= w;
      for (; x < W; x += w) ctx.drawImage(sky, x, HOR - h + 2, w, h);
    }
    const hz = ctx.createLinearGradient(0, HOR - H * .1, 0, HOR);
    hz.addColorStop(0, 'rgba(255,170,80,0)'); hz.addColorStop(1, 'rgba(255,170,80,.42)');
    ctx.fillStyle = hz; ctx.fillRect(0, HOR - H * .1, W, H * .1 + 1);
    return sx;
  }

  function drawRoad(sunX) {
    ctx.fillStyle = '#1b1420'; ctx.fillRect(0, HOR, W, H - HOR);
    const z0 = Math.max(.9, CAM_H * F / (H - HOR + 40));
    const edge = HALF + 1.3;
    const g = ctx.createLinearGradient(0, HOR, 0, H);
    g.addColorStop(0, '#d98240'); g.addColorStop(.05, '#8c4d3c'); g.addColorStop(.2, '#43293a'); g.addColorStop(1, '#1d1622');
    ctx.fillStyle = g; ribbon(-edge, 0, edge, 0, z0, FAR * 3, 26);
    // sun on wet asphalt
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createLinearGradient(0, HOR, 0, H);
    rg.addColorStop(0, 'rgba(255,170,80,.55)'); rg.addColorStop(.3, 'rgba(255,120,50,.2)'); rg.addColorStop(1, 'rgba(255,100,40,0)');
    ctx.fillStyle = rg;
    ctx.globalAlpha = .16;
    for (let k = 1; k > .05; k -= .1) quad(sunX - 12 * k, HOR, sunX + 12 * k, HOR, sunX + W * .15 * k, H, sunX - W * .15 * k, H);
    ctx.restore();
    // markings
    ctx.fillStyle = 'rgba(255,236,214,.85)';
    [-HALF - .1, HALF + .1].forEach(x => ribbon(x - .08, 0, x + .08, 0, z0, 200, 18));
    const dash = 12;
    for (let l = 1; l < LANES; l++) {
      const x = -HALF + l * LANE;
      for (let z = dash - (dist % dash) - dash; z < 150; z += dash) {
        const a = Math.max(z, z0), b = z + 4.2; if (b <= z0) continue;
        ctx.globalAlpha = clamp(1.25 - z / 140, .15, .9);
        quad(X(x - .07, a), Y(0, a), X(x + .07, a), Y(0, a), X(x + .07, b), Y(0, b), X(x - .07, b), Y(0, b));
      }
    }
    ctx.globalAlpha = 1;
  }

  /* Scenery that repeats along the road, listed far to near with traffic */
  function scenery(list) {
    // towers beyond the barrier
    const step = 26, n0 = Math.floor(dist / step);
    for (let i = 0; i < 11; i++) for (let s = -1; s <= 1; s += 2) {
      const id = n0 + i, z = id * step - dist + 14; if (z < 12) continue;
      const k = id * 2 + (s > 0 ? 1 : 0); if (hash(k * 5.1) < .22) continue;
      list.push({ z: z + 1, kind: 'tower', s, k });
    }
    const p0 = Math.floor(dist / 34);
    for (let i = 0; i < 7; i++) { const z = (p0 + i) * 34 - dist + 4; if (z > 2.4) list.push({ z, kind: 'pole', s: (p0 + i) % 2 ? 1 : -1 }); }
    const g0 = Math.floor(dist / SIGN_GAP);
    for (let i = 0; i < 2; i++) { const z = (g0 + i) * SIGN_GAP - dist + 120; if (z > 5 && z < FAR) list.push({ z, kind: 'sign' }); }
  }
  function drawTower(o) {
    const w = 9 + hash(o.k * 1.7) * 9, h = 14 + hash(o.k * 2.9) * 34, d = 13, off = HALF + 7 + hash(o.k * 4.3) * 13;
    const xa = o.s * off, xb = o.s * (off + w), z = o.z;
    const top = Y(h, z), base = Y(-3, z), x1 = X(xa, z), x2 = X(xb, z), l = Math.min(x1, x2), ww = Math.abs(x2 - x1);
    if (l > W + 400 || l + ww < -400) return;
    const zb = z + d, xs = X(xa, zb);
    ctx.fillStyle = '#5b3239'; quad(x1, top, xs, Y(h, zb), xs, Y(-3, zb), x1, base);
    if (windows) ctx.drawImage(windows[o.k % 3], l, top, ww, base - top);
    const haze = clamp((z - 40) / 260, 0, .72);
    ctx.fillStyle = `rgba(214,112,62,${haze})`; ctx.fillRect(l, top, ww, base - top);
    quad(x1, top, xs, Y(h, zb), xs, Y(-3, zb), x1, base);
  }
  function drawPole(o) {
    const x = o.s * (HALF + 1.6), z = o.z, u = F / z, arm = -o.s * 2.6;
    const bx = X(x, z), by = Y(0, z), ty = Y(8.2, z);
    ctx.strokeStyle = '#241a28'; ctx.lineWidth = Math.max(1, .16 * u);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, ty); ctx.quadraticCurveTo(bx, ty - .5 * u, bx + arm * u, ty - .55 * u); ctx.stroke();
    const lx = bx + arm * u, ly = ty - .5 * u;
    ctx.fillStyle = '#ffe6b0'; ctx.fillRect(lx - .4 * u, ly, .8 * u, Math.max(1, .1 * u));
    ctx.globalCompositeOperation = 'lighter'; glow(lx, ly, 2.1 * u, '255,190,100', .5); ctx.globalCompositeOperation = 'source-over';
  }
  function drawSign(o) {
    const z = o.z, u = F / z, xl = X(-HALF - 1.5, z), xr = X(HALF + 1.5, z);
    ctx.fillStyle = '#2a2230';
    ctx.fillRect(xl - .15 * u, Y(8.6, z), .3 * u, 8.6 * u); ctx.fillRect(xr - .15 * u, Y(8.6, z), .3 * u, 8.6 * u);
    ctx.fillRect(xl, Y(8.4, z), xr - xl, .22 * u); ctx.fillRect(xl, Y(6.4, z), xr - xl, .22 * u);
    const sw = 11 * u, sh = 3.1 * u, sx = (xl + xr) / 2 - sw / 2, sy = Y(8.9, z), r = .28 * u;
    ctx.fillStyle = '#0c6b4a'; ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, r); ctx.fill();
    ctx.strokeStyle = '#f3f7ef'; ctx.lineWidth = Math.max(.6, .09 * u);
    ctx.beginPath(); ctx.roundRect(sx + .14 * u, sy + .14 * u, sw - .28 * u, sh - .28 * u, r * .8); ctx.stroke();
    if (u > 4) {
      ctx.fillStyle = '#f3f7ef'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `900 ${1.9 * u}px ${FONT}`; ctx.fillText('CUT UP', sx + sw / 2, sy + 2.2 * u, sw * .9);
    }
  }
  function lampGlow(cx, ground, u, lamp, m, a) {
    ctx.globalCompositeOperation = 'lighter';
    [-1, 1].forEach(s => {
      const x = cx + s * lamp[0] * u, y = ground - lamp[1] * u;
      glow(x, y, .62 * u, '255,40,24', .55 * a);
      ctx.save(); ctx.translate(x, ground + .1 * u); ctx.scale(.3, 1);           // reflection on wet road
      glow(0, 0, 1.25 * u, '255,44,26', .42 * a); ctx.restore();
    });
    ctx.globalCompositeOperation = 'source-over';
  }
  function shadow(cx, gy, u, half) {
    ctx.fillStyle = 'rgba(8,4,12,.55)'; ctx.beginPath(); ctx.ellipse(cx, gy - .02 * u, half * u, Math.max(1, .17 * u), 0, 0, 7); ctx.fill();
  }
  function drawTraffic(c) {
    const s = TRAFFIC[c.kind]; if (!s.img || c.z < 2.6) return;
    const z = c.z, u = F / z, cx = X(c.x, z), side = c.x - camX;
    const ang = Math.abs(Math.atan2(side, z)) * 57.3;
    let f = 0; while (f < 3 && ang > (ANGLES[f] + ANGLES[f + 1]) / 2) f++;
    const w = s.m * u, h = w * s.h / s.w, gy = Y(0, Math.max(z - 2.1, 1.4));
    ctx.globalAlpha = Math.min(clamp((z - 2.6) / 1.6, 0, 1), clamp((FAR - z) / 40, 0, 1));
    shadow(cx, gy, u, 1.1);
    ctx.save(); ctx.translate(cx, gy - h); if (side > 0) ctx.scale(-1, 1);
    ctx.drawImage(s.img, f * s.w, 0, s.w, s.h, -w / 2, 0, w, h); ctx.restore();
    if (f < 3) lampGlow(cx, gy, u, s.lamp, 1, c.brake ? 1.5 : .75);
    ctx.globalAlpha = 1;
  }
  function drawPlayer() {
    const s = PLAYER[carKind]; if (!s.img) return;
    const u = F / CAR_Z, cx = X(px, CAR_Z), gy = Y(0, 5.05);
    const view = Math.atan2(px - camX, CAR_Z) * 57.3;
    const yaw = clamp(pvx / STEER_V * 15 - view + wreck * 14, -16, 16);
    const stops = [-16, -10, -5, 0, 5, 10, 16];
    let f = 0; for (let i = 1; i < 7; i++) if (Math.abs(stops[i] - yaw) < Math.abs(stops[f] - yaw)) f = i;
    const w = s.m * u, h = w * s.h / s.w, bob = Math.sin(time * 23) * .006 * u * speed / 50;
    shadow(cx, gy, u, 1.35);
    ctx.save(); ctx.translate(cx, gy + bob); ctx.rotate(clamp(-pvx / STEER_V, -1, 1) * .012);
    ctx.drawImage(s.img, f * s.w, 0, s.w, s.h, -w / 2, -h, w, h); ctx.restore();
    lampGlow(cx, gy, u * 1.35, [.6, .72], 1, keys.down && mode === 'play' ? 1 : .5);
  }

  function draw() {
    layout();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) ctx.translate(rnd(-1, 1) * shake * 14, rnd(-1, 1) * shake * 9);
    drawRoad(drawSky());
    const list = []; scenery(list);
    traffic.forEach(c => list.push({ z: c.z, kind: 'car', c }));
    list.sort((a, b) => b.z - a.z);
    // towers stand behind the barrier, everything else in front of it
    list.forEach(o => { if (o.kind === 'tower') drawTower(o); });
    [-1, 1].forEach(s => {
      const x = s * (HALF + 1.25);
      ctx.fillStyle = '#2a1d2c'; ribbon(x, 0, x, 1.0, 1.1, FAR * 2, 22);
      ctx.fillStyle = '#e98c4a'; ribbon(x, 1.0, x + s * .22, 1.0, 1.1, FAR * 2, 22);
    });
    let playerDrawn = false;
    list.forEach(o => {
      if (!playerDrawn && o.z < CAR_Z) { drawPlayer(); playerDrawn = true; }
      if (o.kind === 'pole') drawPole(o); else if (o.kind === 'sign') drawSign(o); else if (o.kind === 'car') drawTraffic(o.c);
    });
    if (!playerDrawn) drawPlayer();
    if (playMix < .98 && isWide()) {                      // keep the title readable
      const g = ctx.createLinearGradient(0, 0, W * .56, 0), a = .74 * (1 - playMix);
      g.addColorStop(0, `rgba(43,24,46,${a})`); g.addColorStop(.6, `rgba(43,24,46,${a * .62})`); g.addColorStop(1, 'rgba(43,24,46,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W * .56, H);
    } else if (playMix < .98) {
      const g = ctx.createLinearGradient(0, 0, 0, HOR), a = .6 * (1 - playMix);
      g.addColorStop(0, `rgba(43,24,46,${a})`); g.addColorStop(.75, `rgba(43,24,46,${a})`); g.addColorStop(1, 'rgba(43,24,46,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, HOR);
    }
    drawPops();
  }
  function drawPops() {
    ctx.textAlign = 'center';
    pops.forEach(p => {
      const t = p.t / .9; ctx.globalAlpha = 1 - t * t;
      ctx.font = `900 ${p.size}px ${FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(24,14,28,.75)'; ctx.fillStyle = p.col;
      const x = clamp(X(px, CAR_Z) + p.s * F * .16, 70, W - 70), y = HOR + F * .12 - t * 50;
      ctx.strokeText(p.text, x, y); ctx.fillText(p.text, x, y);
    });
    ctx.globalAlpha = 1;
  }

  /* ── Traffic ── */
  function spawn(z) {
    const near = traffic.filter(c => Math.abs(c.z - z) < 24).map(c => c.lane);
    const free = [0, 1, 2, 3].filter(l => near.indexOf(l) < 0);
    if (free.length <= 2) return;                       // always leave two lanes open
    const lane = free[Math.random() * free.length | 0];
    let kind; do { kind = KINDS[Math.random() * KINDS.length | 0]; } while (traffic.length && traffic[traffic.length - 1].kind === kind);
    traffic.push({ z, lane, x: laneX(lane) + rnd(-.25, .25), kind, v: LANE_SPEED[lane] + rnd(-1, 1), passed: false });
  }
  function seed() { traffic = []; for (let z = 45; z < FAR; z += 21) spawn(z); }

  function autopilot() {
    let bestL = aiLane, bestScore = -1e9;
    for (let l = 0; l < LANES; l++) {
      let gap = 90; traffic.forEach(c => { if (c.lane === l && c.z > CAR_Z - 7 && c.z - CAR_Z < gap) gap = c.z - CAR_Z; });
      let score = gap - Math.abs(l - aiLane) * 16 - Math.abs(l - 1.6) * 3;
      const lo = Math.min(l, aiLane), hi = Math.max(l, aiLane);
      traffic.forEach(c => { if (c.lane >= lo && c.lane <= hi && c.lane !== aiLane && Math.abs(c.z - CAR_Z) < 9) score -= 200; });
      if (score > bestScore) { bestScore = score; bestL = l; }
    }
    if (Math.abs(px - laneX(aiLane)) < .5) aiLane = bestL;
    let gap = 99; traffic.forEach(c => { if (Math.abs(c.x - px) < 2.4 && c.z > CAR_Z && c.z - CAR_Z < gap) gap = c.z - CAR_Z; });
    speed += ((gap < 14 ? 22 : CRUISE) - speed) * .04;
    return clamp((laneX(aiLane) - px) * .55, -.62, .62);
  }

  /* ── Step ── */
  function step(dt) {
    time += dt;
    const playing = mode === 'play';
    playMix += ((mode === 'cruise' ? 0 : 1) - playMix) * Math.min(1, dt * 5);
    let steer = 0;
    if (playing) {
      runTime += dt;
      steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const top = Math.min(V_TOP, V_START + runTime * .55);
      const target = keys.down ? V_MIN : keys.up ? Math.min(V_TOP, top + 13) : top;
      speed += (target - speed) * Math.min(1, dt * (keys.down ? 2.4 : 1.1));
    } else if (mode === 'cruise') steer = autopilot();
    else { speed = Math.max(0, speed - dt * 48); wreck = Math.min(1, wreck + dt * 3); }
    pvx += (steer * STEER_V - pvx) * Math.min(1, dt * STEER_RATE);
    if (mode === 'over') pvx *= .9;
    px += pvx * dt;
    const wall = HALF - .2;
    if (Math.abs(px) > wall) { px = clamp(px, -wall, wall); pvx = 0; if (playing) { speed -= dt * 26; shake = Math.max(shake, .22); combo = 0; comboLeft = 0; } }
    camX += (px * .9 - camX) * Math.min(1, dt * 9);
    dist += speed * dt;
    const want = Math.sin(dist / 420) * .00042 + Math.sin(dist / 171) * .00022;
    bend += (want - bend) * Math.min(1, dt * 2); bendSum += bend * speed * dt * F * .5;
    shake = Math.max(0, shake - dt * 1.8);

    traffic.forEach(c => {
      c.brake = false;
      traffic.forEach(o => { if (o !== c && o.lane === c.lane && o.z > c.z && o.z - c.z < 13 && o.v < c.v) { c.v = o.v; c.brake = true; } });
      c.z += (c.v - speed) * dt;
      if (!playing) return;
      const dx = Math.abs(c.x - px), dz = c.z - CAR_Z;
      if (dx < HIT_X && Math.abs(dz) < HIT_Z) return crash(c);
      if (!c.passed && dz < -.5) { c.passed = true; if (dx < NEAR_X) nearMiss(dx, c.x < px ? -1 : 1); }
    });
    traffic = traffic.filter(c => c.z > 1 && c.z < FAR + 40);
    spawnIn -= (speed - 24) * dt;
    if (spawnIn <= 0) { spawn(FAR); spawnIn = playing ? Math.max(11, 20 - runTime * .1) : 24; }

    if (comboLeft > 0 && (comboLeft -= dt) <= 0) combo = 0;
    pops.forEach(p => { p.t += dt; }); pops = pops.filter(p => p.t < .9);
    if (playing) hud();
  }

  function nearMiss(dx, side) {
    combo = Math.min(combo + 1, 10); comboLeft = COMBO_TIME;
    const close = 1 - (dx - HIT_X) / (NEAR_X - HIT_X);
    const add = Math.round((40 + 60 * close) * combo * speed / 50 / 5) * 5;
    cash += add;
    pops.push({ text: '+$' + add, t: 0, s: side, size: 24 + close * 12, col: close > .66 ? '#ffd23f' : '#fff6e6' });
  }

  /* ── Modes ── */
  const money = n => '$' + n.toLocaleString('en-US');
  function hud() {
    $('hud-cash').textContent = money(cash);
    $('hud-combo').textContent = combo > 1 ? 'x' + combo : '';
    $('hud-speed').textContent = Math.round(speed * 2.237);
  }
  function setMode(m) { mode = m; hero.dataset.mode = m; }
  function start() {
    seed(); traffic = traffic.filter(c => c.z > 80);
    cash = combo = comboLeft = runTime = wreck = 0; pops = []; speed = V_START; pvx = 0;
    keys.left = keys.right = keys.up = keys.down = false;
    setMode('play'); hud(); hero.scrollIntoView({ behavior: 'instant' });
    canvas.focus({ preventScroll: true }); wake();
  }
  function crash() {
    if (mode !== 'play') return;
    shake = still ? 0 : 1; setMode('over');
    const record = cash > best;
    if (record) { best = cash; try { localStorage.setItem('cutup-best', best); } catch (e) {} }
    $('over-cash').textContent = money(cash);
    $('over-best').textContent = record ? 'New personal best.' : cash === 0 ? 'Pass closer to other cars to earn cash.' : 'Your best: ' + money(best);
    setTimeout(() => { if (mode === 'over') $('again').focus({ preventScroll: true }); }, 350);
  }
  function quit() {
    if (mode === 'cruise') return;
    setMode('cruise'); wreck = 0; speed = CRUISE; seed(); traffic = traffic.filter(c => c.z > 40);
    aiLane = clamp(Math.floor((px + HALF) / LANE), 0, 3);
    $('drive').focus({ preventScroll: true });
    if (still) { playMix = 0; draw(); }
  }

  /* ── Loop: runs only while the road is on screen ── */
  function frame(t) {
    raf = 0;
    const dt = Math.min(.04, (t - last) / 1000 || .016); last = t;
    const t0 = performance.now(); step(dt); draw();
    // too heavy for this machine: draw fewer pixels
    slow = performance.now() - t0 > 13 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && maxDpr > .75) { maxDpr = maxDpr > 1 ? 1 : .75; slow = 0; resize(); }
    if (visible && !document.hidden && !(still && mode === 'cruise')) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible && !document.hidden && !(still && mode === 'cruise')) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* ── Input ── */
  const MAP = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
  addEventListener('keydown', e => {
    if (mode === 'cruise' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { quit(); return; }
    const k = MAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (mode === 'play' && k) { keys[k] = true; e.preventDefault(); }
  });
  addEventListener('keyup', e => { const k = MAP[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) keys[k] = false; });
  addEventListener('blur', () => { keys.left = keys.right = keys.up = keys.down = false; });

  const touches = new Map();
  function readTouches() {
    keys.left = keys.right = false;
    touches.forEach(x => { if (x < W / 2) keys.left = true; else keys.right = true; });
  }
  canvas.addEventListener('pointerdown', e => {
    if (mode === 'play') { touches.set(e.pointerId, e.offsetX); readTouches(); canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  canvas.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) { touches.set(e.pointerId, e.offsetX); readTouches(); }
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, e => { if (touches.delete(e.pointerId)) readTouches(); }));

  $('drive').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('quit').addEventListener('click', quit);
  $('quit2').addEventListener('click', quit);
  document.querySelectorAll('input[name=car]').forEach(r => r.addEventListener('change', () => { carKind = r.value; if (still) draw(); }));

  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if (!visible && mode !== 'cruise') quit();
    wake();
  }, { threshold: .15 }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(resize).observe(canvas);

  load(PLAYER); load(TRAFFIC);
  resize(); seed(); setMode('cruise');
  if (still) { draw(); if (document.fonts) document.fonts.ready.then(draw); }
  wake();
})();
