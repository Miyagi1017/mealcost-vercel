// Accès à l'API MealCost (backend/app/main.py, servie sous /api).

const ERROR_HTML = `
  <div role="alert" class="m-gutter-lg rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center md:col-span-full">
    <p class="font-headline text-headline-md text-light-on-surface">Les recettes n'ont pas pu être chargées.</p>
    <p class="mt-1 font-body text-body-sm text-light-on-surface-variant">Le service de prix ne répond pas. Vérifiez votre connexion, puis réessayez.</p>
    <a href="" class="mt-gutter-md inline-flex rounded bg-light-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-primary transition-colors">Réessayer</a>
  </div>
`;

export const fetchApi = async (path, params = {}) => {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`/api${path}${query ? `?${query}` : ''}`);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(typeof body?.detail === 'string' ? body.detail : `Erreur ${response.status}`);
  }
  return body;
};

const loadCatalogue = async () => {
  try {
    return await fetchApi('/catalogue');
  } catch (error) {
    const target = document.querySelector('[data-api-root]');
    if (target) target.innerHTML = ERROR_HTML;
    throw error;
  }
};

const catalogue = await loadCatalogue();

export const RECIPES = catalogue.recipes;
export const STORES = catalogue.stores;
export const getRecipe = (slug) => RECIPES.find((recipe) => recipe.slug === slug);

const round = (value) => Math.max(0.01, Math.round(value * 100) / 100);

export const priceAtStore = (ingredient, storeId, ratio = 1) => round(ingredient.prices[storeId] * ratio);

export const bestPrice = (ingredient, ratio = 1) =>
  STORES.map((store) => ({ store, price: priceAtStore(ingredient, store.id, ratio) })).reduce((best, item) =>
    item.price < best.price ? item : best,
  );

export const bestBasket = (recipe, ratio = 1) =>
  recipe.ingredients.reduce((sum, ingredient) => sum + bestPrice(ingredient, ratio).price, 0);

export const storeRanking = (recipe, ratio = 1) =>
  STORES.map((store) => ({
    store,
    total: recipe.ingredients.reduce((sum, ingredient) => sum + priceAtStore(ingredient, store.id, ratio), 0),
  })).sort((a, b) => a.total - b.total);

export const costByCountry = () => {
  const groups = new Map();
  for (const recipe of RECIPES) {
    if (!groups.has(recipe.countryCode)) {
      groups.set(recipe.countryCode, {
        code: recipe.countryCode,
        name: recipe.country,
        region: recipe.countryRegion,
        recipes: [],
      });
    }
    groups.get(recipe.countryCode).recipes.push(recipe);
  }
  return [...groups.values()]
    .map((group) => {
      const average = group.recipes.reduce((sum, r) => sum + r.costPerServing, 0) / group.recipes.length;
      return {
        ...group,
        count: group.recipes.length,
        average,
        min: Math.min(...group.recipes.map((r) => r.costPerServing)),
        max: Math.max(...group.recipes.map((r) => r.costPerServing)),
      };
    })
    .sort((a, b) => b.average - a.average);
};
