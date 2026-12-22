// Affiche tous les plats de l'API.
import { RECIPES } from './api.js';
import { formatEuro, formatTime, photo } from './format.js';
import credits from '../data/image-credits.json';

// La carte entière ouvre la fiche : le vrai lien est dans le titre, et son ::after couvre la carte.
// On peut donc l'ouvrir dans un nouvel onglet, la copier ou la suivre au clavier comme un lien normal.
const cardClass =
  'dish-card relative h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col justify-between hover:border-savings-green transition-colors duration-state-change ease-state-change has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-light-primary';

// La grille reste masquée jusqu'au mélange des plats, pour ne pas les voir bouger ;
// au plus tard après 4 secondes, même si le catalogue n'arrive pas.
setTimeout(() => document.getElementById('dish-grid')?.classList.remove('invisible'), 4000);

// Les anciens liens /?recette=<slug> ouvrent la fiche complète.
const requested = new URLSearchParams(window.location.search).get('recette');
if (requested && RECIPES.some((recipe) => recipe.slug === requested)) {
  window.location.replace(`/recette/${encodeURIComponent(requested)}.html`);
}

// Le navigateur peut interdire le stockage (navigation privée) : la page marche alors sans mémoire.
const read = (storage, key) => {
  try {
    const value = JSON.parse(window[storage].getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const save = (storage, key, value) => {
  try {
    window[storage].setItem(key, JSON.stringify(value));
  } catch {
    // Rien à faire : le choix reste valable jusqu'à la fermeture de la page.
  }
};

const ORDER = 'mealcost-ordre';
const SCROLL = 'mealcost-defilement';
const slugs = RECIPES.map((recipe) => recipe.slug);

// Les cartes arrivent après l'API : le navigateur ne peut pas restaurer seul la position du Retour.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// Nouvel ordre à chaque chargement ; le bouton Retour garde l'ordre précédent pour retrouver sa place.
const shuffle = (list) => {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
};
const previous = read('sessionStorage', ORDER);
const isBack = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
const order = isBack && previous.length === slugs.length && slugs.every((slug) => previous.includes(slug)) ? previous : shuffle(slugs);
save('sessionStorage', ORDER, order);
const previousScroll = Number(read('sessionStorage', SCROLL)[0]) || 0;

// Les 3 premières cartes sont visibles dès l'arrivée : leurs photos se chargent tout de suite,
// la toute première en priorité. Les autres attendent qu'on s'en approche.
const rank = new Map(order.map((slug, position) => [slug, position]));
const imageLoading = (slug) => {
  const position = rank.get(slug);
  if (position === 0) return 'fetchpriority="high"';
  return position < 3 ? '' : 'loading="lazy"';
};

const cardHtml = (recipe, idx) => `
  <article id="dish-card-${idx}" class="${cardClass}">
    <div class="relative h-44 overflow-hidden bg-sidebar-bg">
      <img ${photo(recipe.image)} sizes="(min-width: 768px) 33vw, 100vw" alt="" ${imageLoading(recipe.slug)} decoding="async" class="dish-photo-motion w-full h-full object-cover">
      <span class="absolute top-gutter-sm left-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-sm">${recipe.country} · ${formatTime(recipe.totalMin)}</span>
      <span class="absolute top-gutter-sm right-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-sidebar-bg text-mint-accent font-mono text-mono-sm tabular-nums">${recipe.servings} portions</span>
    </div>
    <div class="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <h3 class="font-title text-title-lg text-light-on-surface"><a href="/recette/${encodeURIComponent(recipe.slug)}.html" class="after:absolute after:inset-0 focus-visible:outline-none">${recipe.name}</a></h3>
        <p class="font-body text-body-sm text-light-on-surface-variant">${recipe.description}</p>
      </div>
      <div class="pt-gutter-sm border-t border-light-outline-variant flex items-baseline justify-between">
        <div>
          <span class="font-body text-body-sm text-light-on-surface-variant block">Coût total</span>
          <span class="font-mono text-mono-md text-light-on-surface tabular-nums">${formatEuro(recipe.totalCost)}</span>
        </div>
        <div class="text-right">
          <span class="font-body text-body-sm text-light-on-surface-variant block">Par portion</span>
          <span class="font-headline text-headline-md text-savings-green tabular-nums">${formatEuro(recipe.costPerServing)}</span>
        </div>
      </div>
    </div>
  </article>`;

const grid = document.getElementById('dish-grid');
grid.insertAdjacentHTML('beforeend', RECIPES.map(cardHtml).join(''));

const FAVORITES = 'mealcost-favoris';
const favorites = new Set(read('localStorage', FAVORITES).filter((slug) => slugs.includes(slug)));

// Le cœur est à côté de la carte, pas dedans : toucher le cœur n'ouvre pas la fiche.
const items = new Map(
  slugs.map((slug, idx) => {
    const card = document.getElementById(`dish-card-${idx}`);
    const item = document.createElement('div');
    item.className = 'relative h-full';
    const heart = document.createElement('button');
    heart.type = 'button';
    heart.dataset.favorite = slug;
    heart.className =
      'absolute right-gutter-sm top-[7.75rem] z-[1] inline-flex h-11 w-11 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-primary-container shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary [&[aria-pressed=true]_path]:fill-current';
    heart.innerHTML =
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 20.5 4.2 12.9a5 5 0 0 1 7.1-7l.7.7.7-.7a5 5 0 0 1 7.1 7Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    const name = card.querySelector('h3').textContent.trim();
    heart.setAttribute('aria-label', `Favori : ${name}`);
    item.append(card, heart);
    return [slug, { item, heart, name }];
  }),
);

grid.append(...order.map((slug) => items.get(slug).item));
grid.classList.remove('invisible');

// Retour depuis une fiche : on retrouve la carte qu'on venait de quitter.
if (isBack && previousScroll > 0) window.scrollTo(0, previousScroll);

let lecture = window.scrollY;
addEventListener('scroll', () => {
  lecture = window.scrollY;
}, { passive: true });
addEventListener('pagehide', () => save('sessionStorage', SCROLL, [lecture]));

// Onglets : une catégorie, ou les favoris. Le bouton Retour rouvre l'onglet quitté.
const TAB = 'mealcost-onglet';
const tabs = [...document.querySelectorAll('[data-tab]')];
const types = new Map(RECIPES.map((recipe) => [recipe.slug, recipe.type]));
const status = document.getElementById('favorites-status');
const [lastTab] = read('sessionStorage', TAB);
let view = isBack && tabs.some((tab) => tab.dataset.tab === lastTab) ? lastTab : 'tout';

// Recherche : nom, pays, région, description et ingrédients, sans tenir compte des accents.
// Tous les mots tapés doivent se retrouver dans la recette : « poulet coco » trouve les currys au lait de coco.
const plain = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/[’']/g, ' ');
const index = new Map(
  RECIPES.map((recipe) => [
    recipe.slug,
    plain([recipe.name, recipe.country, recipe.region, recipe.countryRegion, recipe.description, ...(recipe.ingredients ?? []).map((i) => i.name)].join(' ')),
  ]),
);
const champ = document.getElementById('recherche-champ');
let terme = new URLSearchParams(window.location.search).get('q')?.trim() ?? '';
champ.value = terme;
const mots = () => plain(terme).split(/\s+/).filter(Boolean);
const correspond = (slug) => mots().every((mot) => index.get(slug).includes(mot));

const isVisible = (slug) => (view === 'tout' || (view === 'favoris' ? favorites.has(slug) : types.get(slug) === view)) && correspond(slug);

const render = () => {
  items.forEach(({ item, heart }, slug) => {
    heart.setAttribute('aria-pressed', String(favorites.has(slug)));
    item.hidden = !isVisible(slug);
  });
  document.getElementById('favorites-count').textContent = String(favorites.size);
  document.getElementById('favorites-empty').hidden = view !== 'favoris' || favorites.size > 0;
  const visibles = slugs.filter(isVisible).length;
  document.getElementById('recherche-vide').hidden = !terme || visibles > 0 || (view === 'favoris' && favorites.size === 0);
  document.getElementById('recherche-terme').textContent = terme;
  document.getElementById('recherche-resultats').textContent = terme ? `${visibles} recette${visibles > 1 ? 's' : ''} pour « ${terme} »` : '';
  tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.tab === view)));
};

grid.addEventListener('click', (event) => {
  const heart = event.target.closest('[data-favorite]');
  if (!heart) return;
  const slug = heart.dataset.favorite;
  const added = !favorites.has(slug);
  if (added) favorites.add(slug);
  else favorites.delete(slug);
  save('localStorage', FAVORITES, [...favorites]);
  render();
  status.textContent = `${items.get(slug).name} ${added ? 'ajouté aux' : 'retiré des'} favoris.`;
  if (view === 'favoris') tabs.find((tab) => tab.dataset.tab === 'favoris').focus();
});
tabs.forEach((tab) =>
  tab.addEventListener('click', () => {
    view = tab.dataset.tab;
    save('sessionStorage', TAB, [view]);
    render();
    status.textContent = `${slugs.filter(isVisible).length} recettes affichées.`;
  }),
);
save('sessionStorage', TAB, [view]);
render();

// La recherche filtre à la frappe et reste dans l'adresse : on peut la partager ou revenir dessus.
const appliquer = () => {
  terme = champ.value.trim();
  const url = new URL(window.location.href);
  if (terme) url.searchParams.set('q', terme);
  else url.searchParams.delete('q');
  window.history.replaceState(null, '', url);
  render();
};
champ.addEventListener('input', appliquer);
document.getElementById('recherche').addEventListener('submit', (event) => {
  event.preventDefault();
  appliquer();
  champ.blur();
});
document.getElementById('recherche-effacer').addEventListener('click', () => {
  champ.value = '';
  appliquer();
  champ.focus();
});

const added = new Map(RECIPES.map((recipe) => [recipe.slug, recipe.name]));
document.getElementById('credits-list').innerHTML = credits
  .filter((credit) => added.has(credit.slug))
  .map(
    (credit) => `
    <p>${added.get(credit.slug)} :
      <a href="${credit.descriptionUrl}" target="_blank" rel="noopener noreferrer" class="underline">${credit.artist || 'Wikimedia Commons'}</a>,
      <a href="${credit.licenseUrl}" target="_blank" rel="noopener noreferrer" class="underline">${credit.license}</a>
    </p>`,
  )
  .join('');
