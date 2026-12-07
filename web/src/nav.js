/* Mobile navigation: toggles the header menu below 900px */
(() => {
  const header = document.querySelector('.header');
  const toggle = header && header.querySelector('.nav-toggle');
  const nav = header && header.querySelector('nav');
  if (!toggle || !nav) return;
  const setOpen = open => {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', e => { if (!header.contains(e.target)) setOpen(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setOpen(false); });
})();

/* Blog: collapsible table of contents on narrow screens */
(() => {
  const toc = document.querySelector('.blog-toc');
  const btn = toc && toc.querySelector('.toc-title');
  if (!btn) return;
  const setOpen = open => { toc.classList.toggle('toc-open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', () => setOpen(!toc.classList.contains('toc-open')));
  toc.addEventListener('click', e => { if (e.target.closest('#toc-list a')) setOpen(false); });
})();

/* Charts and numbers animate once when they scroll into view. Without JS, or with reduced motion, everything is shown as is. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('.blog-fig .fig-frame, .lead-frame, .results-grid, .table-scroll, .stat-strip');
  if (!targets.length) return;
  const countUp = root => {
    root.querySelectorAll('[data-count]').forEach(node => {
      const end = Number(node.dataset.count);
      if (!Number.isFinite(end) || reduce) return;
      const t0 = performance.now(), dur = 900;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        node.textContent = Math.round(end * eased).toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      countUp(entry.target);
      io.unobserve(entry.target);
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  targets.forEach(t => { t.classList.add('anim-ready'); io.observe(t); });
})();
