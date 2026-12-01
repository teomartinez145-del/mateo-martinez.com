// ================================================================
// Yale School of Art — site interactions
// ================================================================
// Sections in this file, top to bottom:
//   1. toggleQuickLinks()          — opens/closes the Quick Links panel
//   2. DOMContentLoaded block      — mobile nav toggle + scroll-reveal
//   3. "Coming soon" stub links    — popup badge for any <a href="#">
//   4. Public Events calendar      — real 2026 months + 2027 stub
//   5. Back to portfolio button    — hide-on-scroll-down (Home page only)
// ================================================================
//
// Mobile nav toggle, Quick Links panel, scroll reveal.

function toggleQuickLinks() {
  const panel = document.getElementById("quickLinksPanel");
  const btn = document.querySelector(".quick-links-btn");
  const isOpen = panel.classList.toggle("open");
  btn.setAttribute("aria-expanded", isOpen);

  // On small screens, the mobile nav and Quick Links share the header —
  // keep only one open at a time so they never overlap.
  if (isOpen) {
    const menuToggle = document.getElementById("menuToggle");
    const navMenu = document.getElementById("navMenu");
    if (navMenu && navMenu.classList.contains("open") && window.innerWidth < 1024) {
      navMenu.classList.remove("open");
      menuToggle.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navMenu");
  const quickPanel = document.getElementById("quickLinksPanel");
  const quickBtn = document.querySelector(".quick-links-btn");

  menuToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("open");
    menuToggle.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", isOpen);

    if (isOpen && quickPanel.classList.contains("open")) {
      quickPanel.classList.remove("open");
      quickBtn.setAttribute("aria-expanded", "false");
    }
  });

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll(".reveal");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in-view"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  revealEls.forEach((el) => observer.observe(el));
});

// ----- "Coming soon" stub-link treatment -----
// Any <a href="#"> is a placeholder page we haven't built yet. Instead of
// jumping to the top of the page, clicking it pops a small art-doodle tag
// near the link. Real links (index.html, mailto:, in-page anchors like
// #soa/#bulletin/#calendar) are untouched — their href is never the bare "#".
(() => {
  let badgeTimer = null;

  function showComingSoon(linkEl, clickX, clickY) {
    let badge = document.querySelector(".coming-soon-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "coming-soon-badge";
      badge.innerHTML =
        '<span class="mark-icon" aria-hidden="true">&#9998;</span><span>Coming soon</span>';
      document.body.appendChild(badge);
    }

    clearTimeout(badgeTimer);
    badge.classList.remove("hide");

    const rect = linkEl.getBoundingClientRect();
    const x = typeof clickX === "number" ? clickX : rect.left + rect.width / 2;
    const y = typeof clickY === "number" ? clickY : rect.top;

    // Keep the badge fully on-screen near the click/link.
    const badgeWidth = 150;
    const left = Math.min(Math.max(x - badgeWidth / 2, 12), window.innerWidth - badgeWidth - 12);
    const top = Math.max(y - 46, 12);
    badge.style.left = `${left}px`;
    badge.style.top = `${top}px`;

    requestAnimationFrame(() => badge.classList.add("show"));

    linkEl.classList.remove("stub-pulse");
    void linkEl.offsetWidth; // restart the pulse if clicked again quickly
    linkEl.classList.add("stub-pulse");

    badgeTimer = setTimeout(() => {
      badge.classList.remove("show");
      badge.classList.add("hide");
    }, 1300);
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href="#"]');
    if (!link) return;
    e.preventDefault();
    showComingSoon(link, e.clientX, e.clientY);
  });
})();

// ----- Public Events calendar: real 2026 months + 2027 coming-soon -----
// Only runs on the Public Events page (guarded by #calGrid existing).
(() => {
  const grid = document.getElementById("calGrid");
  if (!grid) return;

  const CAL_YEAR = 2026;
  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  // monthIndex is 0-based (January = 0, December = 11)
  const EVENTS = {
    6: [{ day: 29, label: "Origins Part II" }], // July 2026
  };

  const label = document.getElementById("calLabel");
  const prevBtn = document.getElementById("calPrev");
  const nextBtn = document.getElementById("calNext");
  const comingSoon = document.getElementById("calComingSoon");
  const subscribeBtn = document.getElementById("calSubscribe");
  const backBtn = document.getElementById("calBack");

  let monthIndex = 6; // open on July, where this year's real event lives
  let showingNextYear = false;

  function renderMonth() {
    grid.querySelectorAll(".day-cell").forEach((el) => el.remove());

    const firstWeekday = new Date(CAL_YEAR, monthIndex, 1).getDay();
    const daysInMonth = new Date(CAL_YEAR, monthIndex + 1, 0).getDate();
    const monthEvents = EVENTS[monthIndex] || [];
    const frag = document.createDocumentFragment();

    for (let i = 0; i < firstWeekday; i++) {
      const cell = document.createElement("div");
      cell.className = "day-cell empty";
      frag.appendChild(cell);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement("div");
      const event = monthEvents.find((e) => e.day === day);
      if (event) {
        cell.className = "day-cell event";
        cell.innerHTML = `${day}<br><span>&ldquo;${event.label}&rdquo;</span>`;
      } else {
        cell.className = "day-cell";
        cell.textContent = String(day);
      }
      frag.appendChild(cell);
    }

    grid.appendChild(frag);
    label.textContent = `${MONTH_NAMES[monthIndex]} ${CAL_YEAR}`;
  }

  function showRealMonth() {
    showingNextYear = false;
    grid.hidden = false;
    comingSoon.hidden = true;
    subscribeBtn.hidden = false;
    prevBtn.disabled = monthIndex === 0;
    nextBtn.disabled = false;
    renderMonth();
  }

  function showComingSoonYear() {
    showingNextYear = true;
    grid.hidden = true;
    comingSoon.hidden = false;
    subscribeBtn.hidden = true;
    label.textContent = "2027";
    prevBtn.disabled = false;
    nextBtn.disabled = true;
  }

  prevBtn.addEventListener("click", () => {
    if (showingNextYear) {
      monthIndex = 11;
      showRealMonth();
      return;
    }
    if (monthIndex > 0) {
      monthIndex -= 1;
      showRealMonth();
    }
  });

  nextBtn.addEventListener("click", () => {
    if (showingNextYear) return;
    if (monthIndex < 11) {
      monthIndex += 1;
      showRealMonth();
    } else {
      showComingSoonYear();
    }
  });

  if (backBtn) {
    backBtn.addEventListener("click", () => {
      monthIndex = 11;
      showRealMonth();
    });
  }

  showRealMonth();
})();

// ----- Back to portfolio button -----
// Only present on the Home page (guarded by #portfolioBtn existing).
//   - Drops in with a little bounce once the page has settled (.is-ready),
//     instead of just appearing instantly.
//   - Hides on scroll down, reappears on scroll up.
//   - Always shown near the very top of the page, and ignores the tiny
//     scroll jitters trackpads/phones produce so it doesn't flicker.
//   - Scroll work is throttled to one check per animation frame.
(() => {
  const btn = document.getElementById("portfolioBtn");
  if (!btn) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Entrance animation: wait for the page to paint, then drop the button in.
  if (prefersReducedMotion) {
    btn.classList.add("is-ready");
  } else {
    requestAnimationFrame(() => {
      setTimeout(() => btn.classList.add("is-ready"), 250);
    });
  }

  const TOP_ZONE = 40; // always visible while this close to the top
  const MIN_DELTA = 6; // ignore scroll moves smaller than this (jitter)

  let lastY = window.scrollY;
  let ticking = false;

  function update() {
    const y = window.scrollY;

    if (y <= TOP_ZONE) {
      btn.classList.remove("is-hidden");
      lastY = y;
      ticking = false;
      return;
    }

    const delta = y - lastY;
    if (Math.abs(delta) >= MIN_DELTA) {
      // scrolling down → hide, scrolling up → show
      btn.classList.toggle("is-hidden", delta > 0);
      lastY = y;
    }
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true }
  );
})();