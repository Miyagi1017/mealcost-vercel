// Valide le catalogue avant un build ou un ajout massif de recettes.
// Usage : npm run validate:data
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RECIPES, COUNTRIES, DIETS, TYPES } from '../src/data/recipes.js';
import { bestBasket, storeRanking } from '../src/data/stores.js';
import { stepCooking } from '../src/js/cuisson-ingredients.js';
import { RECIPE_STEP_PHOTOS, STEP_PHOTOS } from '../src/data/photos-etapes.js';
import credits from '../src/data/image-credits.json' with { type: 'json' };

const root = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const warnings = [];
const slugs = new Set();
const creditSlugs = new Set(credits.map((credit) => credit.slug));

for (const recipe of RECIPES) {
  const label = recipe.slug || '(sans slug)';

  if (!recipe.slug) errors.push(`${label} : slug manquant`);
  if (slugs.has(recipe.slug)) errors.push(`${label} : slug dupliqué`);
  slugs.add(recipe.slug);

  for (const field of ['name', 'description', 'history', 'region', 'difficulty']) {
    if (!recipe[field] || String(recipe[field]).trim().length < 3) {
      errors.push(`${label} : champ ${field} manquant ou trop court`);
    }
  }

  if (!['Facile', 'Intermédiaire', 'Avancé'].includes(recipe.difficulty)) {
    errors.push(`${label} : difficulté invalide (${recipe.difficulty})`);
  }
  if (!TYPES.includes(recipe.type)) errors.push(`${label} : type invalide (${recipe.type})`);
  if (!COUNTRIES[recipe.countryCode]) errors.push(`${label} : countryCode inconnu (${recipe.countryCode})`);
  if (!Number.isFinite(recipe.prep) || recipe.prep <= 0) errors.push(`${label} : prep invalide`);
  if (!Number.isFinite(recipe.cook) || recipe.cook < 0) errors.push(`${label} : cook invalide`);
  if (!Number.isInteger(recipe.servings) || recipe.servings <= 0) errors.push(`${label} : servings invalide`);

  if (!Array.isArray(recipe.diets) || recipe.diets.length === 0) {
    errors.push(`${label} : aucun régime`);
  } else {
    for (const diet of recipe.diets) {
      if (!DIETS[diet]) errors.push(`${label} : régime inconnu (${diet})`);
    }
  }

  if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length < (recipe.type === 'cocktail' ? 4 : 5)) {
    errors.push(`${label} : trop peu d'ingrédients`);
  } else {
    for (const ingredient of recipe.ingredients) {
      if (!ingredient.name || !Number.isFinite(ingredient.qty) || !ingredient.unit) {
        errors.push(`${label} : ingrédient invalide (${JSON.stringify(ingredient)})`);
      }
      if (!Number.isFinite(ingredient.cost) || ingredient.cost < 0) {
        errors.push(`${label} : coût d'ingrédient invalide (${ingredient.name})`);
      }
    }
  }

  const photos = (RECIPE_STEP_PHOTOS[recipe.slug] ?? recipe.photosEtapes)?.split(' ') ?? [];
  if (photos.length !== recipe.steps.length || photos.some((key) => key !== 'plat' && !STEP_PHOTOS[key])) {
    errors.push(`${label} : photos d'étapes manquantes`);
  }

  try {
    for (const cooking of stepCooking(recipe).flat()) {
      if (!cooking.label || !cooking.heat || !Number.isFinite(cooking.seconds) || cooking.ingredients.includes(undefined)) {
        errors.push(`${label} : cuisson invalide (${cooking.label})`);
      }
    }
  } catch (error) {
    errors.push(`${label} : cuisson par ingrédient invalide (${error.message})`);
  }

  if (!Array.isArray(recipe.variants) || recipe.variants.length < 1) {
    errors.push(`${label} : aucune variante locale`);
  }
  if (!Array.isArray(recipe.steps) || recipe.steps.length < 3) {
    errors.push(`${label} : moins de 3 étapes`);
  } else {
    for (const [index, step] of recipe.steps.entries()) {
      if (!Array.isArray(step) || step.length < 2 || !step[0] || !step[1]) {
        errors.push(`${label} : étape ${index + 1} invalide`);
      }
    }
  }

  const timers = recipe.cuisson?.etapes.flat() ?? [];
  if (recipe.cuisson?.etapes.length !== recipe.steps.length || !timers.length || timers.some(([, , minutes]) => !(minutes > 0))) {
    errors.push(`${recipe.slug} : minuteurs manquants ou sans rapport avec les étapes`);
  }

  const imagePath = `${root}public${recipe.image}`;
  if (!recipe.image || (!/^https:\/\/((upload|thumb)\.wikimedia\.org|images\.unsplash\.com)\//.test(recipe.image) && !existsSync(imagePath))) {
    errors.push(`${label} : image introuvable (${recipe.image})`);
  }
  if (!creditSlugs.has(recipe.slug)) {
    warnings.push(`${label} : aucune crédit photo`);
  }
  if (!Number.isFinite(recipe.costPerServing) || recipe.costPerServing <= 0) {
    errors.push(`${label} : coût par portion invalide`);
  }

  const ranking = storeRanking(recipe);
  const cheapestStore = ranking[0].total;
  const bestTotal = bestBasket(recipe);
  if (ranking.some(({ total }) => !Number.isFinite(total) || total <= 0)) {
    errors.push(`${label} : panier par enseigne invalide`);
  }
  if (bestTotal > cheapestStore + 0.001) {
    errors.push(`${label} : le meilleur prix éclaté dépasse l'enseigne la moins chère`);
  }
  if (bestTotal <= 0) {
    errors.push(`${label} : panier meilleur prix invalide`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} erreur(s) :`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`✓ ${RECIPES.length} recettes valides, ${Object.keys(COUNTRIES).length} pays, ${credits.length} crédits photos.`);
if (warnings.length) {
  console.warn(`${warnings.length} avertissement(s) :`);
  for (const warning of warnings) console.warn(`  - ${warning}`);
}
