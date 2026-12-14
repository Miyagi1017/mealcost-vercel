// Recettes et prix servis par l'API MealCost (backend/app/main.py, sous /api).

const loadCatalogue = async () => {
  try {
    const response = await fetch('/api/catalogue');
    if (!response.ok) throw new Error(`Erreur ${response.status}`);
    return await response.json();
  } catch (error) {
    const alert = document.querySelector('[data-api-error]');
    if (alert) alert.hidden = false;
    document.getElementById('dish-grid')?.classList.remove('invisible');
    throw error;
  }
};

// Plats déjà présents dans les pages, avec leurs propres textes et prix.
export const BUILT_IN = {
  'ramen-miso-oeuf-mollet': 'ramen',
  'pates-pesto-pignons': 'pesto',
  'curry-vert-thai-poulet': 'curry',
};

const { recipes, stores } = await loadCatalogue();

export const ADDED = recipes
  .filter((recipe) => !BUILT_IN[recipe.slug])
  .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

export const bestPrice = (ingredient) =>
  stores
    .map((store) => ({ store: store.name, price: ingredient.prices[store.id] }))
    .reduce((best, item) => (item.price < best.price ? item : best));
