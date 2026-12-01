document.addEventListener('DOMContentLoaded', () => {
  // Text-hiding animations only switch on once this script is running.
  // If about.js fails to load, every card simply stays visible.
  document.documentElement.classList.add('anim-ready');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     IMAGE FALLBACKS
  ========================================================= */
  function applyImageFallback(img, message) {
    const div = document.createElement('div');
    div.className = 'image-fallback';
    div.textContent = message;
    img.replaceWith(div);
  }

  function watchImage(img, onError) {
    if (img.complete && img.naturalWidth === 0) {
      onError();
      return;
    }
    img.addEventListener('error', onError, { once: true });
  }

  const profilePhotoImg = document.querySelector('.profile-photo');
  if (profilePhotoImg) watchImage(profilePhotoImg, () => applyImageFallback(profilePhotoImg, 'Photo coming soon'));

  /* =========================================================
     Scroll reveal — cards fade/slide up in a cascade as each one
     enters the viewport. Cards in the same row stagger together.
  ========================================================= */
  const cards = Array.from(document.querySelectorAll('.reveal-card'));
  if (!cards.length) return;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    cards.forEach((card) => card.classList.add('is-visible'));
    return;
  }

  const groups = new Map();
  cards.forEach((card) => {
    const parent = card.parentElement;
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(card);
  });

  groups.forEach((groupCards) => {
    groupCards.forEach((card, i) => {
      card.style.transitionDelay = `${i * 0.12}s`;
    });
  });

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
  );

  cards.forEach((card) => observer.observe(card));
});