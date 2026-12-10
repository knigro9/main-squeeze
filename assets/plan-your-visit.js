
const tabs = [...document.querySelectorAll('.key-tab')];
const panel = document.getElementById('picks');
const picks = document.querySelector('.key-picks-grid');
const names = {
  Coffee: 'Coffee spot',
  Bars: 'Favorite bar',
  Food: 'Favorite restaurant',
  'Around town': 'Favorite stop'
};
function selectTab(tab) {
  if (tab.getAttribute('aria-selected') === 'true') return;
  tabs.forEach(item => {
    item.setAttribute('aria-selected', String(item === tab));
    item.tabIndex = item === tab ? 0 : -1;
    item.classList.remove('just-selected');
  });
  tab.classList.add('just-selected');
  panel.setAttribute('aria-labelledby', tab.id);
  document.getElementById('category-title').textContent = tab.dataset.category;
  document.querySelectorAll('.venue-placeholder').forEach(place => {
    place.textContent = names[tab.dataset.category];
  });
  picks.classList.remove('is-changing');
  void picks.offsetWidth;
  picks.classList.add('is-changing');
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
});
