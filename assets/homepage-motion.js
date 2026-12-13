/* Hover and keyboard focus play immediately; leaving restores the still artwork. */
(() => {
 const cards = [...document.querySelectorAll('.celebrations .event-card')];
 const reduced = matchMedia('(prefers-reduced-motion:reduce)');
 const hover = matchMedia('(hover:hover) and (pointer:fine)');
 const render = () => cards.forEach(card => {
  const playing = !document.hidden && !reduced.matches &&
   ((hover.matches && card.matches(':hover')) || card.matches(':focus-visible'));
  if (playing === card.classList.contains('is-performing')) return;
  card.classList.toggle('is-performing', playing);
  const splash = card.querySelector('.splash-svg');
  if (splash) {
   splash.setCurrentTime(0);
   playing ? splash.unpauseAnimations() : splash.pauseAnimations();
  }
 });
 cards.forEach(card => {
  const splash = card.querySelector('.splash-svg');
  if (splash) { splash.pauseAnimations(); splash.setCurrentTime(0); }
  ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach(event => card.addEventListener(event, render));
 });
 reduced.addEventListener('change', render);
 hover.addEventListener('change', render);
 document.addEventListener('visibilitychange', render);
 render();
})();
