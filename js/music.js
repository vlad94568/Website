/* NEON TIDE player. Each lane is the measured loudness of one instrument
   in the finished song (240 slices), taken from its separate stem. */
(function () {
  'use strict';
  const LANES = [
    ['Synth pad', [62,45,24,10,7,3,2,1,1,3,5,8,9,9,11,12,13,15,15,15,17,17,16,17,65,74,72,75,73,70,85,81,76,77,80,74,77,74,69,68,68,68,84,76,67,66,66,65,81,74,66,63,64,62,78,74,69,69,69,68,77,73,69,68,68,68,84,76,67,65,65,64,80,74,65,63,63,62,77,73,68,69,69,67,77,73,69,68,68,68,84,76,67,65,65,64,80,74,65,63,63,62,77,73,68,69,69,67,77,73,68,67,68,68,84,76,67,65,65,64,80,74,65,63,63,62,77,73,68,69,69,67,77,73,68,67,68,68,91,86,78,79,80,76,94,87,78,77,79,75,89,86,80,81,82,80,92,90,86,85,85,84,99,90,79,79,80,76,94,87,78,77,79,75,89,86,80,81,82,80,92,90,86,85,85,84,99,90,79,79,80,76,94,87,78,77,79,75,89,86,80,81,82,80,92,90,86,85,85,84,93,81,68,65,65,64,80,74,65,63,63,62,77,73,68,69,69,67,77,73,69,68,68,68,84,76,67,65,65,64]],
    ['Guitar', [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,56,97,99,57,29,14,82,85,79,49,33,15,56,97,99,57,29,14,82,85,79,49,33,15,7,4,2,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,82,85,79,49,33,15,56,97,99,57,29,14,82,85,79,49,33,15,56,97,99,57,29,14,7,2,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
    ['Bass', [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,37,44,44,32,43,44,32,43,44,37,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,38,52,53,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,40,55,55,38,49,50,36,46,20,89,99,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,84,98,99,54,43,44,32,43,44,32,43,44,32,43,44,32,43,44,32,43,44,32,5,0,0,0,0,0,0,0,0,0,0]],
    ['Pulse', [0,0,0,77,77,14,78,78,23,78,99,28,78,78,23,78,78,28,78,78,23,78,99,28,78,78,23,78,78,28,78,78,23,78,99,28,78,78,23,78,78,28,78,78,23,78,99,28,77,78,23,78,78,28,78,78,23,78,99,28,78,78,23,78,78,28,77,78,23,77,99,28,78,78,23,78,78,28,78,78,23,78,99,28,78,78,23,78,78,28,78,78,23,78,99,28,78,78,23,78,78,28,77,78,23,78,99,28,78,78,23,78,78,28,78,78,23,78,99,28,78,78,23,77,78,28,78,78,23,78,99,28,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,78,78,23,78,78,28,78,78,23,78,99,28,78,78,23,78,78,28,78,78,23,78,99,28]],
    ['Kick', [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,67,67,2,67,99,8,67,67,2,67,67,2,67,67,2,67,99,8,67,67,2,67,67,2,67,67,2,67,99,8,67,67,2,67,67,2,67,67,2,67,99,8,67,67,2,67,67,2,67,67,2,67,99,8,67,67,2,67,67,2,67,67,2,67,99,8,67,67,2,67,67,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
    ['Drums', [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,72,99,36,11,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,66,32,7,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,66,32,7,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,26,26,4,66,25,6,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
    ['Hats', [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,97,88,75,99,88,74,98,90,74,96,93,75,94,92,77,95,89,78,96,88,76,99,88,74,98,89,74,96,92,74,95,93,76,94,90,78,95,88,77,98,88,75,99,89,74,97,91,74,95,93,75,94,91,77,95,89,78,97,88,75,99,88,74,98,90,74,96,93,75,94,92,77,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
    ['Effects', [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,99,43,27,20,15,12,10,8,7,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,97,43,27,19,15,12,10,8,7,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]]
  ];
  const audio = document.getElementById('neon'), btn = document.getElementById('neon-play');
  const seek = document.getElementById('neon-seek'), time = document.getElementById('neon-time');
  const lanes = document.getElementById('neon-lanes'), LENGTH = 202.1;
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const N = LANES[0][1].length;

  // The lanes are drawn in characters: the louder the instrument, the taller and denser its column.
  // Around the playhead (or your finger) the characters stand up.
  lanes.innerHTML = LANES.map(([name]) => `<div class="lane"><span>${name}</span><div><canvas aria-hidden="true"></canvas></div></div>`).join('');
  const views = [...lanes.querySelectorAll('canvas')], RAMP = ['-', '=', '+', 'o', 'x', 'X', '#', '#'];
  let at = 0, beat = 0;
  function paint() {
    const s = getComputedStyle(lanes), colour = s.getPropertyValue('--accent'), top = s.getPropertyValue('--text'), k = Math.min(devicePixelRatio || 1, 2);
    views.forEach((c, n) => {
      const W = c.parentElement.clientWidth, H = c.parentElement.clientHeight, cw = 6, ch = 7, cols = Math.floor(W / cw), v = LANES[n][1], pen = c.getContext('2d');
      if (!W) return;
      if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
      pen.setTransform(k, 0, 0, k, 0, 0); pen.clearRect(0, 0, W, H);
      pen.font = '700 9.5px "Overpass Mono", Consolas, Menlo, monospace'; pen.textAlign = 'center'; pen.textBaseline = 'middle';
      for (let q = 0; q < cols; q++) {
        const loud = v[Math.min(N - 1, Math.round(q / (cols - 1) * (N - 1)))] / 100, d = (q / (cols - 1) - at) * W / 26;
        const lift = Math.exp(-d * d) * beat, h = Math.min(1, loud * (1 + lift * .8)), tall = h < .12 ? 0 : h < .72 ? 1 : 2;
        const here = q === Math.round(at * (cols - 1)); // the playhead: one silver line through all the lanes
        if (here) { pen.globalAlpha = 1; pen.fillStyle = top; for (let r = -2; r <= 2; r++) pen.fillText('|', (q + .5) * cw, H / 2 + r * ch); continue; }
        pen.fillStyle = colour; pen.globalAlpha = loud ? 1 : .4;
        const text = !loud ? '.' : RAMP[Math.min(7, Math.floor(h * 8))];
        for (let r = -tall; r <= tall; r++) {
          pen.fillText(r ? (tall === 2 && Math.abs(r) === 2 ? (r < 0 ? '.' : "'") : ':') : text, (q + .5) * cw, H / 2 + r * ch);
        }
      }
    });
  }

  const length = () => isFinite(audio.duration) && audio.duration ? audio.duration : LENGTH;
  function show(t) {
    at = t / length(); beat = audio.paused && !held ? 0 : 1; paint();
    time.textContent = clock(t) + ' / ' + clock(length());
    seek.value = t; seek.setAttribute('aria-valuetext', clock(t));
  }
  let raf = 0, held = false;
  seek.addEventListener('pointerdown', () => { held = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach(n => seek.addEventListener(n, () => { held = false; if (audio.paused) show(+seek.value); }));
  new ResizeObserver(() => paint()).observe(lanes);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts.ready.then(paint);
  const tick = () => { if (want === null) show(audio.currentTime); raf = audio.paused ? 0 : requestAnimationFrame(tick); };
  const label = () => { btn.textContent = audio.paused ? 'Play' : 'Pause'; };
  btn.addEventListener('click', () => {
    if (!audio.paused) { audio.pause(); return; }
    audio.play().catch(() => { time.textContent = "Couldn't load the song"; });
  });
  audio.addEventListener('play', () => { label(); if (!raf) tick(); });
  audio.addEventListener('pause', label);
  audio.volume = .8;

  // Seeking. Before the file is loaded, remember the spot and apply it once it
  // is. Servers without partial downloads can't seek a stream, so there the
  // whole file is fetched once and played from memory.
  let want = null, whole = false;
  const canReach = t => audio.seekable.length && audio.seekable.end(audio.seekable.length - 1) >= t;
  function go(t) {
    want = t;
    if (!audio.readyState) { if (audio.preload !== 'metadata') { audio.preload = 'metadata'; audio.load(); } return; }
    if (canReach(t)) { audio.currentTime = t; want = null; return; }
    if (whole) return;
    whole = true;
    const playing = !audio.paused;
    fetch(audio.currentSrc).then(r => r.blob()).then(b => {
      audio.src = URL.createObjectURL(b); audio.load();
      if (playing) audio.play().catch(() => {});
    }).catch(() => { whole = false; });
  }
  seek.addEventListener('input', () => { show(+seek.value); go(+seek.value); });
  audio.addEventListener('loadedmetadata', () => { if (want !== null) go(want); });
  show(0);
})();
