const album = document.querySelector('.album');
const scene = document.querySelector('.scene');
const main = document.querySelector('main');
const caption = document.querySelector('.flip-caption');
const description = document.getElementById('face-description');
const pointer = matchMedia('(hover:hover) and (pointer:fine)');

function updateCaption() {
  caption.textContent = album.getAttribute('aria-pressed') === 'true'
    ? 'back to the cover' : pointer.matches && innerWidth > 700 ? 'click to flip' : 'tap to flip';
}
function fit() {
  const headerBottom = document.querySelector('.header').getBoundingClientRect().bottom;
  const mainStyle = getComputedStyle(main);
  const verticalSpace = innerHeight - headerBottom - parseFloat(mainStyle.paddingTop) - parseFloat(mainStyle.paddingBottom);
  const horizontalSpace = main.getBoundingClientRect().width * .9;
  scene.style.width = Math.max(140, Math.min(640, horizontalSpace, verticalSpace * .94)) + 'px';
}
function flip() {
  const back = album.getAttribute('aria-pressed') !== 'true';
  album.setAttribute('aria-pressed', String(back));
  album.setAttribute('aria-label', back ? 'Turn record back to the Just Us cover' : 'Turn record over to see the set list');
  description.textContent = back
    ? 'The set list. ' + [...document.querySelectorAll('.track')].map(track => track.innerText.replace(/\s+/g, ' ').trim()).join('. ') + '. Songs for our elopement.'
    : 'Just Us. Our elopement. June 10, 2027. For the record, we do. Main Squeeze Records.';
  updateCaption();
}
album.addEventListener('click', flip);
caption.addEventListener('click', flip);
pointer.addEventListener('change', updateCaption);
window.addEventListener('resize', () => { fit(); updateCaption(); });
document.fonts.ready.then(fit);
updateCaption();
fit();
