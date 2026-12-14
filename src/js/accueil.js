// Ajoute les recettes de l'API aux 3 plats déjà écrits dans index.html.
import { ADDED, BUILT_IN, bestPrice } from './api.js';
import { formatEuro, formatNumber, formatTime } from './format.js';
import { cookingSteps } from './minuteurs.js';
import credits from '../data/image-credits.json';

const DISHES = window.MEALCOST_DISHES;
const grid = document.getElementById('dish-grid');
const slugs = [...Object.keys(BUILT_IN), ...ADDED.map((recipe) => recipe.slug)];
const cardClass = document.getElementById('dish-card-1').className;

const cardHtml = (recipe, idx) => `
  <div role="button" tabindex="0" id="dish-card-${idx}" onclick="selectDish(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}" class="${cardClass}">
    <div class="relative h-44 overflow-hidden bg-sidebar-bg">
      <img src="${recipe.image}" alt="${recipe.name}" loading="lazy" class="dish-photo-motion w-full h-full object-cover" style="animation-delay: ${(idx % 3) * -3.5}s;">
      <span class="absolute top-gutter-sm left-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-sm">${recipe.country} · ${formatTime(recipe.totalMin)}</span>
      <span class="absolute top-gutter-sm right-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-sidebar-bg text-mint-accent font-mono text-mono-sm tabular-nums">${recipe.servings} portions</span>
    </div>
    <div class="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <h3 class="font-title text-title-lg text-light-on-surface">${recipe.name}</h3>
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
  </div>`;

const builtInCosts = DISHES.map((dish) => parseFloat(dish.costSummary.split('·')[1].replace(',', '.')));
const costs = [...builtInCosts, ...ADDED.map((recipe) => recipe.costPerServing)];
const average = costs.reduce((sum, cost) => sum + cost, 0) / costs.length;
document.getElementById('average-cost').textContent = `Coût moyen : ${formatEuro(average)} / portion`;

grid.insertAdjacentHTML('beforeend', ADDED.map((recipe, i) => cardHtml(recipe, DISHES.length + i)).join(''));

DISHES.push(
  ...ADDED.map((recipe) => {
    const [vessel, steps, note] = recipe.cuisson.dressage;
    return {
      title: recipe.name,
      eyebrow: `PLAT SÉLECTIONNÉ · ${recipe.country} · ${formatTime(recipe.totalMin)}`,
      servings: recipe.servings,
      costSummary: `${formatEuro(recipe.totalCost)} · ${formatEuro(recipe.costPerServing)} / portion`,
      plating: { vessel, steps, note },
      ingredients: recipe.ingredients.map((ingredient) => {
        const best = bestPrice(ingredient);
        return {
          name: ingredient.name,
          qty: `${formatNumber(ingredient.qty)} ${ingredient.unit}`,
          cook: best.store,
          price: formatEuro(best.price),
        };
      }),
      steps: cookingSteps(recipe),
    };
  }),
);

// La fiche est sous les cartes : on y descend après le choix d'un plat.
const reveal = (idx) => {
  document.querySelector('nav a[href^="/minuteur.html"]').href = `/minuteur.html?recette=${slugs[idx]}`;
  document.getElementById('detail-link')?.setAttribute('href', `/recette.html?recette=${slugs[idx]}`);
  history.replaceState(null, '', `?recette=${slugs[idx]}`);
  const panel = document.getElementById('selected-dish-panel');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const far = panel.getBoundingClientRect().top > window.innerHeight * 2;
  panel.scrollIntoView({ behavior: calm || far ? 'instant' : 'smooth' });
};
grid.addEventListener('click', (event) => {
  const card = event.target.closest('[id^="dish-card-"]');
  if (card) reveal(Number(card.id.slice('dish-card-'.length)));
});

const requested = slugs.indexOf(new URLSearchParams(window.location.search).get('recette'));
if (requested >= 0) {
  window.selectDish(requested);
  reveal(requested);
}

const added = new Map(ADDED.map((recipe) => [recipe.slug, recipe.name]));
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
