document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- image fallback for files you haven't uploaded yet ---------- */
  document.querySelectorAll('img').forEach((img) => {
    const onError = () => {
      const div = document.createElement('div');
      div.className = 'kickoff-imgfallback';
      div.textContent = img.dataset.slot || img.alt || 'Image coming soon';
      div.style.aspectRatio = getComputedStyle(img).aspectRatio || 'auto';
      img.replaceWith(div);
    };
    if (img.complete && img.naturalWidth === 0) onError();
    else img.addEventListener('error', onError, { once: true });
  });

  /* ---------- scroll reveal ---------- */
  const revealTargets = document.querySelectorAll('[data-reveal]');
  if (prefersReducedMotion) {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = entry.target.getAttribute('data-delay') || 0;
          entry.target.style.setProperty('--reveal-delay', delay);
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    revealTargets.forEach((el) => io.observe(el));

    // in case something is already in view on load (e.g. the hero)
    revealTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('is-visible');
    });
  }

  /* ---------- palette: click a color to copy its HEX ----------
     Phones / tablets have no hover, so there the first tap opens the color
     (the can appears) and a second tap copies it. */
  const toast = document.createElement('div');
  toast.className = 'kickoff-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  };

  const copyText = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    legacyCopy(text);
    return Promise.resolve();
  };
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* nothing else to try */ }
    ta.remove();
  }

  const swatches = Array.from(document.querySelectorAll('.kickoff-swatch'));
  const noHover = window.matchMedia('(hover: none)');
  const labelOf = (sw) => sw.querySelector('.kickoff-swatch__copy');
  const restoreLabel = (sw) => { const l = labelOf(sw); if (l && l.dataset.rest) l.textContent = l.dataset.rest; };
  const closeSwatches = (except) => swatches.forEach((sw) => {
    if (sw === except || !sw.classList.contains('is-open')) return;
    sw.classList.remove('is-open');
    restoreLabel(sw);
  });

  swatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      const hex = sw.getAttribute('data-hex');
      const lab = labelOf(sw);
      if (lab && !lab.dataset.rest) lab.dataset.rest = lab.textContent;

      // touch: first tap only opens the color
      if (noHover.matches && !sw.classList.contains('is-open')) {
        closeSwatches(sw);
        sw.classList.add('is-open');
        if (lab) lab.textContent = 'Tap again to copy';
        return;
      }

      copyText(hex).then(() => {
        showToast(`${hex} copied`);
        sw.classList.add('is-copied');
        if (lab) lab.textContent = 'Copied ✓';
        setTimeout(() => { sw.classList.remove('is-copied'); restoreLabel(sw); }, 1400);
      });
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.kickoff-swatch')) closeSwatches(); });

  /* ---------- brand story: word-by-word reveal on scroll ---------- */
  const storyText = document.getElementById('kickoff-story-text');
  if (storyText) {
    const words = storyText.textContent.trim().split(/\s+/);
    storyText.innerHTML = words.map((w) => `<span class="kw">${w}</span>`).join(' ');
    const wordEls = storyText.querySelectorAll('.kw');

    if (prefersReducedMotion) {
      wordEls.forEach((w) => w.classList.add('is-lit'));
    } else {
      const storyIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            wordEls.forEach((w, i) => setTimeout(() => w.classList.add('is-lit'), i * 35));
            storyIo.disconnect();
          }
        });
      }, { threshold: 0.4 });
      storyIo.observe(storyText);
    }
  }

  /* ---------- logo cycle: auto-loops through the real flavor-color logo files, like a gif ---------- */
  const logoCycle = document.querySelector('.kickoff-logo-cycle');
  if (logoCycle) {
    const frames = Array.from(logoCycle.querySelectorAll('.kickoff-logo-frame'));
    let frameIndex = 0;

    const showFrame = (i) => {
      frames.forEach((f, idx) => f.classList.toggle('is-active', idx === i));
    };

    if (prefersReducedMotion) {
      showFrame(0);
    } else {
      setInterval(() => {
        frameIndex = (frameIndex + 1) % frames.length;
        showFrame(frameIndex);
      }, 900);
    }
  }

  /* ---------- website: drag to compare wireframe vs final design ----------
     Pages whose images are not uploaded yet are removed (the first page stays
     as an empty slot), so it works with 1, 2, 3 or 4 pages. */
  const web = document.getElementById('kickoff-web');
  if (web) {
    const pillsEl = web.querySelector('.kickoff-web__pills');
    let pages = Array.from(web.querySelectorAll('.kickoff-compare'));
    let pills = Array.from(web.querySelectorAll('.kickoff-web__pill'));

    const setPos = (cmp, p) => {
      p = Math.max(0, Math.min(100, p));
      cmp.style.setProperty('--pos', `${p}%`);
      cmp.querySelector('.kickoff-compare__handle').setAttribute('aria-valuenow', Math.round(p));
      cmp.dataset.pos = p;
    };

    pages.forEach((cmp) => {
      const handle = cmp.querySelector('.kickoff-compare__handle');
      const fromEvent = (e) => {
        const r = cmp.getBoundingClientRect();
        setPos(cmp, ((e.clientX - r.left) / r.width) * 100);
      };
      let dragging = false;
      handle.addEventListener('pointerdown', (e) => { dragging = true; handle.setPointerCapture(e.pointerId); e.preventDefault(); });
      handle.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
      ['pointerup', 'pointercancel'].forEach((ev) => handle.addEventListener(ev, () => { dragging = false; }));
      handle.addEventListener('keydown', (e) => {
        const cur = parseFloat(cmp.dataset.pos || '50');
        if (e.key === 'ArrowLeft') { e.preventDefault(); setPos(cmp, cur - 5); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setPos(cmp, cur + 5); }
        if (e.key === 'Home') { e.preventDefault(); setPos(cmp, 0); }
        if (e.key === 'End') { e.preventDefault(); setPos(cmp, 100); }
      });
      setPos(cmp, 50);
    });

    const showPage = (i) => {
      pages.forEach((cmp, idx) => {
        cmp.hidden = idx !== i;
        if (idx === i) { setPos(cmp, 50); cmp.querySelector('.kickoff-compare__scroll').scrollTop = 0; }
      });
      pills.forEach((pl, idx) => {
        pl.classList.toggle('is-active', idx === i);
        pl.setAttribute('aria-selected', idx === i ? 'true' : 'false');
      });
    };
    const wirePills = () => pills.forEach((pl, i) => { pl.onclick = () => showPage(i); });
    wirePills();

    // after images had a chance to load: drop pages that have no design image
    const prune = () => {
      const missingFinal = (cmp) => !cmp.querySelector('.kickoff-compare__final');
      const missingWire = (cmp) => !cmp.querySelector('.kickoff-compare__top img');
      const keep = pages.filter((cmp, i) => i === 0 || !missingFinal(cmp));
      pages.forEach((cmp, i) => { if (!keep.includes(cmp)) { cmp.remove(); pills[i].remove(); } });
      pills = pills.filter((pl) => pl.isConnected);
      pages = keep;
      pages.forEach((cmp) => cmp.classList.toggle('is-single', missingFinal(cmp) || missingWire(cmp)));
      pillsEl.hidden = pages.length < 2;
      wirePills();
      if (!pages.some((cmp) => !cmp.hidden)) showPage(0);
    };
    window.addEventListener('load', () => setTimeout(prune, 400), { once: true });

    // small nudge the first time it comes into view, so people see it moves
    if (!prefersReducedMotion) {
      const nudgeIo = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        nudgeIo.disconnect();
        const cmp = pages.find((c) => !c.hidden);
        if (!cmp || cmp.classList.contains('is-single')) return;
        let t0 = 0;
        const step = (t) => {
          const k = Math.min(1, (t - t0) / 1400);
          setPos(cmp, 50 + Math.sin(k * Math.PI * 2) * 14);
          if (k < 1) requestAnimationFrame(step); else setPos(cmp, 50);
        };
        setTimeout(() => requestAnimationFrame((t) => { t0 = t; step(t); }), 500);
      }, { threshold: 0.35 });
      nudgeIo.observe(web.querySelector('.kickoff-web__stage'));
    }
  }

  /* ---------- video: show a note if the file isn't uploaded yet ----------
     Play / pause uses only the browser's own control bar at the bottom. */
  document.querySelectorAll('.kickoff-video__player').forEach((video) => {
    const showMissing = () => {
      video.hidden = true;
      const msg = video.parentElement.querySelector('.kickoff-video__missing');
      if (msg) msg.hidden = false;
    };
    const src = video.querySelector('source');
    if (src) src.addEventListener('error', showMissing, { once: true });
    video.addEventListener('error', showMissing, { once: true });
    // the source may already have failed before the listeners above existed
    const checkNow = () => { if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) showMissing(); };
    checkNow();
    window.addEventListener('load', () => setTimeout(checkNow, 300), { once: true });
  });

  /* ---------- social media: focus-pull carousel ----------
     Every post keeps its own shape (stories and squares), so nothing is
     cropped. The post in the middle is sharp and full size; the others
     blur, shrink and fade by how far they are from the middle, updated on
     every scroll frame. Its title + description (data-title / data-text)
     show underneath. Native scroll snapping handles swipe / trackpad; the
     mouse can drag; arrows and keyboard step one post. It auto-advances
     every data-autoplay ms (8000 = 8 s, time to look and read) and loops,
     but waits while the mouse is over it or someone just used it. */
  const fpRoot = document.getElementById('kickoff-social');
  if (fpRoot) {
    const track = fpRoot.querySelector('.kickoff-fp__track');
    const cards = Array.from(track.querySelectorAll('.kickoff-fp__card'));
    const countEl = fpRoot.querySelector('.kickoff-fp__count');
    const bar = fpRoot.querySelector('.kickoff-fp__bar');
    const caption = fpRoot.querySelector('.kickoff-fp__caption');
    const titleEl = fpRoot.querySelector('.kickoff-fp__title');
    const textEl = fpRoot.querySelector('.kickoff-fp__text');
    const BLUR = 6;                       // px of blur one post away from the middle
    const autoplay = parseInt(fpRoot.dataset.autoplay, 10) || 0;
    const pad2 = (n) => (n < 10 ? '0' + n : String(n));
    let active = -1;
    let lastTouch = 0;                    // last time someone interacted
    let hovering = false;

    const showCaption = (i) => {
      const card = cards[i];
      countEl.innerHTML = `<b>${pad2(i + 1)}</b> / ${pad2(cards.length)}`;
      titleEl.textContent = card.dataset.title || '';
      textEl.textContent = card.dataset.text || '';
      caption.classList.remove('is-changing');
      void caption.offsetWidth;           // restart the fade-in
      caption.classList.add('is-changing');
    };

    const paint = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let nearest = 0;
      let best = Infinity;
      cards.forEach((card, i) => {
        const w = card.offsetWidth || 1;
        const center = card.offsetLeft + w / 2;
        const d = (center - mid) / w;     // distance in post widths
        const a = Math.min(Math.abs(d), 1);
        const blur = prefersReducedMotion ? 0 : Math.min(Math.abs(d), 2) * BLUR;
        card.style.transform = `scale(${(1 - 0.14 * a).toFixed(4)})`;
        card.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px) saturate(${(1 - 0.4 * a).toFixed(3)})` : 'none';
        card.style.opacity = (1 - 0.5 * a).toFixed(3);
        if (Math.abs(center - mid) < best) { best = Math.abs(center - mid); nearest = i; }
      });
      const max = track.scrollWidth - track.clientWidth;
      bar.style.setProperty('--fp-p', max > 0 ? (track.scrollLeft / max).toFixed(4) : '0');
      if (nearest !== active) { active = nearest; showCaption(active); }
    };

    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); };
    track.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // widths change as images load, so repaint then too
    cards.forEach((card) => { const img = card.querySelector('img'); if (img) img.addEventListener('load', onScroll); });

    const goTo = (i, smooth = true) => {
      i = (i + cards.length) % cards.length;   // loop around
      const card = cards[i];
      track.scrollTo({
        left: card.offsetLeft + card.offsetWidth / 2 - track.clientWidth / 2,
        behavior: smooth && !prefersReducedMotion ? 'smooth' : 'auto'
      });
    };
    const step = (dir) => { lastTouch = performance.now(); goTo(active + dir); };

    // start with the first post in the middle
    goTo(0, false);
    paint();
    window.addEventListener('load', () => { goTo(Math.max(active, 0), false); paint(); }, { once: true });

    fpRoot.querySelectorAll('.kickoff-fp__btn').forEach((btn) => {
      btn.addEventListener('click', () => step(parseInt(btn.dataset.step, 10)));
    });
    fpRoot.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    fpRoot.addEventListener('mouseenter', () => { hovering = true; });
    fpRoot.addEventListener('mouseleave', () => { hovering = false; lastTouch = performance.now(); });

    // mouse drag (touch and trackpads scroll natively)
    let drag = null;
    let justDragged = false;
    track.addEventListener('pointerdown', (e) => {
      lastTouch = performance.now();
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    });
    track.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) {
        drag.moved = true;
        track.classList.add('is-dragging');
        track.setPointerCapture(e.pointerId);
      }
      if (drag.moved) track.scrollLeft = drag.left - dx;
    });
    const endDrag = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      lastTouch = performance.now();
      if (moved) {
        justDragged = true;
        setTimeout(() => { justDragged = false; }, 0);
        track.classList.remove('is-dragging');
        goTo(active);
      }
    };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('wheel', () => { lastTouch = performance.now(); }, { passive: true });
    track.addEventListener('touchstart', () => { lastTouch = performance.now(); }, { passive: true });

    // click a side post = bring it to the middle
    cards.forEach((card, i) => card.addEventListener('click', (e) => {
      if (justDragged) { e.preventDefault(); return; }
      lastTouch = performance.now();
      goTo(i);
    }));

    // autoplay: only while on screen, not hovered, and nobody used it for a moment
    if (autoplay && cards.length > 1 && !prefersReducedMotion) {
      let onScreen = false;
      new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }, { threshold: 0.3 }).observe(fpRoot);
      setInterval(() => {
        if (!onScreen || hovering || document.hidden || performance.now() - lastTouch < autoplay) return;
        goTo(active + 1);
      }, autoplay);
    }
  }
});