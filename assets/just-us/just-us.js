const album = document.querySelector('.album');
const scene = document.querySelector('.scene');
const main = document.querySelector('.record-screen') || document.querySelector('main');
const caption = document.querySelector('.flip-caption');
const description = document.getElementById('face-description');
const mobileSoundtrack = document.querySelector('.mobile-soundtrack');
const tracks = [...document.querySelectorAll('.back .track')].map(track => ({
  title: track.querySelector('.track-title').textContent.replace(/\s+/g, ' ').trim(),
  artist: track.querySelector('.track-artist').textContent.trim()
}));
for (const track of tracks) {
  const item = document.createElement('li');
  for (const [className, text] of [['song-name', track.title], ['song-artist', track.artist]]) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    item.append(span);
  }
  mobileSoundtrack.append(item);
}
const compactLandscape = matchMedia('(min-width:701px) and (max-width:999px) and (max-height:500px)');

const touchCue = matchMedia('(hover:none), (pointer:coarse), (max-width:700px)');
function updateCaption() {
  const back = album.getAttribute('aria-pressed') === 'true';
  const verb = touchCue.matches ? 'tap' : 'click';
  caption.querySelector('.flip-text').textContent = back ? verb + ' to flip back' : verb + ' to flip';
}
function fit() {
  const headerBottom = document.querySelector('.header').getBoundingClientRect().bottom + window.scrollY;
  const screenTop = main.getBoundingClientRect().top + window.scrollY;
  main.style.setProperty('--record-masthead-height', screenTop + 'px');
  const mainStyle = getComputedStyle(main);
  const verticalSpace = innerHeight - headerBottom - parseFloat(mainStyle.paddingTop) - parseFloat(mainStyle.paddingBottom) - 93;
  const horizontalSpace = main.getBoundingClientRect().width * .9;
  const fittedWidth = Math.max(140, Math.min(640, horizontalSpace, verticalSpace * .94));
  scene.style.width = (compactLandscape.matches ? Math.min(horizontalSpace, Math.max(320, fittedWidth)) : fittedWidth) + 'px';
}
function flip() {
  const back = album.getAttribute('aria-pressed') !== 'true';
  album.setAttribute('aria-pressed', String(back));
  album.setAttribute('aria-label', back ? 'Turn record back to the Just Us cover' : 'Turn record over to see the set list');
  description.textContent = back
    ? 'Just Us. Kat and Ben kissing in front of a lit parrot sign. The set list. ' + tracks.map(track => track.title + ' by ' + track.artist).join('. ') + '.'
    : 'Just Us. Our elopement. June 10, 2027. For the record, we do. Main Squeeze Records.';
  mobileSoundtrack.hidden = !back;
  updateCaption();
}
album.addEventListener('click', flip);
caption.addEventListener('click', flip);
window.addEventListener('resize', () => { fit(); updateCaption(); });
document.fonts.ready.then(fit);
updateCaption();
fit();
