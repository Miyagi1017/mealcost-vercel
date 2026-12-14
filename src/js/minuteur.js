// Ajoute les recettes de l'API aux 3 plats déjà écrits dans minuteur.html.
/* global DISHES, selectDish */
import { ADDED, BUILT_IN } from './api.js';
import { formatEuro, formatTime } from './format.js';
import { cookingSteps } from './minuteurs.js';

for (const recipe of ADDED) {
  const [vessel, steps, finishNote] = recipe.cuisson.dressage;
  DISHES[recipe.slug] = {
    id: recipe.slug,
    title: recipe.name,
    photo: recipe.image,
    cost: `${formatEuro(recipe.costPerServing)} / portion`,
    totalTime: `${formatTime(recipe.totalMin)} total`,
    plating: { vessel, steps, finishNote },
    timers: cookingSteps(recipe).flatMap((step, stepIdx) =>
      step.elements.map((element, i) => ({
        id: `${recipe.slug}-${stepIdx}-${i}`,
        title: element.label,
        heat: element.heat,
        duration: element.seconds,
        subtitle: step.detail,
        tip: step.tip,
      })),
    ),
  };
}

const more = document.getElementById('dish-more');
more.innerHTML =
  `<option value="" disabled>Autres recettes (${ADDED.length})</option>` +
  ADDED.map((recipe) => `<option value="${recipe.slug}" class="bg-light-surface text-light-on-surface">${recipe.name}</option>`).join('');
more.hidden = false;
more.value = '';
more.addEventListener('change', () => selectDish(more.value));

const requested = new URLSearchParams(window.location.search).get('recette');
const id = BUILT_IN[requested] ?? requested;
if (id && Object.hasOwn(DISHES, id)) selectDish(id);
