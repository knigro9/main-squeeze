/* Touch screens play one pass per visit. Hover and focus play continuously on desktop. */
(() => {
  const cards = [...document.querySelectorAll('.celebrations .event-card')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hover = matchMedia('(min-width:1000px) and (hover:hover) and (pointer:fine)');
  const eligibleCards = new Set();
  const intersectingCards = new Set();
  const visibleArtwork = new Set();
  const readyCards = new Set(cards);
  const pendingCards = new Set();
  const visibleRatio = 0.38;
  const replayRatio = 0.64;
  const handoffPause = 300;
  let mobileCard;
  let finishTimer = null;
  let handoffTimer = null;

  function passDuration(card) {
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      const drops = [...splash.querySelectorAll('animate[attributeName="opacity"]')];
      const duration = parseFloat(drops[0].getAttribute('dur'));
      const lastDrop = Math.max(...drops.map(drop => parseFloat(drop.getAttribute('begin'))));
      return (duration + lastDrop) * 1000;
    }

    const artwork = card.querySelector('.just-us-clink-burst, .wf-whole, .party-inner-turn');
    if (!artwork) return 2600;
    // Read the declared duration; SVG getAnimations() can be empty on the first frame.
    const duration = getComputedStyle(artwork).animationDuration.split(',')[0].trim();
    const milliseconds = parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000);
    return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : 2600;
  }

  function setPlayback(card, playing, once = false) {
    if (playing === card.classList.contains('is-performing')) return;
    card.classList.toggle('is-performing', playing);
    const splash = card.querySelector('.splash-svg');
    if (splash) {
      splash.pauseAnimations?.();
      splash.querySelectorAll('animate, animateMotion').forEach(animation => {
        animation.setAttribute('repeatCount', once ? '1' : 'indefinite');
      });
      splash.setCurrentTime?.(0);
      if (playing) splash.unpauseAnimations?.();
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
    readyCards.delete(card);
    setPlayback(card, true, true);
    finishTimer = setTimeout(() => {
      stopMobileCard();
      handoffTimer = setTimeout(() => {
        handoffTimer = null;
        render();
      }, handoffPause);
    }, passDuration(card));
  }

  function render() {
    const motionAllowed = !document.hidden && !reduced.matches;
    if (hover.matches || !motionAllowed) {
      if (eligibleCards.has(mobileCard) && visibleArtwork.has(mobileCard)) {
        readyCards.add(mobileCard);
        pendingCards.add(mobileCard);
      }
      stopMobileCard();
      clearTimeout(handoffTimer);
      handoffTimer = null;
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
    if (mobileCard || handoffTimer !== null) return;

    const next = pendingCards.values().next().value;
    if (next) startMobileCard(next);
  }

  const observer = new IntersectionObserver(entries => {
    const changedCards = new Set();
    for (const {target, isIntersecting, intersectionRatio, boundingClientRect, rootBounds} of entries) {
      if (target.hasAttribute('data-card-art')) {
        const card = target.closest('.event-card');
        changedCards.add(card);
        if (isIntersecting) {
          visibleArtwork.add(card);
        } else {
          visibleArtwork.delete(card);
          // Card edges can cross a percentage threshold without the artwork leaving.
          readyCards.add(card);
        }
        continue;
      }

      changedCards.add(target);
      if (isIntersecting) intersectingCards.add(target);
      else intersectingCards.delete(target);

      const clippedAtTop = boundingClientRect.top < (rootBounds?.top ?? 0);
      const roomForReplay = rootBounds && rootBounds.height >= boundingClientRect.height * replayRatio;
      const requiredRatio = clippedAtTop && roomForReplay ? replayRatio : visibleRatio;
      if (intersectionRatio >= requiredRatio) eligibleCards.add(target);
      else eligibleCards.delete(target);
    }

    changedCards.forEach(card => {
      if (readyCards.has(card) && eligibleCards.has(card) && visibleArtwork.has(card)) {
        pendingCards.add(card);
      } else {
        pendingCards.delete(card);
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
      splash.pauseAnimations?.();
      syncSplashSpeed();
      splash.setCurrentTime?.(0);
      hover.addEventListener('change', syncSplashSpeed);
    }
    observer.observe(card);
    observer.observe(card.querySelector('[data-card-art]'));
    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach(event => card.addEventListener(event, render));
  });

  reduced.addEventListener('change', render);
  hover.addEventListener('change', render);
  document.addEventListener('visibilitychange', render);
  render();
})();
