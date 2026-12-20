/* Hover and focus play immediately. On touch screens, playback follows the scroll. */
(() => {
  const cards = [...document.querySelectorAll('.celebrations .event-card')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hover = matchMedia('(hover:hover) and (pointer:fine)');
  const visibleCards = new Set();
  const cardsAboveReplayPoint = new Set();
  const visibleRatio = 0.38;
  const replayRatio = 0.64;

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
    entries.forEach(({target, intersectionRatio, boundingClientRect, rootBounds}) => {
      const clippedAtTop = boundingClientRect.top < (rootBounds?.top ?? 0);
      const returnRatio = rootBounds && rootBounds.height < boundingClientRect.height * replayRatio
        ? visibleRatio : replayRatio;
      const returning = cardsAboveReplayPoint.has(target) && intersectionRatio >= returnRatio;

      if (clippedAtTop && intersectionRatio < returnRatio) cardsAboveReplayPoint.add(target);
      else cardsAboveReplayPoint.delete(target);

      if (intersectionRatio < visibleRatio) visibleCards.delete(target);
      else if (!clippedAtTop || intersectionRatio >= returnRatio) visibleCards.add(target);

      if (returning && !hover.matches && target.classList.contains('is-performing')) {
        // Apply the still frame before re-adding the class so the CSS animations restart.
        target.classList.remove('is-performing');
        void target.offsetWidth;
      }
    });
    render();
  }, {
    // The fixed mobile masthead covers the first 64 pixels of the viewport.
    rootMargin: '-64px 0px 0px',
    threshold: [visibleRatio, replayRatio],
  });

  cards.forEach(card => {
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      // Keep the SVG splash at the same pace as the other card animations.
      const timings = [...splash.querySelectorAll('animate, animateMotion')].map(animation => ({
        animation,
        duration: parseFloat(animation.getAttribute('dur')),
        delay: parseFloat(animation.getAttribute('begin')),
      }));
      const syncSplashSpeed = () => {
        const scale = Number(getComputedStyle(splash).getPropertyValue('--card-time-scale')) || 1;
        timings.forEach(({animation, duration, delay}) => {
          animation.setAttribute('dur', `${(duration * scale).toFixed(3)}s`);
          animation.setAttribute('begin', `${(delay * scale).toFixed(3)}s`);
        });
      };

      splash.pauseAnimations();
      syncSplashSpeed();
      splash.setCurrentTime(0);
      hover.addEventListener('change', syncSplashSpeed);
    }
    observer.observe(card);
    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach(event => card.addEventListener(event, render));
  });

  reduced.addEventListener('change', render);
  hover.addEventListener('change', render);
  document.addEventListener('visibilitychange', render);
  render();
})();
