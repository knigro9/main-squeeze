/* Hover and focus play immediately. On touch screens, playback follows the scroll. */
(() => {
  const cards = [...document.querySelectorAll('.celebrations .event-card')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hover = matchMedia('(hover:hover) and (pointer:fine)');
  const visibleCards = new Set();
  const visibleRatio = 0.38;

  const render = () => cards.forEach(card => {
    const active = hover.matches ? card.matches(':hover') : visibleCards.has(card);
    const playing = !document.hidden && !reduced.matches &&
      (active || card.matches(':focus-visible'));
    if (playing === card.classList.contains('is-performing')) return;

    card.classList.toggle('is-performing', playing);
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      splash.setCurrentTime(0);
      playing ? splash.unpauseAnimations() : splash.pauseAnimations();
    }
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target, intersectionRatio}) => {
      if (intersectionRatio >= visibleRatio) visibleCards.add(target);
      else visibleCards.delete(target);
    });
    render();
  }, { threshold: visibleRatio });

  cards.forEach(card => {
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      splash.pauseAnimations();
      splash.setCurrentTime(0);
    }
    observer.observe(card);
    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach(event => card.addEventListener(event, render));
  });

  reduced.addEventListener('change', render);
  hover.addEventListener('change', render);
  document.addEventListener('visibilitychange', render);
  render();
})();
