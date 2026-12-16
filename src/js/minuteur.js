// Remplit la page avec les recettes de l'API : mêmes prix, temps et étapes que les fiches.
/* global DISHES, selectDish */
import { BUILT_IN, RECIPES } from './api.js';
import { formatEuro, formatTime, photoSources } from './format.js';
import { cookingSteps } from './minuteurs.js';

const ADDED = RECIPES.filter((recipe) => !BUILT_IN[recipe.slug]);

for (const recipe of RECIPES) {
  const [vessel, steps, finishNote] = recipe.cuisson.dressage;
  const key = BUILT_IN[recipe.slug] ?? recipe.slug;
  DISHES[key] = {
    id: key,
    slug: recipe.slug,
    title: recipe.name,
    photo: photoSources(recipe.image).src,
    photoSrcset: photoSources(recipe.image).srcset,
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
selectDish(id && Object.hasOwn(DISHES, id) ? id : 'ramen');
