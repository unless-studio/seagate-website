// Georgian Sea Gate — shared behaviour for every page
{
  // Fill this in when you have it, e.g. 'https://www.facebook.com/georgianseagate'
  const FACEBOOK_URL = '';

  // No lone last words: tie the final two words of each text block together
  document.querySelectorAll('p, li, dd, blockquote, h3, h4, .lead').forEach(el => {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = null;
    while (tw.nextNode()) if (tw.currentNode.textContent.trim()) last = tw.currentNode;
    if (last && /\S[ \t\n]+\S+\s*$/.test(last.textContent)) last.textContent = last.textContent.replace(/[ \t\n]+(\S+\s*)$/, '\u00a0$1');
  });

  const top = document.querySelector('.top');
  if (top) {
    const onScroll = () => top.classList.toggle('lined', scrollY > 10);
    addEventListener('scroll', onScroll, {passive: true});
    onScroll();
  }
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
  document.querySelectorAll('[data-facebook]').forEach(a => {
    if (FACEBOOK_URL) a.href = FACEBOOK_URL; else a.closest('li')?.remove();
  });

  // Certificate scans: any button with data-scan opens the shared dialog
  const dlg = document.getElementById('scan');
  if (dlg) {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-scan]');
      if (!b) return;
      dlg.querySelector('b').textContent = b.dataset.title || 'Certificate';
      const img = dlg.querySelector('img');
      img.src = b.dataset.scan;
      img.alt = (b.dataset.title || 'Certificate') + ', scan of the original';
      dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
    });
    dlg.querySelector('button').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  // ===== Motion =====
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // Hide the header while scrolling down, bring it back when scrolling up
  if (top && !reduce) {
    let last = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY;
      top.classList.toggle('hide', y > last && y > 300);
      last = y;
    }, {passive: true});
  }

  // Count the figures up when they come into view
  const counters = [...document.querySelectorAll('.stats b')];
  counters.forEach(b => { b.dataset.to = parseInt(b.textContent, 10) || 0; });

  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('motion');

    // Split headings into words that rise in
    document.querySelectorAll('h1, h2, [data-split]').forEach(h => {
      if (h.closest('[data-nosplit]')) return;
      let i = 0;
      const walk = node => {
        [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) {
            const parts = n.textContent.split(/(\s+)/);
            const frag = document.createDocumentFragment();
            parts.forEach(p => {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.append(p); return; }
              const w = document.createElement('span'); w.className = 'w';
              const inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
              w.append(inner); frag.append(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(h);
      h.classList.add('split');
    });

    // Blocks that fade up; siblings in a group get a small stagger
    const groups = ['.stats > div', '.rows > div', '.time > div', '.steps > div', '.cert', '.people li', '.foot .grid > div', '.fields-reveal > *'];
    groups.forEach(sel => document.querySelectorAll(sel).forEach((el, k, all) => {
      el.dataset.reveal = ''; el.style.setProperty('--d', [...el.parentNode.children].indexOf(el) % 6);
    }));
    document.querySelectorAll('.lead, .hero .sub, .ahero .cols > div, .quote blockquote, .quote cite, .trust, .partner > div, .cta .acts, .cta p, [data-reveal]').forEach(el => { el.dataset.reveal = ''; });

    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      if (e.target.matches('.stats > div')) countUp(e.target.querySelector('b'));
    }), {rootMargin: '0px 0px -8% 0px', threshold: 0.12});
    document.querySelectorAll('.split, [data-reveal], .unveil').forEach(el => io.observe(el));
  }

  function countUp(b) {
    if (!b || b.dataset.done) return;
    b.dataset.done = 1;
    const to = +b.dataset.to, suffix = b.querySelector('i')?.outerHTML || '';
    const t0 = performance.now(), dur = 1400;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      b.innerHTML = Math.round(to * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Scroll-linked ticker: the line of text slides sideways as the page scrolls
  const tickers = [...document.querySelectorAll('.ticker .track')];

  // Pinned horizontal sections: vertical scrolling moves the cards sideways
  const hss = [...document.querySelectorAll('.hs')];
  const wide = matchMedia('(min-width: 900px)');
  function setupHS() {
    hss.forEach(hs => {
      const track = hs.querySelector('.track');
      const pinned = wide.matches && !reduce;
      hs.classList.toggle('native', !pinned);
      if (!pinned) { hs.style.height = ''; track.style.transform = ''; return; }
      const extra = Math.max(0, track.scrollWidth - innerWidth);
      hs.style.height = (innerHeight + extra) + 'px';
      hs.dataset.extra = extra;
    });
    onFrame();
  }
  let ticking = false;
  function onFrame() {
    ticking = false;
    tickers.forEach(t => {
      const r = t.parentNode.getBoundingClientRect();
      const p = (innerHeight - r.top) / (innerHeight + r.height);
      t.style.transform = `translateX(${-p * 30}%)`;
    });
    hss.forEach(hs => {
      if (hs.classList.contains('native')) return;
      const r = hs.getBoundingClientRect(), extra = +hs.dataset.extra;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, hs.offsetHeight - innerHeight)));
      hs.querySelector('.track').style.transform = `translateX(${-p * extra}px)`;
      hs.style.setProperty('--p', p.toFixed(4));
      const cards = hs.querySelectorAll('.card'), c = hs.querySelector('.count b');
      if (c) c.textContent = String(Math.min(cards.length, Math.round(p * (cards.length - 1)) + 1)).padStart(2, '0');
    });
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
  if (tickers.length || hss.length) {
    if (!reduce) addEventListener('scroll', req, {passive: true});
    addEventListener('resize', setupHS);
    wide.addEventListener?.('change', setupHS);
    addEventListener('load', setupHS);
    setupHS();
  }
}
