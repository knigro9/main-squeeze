/* Hover and focus play immediately. On touch screens, playback follows the scroll. */
(() => {
  const cards = [...document.querySelectorAll('.celebrations .event-card')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hover = matchMedia('(hover:hover) and (pointer:fine)');
  const visibleCards = new Set();
  const cardsAboveReplayPoint = new Set();
  const finishTimers = new Map();
  const visibleRatio = 0.38;
  const replayRatio = 0.64;

  function cancelFinish(card) {
    if (!finishTimers.has(card)) return;
    clearTimeout(finishTimers.get(card));
    finishTimers.delete(card);
    card.querySelectorAll('.splash-svg :is(animate, animateMotion)').forEach(animation => {
      animation.setAttribute('repeatCount', 'indefinite');
    });
  }

  function remainingLoopTime(card) {
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      const drops = [...splash.querySelectorAll('animate[attributeName="opacity"]')];
      const duration = parseFloat(drops[0].getAttribute('dur'));
      const lastDrop = Math.max(...drops.map(drop => parseFloat(drop.getAttribute('begin'))));
      const time = splash.getCurrentTime();
      const cycles = Math.floor(time / duration) + 1;
      // Finish all staggered drops from this splash before another cycle can start.
      splash.querySelectorAll('animate, animateMotion').forEach(animation => {
        animation.setAttribute('repeatCount', String(cycles));
      });
      return (cycles * duration + lastDrop - time) * 1000;
    }

    const artwork = card.querySelector('.just-us-clink-burst, .wf-whole, .party-inner-turn');
    const timing = artwork?.getAnimations()[0]?.effect.getComputedTiming();
    if (!timing || timing.localTime === null || timing.duration <= 0) return 0;
    return timing.duration - timing.localTime % timing.duration;
  }

  const render = () => cards.forEach(card => {
    const motionAllowed = !document.hidden && !reduced.matches;
    if (hover.matches || !motionAllowed) cancelFinish(card);

    const active = hover.matches
      ? card.matches(':hover')
      : visibleCards.has(card) || finishTimers.has(card);
    const playing = motionAllowed && (active || card.matches(':focus-visible'));
    if (playing === card.classList.contains('is-performing')) return;

    card.classList.toggle('is-performing', playing);
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      splash.setCurrentTime(0);
      playing ? splash.unpauseAnimations() : splash.pauseAnimations();
    }
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting, intersectionRatio, boundingClientRect, rootBounds}) => {
      const wasVisible = visibleCards.has(target);
      const clippedAtTop = boundingClientRect.top < (rootBounds?.top ?? 0);
      const returnRatio = rootBounds && rootBounds.height < boundingClientRect.height * replayRatio
        ? visibleRatio : replayRatio;
      const returning = cardsAboveReplayPoint.has(target) && intersectionRatio >= returnRatio;

      if (clippedAtTop && intersectionRatio < returnRatio) cardsAboveReplayPoint.add(target);
      else cardsAboveReplayPoint.delete(target);

      if (intersectionRatio < visibleRatio) visibleCards.delete(target);
      else if (!clippedAtTop || intersectionRatio >= returnRatio) visibleCards.add(target);

      if (!isIntersecting || visibleCards.has(target)) {
        cancelFinish(target);
      } else if (wasVisible && !hover.matches && target.classList.contains('is-performing')) {
        finishTimers.set(target, setTimeout(() => {
          cancelFinish(target);
          render();
        }, remainingLoopTime(target)));
      }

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
    threshold: [0, visibleRatio, replayRatio],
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

      splash.querySelectorAll('animate[attributeName="opacity"]').forEach(animation => {
        animation.setAttribute('fill', 'freeze');
      });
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
