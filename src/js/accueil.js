import { RECIPES, bestPrice } from './api.js';
import { formatEuro, formatNumber, formatTime } from './format.js';
import { formatCountdown as formatMMSS, playChime, cookingSteps, everySecond, keepFocus } from './minuteurs.js';
import { readBasket, setInBasket, removeFromBasket } from './basket.js';
import credits from '../data/image-credits.json';

const byId = (id) => document.getElementById(id);
const CARD_ON = 'dish-card h-full bg-light-surface-container-lowest border-2 border-savings-green rounded-md overflow-hidden flex flex-col justify-between cursor-pointer transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary';
const CARD_OFF = 'dish-card h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col justify-between hover:border-savings-green cursor-pointer transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary';

const LABEL_ON = 'Fermer la recette';
const LABEL_OFF = 'Voir la recette et le coût';
const panel = byId('selected-dish-panel');

const DISHES = RECIPES.map((recipe) => {
  const [vessel, steps, note] = recipe.cuisson.dressage;
  return {
    slug: recipe.slug,
    title: recipe.name,
    eyebrow: `PLAT SÉLECTIONNÉ · ${recipe.country} · ${formatTime(recipe.totalMin)}`,
    servings: recipe.servings,
    costSummary: `${formatEuro(recipe.totalCost)} · ${formatEuro(recipe.costPerServing)} / portion`,
    plating: { vessel, steps, note },
    ingredients: recipe.ingredients.map((ingredient) => {
      const best = bestPrice(ingredient);
      return {
        name: ingredient.name,
        qty: `${formatNumber(ingredient.qty)} ${ingredient.unit}`,
        store: best.store.name,
        price: formatEuro(best.price),
      };
    }),
    steps: cookingSteps(recipe),
  };
});

// --- Catalogue

const plain = (value) =>
  String(value).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '');

const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name, 'fr'),
  cost: (a, b) => a.costPerServing - b.costPerServing,
  time: (a, b) => a.totalMin - b.totalMin,
};

const cardHtml = (recipe, order) => {
  const idx = RECIPES.indexOf(recipe);
  const active = panelOpen && idx === activeDishIdx;
  return `
    <div role="button" tabindex="0" data-dish="${idx}" aria-expanded="${active}" aria-controls="selected-dish-panel" class="${active ? CARD_ON : CARD_OFF}">
      <div class="relative h-44 overflow-hidden bg-sidebar-bg">
        <img src="${recipe.image}" alt="" loading="lazy" class="dish-photo-motion w-full h-full object-cover" style="animation-delay: ${(order % 3) * -3.5}s;">
        <span class="absolute top-gutter-sm left-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-sm">${recipe.country} · ${formatTime(recipe.totalMin)}</span>
        <span class="absolute top-gutter-sm right-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-sidebar-bg text-mint-accent font-mono text-mono-sm tabular-nums">${recipe.servings} portions</span>
      </div>
      <div class="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
        <div class="flex flex-col gap-gutter-xs">
          <h3 class="font-title text-title-lg text-light-on-surface">${recipe.name}</h3>
          <p class="font-body text-body-sm text-light-on-surface-variant">${recipe.description}</p>
        </div>
        <span class="inline-flex items-center gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant font-label text-label-sm text-light-primary">
          <span data-card-label>${active ? LABEL_ON : LABEL_OFF}</span>
          <span class="material-symbols-outlined text-title-sm" aria-hidden="true">expand_more</span>
        </span>
      </div>
    </div>`;
};

// La fiche s'insère dans la grille, sous la rangée de la carte choisie.
const placePanel = () => {
  const grid = byId('dish-grid');
  const cards = [...grid.querySelectorAll('[data-dish]')];
  const position = cards.findIndex((card) => Number(card.dataset.dish) === activeDishIdx);
  if (!panelOpen || position < 0) {
    panel.remove();
    return;
  }
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const last = Math.min(cards.length, (Math.floor(position / columns) + 1) * columns) - 1;
  if (cards[last].nextElementSibling !== panel) cards[last].after(panel);
};

const markCards = () => {
  document.querySelectorAll('[data-dish]').forEach((card) => {
    const active = panelOpen && Number(card.dataset.dish) === activeDishIdx;
    card.className = active ? CARD_ON : CARD_OFF;
    card.setAttribute('aria-expanded', String(active));
    card.querySelector('[data-card-label]').textContent = active ? LABEL_ON : LABEL_OFF;
  });
};

const closeDish = () => {
  panelOpen = false;
  placePanel();
  markCards();
  history.replaceState(null, '', window.location.pathname);
  const card = document.querySelector(`[data-dish="${activeDishIdx}"]`);
  card?.focus({ preventScroll: true });
  card?.scrollIntoView({ block: 'nearest' });
};

const renderCards = () => {
  const query = plain(byId('search-input').value.trim());
  const country = byId('country-filter').value;
  const found = RECIPES.filter(
    (recipe) =>
      (!country || recipe.countryCode === country) &&
      plain([recipe.name, recipe.country, recipe.region, recipe.description, ...recipe.ingredients.map((i) => i.name)].join(' ')).includes(query),
  ).sort(SORTS[byId('sort-filter').value]);
  panel.remove();
  byId('dish-grid').innerHTML = found.map(cardHtml).join('');
  placePanel();
  if (panel.isConnected) {
    renderTimerBar();
    renderSteps();
  }
  byId('empty-state').hidden = found.length > 0;
  byId('result-count').textContent = `${found.length} recette${found.length > 1 ? 's' : ''}`;
};

const renderBasketButton = () => {
  const saved = readBasket().some((item) => item.slug === DISHES[activeDishIdx].slug);
  byId('basket-toggle').textContent = saved ? 'Retirer de ma liste' : 'Ajouter à ma liste';
};

const initCatalogue = () => {
  const params = new URLSearchParams(window.location.search);
  const requested = DISHES.findIndex((dish) => dish.slug === params.get('recette'));
  const countries = [...new Map(RECIPES.map((recipe) => [recipe.countryCode, recipe.country]))].sort((a, b) =>
    a[1].localeCompare(b[1], 'fr'),
  );
  byId('country-filter').insertAdjacentHTML(
    'beforeend',
    countries.map(([code, name]) => `<option value="${code}">${name}</option>`).join(''),
  );
  if (requested < 0 && countries.some(([code]) => code === params.get('pays'))) byId('country-filter').value = params.get('pays');
  byId('recipe-total').textContent = String(RECIPES.length);

  byId('search-input').addEventListener('input', renderCards);
  byId('country-filter').addEventListener('change', renderCards);
  byId('sort-filter').addEventListener('change', renderCards);
  const open = (event) => {
    const card = event.target.closest('[data-dish]');
    if (!card) return;
    event.preventDefault();
    const idx = Number(card.dataset.dish);
    if (panelOpen && idx === activeDishIdx) closeDish();
    else window.selectDish(idx);
  };
  byId('dish-grid').addEventListener('click', open);
  byId('dish-grid').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') open(event);
  });
  byId('detail-close').addEventListener('click', closeDish);
  window.addEventListener('resize', placePanel);
  byId('basket-toggle').addEventListener('click', () => {
    const { slug, servings } = DISHES[activeDishIdx];
    if (readBasket().some((item) => item.slug === slug)) removeFromBasket(slug);
    else setInBasket(slug, servings);
    renderBasketButton();
  });

  byId('credits-list').innerHTML = credits
    .map(
      (credit) => `
      <p class="font-body text-body-sm text-light-on-surface-variant">
        ${RECIPES.find((recipe) => recipe.slug === credit.slug)?.name ?? credit.slug} :
        <a href="${credit.descriptionUrl}" target="_blank" rel="noopener noreferrer" class="underline">${credit.artist || 'Wikimedia Commons'}</a>,
        <a href="${credit.licenseUrl}" target="_blank" rel="noopener noreferrer" class="underline">${credit.license}</a>
      </p>`,
    )
    .join('');

  renderCards();
  if (requested >= 0) window.selectDish(requested);
};

// --- Plat sélectionné et minuteurs

let activeDishIdx = -1;
let panelOpen = false;
let activeStepIdx = 0;
let timerTotal = 420;
let timerRemaining = 420;
let timerRunning = false;
const elementTimers = {};

function getElKey(dishIdx, stepIdx, elIdx) {
  return `${dishIdx}-${stepIdx}-${elIdx}`;
}

function initDishElementTimers(dishIdx) {
  const dish = DISHES[dishIdx];
  dish.steps.forEach((st, stepIdx) => {
    st.elements.forEach((el, elIdx) => {
      const key = getElKey(dishIdx, stepIdx, elIdx);
      if (!elementTimers[key]) {
        elementTimers[key] = {
          total: el.seconds,
          remaining: el.seconds,
          running: false,
          completed: false
        };
      }
    });
  });
}

function renderTimerBar() {
  const dish = DISHES[activeDishIdx];
  const step = dish.steps[activeStepIdx] || dish.steps[0];
  document.getElementById('home-timer-step-label').textContent = step.title;
  document.getElementById('home-timer-display').textContent = formatMMSS(timerRemaining);

  const pct = timerTotal > 0 ? Math.min(100, Math.max(0, ((timerTotal - timerRemaining) / timerTotal) * 100)) : 100;
  document.getElementById('home-timer-progress').style.width = `${pct}%`;

  const statusEl = document.getElementById('home-timer-status');
  const iconEl = document.getElementById('home-timer-icon');
  const labelEl = document.getElementById('home-timer-btn-label');

  if (timerRemaining === 0) {
    statusEl.textContent = 'Terminé';
    statusEl.className = 'px-gutter-sm py-0.5 rounded-full bg-mint-soft text-savings-green font-label text-label-sm';
    iconEl.textContent = 'replay';
    labelEl.textContent = 'Relancer';
  } else if (timerRunning) {
    statusEl.textContent = 'En cours';
    statusEl.className = 'px-gutter-sm py-0.5 rounded-full bg-mint-soft text-savings-green font-label text-label-sm';
    iconEl.textContent = 'pause';
    labelEl.textContent = 'Pause';
  } else if (timerRemaining < timerTotal) {
    statusEl.textContent = 'En pause';
    statusEl.className = 'px-gutter-sm py-0.5 rounded-full bg-amber-bg text-amber-text font-label text-label-sm';
    iconEl.textContent = 'play_arrow';
    labelEl.textContent = 'Reprendre';
  } else {
    statusEl.textContent = 'Prêt';
    statusEl.className = 'px-gutter-sm py-0.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm';
    iconEl.textContent = 'play_arrow';
    labelEl.textContent = 'Démarrer';
  }
}

function renderSteps() {
  keepFocus(drawSteps);
}

function drawSteps() {
  const dish = DISHES[activeDishIdx];
  document.getElementById('detail-steps').innerHTML = dish.steps.map((st, stepIdx) => `
    <div class="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
      <div class="flex items-center justify-between gap-gutter-sm">
        <span class="font-title text-title-sm text-light-on-surface">${st.title}</span>
        <div class="flex items-center gap-gutter-xs shrink-0">
          <span class="font-mono text-mono-sm text-savings-green tabular-nums">${st.total}</span>
          ${st.seconds ? `<button
            type="button"
            onclick="startStepTimer(${stepIdx})"
            class="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded bg-mint-soft text-light-primary font-label text-label-sm hover:bg-mint-accent transition-colors duration-state-change"
          >
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">timer</span>
            <span>Étape</span>
          </button>` : ''}
        </div>
      </div>
      <p class="font-body text-body-sm text-light-on-surface-variant">${st.detail}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs pt-gutter-xs">
        ${st.elements.map((el, elIdx) => {
          const key = getElKey(activeDishIdx, stepIdx, elIdx);
          const et = elementTimers[key];
          const isRunning = et.running;
          const isDone = et.completed;
          const cardCls = isRunning
            ? 'border-savings-green bg-mint-soft/70'
            : (isDone ? 'border-savings-green/40 bg-mint-soft/40' : 'border-light-outline-variant bg-light-surface-container-lowest');
          const btnCls = isRunning
            ? 'bg-amber-bg text-amber-text'
            : (isDone ? 'bg-mint-soft text-savings-green' : 'bg-light-primary text-light-on-primary');
          const icon = isRunning ? 'pause' : (isDone ? 'replay' : 'play_arrow');
          return `
            <div class="rounded border ${cardCls} px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-xs">
              <div class="min-w-0 flex-1">
                <p class="font-title text-title-sm text-light-on-surface truncate">${el.label}</p>
                <p class="font-mono text-mono-sm text-light-on-surface-variant truncate">${el.heat}</p>
              </div>
              <div class="flex items-center gap-gutter-xs shrink-0">
                <span class="font-mono text-mono-md text-light-on-surface tabular-nums">${formatMMSS(et.remaining)}</span>
                <button
                  type="button"
                  onclick="toggleElementTimer(${stepIdx}, ${elIdx})"
                  aria-label="${isRunning ? 'Pause' : 'Démarrer'} ${el.label}"
                  class="w-7 h-7 rounded flex items-center justify-center ${btnCls} hover:opacity-90 transition-opacity duration-state-change"
                >
                  <span class="material-symbols-outlined text-title-sm" aria-hidden="true">${icon}</span>
                </button>
                <button
                  type="button"
                  onclick="resetElementTimer(${stepIdx}, ${elIdx})"
                  aria-label="Réinitialiser ${el.label}"
                  class="w-7 h-7 rounded bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center hover:bg-mint-soft transition-colors duration-state-change"
                >
                  <span class="material-symbols-outlined text-title-sm" aria-hidden="true">restart_alt</span>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}

window.toggleElementTimer = function (stepIdx, elIdx) {
  const key = getElKey(activeDishIdx, stepIdx, elIdx);
  const et = elementTimers[key];
  if (!et) return;
  if (et.completed || et.remaining === 0) {
    et.remaining = et.total;
    et.completed = false;
  }
  et.running = !et.running;
  renderSteps();
};

window.resetElementTimer = function (stepIdx, elIdx) {
  const key = getElKey(activeDishIdx, stepIdx, elIdx);
  const et = elementTimers[key];
  if (!et) return;
  et.remaining = et.total;
  et.running = false;
  et.completed = false;
  renderSteps();
};

window.toggleHomeTimer = function () {
  if (timerRemaining === 0) {
    timerRemaining = timerTotal;
  }
  timerRunning = !timerRunning;
  renderTimerBar();
};

window.addHomeTimerMinute = function () {
  timerRemaining += 60;
  timerTotal = Math.max(timerTotal, timerRemaining);
  renderTimerBar();
};

window.resetHomeTimer = function (stepIdx = activeStepIdx) {
  activeStepIdx = stepIdx;
  const step = DISHES[activeDishIdx].steps[activeStepIdx] || DISHES[activeDishIdx].steps[0];
  timerTotal = step.seconds;
  timerRemaining = step.seconds;
  timerRunning = false;
  renderTimerBar();
};

window.startStepTimer = function (stepIdx) {
  const step = DISHES[activeDishIdx].steps[stepIdx];
  if (!step) return;
  activeStepIdx = stepIdx;
  timerTotal = step.seconds;
  timerRemaining = step.seconds;
  timerRunning = true;
  renderTimerBar();
};

const showPanel = () => {
  panel.hidden = false;
  panelOpen = true;
  placePanel();
  markCards();
  if (panel.isConnected) {
    renderTimerBar();
    renderSteps();
  }
  history.replaceState(null, '', `?recette=${DISHES[activeDishIdx].slug}`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  byId('detail-title').focus({ preventScroll: true });
  panel.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
};

window.selectDish = function (idx) {
  const dish = DISHES[idx];
  if (!dish) return;
  // Rouvrir le même plat garde ses minuteurs en cours.
  if (idx === activeDishIdx) {
    showPanel();
    return;
  }
  activeDishIdx = idx;
  panelOpen = true;
  placePanel();
  initDishElementTimers(idx);
  window.resetHomeTimer(Math.max(0, dish.steps.findIndex((step) => step.seconds)));

  byId('detail-eyebrow').textContent = dish.eyebrow;
  byId('detail-title').textContent = dish.title;
  byId('detail-cost-pill').textContent = dish.costSummary;
  byId('detail-servings').textContent = `${dish.servings} portions`;
  byId('detail-link').href = `/recette.html?recette=${dish.slug}`;
  byId('timer-link').href = `/minuteur.html?recette=${dish.slug}`;
  byId('detail-ingredients').innerHTML = dish.ingredients
    .map(
      (ing) => `
      <div class="py-gutter-sm flex items-center justify-between gap-gutter-sm">
        <div>
          <p class="font-title text-title-sm text-light-on-surface">${ing.name}</p>
          <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${ing.qty} · ${ing.store}</p>
        </div>
        <span class="font-mono text-mono-sm text-savings-green tabular-nums shrink-0">${ing.price}</span>
      </div>`,
    )
    .join('');
  renderSteps();
  renderBasketButton();

  byId('detail-plating-vessel').textContent = dish.plating.vessel;
  byId('detail-plating-note').textContent = dish.plating.note;
  byId('detail-plating-steps').innerHTML = dish.plating.steps
    .map(
      (text, i) => `
      <li class="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm flex items-start gap-gutter-sm">
        <span class="w-5 h-5 rounded-full bg-mint-soft text-light-primary font-mono text-mono-sm flex items-center justify-center shrink-0 mt-0.5">${i + 1}</span>
        <span class="font-body text-body-sm text-light-on-surface text-pretty">${text}</span>
      </li>`,
    )
    .join('');

  showPanel();
};

everySecond((elapsed) => {
  if (timerRunning) {
    timerRemaining = Math.max(0, timerRemaining - elapsed);
    if (timerRemaining === 0) {
      timerRunning = false;
      playChime();
    }
    if (panel.isConnected) renderTimerBar();
  }
  const running = Object.values(elementTimers).filter((timer) => timer.running);
  running.forEach((timer) => {
    timer.remaining = Math.max(0, timer.remaining - elapsed);
    if (timer.remaining === 0) {
      timer.running = false;
      timer.completed = true;
      playChime();
    }
  });
  if (running.length && panel.isConnected) renderSteps();
});

initCatalogue();
