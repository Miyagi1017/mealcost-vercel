// Liste de courses : recettes choisies et portions, gardées dans ce navigateur.

const KEY = 'mealcost.liste';

export const readBasket = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved)
      ? saved.filter((item) => typeof item?.slug === 'string' && item.servings >= 1 && item.servings <= 12)
      : [];
  } catch {
    return [];
  }
};

export const showBasketCount = () => {
  const count = readBasket().length;
  document.querySelectorAll('[data-basket-count]').forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
};

const save = (items) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    return false;
  }
  showBasketCount();
  return true;
};

export const setInBasket = (slug, servings) => {
  const items = readBasket();
  const existing = items.find((item) => item.slug === slug);
  if (existing) existing.servings = servings;
  else items.push({ slug, servings });
  return save(items);
};

export const removeFromBasket = (slug) => save(readBasket().filter((item) => item.slug !== slug));

showBasketCount();
