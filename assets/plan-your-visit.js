
const tabs = [...document.querySelectorAll('.key-tab')];
const panel = document.getElementById('picks');
const picks = document.querySelector('.key-picks-grid');
const recommendations = {
  "Coffee": [
    {
      "picks": [
        {
          "name": "Cocoa Cinnamon",
          "url": "https://littlewaves.coffee/pages/orderccpickup",
          "note": "Get a Dr. Durham, a copy of The Indy, and sit outside to people watch. Don’t sleep on their sipping chocolate."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Perfect Lovers",
          "url": "https://www.perfectlovers.org/",
          "note": "Carrie makes a mean maple latte. Grab a donut or breakfast sando at Redstart next door."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "The Durham Hotel",
          "url": "https://www.thedurham.com/coffee-bar/",
          "note": "DELICIOUS lattes. Their summer coffee soda is famous ’round these parts."
        }
      ],
      "honorable": {
        "name": "Soif",
        "url": "https://www.discoverdurham.com/directory/soif/"
      }
    }
  ],
  "Bars": [
    {
      "picks": [
        {
          "name": "Delafia",
          "url": "https://www.delafiabar.com/",
          "note": "Sit at the bar and let them choose for you."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Green Room",
          "url": "https://www.greenroomdurham.com/",
          "note": "Pool hall & neighborhood bar."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Surf Club",
          "url": "https://downtowndurham.com/directory/surf-club/",
          "note": "You already know. We love this spot so much. I proposed to Ben here!"
        }
      ],
      "honorable": {
        "name": "Soif",
        "url": "https://www.discoverdurham.com/directory/soif/"
      }
    }
  ],
  "Food": [
    {
      "picks": [
        {
          "name": "Ideal’s",
          "url": "https://idealsdeli.com/",
          "note": "Worth the wait. The Primo & Chopped Cheese are insane."
        },
        {
          "name": "Rose’s",
          "url": "https://rosesdurham.com/",
          "note": "Katsu sandwich, buns, ramen. Do not leave the building without getting an ice cream sandwich."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Taqueria La Becerrita",
          "url": "https://www.discoverdurham.com/directory/taqueria-la-becerrita/",
          "note": "Al pastor is delicious but their birria is best in town."
        },
        {
          "name": "Mateo",
          "url": "https://mateotapas.com/",
          "note": "Spanish tapas."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Little Bull",
          "url": "https://littlebullnc.com/",
          "note": "Shareable plates."
        }
      ],
      "honorable": {
        "name": "Pizzeria Toro",
        "url": "https://www.pizzeriatoro.com/"
      }
    }
  ],
  "Around town": [
    {
      "picks": [
        {
          "name": "American Tobacco Trail",
          "url": "https://www.dprplaymore.org/596/American-Tobacco-Trail",
          "note": "Walk, run or ride."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Hunky Dory",
          "url": "https://hunkydoryvinyl.com/durham",
          "note": "Records & beer."
        }
      ]
    },
    {
      "picks": [
        {
          "name": "Carolina Theatre",
          "url": "https://carolinatheatre.org/",
          "note": "Films, live music & shows."
        }
      ],
      "honorable": {
        "name": "Durham Farmers’ Market",
        "url": "https://www.durhamfarmersmarket.com/"
      }
    }
  ]
};
function makeVenueLink(venue) {
  const link = document.createElement('a');
  link.className = 'venue-link';
  link.href = venue.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = venue.name;
  return link;
}
function makeText(tag, className, value) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = value;
  return el;
}
function renderRecommendations(category) {
  picks.dataset.category = category;
  const columns = picks.querySelectorAll('.pick-entries');
  recommendations[category].forEach((group, index) => {
    const column = columns[index];
    column.replaceChildren();
    group.picks.forEach(venue => {
      const entry = document.createElement('div');
      entry.className = 'pick-entry';
      if (venue.label) entry.append(makeText('p', 'meal-label', venue.label));
      const place = document.createElement('p');
      place.className = 'place';
      place.append(makeVenueLink(venue));
      entry.append(place);
      if (venue.note) entry.append(makeText('p', 'note', venue.note));
      column.append(entry);
    });
    if (group.honorable) {
      const mention = document.createElement('p');
      mention.className = 'honorable-mention';
      mention.append(makeText('span', 'mention-label', 'Honorable mention:'), makeVenueLink(group.honorable));
      column.append(mention);
    }
  });
}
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
  renderRecommendations(tab.dataset.category);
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
