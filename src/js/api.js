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

// Plats qui ont un bouton dans minuteur.html, avec l'identifiant de ce bouton.
export const BUILT_IN = {
  'ramen-miso-oeuf-mollet': 'ramen',
  'pates-pesto-pignons': 'pesto',
  'curry-vert-thai-poulet': 'curry',
};

const { recipes, stores } = await loadCatalogue();

export const RECIPES = [...recipes].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
