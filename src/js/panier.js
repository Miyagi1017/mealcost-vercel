import { RECIPES, STORES, fetchApi, getRecipe } from './api.js';
import { formatEuro, formatNumber } from './format.js';
import { readBasket, setInBasket, removeFromBasket } from './basket.js';

const byId = (id) => document.getElementById(id);
const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

const BUDGET_KEY = 'mealcost.budget';
let request = 0;
let total = null;

// --- Recettes de la liste

const renderRecipes = () => {
  const items = readBasket().filter((item) => getRecipe(item.slug));
  byId('basket-empty').hidden = items.length > 0;
  byId('basket-results').hidden = items.length === 0;
  byId('basket-recipes').innerHTML = items
    .map(({ slug, servings }) => {
      const recipe = getRecipe(slug);
      return `
        <li class="flex flex-wrap items-center gap-gutter-sm py-gutter-sm">
          <img src="${recipe.image}" alt="" class="h-14 w-14 rounded object-cover">
          <a href="/recette.html?recette=${slug}" class="min-w-0 flex-1 font-title text-title-sm text-light-on-surface hover:text-light-primary">${recipe.name}</a>
          <label class="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
            Portions
            <select data-servings="${slug}" class="rounded border border-light-outline-variant bg-light-surface px-2 py-1.5 font-mono text-mono-sm text-light-on-surface">
              ${Array.from({ length: 12 }, (_, i) => `<option${i + 1 === servings ? ' selected' : ''}>${i + 1}</option>`).join('')}
            </select>
          </label>
          <button type="button" data-remove="${slug}" aria-label="Retirer ${escapeHtml(recipe.name)}" class="inline-flex h-9 w-9 items-center justify-center rounded text-light-on-surface-variant hover:bg-mint-soft hover:text-light-primary">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">delete</span>
          </button>
        </li>`;
    })
    .join('');
  const chosen = new Set(items.map((item) => item.slug));
  byId('recipe-add').innerHTML =
    '<option value="">Ajouter une recette…</option>' +
    RECIPES.filter((recipe) => !chosen.has(recipe.slug))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      .map((recipe) => `<option value="${recipe.slug}">${recipe.name}</option>`)
      .join('');
  return items;
};

// --- Comparaison calculée par l'API

const renderBudget = () => {
  const budget = Number(byId('budget').value.replace(',', '.'));
  const target = byId('budget-state');
  if (!budget || budget < 0 || total === null) {
    target.textContent = '';
    return;
  }
  const rest = budget - total;
  target.textContent = rest >= 0 ? `${formatEuro(rest)} restants` : `${formatEuro(-rest)} de trop`;
  target.className = `font-mono text-mono-sm tabular-nums ${rest >= 0 ? 'text-savings-green' : 'text-light-primary'}`;
};

const renderComparison = (data) => {
  const rows = data.items.filter((item) => item.best_offer);
  const stores = Object.entries(data.split_store_totals).sort((a, b) => b[1] - a[1]);
  const single = data.single_store_options[0];
  total = data.split_store_total;

  byId('split-stores').textContent = stores.map(([name]) => name).join(' + ');
  byId('split-total').textContent = formatEuro(total);
  byId('single-store').textContent = single ? `${single.store} · ${plural(rows.length, 'produit')}` : 'Aucune enseigne complète';
  byId('single-total').textContent = single ? formatEuro(single.total) : '—';
  const gap = single ? single.total - total : 0;
  byId('single-gap').textContent = gap > 0.004 ? `+${formatEuro(gap)}` : '';

  byId('store-cards').innerHTML = stores
    .map(([name, amount]) => {
      const products = rows.filter((row) => row.best_offer.store === name).map((row) => row.product);
      return `
        <div class="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between gap-gutter-sm">
            <h3 class="font-title text-title-sm text-light-on-surface">${escapeHtml(name)}</h3>
            <span class="font-mono text-mono-md text-savings-green tabular-nums">${formatEuro(amount)}</span>
          </div>
          <p class="font-body text-body-sm text-light-on-surface-variant">${plural(products.length, 'produit')} · ${escapeHtml(products.join(', '))}</p>
        </div>`;
    })
    .join('');

  const cell = 'px-gutter-lg py-gutter-sm';
  byId('basket-rows').innerHTML = rows
    .sort((a, b) => a.product.localeCompare(b.product, 'fr'))
    .map(({ product, quantity, unit, best_offer: offer }) => `
      <tr class="hover:bg-light-surface-container-low transition-colors">
        <td class="${cell} font-title text-title-sm text-light-on-surface">${escapeHtml(product)}</td>
        <td class="${cell} font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">${formatNumber(quantity)} ${escapeHtml(unit)}</td>
        <td class="${cell} font-body text-body-sm text-light-on-surface">${escapeHtml(offer.store)}</td>
        <td class="${cell} font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">${offer.packs} × ${formatNumber(offer.pack_quantity)} ${escapeHtml(offer.pack_unit)}</td>
        <td class="${cell} font-mono text-mono-md text-savings-green tabular-nums whitespace-nowrap">${formatEuro(offer.purchase_total)}</td>
      </tr>`)
    .join('');
  renderBudget();
};

const refresh = async () => {
  const items = renderRecipes();
  const current = ++request;
  total = null;
  if (!items.length) return;
  const status = byId('basket-status');
  status.textContent = 'Calcul du panier…';
  try {
    const data = await fetchApi('/shopping/optimize', {
      selection: items.map(({ slug, servings }) => `${slug}:${servings}`).join(','),
    });
    if (current !== request) return;
    renderComparison(data);
    byId('basket-comparison').hidden = false;
    status.textContent = '';
  } catch (error) {
    if (current !== request) return;
    byId('basket-comparison').hidden = true;
    status.textContent = `Le panier n'a pas pu être calculé. ${error.message}`;
  }
};

byId('basket-recipes').addEventListener('change', (event) => {
  const slug = event.target.dataset.servings;
  if (!slug) return;
  setInBasket(slug, Number(event.target.value));
  refresh();
});
byId('basket-recipes').addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  removeFromBasket(button.dataset.remove);
  refresh();
});
byId('recipe-add').addEventListener('change', (event) => {
  const recipe = getRecipe(event.target.value);
  if (!recipe) return;
  setInBasket(recipe.slug, Math.min(12, recipe.servings));
  refresh();
});
byId('budget').addEventListener('input', () => {
  try {
    localStorage.setItem(BUDGET_KEY, byId('budget').value);
  } catch {
    // Le budget reste utilisable sans être mémorisé.
  }
  renderBudget();
});
try {
  byId('budget').value = localStorage.getItem(BUDGET_KEY) ?? '';
} catch {
  byId('budget').value = '';
}
byId('store-names').textContent = STORES.map((store) => store.name).join(', ');

// --- Relevés réels Open Prices

const RETAILERS = { 'tang-freres': 'Tang Frères', 'paris-store': 'Paris Store' };
const SHOWN = 30;
let readings = [];

const plain = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const renderReadings = () => {
  const query = plain(byId('price-search').value.trim());
  const found = readings.filter((item) => plain(`${item.product} ${item.city} ${item.postcode}`).includes(query));
  byId('price-count').textContent = readings.length
    ? `${plural(found.length, 'relevé')}${found.length > SHOWN ? `, ${SHOWN} affichés` : ''}`
    : '';
  byId('price-rows').innerHTML = found
    .slice(0, SHOWN)
    .map((item) => `
      <li class="flex items-start justify-between gap-gutter-md py-gutter-sm">
        <div class="min-w-0">
          <p class="font-title text-title-sm text-light-on-surface break-words">${escapeHtml(item.product)}</p>
          <p class="font-body text-body-sm text-light-on-surface-variant">${[
            item.store,
            item.city,
            item.pack_quantity && `${formatNumber(item.pack_quantity)} ${item.pack_unit ?? ''}`,
            item.date && new Date(item.date).toLocaleDateString('fr-FR'),
          ].filter(Boolean).map(escapeHtml).join(' · ')}</p>
        </div>
        <span class="shrink-0 font-mono text-mono-md text-savings-green tabular-nums">${formatEuro(item.price)}${item.price_per === 'KILOGRAM' ? '/kg' : ''}</span>
      </li>`)
    .join('');
};

const loadReadings = async () => {
  const status = byId('price-status');
  const button = byId('price-refresh');
  button.disabled = true;
  status.textContent = 'Chargement des relevés…';
  const slugs = Object.keys(RETAILERS);
  const results = await Promise.allSettled(slugs.map((slug) => fetchApi(`/live/${slug}`, { limit: 100 })));
  readings = results
    .flatMap((result) => (result.status === 'fulfilled' ? result.value.items : []))
    .filter((item) => Number.isFinite(item.price) && item.product !== 'Produit non nommé')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const failed = slugs.filter((_, i) => results[i].status === 'rejected').map((slug) => RETAILERS[slug]);
  status.textContent = failed.length ? `Open Prices ne répond pas pour ${failed.join(' et ')}. Réessayez plus tard.` : '';
  button.disabled = false;
  renderReadings();
};

byId('price-search').addEventListener('input', renderReadings);
byId('price-refresh').addEventListener('click', loadReadings);

refresh();
loadReadings();
