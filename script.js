const masthead = document.querySelector('.site-masthead');
const menuToggle = masthead.querySelector('.site-menu-toggle');
const siteNavigation = masthead.querySelector('.site-navigation');
const mobileMenu = matchMedia('(max-width: 999px)');

function setMenuOpen(open) {
  siteNavigation.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

masthead.dataset.menuReady = '';
menuToggle.addEventListener('click', () => {
  setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
});

siteNavigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenuOpen(false);
});

document.addEventListener('click', (event) => {
  if (!masthead.contains(event.target)) setMenuOpen(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || menuToggle.getAttribute('aria-expanded') !== 'true') return;
  setMenuOpen(false);
  menuToggle.focus();
});

mobileMenu.addEventListener('change', () => {
  if (mobileMenu.matches && siteNavigation.contains(document.activeElement)) menuToggle.focus();
  setMenuOpen(false);
});
