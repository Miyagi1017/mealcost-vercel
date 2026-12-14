// Ajoute les recettes de l'API aux 3 plats déjà écrits dans index.html.
import { ADDED, BUILT_IN } from './api.js';
import { formatEuro, formatTime } from './format.js';
import credits from '../data/image-credits.json';

const builtInCount = Object.keys(BUILT_IN).length;
const cardClass = document.getElementById('dish-card-1').className;

// Les anciens liens /?recette=<slug> ouvrent la fiche complète.
const requested = new URLSearchParams(window.location.search).get('recette');
if (requested && [...Object.keys(BUILT_IN), ...ADDED.map((recipe) => recipe.slug)].includes(requested)) {
  window.location.replace(`/recette.html?recette=${encodeURIComponent(requested)}`);
}

const cardHtml = (recipe, idx) => `
  <div role="link" tabindex="0" id="dish-card-${idx}" onclick="location.href='/recette.html?recette=${recipe.slug}'" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}" class="${cardClass}">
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

document
  .getElementById('dish-grid')
  .insertAdjacentHTML('beforeend', ADDED.map((recipe, i) => cardHtml(recipe, builtInCount + i)).join(''));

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
