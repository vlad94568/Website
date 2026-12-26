/* Page behaviour: game cards, colour, theme, copy buttons, video, car slider */
(function () {
  'use strict';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ── Cards ── */
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const picture = g => g.video
    ? `<video class="auto" muted loop playsinline preload="none" poster="${esc(g.image)}" aria-label="${esc(g.title)} being played"><source src="${esc(g.video)}" type="video/mp4"></video><button class="video-btn" type="button">Play</button>`
    : `<a href="${esc(g.link)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="${esc(g.image)}" alt="" loading="lazy"></a>`;
  const card = g => `
    <article class="game" id="${slug(g.title)}" style="--game:${esc(g.bg)};--game-ink:${esc(g.ink)}">
      <div class="game-pic">${picture(g)}</div>
      <div class="game-text">
        <h3>${esc(g.title)}</h3>
        <p>${g.year}. ${esc(g.blurb)}${g.stat ? ` ${esc(g.stat)}.` : ''}</p>
        <div class="actions">
          <a class="btn" href="${esc(g.link)}" target="_blank" rel="noopener" aria-label="${esc(g.linkLabel + ': ' + g.title)}">${esc(g.linkLabel)}</a>
          ${g.islandCode ? `<button class="code" type="button" data-code="${esc(g.islandCode)}">${esc(g.islandCode)}</button>` : ''}
        </div>
      </div>
    </article>`;
  const fill = (id, group) => { document.getElementById(id).innerHTML = GAMES.filter(g => g.group === group).map(card).join(''); };
  fill('grid-fortnite', 'fortnite');
  fill('grid-older', 'older');

  /* ── Colour: a game is black and white until it crosses the middle of the
     screen. With a mouse, pointing at it does the same (style.css) ── */
  const spot = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lit', e.isIntersecting)),
    { rootMargin: '-46% 0px -46% 0px' });
  const touch = matchMedia('(hover: none)').matches;
  document.querySelectorAll(touch ? '.strip, .clip, .game' : '.bands .game').forEach(el => spot.observe(el));

  /* ── Age: updates itself. Rounded to the start of the next month so the
     exact birthday isn't published in the source. ── */
  const now = new Date();
  document.getElementById('age').textContent = now.getFullYear() - 2008 - (now.getMonth() < 8 ? 1 : 0);

  /* ── Theme (Day is the page as a film negative, CUT UP stays at night) ── */
  const root = document.documentElement, toggle = document.getElementById('theme-toggle');
  const label = () => {
    const light = root.dataset.theme === 'light';
    toggle.textContent = light ? 'Night' : 'Day';
    toggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  };
  label();
  toggle.addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
    label();
  });

  /* ── Copy island codes ── */
  document.addEventListener('click', e => {
    const b = e.target.closest('.code');
    if (!b || b.dataset.busy) return;
    const done = () => {
      b.dataset.busy = 1; b.textContent = 'Copied';
      setTimeout(() => { b.textContent = b.dataset.code; delete b.dataset.busy; }, 1200);
    };
    // no clipboard access: leave the code on show, selected, ready for Ctrl+C
    const pick = () => getSelection().selectAllChildren(b);
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.code).then(done, pick); else pick();
  });
  document.querySelectorAll('.code').forEach(b => { b.title = 'Copy island code'; });

  /* ── Wireframe / paint slider ── */
  const cmp = document.getElementById('compare'), range = cmp.querySelector('input');
  range.addEventListener('input', () => cmp.style.setProperty('--cut', range.value + '%'));

  /* ── Car build steps ── */
  const build = document.getElementById('build'), tabs = [...build.querySelectorAll('button')];
  const only = (list, i) => [...list].forEach((el, n) => { el.hidden = n !== i; });
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    tabs.forEach(o => o.setAttribute('aria-pressed', String(o === t)));
    const pic = build.querySelectorAll('.build-view img');
    pic[i].loading = 'eager'; only(pic, i); only(build.querySelectorAll('.build-cap p'), i);
  }));

  /* ── Videos: play while on screen, unless paused or reduced motion ── */
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !v.dataset.stopped) v.play().catch(() => {}); else v.pause();
  }), { threshold: .3 });
  document.querySelectorAll('video.auto').forEach(v => {
    if (!motion) v.dataset.stopped = 1;
    io.observe(v);
    const btn = v.parentElement.querySelector('.video-btn:not(.sound-btn)'), hit = btn || v.closest('.clip');
    if (!hit) return;
    hit.addEventListener('click', () => {
      if (v.paused) { delete v.dataset.stopped; v.play().catch(() => {}); } else { v.dataset.stopped = 1; v.pause(); }
    });
    if (btn) ['play', 'pause'].forEach(n => v.addEventListener(n, () => { btn.textContent = v.paused ? 'Play' : 'Pause'; }));
  });
})();
