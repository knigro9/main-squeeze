/* Touch screens play one pass per visit. Hover and focus play continuously on desktop. */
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

  function passDuration(card) {
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      const drops = [...splash.querySelectorAll('animate[attributeName="opacity"]')];
      const duration = parseFloat(drops[0].getAttribute('dur'));
      const lastDrop = Math.max(...drops.map(drop => parseFloat(drop.getAttribute('begin'))));
      return (duration + lastDrop) * 1000;
    }

    const artwork = card.querySelector('.just-us-clink-burst, .wf-whole, .party-inner-turn');
    return artwork?.getAnimations()[0]?.effect.getComputedTiming().duration ?? 0;
  }

  function setPlayback(card, playing, once = false) {
    if (playing === card.classList.contains('is-performing')) return;
    card.classList.toggle('is-performing', playing);
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      splash.pauseAnimations();
      splash.querySelectorAll('animate, animateMotion').forEach(animation => {
        animation.setAttribute('repeatCount', once ? '1' : 'indefinite');
      });
      splash.setCurrentTime(0);
      if (playing) splash.unpauseAnimations();
    }
  }

  function stopMobileCard() {
    if (!mobileCard) return;
    clearTimeout(finishTimer);
    finishTimer = null;
    setPlayback(mobileCard, false);
    mobileCard = undefined;
  }

  function startMobileCard(card) {
    mobileCard = card;
    pendingCards.delete(card);
    setPlayback(card, true, true);
    finishTimer = setTimeout(() => {
      stopMobileCard();
      render();
    }, passDuration(card));
  }

  function render() {
    const motionAllowed = !document.hidden && !reduced.matches;
    if (hover.matches || !motionAllowed) {
      if (visibleCards.has(mobileCard)) pendingCards.add(mobileCard);
      stopMobileCard();
      cards.forEach(card => {
        setPlayback(card, motionAllowed && (card.matches(':hover') || card.matches(':focus-visible')));
      });
      return;
    }

    // A pointer change can leave a desktop hover animation running.
    cards.forEach(card => {
      if (card !== mobileCard) setPlayback(card, false);
    });

    if (mobileCard && !intersectingCards.has(mobileCard)) stopMobileCard();
    if (mobileCard) return;

    const next = pendingCards.values().next().value;
    if (next) startMobileCard(next);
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

      if (!visibleCards.has(target)) {
        pendingCards.delete(target);
      } else if (!wasVisible || returning) {
        pendingCards.add(target);
        if (target === mobileCard) replayCurrent = true;
      }
    });

    if (replayCurrent && !hover.matches && !reduced.matches && !document.hidden) {
      const returningCard = mobileCard;
      stopMobileCard();
      // Commit the still frame before replaying the same card from the start.
      void returningCard.offsetWidth;
      startMobileCard(returningCard);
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
