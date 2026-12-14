import { RECIPES, STORES, getRecipe, costByCountry, priceAtStore, bestPrice, bestBasket, storeRanking } from './api.js';
import { DIETS, formatEuro, formatNumber, formatTime } from './format.js';
import { readBasket, setInBasket, removeFromBasket } from './basket.js';
import credits from '../data/image-credits.json';

const params = new URLSearchParams(window.location.search);
const slug = params.get('recette') || 'ramen-miso-oeuf-mollet';
const recipe = getRecipe(slug);
const root = document.getElementById('recipe-root');

const dietTone = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
};

const dietBadge = (key) => {
  const diet = DIETS[key];
  if (!diet) return '';
  return `<span class="inline-flex items-center rounded-full border px-2.5 py-1 font-label text-[10px] uppercase tracking-wide ${dietTone[diet.tone]}">${diet.label}</span>`;
};

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const setMeta = (selector, attribute, value) => {
  const element = document.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
};

const credit = credits.find((item) => item.slug === slug);

if (!recipe) {
  document.title = 'Recette introuvable — MealCost';
  root.innerHTML = `
    <section class="max-w-2xl mx-auto px-gutter-lg py-gutter-xl text-center flex flex-col items-center gap-gutter-md">
      <span class="material-symbols-outlined text-[56px] text-light-primary" aria-hidden="true">search_off</span>
      <h1 class="font-display text-display-lg text-light-on-surface">Cette recette n'existe pas encore.</h1>
      <p class="font-body text-body-md text-light-on-surface-variant">Le catalogue compte ${RECIPES.length} fiches vérifiées. Revenez à l'encyclopédie pour explorer les recettes disponibles.</p>
      <a href="/" class="inline-flex items-center gap-2 rounded bg-light-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-white hover:bg-light-primary transition-colors">
        <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
        Retour au catalogue
      </a>
    </section>
  `;
  setMeta('meta[name="robots"]', 'content', 'noindex, nofollow');
} else {
  renderRecipe();
}

function renderRecipe() {
  const index = RECIPES.findIndex((item) => item.slug === recipe.slug);
  const previous = RECIPES[(index - 1 + RECIPES.length) % RECIPES.length];
  const next = RECIPES[(index + 1) % RECIPES.length];
  const countryCost = costByCountry().find((group) => group.code === recipe.countryCode);
  const related = RECIPES.filter((item) => item.slug !== recipe.slug)
    .sort((a, b) => {
      const score = (item) =>
        (item.countryCode === recipe.countryCode ? 2 : 0) +
        item.diets.filter((diet) => recipe.diets.includes(diet)).length;
      return score(b) - score(a) || a.name.localeCompare(b.name, 'fr');
    })
    .slice(0, 3);

  document.title = `${recipe.name} — ${recipe.country} | MealCost`;
  const origin = window.location.origin;
  const canonical = `${origin}/recette.html?recette=${recipe.slug}`;
  setMeta('link[rel="canonical"]', 'href', canonical);
  setMeta('meta[name="description"]', 'content', recipe.description);
  setMeta('meta[property="og:title"]', 'content', `${recipe.name} — ${recipe.country} | MealCost`);
  setMeta('meta[property="og:description"]', 'content', recipe.description);
  setMeta('meta[property="og:url"]', 'content', canonical);
  setMeta('meta[property="og:image"]', 'content', `${origin}${recipe.image}`);
  setMeta('meta[name="twitter:title"]', 'content', `${recipe.name} — ${recipe.country} | MealCost`);
  setMeta('meta[name="twitter:description"]', 'content', recipe.description);
  setMeta('meta[name="twitter:image"]', 'content', `${origin}${recipe.image}`);

  const creditLine = credit
    ? `<p class="font-body text-[11px] text-light-on-surface-variant">
        Photo : <a href="${credit.descriptionUrl}" target="_blank" rel="noopener noreferrer" class="underline decoration-light-outline-variant hover:text-light-primary">${escapeHtml(credit.artist || 'Wikimedia Commons')}</a>
        · <a href="${credit.licenseUrl}" target="_blank" rel="noopener noreferrer" class="underline decoration-light-outline-variant hover:text-light-primary">${escapeHtml(credit.license)}</a>
        · Wikimedia Commons
      </p>`
    : '';

  root.innerHTML = `
    <div class="max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <nav class="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant" aria-label="Fil d'Ariane">
        <a href="/" class="hover:text-light-primary transition-colors">Encyclopédie</a>
        <span aria-hidden="true">/</span>
        <a href="/?pays=${recipe.countryCode}#recipes" class="hover:text-light-primary transition-colors">${recipe.country}</a>
        <span aria-hidden="true">/</span>
        <span class="font-title text-title-sm text-light-on-surface">${recipe.name}</span>
      </nav>

      <header class="flex flex-col gap-gutter-md">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-sidebar-bg px-3 py-1 font-label text-[10px] uppercase tracking-wider text-mint-accent">
            <span class="font-mono">${recipe.countryCode}</span> · ${recipe.country}
          </span>
          <span class="font-label text-[10px] uppercase tracking-wider text-savings-green">${recipe.region}</span>
        </div>
        <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-gutter-md">
          <div class="max-w-3xl">
            <h1 class="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">${recipe.name}</h1>
            <p class="mt-2 font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">${recipe.description}</p>
          </div>
          <div class="flex flex-wrap gap-1.5">${recipe.diets.map(dietBadge).join('')}</div>
        </div>
      </header>

      <section class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm" aria-label="Repères de la recette">
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Coût / personne</p>
          <p class="mt-1 font-headline text-headline-md text-savings-green tabular-nums" id="stat-per-serving">${formatEuro(recipe.costPerServing)}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant" id="stat-store-label">Meilleur prix par ingrédient</p>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Temps total</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface tabular-nums">${formatTime(recipe.totalMin)}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">${recipe.prep} min préparation · ${recipe.cook} min cuisson</p>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Difficulté</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface">${recipe.difficulty}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">${recipe.steps.length} étapes guidées</p>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Recette de base</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface tabular-nums">${recipe.servings} portions</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">Quantités ajustables</p>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        <div class="lg:col-span-2 flex flex-col gap-gutter-lg">
          <figure class="flex flex-col gap-2">
            <div class="relative h-64 md:h-96 overflow-hidden rounded-md bg-sidebar-bg">
              <img src="${recipe.image}" alt="${recipe.name}" class="dish-photo-motion w-full h-full object-cover" fetchpriority="high">
              <span class="absolute bottom-3 left-3 rounded-full bg-sidebar-bg/95 px-3 py-1 font-label text-label-sm text-mint-accent">${recipe.country} · ${recipe.region}</span>
            </div>
            ${creditLine}
          </figure>

          <section class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg" aria-labelledby="history-title">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">auto_stories</span>
              <h2 id="history-title" class="font-headline text-headline-md text-light-on-surface">Histoire de la recette</h2>
            </div>
            <p class="mt-gutter-sm font-body text-body-md text-light-on-surface-variant text-pretty">${recipe.history}</p>
          </section>

          <section aria-labelledby="steps-title" class="flex flex-col gap-gutter-sm">
            <div class="flex items-center justify-between gap-gutter-sm">
              <h2 id="steps-title" class="font-headline text-headline-md text-light-on-surface">Étapes de préparation</h2>
              <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${formatTime(recipe.totalMin)} au total</span>
            </div>
            ${recipe.steps
              .map(
                ([title, text, tip], stepIndex) => `
              <article class="relative rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg pl-14">
                <span class="absolute left-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-full bg-light-primary-container font-mono text-mono-sm text-white">${stepIndex + 1}</span>
                <h3 class="font-title text-title-lg text-light-on-surface">${title}</h3>
                <p class="mt-1 font-body text-body-md text-light-on-surface-variant">${text}</p>
                <div class="mt-gutter-sm flex items-start gap-2 rounded bg-mint-soft px-gutter-sm py-gutter-xs">
                  <span class="material-symbols-outlined text-title-sm text-light-primary" aria-hidden="true">lightbulb</span>
                  <p class="font-body text-body-sm text-light-on-surface-variant"><span class="font-label text-label-sm text-light-primary">Astuce · </span>${tip}</p>
                </div>
              </article>
            `,
              )
              .join('')}
          </section>

          <section aria-labelledby="variants-title" class="flex flex-col gap-gutter-sm">
            <h2 id="variants-title" class="font-headline text-headline-md text-light-on-surface">Variantes locales</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
              ${recipe.variants
                .map(
                  ([place, text]) => `
                <div class="rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                  <p class="flex items-center gap-1.5 font-label text-label-sm text-light-primary">
                    <span class="material-symbols-outlined text-title-sm" aria-hidden="true">location_on</span>
                    ${place}
                  </p>
                  <p class="mt-1 font-body text-body-sm text-light-on-surface-variant">${text}</p>
                </div>
              `,
                )
                .join('')}
            </div>
          </section>
        </div>

        <aside class="flex flex-col gap-gutter-md">
          <section class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden" aria-labelledby="ingredients-title">
            <div class="p-gutter-lg flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between gap-gutter-sm">
                <h2 id="ingredients-title" class="font-headline text-headline-md text-light-on-surface">Ingrédients</h2>
                <div class="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface-container-low px-1 py-1">
                  <button type="button" id="servings-minus" aria-label="Diminuer les portions" class="inline-flex h-6 w-6 items-center justify-center rounded text-light-on-surface hover:bg-mint-soft">
                    <span class="material-symbols-outlined text-title-sm" aria-hidden="true">remove</span>
                  </button>
                  <span id="servings-label" class="px-2 font-mono text-mono-sm tabular-nums text-light-on-surface">${recipe.servings}</span>
                  <button type="button" id="servings-plus" aria-label="Augmenter les portions" class="inline-flex h-6 w-6 items-center justify-center rounded text-light-on-surface hover:bg-mint-soft">
                    <span class="material-symbols-outlined text-title-sm" aria-hidden="true">add</span>
                  </button>
                </div>
              </div>
              <p class="font-body text-body-sm text-light-on-surface-variant">Pour <span id="servings-copy">${recipe.servings} portions</span> · quantités ajustables de 1 à 12.</p>
              <div class="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Où faire les courses ?</p>
                  <span class="font-body text-[10px] text-light-on-surface-variant">Prix estimés</span>
                </div>
                <div id="store-picker" class="flex flex-wrap gap-1.5" role="group" aria-label="Choisir une enseigne"></div>
              </div>
              <div id="ingredients-list" class="divide-y divide-light-outline-variant"></div>
              <div class="flex items-baseline justify-between border-t border-light-outline-variant pt-gutter-md">
                <div>
                  <span class="block font-body text-body-sm text-light-on-surface-variant">Total recette</span>
                  <span id="total-cost" class="font-headline text-headline-md text-light-on-surface tabular-nums">${formatEuro(recipe.totalCost)}</span>
                </div>
                <div class="text-right">
                  <span class="block font-body text-body-sm text-light-on-surface-variant">Par portion</span>
                  <span id="per-serving" class="font-headline text-headline-md text-savings-green tabular-nums">${formatEuro(recipe.costPerServing)}</span>
                </div>
              </div>
              <div class="flex flex-col gap-2">
                <button type="button" id="basket-add" class="inline-flex w-full items-center justify-center gap-gutter-sm rounded bg-light-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-primary transition-colors"></button>
                <div id="basket-state" role="status" class="font-body text-body-sm text-light-on-surface-variant"></div>
              </div>
              <div class="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Panier complet par enseigne</p>
                  <span class="material-symbols-outlined text-title-sm text-light-on-surface-variant" aria-hidden="true">storefront</span>
                </div>
                <div id="store-comparison" class="mt-2 flex flex-col"></div>
              </div>
              <p class="rounded bg-light-surface-container-low px-gutter-sm py-gutter-xs font-body text-[11px] text-light-on-surface-variant">
                Prix estimés par enseigne à partir d'un panier moyen en France, hors énergie. Le mode « meilleur prix » choisit l'enseigne la moins chère ingrédient par ingrédient.
              </p>
            </div>
          </section>

          <section class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg" aria-labelledby="country-cost-title">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-title-lg text-savings-green" aria-hidden="true">public</span>
              <h2 id="country-cost-title" class="font-headline text-headline-md text-light-on-surface">Coût par pays</h2>
            </div>
            <p class="mt-2 font-body text-body-sm text-light-on-surface-variant">
              ${recipe.country} · moyenne de ${formatEuro(countryCost.average)} par personne sur ${countryCost.count} recette${countryCost.count > 1 ? 's' : ''} du catalogue, de ${formatEuro(countryCost.min)} à ${formatEuro(countryCost.max)}.
            </p>
          </section>

          <section aria-labelledby="related-title" class="flex flex-col gap-gutter-sm">
            <h2 id="related-title" class="font-headline text-headline-md text-light-on-surface">À découvrir aussi</h2>
            ${related
              .map(
                (item) => `
              <a href="/recette.html?recette=${item.slug}" class="group flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-2 hover:border-light-primary transition-colors">
                <img src="${item.image}" alt="" loading="lazy" class="h-14 w-14 rounded object-cover">
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${item.name}</span>
                  <span class="block font-body text-[11px] text-light-on-surface-variant">${item.country} · ${formatEuro(item.costPerServing)}/pers.</span>
                </span>
                <span class="material-symbols-outlined text-title-sm text-light-on-surface-variant" aria-hidden="true">chevron_right</span>
              </a>
            `,
              )
              .join('')}
          </section>
        </aside>
      </div>

      <nav class="flex flex-col sm:flex-row items-stretch justify-between gap-gutter-sm border-t border-light-outline-variant pt-gutter-lg" aria-label="Recettes précédente et suivante">
        <a href="/recette.html?recette=${previous.slug}" class="group flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md hover:border-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-lg text-light-on-surface-variant" aria-hidden="true">arrow_back</span>
          <span>
            <span class="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Précédente</span>
            <span class="block font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${previous.name}</span>
          </span>
        </a>
        <a href="/recette.html?recette=${next.slug}" class="group flex items-center justify-end gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md text-right hover:border-light-primary transition-colors">
          <span>
            <span class="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Suivante</span>
            <span class="block font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${next.name}</span>
          </span>
          <span class="material-symbols-outlined text-title-lg text-light-on-surface-variant" aria-hidden="true">arrow_forward</span>
        </a>
      </nav>
    </div>
  `;

  let servings = Math.min(12, readBasket().find((item) => item.slug === recipe.slug)?.servings ?? recipe.servings);
  let storeMode = 'best';

  const renderStorePicker = () => {
    const picker = document.getElementById('store-picker');
    if (!picker) return;
    const options = [
      { id: 'best', name: 'Meilleur prix' },
      ...STORES,
    ];
    picker.innerHTML = options
      .map(
        (store) =>
          `<button type="button" data-store="${store.id}" aria-pressed="${storeMode === store.id}">${store.name}</button>`,
      )
      .join('');
    picker.querySelectorAll('[data-store]').forEach((button) => {
      const active = button.dataset.store === storeMode;
      const base =
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-label text-[10px] transition-colors';
      button.className = active
        ? `${base} ${
            button.dataset.store === 'best'
              ? 'border-savings-green bg-savings-green text-white'
              : 'border-light-primary-container bg-light-primary-container text-white'
          }`
        : `${base} border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary hover:text-light-primary`;
    });
  };

  const renderBasketState = () => {
    const saved = readBasket().find((item) => item.slug === recipe.slug);
    const button = document.getElementById('basket-add');
    const upToDate = saved?.servings === servings;
    button.hidden = upToDate;
    button.textContent = saved ? `Mettre à jour : ${servings} portion${servings > 1 ? 's' : ''}` : 'Ajouter à la liste de courses';
    document.getElementById('basket-state').innerHTML = saved
      ? `Dans votre liste pour ${saved.servings} portion${saved.servings > 1 ? 's' : ''}.
         <a href="/panier.html" class="text-light-primary underline">Voir la liste</a> ·
         <button type="button" id="basket-remove" class="text-light-primary underline">Retirer</button>`
      : '';
  };

  const renderComparison = (ratio, bestTotal) => {
    const container = document.getElementById('store-comparison');
    if (!container) return;
    const ranking = storeRanking(recipe, ratio);
    const cheapest = ranking[0];
    const savings = cheapest.total - bestTotal;
    const rows = ranking
      .map(({ store, total }, index) => {
        const active = storeMode === store.id;
        return `
          <button type="button" data-store-row="${store.id}" class="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left transition-colors ${
            active ? 'bg-mint-soft' : 'hover:bg-light-surface-container-high'
          }">
            <span class="flex min-w-0 items-center gap-1.5 font-body text-body-sm ${
              index === 0 ? 'font-title text-light-on-surface' : 'text-light-on-surface-variant'
            }">
              ${store.name}
              ${
                index === 0
                  ? '<span class="shrink-0 rounded-full bg-savings-green/10 px-1.5 py-0.5 font-label text-[9px] uppercase tracking-wide text-savings-green">Le moins cher</span>'
                  : ''
              }
            </span>
            <span class="shrink-0 font-mono text-mono-sm tabular-nums ${
              index === 0 ? 'text-savings-green' : 'text-light-on-surface-variant'
            }">${formatEuro(total)}</span>
          </button>
        `;
      })
      .join('');
    container.innerHTML = `${rows}
      <div class="mt-1 flex items-center justify-between gap-2 border-t border-light-outline-variant px-2 pt-2">
        <span class="flex items-center gap-1.5 font-title text-title-sm text-light-on-surface">
          <span class="material-symbols-outlined text-title-sm text-savings-green" aria-hidden="true">auto_awesome</span>
          Meilleur prix éclaté
        </span>
        <span class="shrink-0 font-mono text-mono-sm tabular-nums text-savings-green">${formatEuro(bestTotal)}</span>
      </div>
      ${
        savings > 0.004
          ? `<p class="px-2 pb-1 font-body text-[10px] text-light-on-surface-variant">−${formatEuro(
              savings,
            )} vs ${cheapest.store.name}, en répartissant les achats.</p>`
          : `<p class="px-2 pb-1 font-body text-[10px] text-light-on-surface-variant">Identique au panier ${cheapest.store.name} : cette enseigne est déjà la moins chère sur chaque ingrédient.</p>`
      }
    `;
  };

  const renderIngredients = () => {
    const ratio = servings / recipe.servings;
    const list = document.getElementById('ingredients-list');
    let total = 0;
    list.innerHTML = recipe.ingredients
      .map((ingredient) => {
        let price;
        let storeName = '';
        if (storeMode === 'best') {
          const best = bestPrice(ingredient, ratio);
          price = best.price;
          storeName = best.store.name;
        } else {
          price = priceAtStore(ingredient, storeMode, ratio);
        }
        total += price;
        return `
        <div class="flex items-start justify-between gap-3 py-2.5">
          <div class="min-w-0">
            <p class="font-title text-title-sm text-light-on-surface">${ingredient.name}</p>
            <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${formatNumber(ingredient.qty * ratio)} ${ingredient.unit}</p>
          </div>
          <div class="shrink-0 text-right">
            <p class="font-mono text-mono-sm text-savings-green tabular-nums">${formatEuro(price)}</p>
            ${storeMode === 'best' ? `<p class="font-label text-[9px] uppercase tracking-wide text-light-primary">${storeName}</p>` : ''}
          </div>
        </div>
      `;
      })
      .join('');

    const bestTotal = bestBasket(recipe, ratio);
    document.getElementById('servings-label').textContent = String(servings);
    document.getElementById('servings-copy').textContent = `${servings} portion${servings > 1 ? 's' : ''}`;
    document.getElementById('total-cost').textContent = formatEuro(total);
    document.getElementById('per-serving').textContent = formatEuro(total / servings);
    document.getElementById('stat-per-serving').textContent = formatEuro(total / servings);
    const storeLabel = document.getElementById('stat-store-label');
    if (storeLabel) {
      storeLabel.textContent =
        storeMode === 'best'
          ? 'Meilleur prix par ingrédient'
          : `Prix ${STORES.find((store) => store.id === storeMode)?.name ?? 'enseigne'}`;
    }
    document.getElementById('servings-minus').disabled = servings <= 1;
    document.getElementById('servings-plus').disabled = servings >= 12;
    renderStorePicker();
    renderComparison(ratio, bestTotal);
    renderBasketState();
  };

  document.getElementById('servings-minus').addEventListener('click', () => {
    servings = Math.max(1, servings - 1);
    renderIngredients();
  });
  document.getElementById('servings-plus').addEventListener('click', () => {
    servings = Math.min(12, servings + 1);
    renderIngredients();
  });
  document.getElementById('store-picker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-store]');
    if (!button) return;
    storeMode = button.dataset.store;
    renderIngredients();
  });
  document.getElementById('store-comparison').addEventListener('click', (event) => {
    const button = event.target.closest('[data-store-row]');
    if (!button) return;
    storeMode = button.dataset.storeRow;
    renderIngredients();
  });

  document.getElementById('basket-add').addEventListener('click', () => {
    if (setInBasket(recipe.slug, servings)) renderBasketState();
    else document.getElementById('basket-state').textContent = "La liste n'a pas pu être enregistrée dans ce navigateur.";
  });
  document.getElementById('basket-state').addEventListener('click', (event) => {
    if (!event.target.closest('#basket-remove')) return;
    removeFromBasket(recipe.slug);
    renderBasketState();
  });

  renderIngredients();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.name,
    image: [`${origin}${recipe.image}`],
    description: recipe.description,
    recipeCuisine: recipe.country,
    recipeCategory: recipe.diets.map((diet) => DIETS[diet].label).join(', '),
    keywords: [recipe.name, recipe.country, recipe.region, ...recipe.diets].join(', '),
    prepTime: `PT${recipe.prep}M`,
    cookTime: `PT${recipe.cook}M`,
    totalTime: `PT${recipe.totalMin}M`,
    recipeYield: `${recipe.servings} portions`,
    recipeIngredient: recipe.ingredients.map(
      (ingredient) => `${formatNumber(ingredient.qty)} ${ingredient.unit} ${ingredient.name}`,
    ),
    recipeInstructions: recipe.steps.map(([title, text], stepIndex) => ({
      '@type': 'HowToStep',
      position: stepIndex + 1,
      name: title,
      text,
    })),
  };
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(jsonLd);
  document.head.appendChild(script);
}
