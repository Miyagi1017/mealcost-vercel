import {
  RECIPES,
  DIETS,
  formatEuro,
  formatTime,
  costByCountry,
} from '../data/recipes.js';
import credits from '../data/image-credits.json';

const state = {
  query: '',
  diet: 'all',
  country: 'all',
  difficulty: 'all',
  sort: 'name',
};

const dietTone = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
};

const difficultyTone = {
  Facile: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Intermédiaire: 'bg-amber-50 text-amber-800 border-amber-200',
  Avancé: 'bg-rose-50 text-rose-800 border-rose-200',
};

const dietBadge = (key) => {
  const diet = DIETS[key];
  if (!diet) return '';
  return `<span class="inline-flex items-center rounded-full border px-2 py-0.5 font-label text-[10px] uppercase tracking-wide ${dietTone[diet.tone]}">${diet.label}</span>`;
};

const card = (recipe) => `
  <article class="dish-card group bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col hover:border-light-primary transition-colors duration-200">
    <a href="/recette.html?recette=${recipe.slug}" class="relative block h-48 overflow-hidden bg-sidebar-bg" aria-label="Voir la recette ${recipe.name}">
      <img src="${recipe.image}" alt="${recipe.name}" loading="lazy" class="dish-photo-motion w-full h-full object-cover">
      <span class="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 font-label text-[10px] uppercase tracking-wide text-light-primary">
        <span class="font-mono">${recipe.countryCode}</span> · ${recipe.country}
      </span>
      <span class="absolute top-3 right-3 rounded-full bg-sidebar-bg px-2.5 py-1 font-mono text-[11px] tabular-nums text-mint-accent">
        ${formatEuro(recipe.costPerServing)}/pers.
      </span>
      <span class="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 font-label text-[10px] uppercase tracking-wide text-light-on-surface">
        ${recipe.difficulty} · ${formatTime(recipe.totalMin)}
      </span>
    </a>
    <div class="p-5 flex flex-1 flex-col gap-3">
      <div>
        <p class="font-label text-[10px] uppercase tracking-wider text-savings-green">${recipe.region}</p>
        <h3 class="mt-1 font-title text-title-lg text-light-on-surface">
          <a href="/recette.html?recette=${recipe.slug}" class="hover:text-light-primary transition-colors">${recipe.name}</a>
        </h3>
        <p class="mt-1 font-body text-body-sm text-light-on-surface-variant line-clamp-2">${recipe.description}</p>
      </div>
      <div class="flex flex-wrap gap-1.5">${recipe.diets.map(dietBadge).join('')}</div>
      <div class="mt-auto flex items-center justify-between border-t border-light-outline-variant pt-3">
        <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${recipe.servings} portions · ${formatEuro(recipe.totalCost)}</span>
        <span class="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
          Voir la fiche
          <span class="material-symbols-outlined text-title-sm" aria-hidden="true">arrow_forward</span>
        </span>
      </div>
    </div>
  </article>
`;

const matches = (recipe) => {
  const query = state.query.trim().toLowerCase();
  if (query) {
    const haystack = [
      recipe.name,
      recipe.country,
      recipe.region,
      recipe.description,
      ...recipe.diets.map((diet) => DIETS[diet]?.label ?? ''),
      ...recipe.ingredients.map((ingredient) => ingredient.name),
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (state.diet !== 'all') {
    if (state.diet === 'vegetarien') {
      if (!recipe.diets.includes('vegetarien') && !recipe.diets.includes('vegan')) return false;
    } else if (!recipe.diets.includes(state.diet)) {
      return false;
    }
  }
  if (state.country !== 'all' && recipe.countryCode !== state.country) return false;
  if (state.difficulty !== 'all' && recipe.difficulty !== state.difficulty) return false;
  return true;
};

const sortRecipes = (recipes) => {
  const sorted = [...recipes];
  switch (state.sort) {
    case 'cost-asc':
      return sorted.sort((a, b) => a.costPerServing - b.costPerServing);
    case 'cost-desc':
      return sorted.sort((a, b) => b.costPerServing - a.costPerServing);
    case 'time-asc':
      return sorted.sort((a, b) => a.totalMin - b.totalMin);
    case 'difficulty':
      return sorted.sort((a, b) => {
        const order = { Facile: 0, Intermédiaire: 1, Avancé: 2 };
        return order[a.difficulty] - order[b.difficulty] || a.name.localeCompare(b.name, 'fr');
      });
    default:
      return sorted.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }
};

const render = () => {
  const grid = document.getElementById('recipe-grid');
  const empty = document.getElementById('empty-state');
  const count = document.getElementById('result-count');
  if (!grid) return;

  const results = sortRecipes(RECIPES.filter(matches));
  grid.innerHTML = results.map(card).join('');
  if (empty) empty.hidden = results.length !== 0;
  if (count) count.textContent = `${results.length} recette${results.length > 1 ? 's' : ''}`;

  document.querySelectorAll('[data-diet]').forEach((button) => {
    const active = button.dataset.diet === state.diet;
    button.className = active
      ? 'inline-flex items-center gap-1.5 rounded-full border border-light-primary-container bg-light-primary-container px-3.5 py-2 font-label text-label-sm text-white transition-colors'
      : 'inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2 font-label text-label-sm text-light-on-surface-variant hover:border-light-primary hover:text-light-primary transition-colors';
    button.setAttribute('aria-pressed', String(active));
  });
};

const renderCountryCosts = () => {
  const container = document.getElementById('country-bars');
  if (!container) return;
  const groups = costByCountry();
  const max = Math.max(...groups.map((group) => group.average));
  container.innerHTML = groups
    .map(
      (group) => `
      <div class="flex flex-col gap-1.5">
        <div class="flex items-baseline justify-between gap-2">
          <span class="font-title text-title-sm text-light-on-surface">
            <span class="font-mono text-mono-sm text-light-on-surface-variant">${group.code}</span>
            ${group.name}
            <span class="font-body text-body-sm text-light-on-surface-variant">(${group.count})</span>
          </span>
          <span class="font-mono text-mono-sm tabular-nums text-savings-green">${formatEuro(group.average)}</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full bg-light-surface-container-high">
          <div class="h-full rounded-full bg-gradient-to-r from-light-primary to-savings-green" style="width:${Math.max(6, (group.average / max) * 100).toFixed(1)}%"></div>
        </div>
        <span class="font-body text-[11px] text-light-on-surface-variant">de ${formatEuro(group.min)} à ${formatEuro(group.max)} / personne</span>
      </div>
    `,
    )
    .join('');
};

const renderCredits = () => {
  const container = document.getElementById('credits-list');
  if (!container) return;
  const rows = credits
    .map((credit) => {
      const recipe = RECIPES.find((item) => item.slug === credit.slug);
      return { ...credit, recipeName: recipe ? recipe.name : credit.slug };
    })
    .sort((a, b) => a.recipeName.localeCompare(b.recipeName, 'fr'));
  container.innerHTML = rows
    .map(
      (credit) => `
      <p class="font-body text-[11px] leading-relaxed text-light-on-surface-variant">
        <span class="font-title text-title-sm text-light-on-surface">${credit.recipeName}</span> —
        <a href="${credit.descriptionUrl}" target="_blank" rel="noopener noreferrer" class="underline decoration-light-outline-variant hover:text-light-primary">${credit.artist || 'Wikimedia Commons'}</a>,
        <a href="${credit.licenseUrl}" target="_blank" rel="noopener noreferrer" class="underline decoration-light-outline-variant hover:text-light-primary">${credit.license}</a>
      </p>
    `,
    )
    .join('');
};

const initControls = () => {
  const country = document.getElementById('country-filter');
  if (country) {
    const countries = [...new Map(RECIPES.map((recipe) => [recipe.countryCode, recipe.country])).entries()].sort(
      (a, b) => a[1].localeCompare(b[1], 'fr'),
    );
    country.innerHTML =
      '<option value="all">Tous les pays</option>' +
      countries
        .map(([code, name]) => `<option value="${code}">${name} (${code})</option>`)
        .join('');
    const requestedCountry = new URLSearchParams(window.location.search).get('pays');
    if (requestedCountry && countries.some(([code]) => code === requestedCountry)) {
      state.country = requestedCountry;
      country.value = requestedCountry;
    }
  }

  const search = document.getElementById('search-input');
  if (search) {
    search.addEventListener('input', (event) => {
      state.query = event.target.value;
      render();
    });
  }

  document.querySelectorAll('[data-diet]').forEach((button) => {
    button.addEventListener('click', () => {
      state.diet = button.dataset.diet;
      render();
    });
  });

  if (country) {
    country.addEventListener('change', (event) => {
      state.country = event.target.value;
      render();
    });
  }

  const difficulty = document.getElementById('difficulty-filter');
  if (difficulty) {
    difficulty.addEventListener('change', (event) => {
      state.difficulty = event.target.value;
      render();
    });
  }

  const sort = document.getElementById('sort-filter');
  if (sort) {
    sort.addEventListener('change', (event) => {
      state.sort = event.target.value;
      render();
    });
  }

  const reset = document.getElementById('reset-filters');
  if (reset) {
    reset.addEventListener('click', () => {
      state.query = '';
      state.diet = 'all';
      state.country = 'all';
      state.difficulty = 'all';
      state.sort = 'name';
      if (search) search.value = '';
      if (country) country.value = 'all';
      if (difficulty) difficulty.value = 'all';
      if (sort) sort.value = 'name';
      render();
    });
  }

  const total = document.getElementById('recipe-total');
  if (total) total.textContent = String(RECIPES.length);
  const totalStat = document.getElementById('recipe-total-stat');
  if (totalStat) totalStat.textContent = String(RECIPES.length);
  const countryTotal = document.getElementById('country-total');
  if (countryTotal) countryTotal.textContent = String(costByCountry().length);
  const countryTotalStat = document.getElementById('country-total-stat');
  if (countryTotalStat) countryTotalStat.textContent = String(costByCountry().length);
  const average = document.getElementById('average-cost');
  if (average) {
    const avg = RECIPES.reduce((sum, recipe) => sum + recipe.costPerServing, 0) / RECIPES.length;
    average.textContent = formatEuro(avg);
  }
};

initControls();
render();
renderCountryCosts();
renderCredits();
