/* =====================================================================
   GreenWave — Brand Identity case study
   ---------------------------------------------------------------------
   CONTENTS
     01  Missing-image placeholder
     02  Missing-video message          (page section 09)
     03  Scroll reveal                  (every [data-reveal] element)
     04  Brand story word-by-word       (page section 02)
     05  Color palette accordion + copy (page section 03)
     06  Stationery carousel            (page section 07)
     07  Website design page switcher   (page section 08)
   Everything runs once the HTML has loaded.
   ===================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* ===================================================================
     01 · MISSING-IMAGE PLACEHOLDER
     If an image file isn't uploaded yet, replace it with a striped box
     that shows the image's alt text (styled by .gw-imgfallback).
     =================================================================== */
  document.querySelectorAll('img').forEach((img) => {
    const onError = () => {
      const div = document.createElement('div');
      div.className = 'gw-imgfallback';
      div.textContent = img.alt || 'Image coming soon';
      div.style.aspectRatio = getComputedStyle(img).aspectRatio || 'auto';
      img.replaceWith(div);
    };
    if (img.complete && img.naturalWidth === 0) onError();
    else img.addEventListener('error', onError, { once: true });
  });


  /* ===================================================================
     02 · MISSING-VIDEO MESSAGE
     Shows "Video coming soon" ONLY when the video file really isn't
     there. It asks the server for the file (fetch HEAD): a 404 means
     missing. It no longer guesses from the player's loading state —
     phones (iPhone / Android) load videos lazily, and that guess made
     mobile show "coming soon" even when the file was fine.
     =================================================================== */
  document.querySelectorAll('.gw-video__player').forEach((video) => {
    const msg = video.parentElement.querySelector('.gw-video__missing');
    const sources = Array.from(video.querySelectorAll('source'));
    let shown = false;
    const showMissing = () => {
      if (shown) return;
      shown = true;
      video.hidden = true;
      if (msg) msg.hidden = false;
    };

    // 1) the browser tried the last <source> and the file failed to load
    const lastSource = sources[sources.length - 1];
    if (lastSource) lastSource.addEventListener('error', showMissing, { once: true });

    // 2) double-check with the server: is the file actually there?
    const src = (lastSource && lastSource.getAttribute('src')) || video.getAttribute('src');
    if (src && window.fetch && location.protocol.startsWith('http')) {
      fetch(src, { method: 'HEAD', cache: 'no-store' })
        .then((res) => { if (res.status === 404) showMissing(); })
        .catch(() => { /* offline or blocked: leave the player as it is */ });
    }
  });


  /* ===================================================================
     03 · SCROLL REVEAL
     Adds .is-visible to each [data-reveal] element when it scrolls into
     view. data-delay="140" waits 140 ms before animating.
     =================================================================== */
  const revealTargets = document.querySelectorAll('[data-reveal]');
  if (prefersReducedMotion) {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty('--reveal-delay', entry.target.getAttribute('data-delay') || 0);
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    revealTargets.forEach((el) => revealObserver.observe(el));

    // anything already on screen at load (e.g. the hero) shows right away
    revealTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('is-visible');
    });
  }


  /* ===================================================================
     04 · BRAND STORY — WORD-BY-WORD REVEAL
     Wraps every word in <span class="kw"> and lights them up in order
     the first time the paragraph scrolls into view.
     =================================================================== */
  const storyText = document.getElementById('gw-story-text');
  if (storyText) {
    const words = storyText.textContent.trim().split(/\s+/);
    storyText.innerHTML = words.map((w) => `<span class="kw">${w}</span>`).join(' ');
    const wordEls = storyText.querySelectorAll('.kw');

    if (prefersReducedMotion) {
      wordEls.forEach((w) => w.classList.add('is-lit'));
    } else {
      const storyObserver = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        wordEls.forEach((w, i) => setTimeout(() => w.classList.add('is-lit'), i * 35));
        storyObserver.disconnect();
      }, { threshold: 0.4 });
      storyObserver.observe(storyText);
    }
  }


  /* ===================================================================
     05 · COLOR PALETTE — ACCORDION + COPY
     For each band: builds the HEX / RGB / CMYK values (click = copy),
     a "Copy HEX" button and a "Copy & open Figma" button.
     A web page can't write into Figma, so the Figma button copies the
     value and opens Figma in a new tab, ready to paste.
     Set FIGMA_URL to your own Figma file if you want it to open that.
     =================================================================== */
  const FIGMA_URL = 'https://www.figma.com/';

  // --- color conversions -------------------------------------------
  const hexToRgb = (hex) => {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgbToCmyk = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255;
    const k = 1 - Math.max(r, g, b);
    if (k === 1) return [0, 0, 0, 100];
    const c = (1 - r - k) / (1 - k);
    const m = (1 - g - k) / (1 - k);
    const y = (1 - b - k) / (1 - k);
    return [c, m, y, k].map((v) => Math.round(v * 100));
  };

  // --- "copied" toast ----------------------------------------------
  const toast = document.createElement('div');
  toast.className = 'gw-toast';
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

  // --- clipboard (with a fallback for older browsers) --------------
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
  const copyText = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    legacyCopy(text);
    return Promise.resolve();
  };

  // --- build each band ---------------------------------------------
  const colorBands = Array.from(document.querySelectorAll('.gw-color'));

  colorBands.forEach((band) => {
    const hex = band.dataset.hex;
    const rgb = hexToRgb(hex);
    const values = [
      ['HEX', hex.replace('#', '')],
      ['RGB', rgb.join(', ')],
      ['CMYK', rgbToCmyk(rgb).join(', ')]
    ];
    const details = band.querySelector('.gw-color__details');

    // values (click to copy)
    values.forEach(([label, val]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gw-value';
      btn.setAttribute('aria-label', `Copy ${label} ${val}`);
      btn.innerHTML = `<small>${label}</small><span>${val}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        copyText(label === 'HEX' ? hex : val).then(() => showToast(`${label} copied`));
      });
      details.appendChild(btn);
    });

    // buttons
    const actions = document.createElement('div');
    actions.className = 'gw-color__actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'gw-action';
    copyBtn.textContent = 'Copy HEX';
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyText(hex).then(() => showToast(`${hex} copied`));
    });

    const figmaBtn = document.createElement('button');
    figmaBtn.type = 'button';
    figmaBtn.className = 'gw-action';
    figmaBtn.textContent = 'Copy & open Figma';
    figmaBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      window.open(FIGMA_URL, '_blank', 'noopener'); // open first so popup blockers allow it
      copyText(hex).then(() => showToast(`${hex} copied — paste it in Figma`));
    });

    actions.append(copyBtn, figmaBtn);
    details.appendChild(actions);

    // vertical "GreenWave" word
    const side = document.createElement('span');
    side.className = 'gw-color__side';
    side.setAttribute('aria-hidden', 'true');
    side.textContent = 'GreenWave';
    band.appendChild(side);
  });

  // --- open one band at a time -------------------------------------
  const activateBand = (band) => {
    colorBands.forEach((b) => {
      const isOpen = b === band;
      b.classList.toggle('is-active', isOpen);
      b.querySelectorAll('button').forEach((btn) => { btn.tabIndex = isOpen ? 0 : -1; });
    });
  };

  colorBands.forEach((band) => {
    band.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') activateBand(band); });
    band.addEventListener('click', () => activateBand(band));
    band.addEventListener('focus', () => activateBand(band));
    band.addEventListener('keydown', (e) => {
      if (e.target !== band) return;
      const i = colorBands.indexOf(band);
      if (e.key === 'ArrowDown' && colorBands[i + 1]) { e.preventDefault(); colorBands[i + 1].focus(); }
      if (e.key === 'ArrowUp' && colorBands[i - 1]) { e.preventDefault(); colorBands[i - 1].focus(); }
    });
  });

  if (colorBands.length) activateBand(colorBands[0]);


  /* ===================================================================
     06 · STATIONERY CAROUSEL
     - Changes slide every data-interval ms (5000 = 5 s) and loops.
     - Direction (left -> right) is set in greenwave.css · 07.
     - The progress bar on the active dot drives the timing: when its
       CSS animation ends, the next slide shows. That's why hover/focus
       pauses everything automatically.
     - Slides whose image is missing are removed.
     =================================================================== */
  const carousel = document.getElementById('gw-carousel');
  if (carousel) {
    const interval = parseInt(carousel.dataset.interval, 10) || 5000;
    carousel.style.setProperty('--gw-interval', `${interval}ms`);

    const dotsEl = carousel.querySelector('.gw-carousel__dots');
    let slides = Array.from(carousel.querySelectorAll('.gw-slide'));
    let dots = [];
    let current = 0;

    const buildDots = () => {
      dotsEl.innerHTML = '';
      dots = slides.map((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'gw-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Slide ${i + 1} of ${slides.length}`);
        dot.addEventListener('click', () => goTo(i));
        dotsEl.appendChild(dot);
        return dot;
      });
    };

    const paintDots = () => {
      dots.forEach((dot, i) => {
        dot.classList.remove('is-active', 'is-done');
        dot.setAttribute('aria-selected', i === current ? 'true' : 'false');
        if (i === current) { void dot.offsetWidth; dot.classList.add('is-active'); } // restart the fill
        else if (i < current) dot.classList.add('is-done');
      });
    };

    function goTo(next) {
      if (slides.length < 2) return;
      next = (next + slides.length) % slides.length;
      if (next === current) { paintDots(); return; }

      const leaving = slides[current];
      leaving.classList.remove('is-active');
      leaving.classList.add('is-leaving');
      setTimeout(() => leaving.classList.remove('is-leaving'), 1000);

      slides[next].classList.add('is-active');
      current = next;
      paintDots();
    }

    const setup = () => {
      slides = slides.filter((s) => s.isConnected);
      if (!slides.some((s) => s.classList.contains('is-active')) && slides[0]) slides[0].classList.add('is-active');
      current = Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));
      buildDots();
      paintDots();
    };

    // 01 replaces broken images with .gw-imgfallback -> drop those slides
    const removeMissingSlides = () => {
      let removed = false;
      slides.forEach((s) => {
        if (s.querySelector('.gw-imgfallback')) { s.remove(); removed = true; }
      });
      if (removed) setup();
    };

    // next slide when the active dot finishes filling
    dotsEl.addEventListener('animationend', (e) => {
      if (e.animationName === 'gw-dot-fill' && !prefersReducedMotion) goTo(current + 1);
    });

    // pause while the mouse or keyboard focus is on the carousel
    ['mouseenter', 'focusin'].forEach((ev) => carousel.addEventListener(ev, () => carousel.classList.add('is-paused')));
    ['mouseleave', 'focusout'].forEach((ev) => carousel.addEventListener(ev, () => carousel.classList.remove('is-paused')));

    // swipe on touch screens (swipe left = next)
    let touchStartX = null;
    carousel.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 60) goTo(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    setup();
    window.addEventListener('load', () => setTimeout(removeMissingSlides, 400), { once: true });
    setTimeout(removeMissingSlides, 1500);
  }


  /* ===================================================================
     07 · WEBSITE DESIGN — PAGE SWITCHER
     Tabs, the arrows, the keyboard arrows and swipe all switch pages.
     data-dir="forward" / "back" on the stage tells the CSS which side
     the new page slides in from.
     =================================================================== */
  const webStage = document.getElementById('gw-web-stage');
  if (webStage) {
    const tabs = Array.from(document.querySelectorAll('.gw-web__tab'));
    const pages = Array.from(webStage.querySelectorAll('.gw-web__page'));
    const countEl = document.getElementById('gw-web-count');
    let currentPage = 0;

    const showPage = (next, focusTab) => {
      next = (next + pages.length) % pages.length;
      if (next === currentPage) return;

      webStage.dataset.dir = next < currentPage ? 'back' : 'forward';

      const leaving = pages[currentPage];
      leaving.classList.add('is-leaving');
      leaving.classList.remove('is-active');
      setTimeout(() => leaving.classList.remove('is-leaving'), 700);

      pages[next].classList.add('is-active');
      pages[next].querySelectorAll('.gw-web__frame').forEach((frame) => { frame.scrollTop = 0; });

      tabs.forEach((tab, i) => {
        const isActive = i === next;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        tab.tabIndex = isActive ? 0 : -1;
      });
      if (focusTab) tabs[next].focus();

      currentPage = next;
      if (countEl) countEl.textContent = `0${currentPage + 1} / 0${pages.length}`;
    };

    // tabs (click + left/right arrow keys)
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => showPage(i));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); showPage(currentPage + 1, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); showPage(currentPage - 1, true); }
      });
    });

    // previous / next buttons
    document.getElementById('gw-web-next').addEventListener('click', () => showPage(currentPage + 1));
    document.getElementById('gw-web-prev').addEventListener('click', () => showPage(currentPage - 1));

    // swipe on touch screens
    let touchStartX = null;
    webStage.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    webStage.addEventListener('touchend', (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 60) showPage(currentPage + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }
});