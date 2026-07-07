/* ════════════════════════════════════════════════════════════════
   vladdev — Collected Works
   featured cards · catalog accordion · engine filter · ticker
   ════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ENGINE_LABEL = { uefn: 'UEFN', unity: 'UNITY', godot: 'GODOT', pygame: 'PYGAME' };

  /* ── Theme toggle (light "day edition" / dark "night edition") ── */
  (function themeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;

    function apply(theme) {
      if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
      else delete document.documentElement.dataset.theme;
      btn.textContent = theme === 'dark' ? 'DAY' : 'NIGHT';
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
      btn.setAttribute('aria-label',
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }

    apply(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      apply(next);
    });
  })();

  /* ── Minimal markdown → HTML (bold, italics, links, bullets) ── */
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function inlineMd(s) {
    return s
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }

  function renderMarkdown(text) {
    const blocks = text.trim().split(/\n\s*\n/);
    return blocks.map(block => {
      const lines = block.split('\n');
      if (lines.every(l => l.trim().startsWith('- '))) {
        const items = lines
          .map(l => `<li>${inlineMd(escapeHtml(l.trim().slice(2)))}</li>`)
          .join('');
        return `<ul>${items}</ul>`;
      }
      return `<p>${inlineMd(escapeHtml(block))}</p>`;
    }).join('');
  }

  function ctaLabel(status) {
    if (status === 'Prototype') return 'View repo ↗';
    if (status === 'In Development') return 'View project ↗';
    return 'Play the game ↗';
  }

  /* Inline metric string for rows/cards: "280 CCU · 121K MIN" */
  function inlineMetric(game) {
    if (game.status === 'Prototype') return 'PROTOTYPE';
    if (!game.metrics || !game.metrics.length) return '';
    return game.metrics.slice(0, 2).map(m => {
      const label = /concurrent/i.test(m.label) ? 'CCU'
                  : /minutes/i.test(m.label) ? 'MIN'
                  : m.label.toUpperCase();
      return `${m.value} ${label}`;
    }).join(' · ');
  }

  /* Direct row link: island code for UEFN, store/repo elsewhere */
  function rowLinkLabel(game) {
    if (game.islandCode) return `${game.islandCode} ↗`;
    if (game.status === 'Prototype') return 'VIEW REPO ↗';
    if (/itch\.io/.test(game.link)) return 'PLAY ON ITCH ↗';
    return 'PLAY ↗';
  }

  /* ── Copy island code (featured cards) ────────────────────── */
  function bindCopy(btn, code) {
    btn.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      const orig = btn.textContent;
      btn.textContent = 'COPIED ✓';
      btn.disabled = true;
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1200);
    });
  }

  /* ── Featured cards — the flagship islands ────────────────── */
  (function featured() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;

    const picks = GAMES.filter(g => g.featured).sort((a, b) => b.year - a.year);

    picks.forEach(game => {
      const card = document.createElement('article');
      card.className = 'fcard';

      const meta = `${game.year} · ${escapeHtml(game.genre)} · ${ENGINE_LABEL[game.engine] || game.engine.toUpperCase()}`;

      card.innerHTML =
        `<div class="fcard-media"><img src="${game.thumbnail}" alt="${escapeHtml(game.title)} cover" loading="lazy"></div>` +
        `<div class="fcard-body">` +
        `<div class="fcard-head">` +
        `<span class="fcard-title">${escapeHtml(game.title)}</span>` +
        `<span class="fcard-meta">${meta}</span>` +
        `</div>` +
        `<div class="fcard-metric">${escapeHtml(inlineMetric(game))}</div>` +
        `<p class="fcard-blurb">${escapeHtml(game.blurb || '')}</p>` +
        `<div class="fcard-actions">` +
        (game.islandCode
          ? `<button class="fcard-code" type="button" title="Copy island code">${game.islandCode} ⧉</button>`
          : '') +
        `<a class="fcard-play" href="${game.link}" target="_blank" rel="noopener">${game.islandCode ? 'Play on Fortnite ↗' : ctaLabel(game.status)}</a>` +
        `</div>` +
        `</div>`;

      const copyBtn = card.querySelector('.fcard-code');
      if (copyBtn) bindCopy(copyBtn, game.islandCode);

      grid.appendChild(card);
    });
  })();

  /* ── Build catalog entries ────────────────────────────────── */
  const container = document.getElementById('entries');

  function setDetailHeight(entry, open) {
    const detail = entry.querySelector('.entry-detail');
    const inner = detail.firstElementChild;
    if (open) {
      detail.style.height = inner.scrollHeight + 'px';
      detail.addEventListener('transitionend', function done(e) {
        if (e.propertyName !== 'height') return;
        if (entry.classList.contains('entry--open')) detail.style.height = 'auto';
        detail.removeEventListener('transitionend', done);
      });
    } else {
      // pin current height so the transition has a start value
      detail.style.height = detail.offsetHeight + 'px';
      void detail.offsetHeight;
      detail.style.height = '0px';
    }
  }

  function buildEntry(game, index) {
    const no = String(index + 1).padStart(3, '0');
    const entry = document.createElement('div');
    entry.className = 'entry';
    entry.dataset.engine = game.engine;

    /* Row is a div (not a button) so the direct play link can nest
       inside it legally; toggle interaction is bound below. */
    const row = document.createElement('div');
    row.className = 'entry-row';
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');
    row.setAttribute('aria-expanded', 'false');

    const thumbHtml = game.thumbnail
      ? `<span class="entry-thumb"><img src="${game.thumbnail}" alt="" loading="lazy"></span>`
      : `<span class="entry-thumb" aria-hidden="true"></span>`;

    row.innerHTML =
      `<span class="entry-no">${no}</span>` +
      thumbHtml +
      `<span class="entry-main">` +
      `<span class="entry-titleline">` +
      `<span class="entry-title">${escapeHtml(game.title)}</span>` +
      `<span class="entry-year">${game.year}</span>` +
      `</span>` +
      `<span class="entry-blurb">${escapeHtml(game.blurb || '')}</span>` +
      `</span>` +
      `<span class="entry-genre">${escapeHtml(game.genre)}</span>` +
      `<span class="entry-engine">${ENGINE_LABEL[game.engine] || game.engine.toUpperCase()}</span>` +
      `<span class="entry-metric">${escapeHtml(inlineMetric(game))}</span>` +
      `<a class="entry-link" href="${game.link}" target="_blank" rel="noopener" aria-label="Open ${escapeHtml(game.title)}">${rowLinkLabel(game)}</a>` +
      `<span class="entry-toggle" aria-hidden="true">+</span>`;

    const detail = document.createElement('div');
    detail.className = 'entry-detail';

    const metricsHtml = (game.metrics || []).map(m =>
      `<div class="emetric">` +
      `<div class="emetric-num">${escapeHtml(m.value)}</div>` +
      `<div class="emetric-label">${escapeHtml(m.label)}</div>` +
      `</div>`
    ).join('');

    const shotsHtml = (game.screenshots || []).slice(0, 3).map(src =>
      `<img src="${src}" alt="${escapeHtml(game.title)} screenshot" loading="lazy">`
    ).join('');

    const mediaHtml = shotsHtml ||
      (game.thumbnail
        ? `<img src="${game.thumbnail}" alt="${escapeHtml(game.title)} cover" loading="lazy">`
        : '');

    detail.innerHTML =
      `<div class="entry-detail-inner">` +
      `<div class="entry-detail-rule">${escapeHtml(game.dateRange || String(game.year))}</div>` +
      `<div class="entry-detail-main">` +
      `<div class="entry-metrics">${metricsHtml}</div>` +
      `<div class="entry-desc">` + renderMarkdown(game.description || '') + `</div>` +
      `<div class="entry-media">${mediaHtml}</div>` +
      `<a class="entry-cta" href="${game.link}" target="_blank" rel="noopener">${game.islandCode ? `Play — ${game.islandCode} ↗` : ctaLabel(game.status)}</a>` +
      `</div>` +
      `</div>`;

    function toggle() {
      const open = entry.classList.toggle('entry--open');
      row.setAttribute('aria-expanded', String(open));
      setDetailHeight(entry, open);
    }

    row.addEventListener('click', toggle);
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });

    /* Direct play link must not toggle the accordion */
    row.querySelector('.entry-link').addEventListener('click', e => e.stopPropagation());

    entry.appendChild(row);
    entry.appendChild(detail);
    return entry;
  }

  GAMES.forEach((game, i) => container.appendChild(buildEntry(game, i)));

  /* ── Engine filter (ghost non-matching rows) ──────────────── */
  (function filters() {
    const buttons = document.querySelectorAll('.filter');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        buttons.forEach(b => b.classList.toggle('filter--active', b === btn));
        const f = btn.dataset.filter;
        container.querySelectorAll('.entry').forEach(entry => {
          const ghost = f !== 'all' && entry.dataset.engine !== f;
          entry.classList.toggle('entry--ghost', ghost);
          if (ghost && entry.classList.contains('entry--open')) {
            entry.classList.remove('entry--open');
            entry.querySelector('.entry-row').setAttribute('aria-expanded', 'false');
            setDetailHeight(entry, false);
          }
        });
      });
    });
  })();

  /* ── Row sway: title drifts toward cursor ─────────────────── */
  (function sway() {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine || reducedMotion) return;

    container.querySelectorAll('.entry-row').forEach(row => {
      const title = row.querySelector('.entry-title');

      row.addEventListener('mousemove', e => {
        const r = row.getBoundingClientRect();
        const t = (e.clientX - r.left) / r.width - 0.5; // -0.5 … 0.5
        title.style.transform = `translateX(${(t * 18).toFixed(1)}px)`;
      });

      row.addEventListener('mouseleave', () => {
        title.style.transform = '';
      });
    });
  })();

  /* ── Ticker: duplicate content for seamless loop ──────────── */
  (function ticker() {
    const track = document.getElementById('ticker-track');
    if (!track) return;
    track.appendChild(track.querySelector('.ticker-content').cloneNode(true));
  })();

  /* ── Scroll reveal ────────────────────────────────────────── */
  (function reveals() {
    const targets = document.querySelectorAll('.fcard, .entry, .tool, .about-lede, .about-body, .about-stats');
    targets.forEach(t => t.classList.add('reveal'));
    const obs = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('reveal--in');
          obs.unobserve(e.target);
        }
      }
    }, { threshold: 0.1 });
    targets.forEach(t => obs.observe(t));
  })();

})();
