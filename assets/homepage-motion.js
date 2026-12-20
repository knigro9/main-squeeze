/* Hover and focus play immediately. On touch screens, playback follows the scroll. */
(() => {
  const cards = [...document.querySelectorAll('.celebrations .event-card')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hover = matchMedia('(hover:hover) and (pointer:fine)');
  const visibleCards = new Set();
  const intersectingCards = new Set();
  const pendingCards = new Set();
  const cardsAboveReplayPoint = new Set();
  const visibleRatio = 0.38;
  const replayRatio = 0.64;
  let mobileCard;
  let finishTimer = null;

  function cancelFinish() {
    if (finishTimer === null) return;
    clearTimeout(finishTimer);
    finishTimer = null;
    mobileCard.querySelectorAll('.splash-svg :is(animate, animateMotion)').forEach(animation => {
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
    if (!timing || timing.duration <= 0) return 0;
    return timing.duration - (timing.localTime ?? 0) % timing.duration;
  }

  function setPlayback(card, playing) {
    if (!card || playing === card.classList.contains('is-performing')) return;
    card.classList.toggle('is-performing', playing);
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      splash.setCurrentTime(0);
      playing ? splash.unpauseAnimations() : splash.pauseAnimations();
    }
  }

  function startMobileCard(card) {
    cancelFinish();
    setPlayback(mobileCard, false);
    // Commit the still frame before restarting an animation on the same card.
    if (card && card === mobileCard) void card.offsetWidth;
    mobileCard = card;
    pendingCards.delete(card);
    setPlayback(card, true);
  }

  function nextMobileCard() {
    return cards.find(card => card.matches(':focus-visible')) ??
      pendingCards.values().next().value ??
      (visibleCards.has(mobileCard) ? mobileCard : visibleCards.values().next().value);
  }

  function render() {
    const motionAllowed = !document.hidden && !reduced.matches;
    if (hover.matches || !motionAllowed) {
      if (mobileCard) startMobileCard();
      cards.forEach(card => {
        setPlayback(card, motionAllowed && (card.matches(':hover') || card.matches(':focus-visible')));
      });
      return;
    }

    // A pointer change can leave a desktop hover animation running.
    cards.forEach(card => {
      if (card !== mobileCard) setPlayback(card, false);
    });

    let next = nextMobileCard();
    if (next !== mobileCard && !intersectingCards.has(mobileCard)) {
      startMobileCard(next);
      next = nextMobileCard();
    }

    if (next === mobileCard) {
      cancelFinish();
    } else if (finishTimer === null) {
      finishTimer = setTimeout(() => {
        startMobileCard(nextMobileCard());
        render();
      }, remainingLoopTime(mobileCard));
    }
  }

  const observer = new IntersectionObserver(entries => {
    let replayCurrent = false;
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

      if (isIntersecting) intersectingCards.add(target);
      else intersectingCards.delete(target);

      if (!visibleCards.has(target)) pendingCards.delete(target);
      else if (!wasVisible || returning) pendingCards.add(target);

      if (returning && target === mobileCard) replayCurrent = true;
    });

    if (replayCurrent && !hover.matches && !reduced.matches && !document.hidden) {
      startMobileCard(mobileCard);
    }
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
