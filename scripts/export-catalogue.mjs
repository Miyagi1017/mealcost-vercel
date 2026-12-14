// Génère backend/app/catalogue.json (lu par l'API) depuis src/data/recipes.js.
// Usage : npm run export:data, après toute modification des recettes.
import { writeFileSync } from 'node:fs';
import { RECIPES } from '../src/data/recipes.js';
import { CATEGORY_LABELS, STORES, ingredientCategory } from '../src/data/stores.js';

const UNITS = { gousse: 'gousses' };
const PACKS = [5, 10, 20, 50, 100, 200, 250, 500, 1000];

const products = new Map();
const recipes = RECIPES.map((recipe) => {
  const { ingredients, totalCost, costPerServing, ...fiche } = recipe;
  return {
    ...fiche,
    ingredients: ingredients.map(({ name, qty, unit: rawUnit, cost }) => {
      const unit = UNITS[rawUnit] ?? rawUnit;
      const key = `${name}|${unit}`;
      const product = products.get(key) ?? { key, name, unit, qty: 0, cost: 0, max: 0 };
      product.qty += qty;
      product.cost += cost;
      product.max = Math.max(product.max, qty);
      products.set(key, product);
      return { product: key, name, qty, unit };
    }),
  };
});

const packFor = ({ name, unit, max }) => {
  if (unit === 'g' || unit === 'ml') return PACKS.find((size) => size >= max) ?? 1000;
  if (unit === 'gousses') return 10;
  if (/^œufs?$/i.test(name)) return 6;
  return 1;
};

// Prix moyen pondéré par produit, décliné par enseigne avec les écarts par rayon.
const catalogue = {
  stores: STORES.map(({ id, name, tag }) => ({ id, name, tag })),
  products: [...products.values()].map((product) => {
    const category = ingredientCategory(product.name);
    const pack = packFor(product);
    const reference = (product.cost / product.qty) * pack;
    return {
      key: product.key,
      name: product.name,
      unit: product.unit,
      category: CATEGORY_LABELS[category],
      pack,
      prices: Object.fromEntries(
        STORES.map((store) => [store.id, Math.max(0.01, Math.round(reference * store.index[category] * 100) / 100)]),
      ),
    };
  }),
  recipes,
};

writeFileSync(new URL('../backend/app/catalogue.json', import.meta.url), `${JSON.stringify(catalogue, null, 1)}\n`);
console.log(`✓ ${recipes.length} recettes et ${catalogue.products.length} produits exportés.`);
