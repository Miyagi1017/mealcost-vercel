import { RECIPES, getRecipe } from './api.js';
import { formatEuro, formatTime as formatMinutes } from './format.js';
import { formatCountdown as formatTime, playChime, cookingSteps, everySecond, keepFocus } from './minuteurs.js';
import './basket.js';

const escapeHtml = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const DISHES = Object.fromEntries(
  RECIPES.map((recipe) => {
    const [vessel, steps, finishNote] = recipe.cuisson.dressage;
    return [
      recipe.slug,
      {
        title: recipe.name,
        photo: recipe.image,
        cost: `${formatEuro(recipe.costPerServing)} / portion`,
        totalTime: `${formatMinutes(recipe.totalMin)} au total`,
        plating: { vessel, steps, finishNote },
        timers: cookingSteps(recipe).flatMap((step, stepIdx) =>
          step.elements.map((element, i) => ({
            id: `${recipe.slug}-${stepIdx}-${i}`,
            title: element.label,
            heat: element.heat,
            duration: element.seconds,
            subtitle: `Étape ${step.title}. ${step.detail}`,
            tip: step.tip,
          })),
        ),
      },
    ];
  }),
);

let currentDishId = null;
let focusedTimerId = null;
const timerState = {};

function initDishState(dishId) {
  const dish = DISHES[dishId];
  dish.timers.forEach((t) => {
    if (!timerState[t.id]) {
      timerState[t.id] = {
        remaining: t.duration,
        running: false,
        completed: false
      };
    }
  });
}

function focusTimer(timerId) {
  focusedTimerId = timerId;
  renderAll();
}

function toggleTimer(timerId) {
  const state = timerState[timerId];
  if (!state) return;
  if (state.completed) {
    const dish = DISHES[currentDishId];
    const def = dish.timers.find((t) => t.id === timerId);
    state.remaining = def.duration;
    state.completed = false;
  }
  state.running = !state.running;
  renderAll();
}

function toggleFocusedTimer() {
  toggleTimer(focusedTimerId);
}

function adjustFocusedTimer(deltaSeconds) {
  const state = timerState[focusedTimerId];
  if (!state) return;
  state.remaining = Math.max(0, state.remaining + deltaSeconds);
  state.completed = state.remaining === 0;
  if (state.completed) state.running = false;
  renderAll();
}

function resetFocusedTimer() {
  const dish = DISHES[currentDishId];
  const def = dish.timers.find((t) => t.id === focusedTimerId);
  if (!def) return;
  timerState[focusedTimerId] = {
    remaining: def.duration,
    running: false,
    completed: false
  };
  renderAll();
}

function completeFocusedTimer() {
  timerState[focusedTimerId].remaining = 0;
  timerState[focusedTimerId].running = false;
  timerState[focusedTimerId].completed = true;
  renderAll();
}

function focusNextElement() {
  const timers = DISHES[currentDishId].timers;
  const idx = timers.findIndex((t) => t.id === focusedTimerId);
  const next = timers[(idx + 1) % timers.length];
  focusedTimerId = next.id;
  renderAll();
}

function startAllTimers() {
  const timers = DISHES[currentDishId].timers;
  timers.forEach((t) => {
    const st = timerState[t.id];
    if (!st.completed && st.remaining > 0) {
      st.running = true;
    }
  });
  renderAll();
}

function pauseAllTimers() {
  const timers = DISHES[currentDishId].timers;
  timers.forEach((t) => {
    timerState[t.id].running = false;
  });
  renderAll();
}

function resetAllTimers() {
  const timers = DISHES[currentDishId].timers;
  timers.forEach((t) => {
    timerState[t.id] = {
      remaining: t.duration,
      running: false,
      completed: false
    };
  });
  renderAll();
}

function renderAll() {
  keepFocus(drawAll);
}

function drawAll() {
  const dish = DISHES[currentDishId];
  const timers = dish.timers;
  const focusedIndex = timers.findIndex((t) => t.id === focusedTimerId);
  const focusedDef = timers[focusedIndex] || timers[0];
  const focusedSt = timerState[focusedDef.id];

  // Topbar & Dish Info
  document.getElementById('topbar-dish-title').textContent = dish.title;
  document.getElementById('topbar-total-time').textContent = dish.totalTime;
  document.getElementById('dish-photo').src = dish.photo;
  document.getElementById('dish-photo').alt = dish.title;
  document.getElementById('dish-cost-badge').textContent = dish.cost;

  // Active running count
  const runningCount = timers.filter((t) => timerState[t.id].running).length;
  const completedCount = timers.filter((t) => timerState[t.id].completed).length;

  document.getElementById('sidebar-active-timers-badge').innerHTML = `<span data-design-text-token="mono-sm">${runningCount}</span>`;
  document.getElementById('dish-completed-count').textContent = `${completedCount}/${timers.length} terminés`;

  const runningDot = document.getElementById('topbar-running-dot');
  const runningLabel = document.getElementById('topbar-running-label');
  const runningPill = document.getElementById('topbar-running-pill');
  if (runningCount > 0) {
    runningDot.className = 'w-2 h-2 rounded-full bg-savings-green animate-pulse';
    runningLabel.textContent = `${runningCount} actif${runningCount > 1 ? 's' : ''}`;
    runningPill.className = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-mint-soft border border-light-outline-variant text-savings-green font-label text-label-sm';
  } else {
    runningDot.className = 'w-2 h-2 rounded-full bg-light-outline';
    runningLabel.textContent = 'En attente';
    runningPill.className = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm';
  }

  // Main Focused Timer Card
  document.getElementById('main-step-badge').textContent = `Élément ${focusedIndex + 1}/${timers.length}`;
  document.getElementById('main-heat-text').textContent = focusedDef.heat;
  document.getElementById('main-timer-title').innerHTML = focusedDef.title;
  document.getElementById('main-timer-subtitle').innerHTML = focusedDef.subtitle;
  document.getElementById('main-chef-tip').textContent = focusedDef.tip;
  document.getElementById('main-countdown-display').textContent = formatTime(focusedSt.remaining);
  document.getElementById('main-original-duration').textContent = `Durée prévue : ${formatTime(focusedDef.duration)}`;

  const elapsed = focusedDef.duration - focusedSt.remaining;
  const pct = focusedDef.duration > 0 ? Math.min(100, Math.max(0, (elapsed / focusedDef.duration) * 100)) : 100;
  document.getElementById('main-progress-bar').style.width = `${pct}%`;

  const mainStatusPill = document.getElementById('main-status-pill');
  const mainToggleIcon = document.getElementById('main-toggle-icon');
  const mainToggleLabel = document.getElementById('main-toggle-label');

  if (focusedSt.completed) {
    mainStatusPill.textContent = 'Terminé';
    mainStatusPill.className = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-mint-soft text-savings-green font-label text-label-sm';
    mainToggleIcon.textContent = 'replay';
    mainToggleLabel.textContent = 'Relancer';
  } else if (focusedSt.running) {
    mainStatusPill.textContent = 'En cours';
    mainStatusPill.className = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-mint-soft text-savings-green font-label text-label-sm';
    mainToggleIcon.textContent = 'pause';
    mainToggleLabel.textContent = 'Pause';
  } else if (focusedSt.remaining < focusedDef.duration) {
    mainStatusPill.textContent = 'En pause';
    mainStatusPill.className = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-amber-bg text-amber-text font-label text-label-sm';
    mainToggleIcon.textContent = 'play_arrow';
    mainToggleLabel.textContent = 'Reprendre';
  } else {
    mainStatusPill.textContent = 'Prêt à démarrer';
    mainStatusPill.className = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm';
    mainToggleIcon.textContent = 'play_arrow';
    mainToggleLabel.textContent = 'Démarrer';
  }

  // Next element preview
  const nextDef = timers[(focusedIndex + 1) % timers.length];
  document.getElementById('next-element-name').innerHTML = `${nextDef.title} (${formatTime(nextDef.duration)})`;

  // Parallel Element Timers Grid
  const grid = document.getElementById('element-timers-grid');
  grid.innerHTML = timers.map((t, idx) => {
    const st = timerState[t.id];
    const isFocused = t.id === focusedTimerId;
    const itemPct = t.duration > 0 ? Math.min(100, Math.max(0, ((t.duration - st.remaining) / t.duration) * 100)) : 100;

    let badgeHtml = `<span class="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">Prêt</span>`;
    if (st.completed) {
      badgeHtml = `<span class="px-gutter-sm py-gutter-xs rounded-full bg-mint-soft text-savings-green font-label text-label-sm">Terminé</span>`;
    } else if (st.running) {
      badgeHtml = `<span class="px-gutter-sm py-gutter-xs rounded-full bg-mint-soft text-savings-green font-label text-label-sm">En cours</span>`;
    } else if (st.remaining < t.duration) {
      badgeHtml = `<span class="px-gutter-sm py-gutter-xs rounded-full bg-amber-bg text-amber-text font-label text-label-sm">Pause</span>`;
    }

    const cardBorder = isFocused
      ? 'border-light-primary bg-light-surface-container-lowest ring-1 ring-light-primary'
      : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary/60';

    return `
      <div class="rounded-lg border ${cardBorder} p-gutter-md flex flex-col gap-gutter-sm transition-colors duration-state-change">
        <div class="flex items-start justify-between gap-gutter-sm">
          <button type="button" onclick="focusTimer('${t.id}')" class="text-left min-w-0 flex-1">
            <span class="font-mono text-mono-sm text-light-primary block">0${idx + 1} · ${t.heat}</span>
            <span class="font-title text-title-lg text-light-on-surface block truncate">${t.title}</span>
          </button>
          ${badgeHtml}
        </div>

        <div class="w-full h-1.5 rounded-full bg-light-surface-container-low overflow-hidden">
          <div class="h-1.5 rounded-full bg-savings-green transition-[width] duration-state-change" style="width: ${itemPct}%"></div>
        </div>

        <div class="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onclick="focusTimer('${t.id}')"
            class="font-mono text-headline-md text-light-on-surface tabular-nums hover:text-light-primary transition-colors duration-state-change"
          >
            ${formatTime(st.remaining)}
          </button>

          <div class="flex items-center gap-gutter-xs">
            <button
              type="button"
              onclick="focusTimer('${t.id}')"
              class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-mint-soft transition-colors duration-state-change"
            >
              ${isFocused ? 'Affiché' : 'Afficher'}
            </button>
            <button
              type="button"
              onclick="toggleTimer('${t.id}')"
              aria-label="${st.running ? 'Mettre en pause' : 'Démarrer'} ${t.title}"
              class="w-9 h-9 rounded-md flex items-center justify-center ${st.running ? 'bg-amber-bg text-amber-text' : 'bg-light-primary text-light-on-primary'} hover:opacity-90 transition-opacity duration-state-change"
            >
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">${st.running ? 'pause' : (st.completed ? 'replay' : 'play_arrow')}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Sequence Summary List
  const seqList = document.getElementById('sequence-list');
  seqList.innerHTML = timers.map((t, idx) => {
    const st = timerState[t.id];
    const icon = st.completed ? 'check_circle' : (st.running ? 'timer' : 'radio_button_unchecked');
    const color = st.completed || st.running ? 'text-savings-green' : 'text-light-outline';
    return `
      <li class="flex items-center justify-between gap-gutter-sm py-gutter-xs">
        <button type="button" onclick="focusTimer('${t.id}')" class="flex items-center gap-gutter-xs min-w-0 text-left hover:text-light-on-surface transition-colors">
          <span class="material-symbols-outlined text-title-sm ${color}" aria-hidden="true">${icon}</span>
          <span class="truncate ${st.completed ? 'line-through opacity-60' : ''}">${idx + 1}. ${t.title}</span>
        </button>
        <span class="font-mono text-mono-sm tabular-nums shrink-0">${formatTime(t.duration)}</span>
      </li>
    `;
  }).join('');

  // Step-by-Step Cooking Guide
  document.getElementById('steps-progress-pill').textContent = `${completedCount}/${timers.length} étapes`;
  const guideEl = document.getElementById('step-by-step-guide');
  guideEl.innerHTML = timers.map((t, idx) => {
    const st = timerState[t.id];
    const isFocused = t.id === focusedTimerId;
    const borderClass = st.completed
      ? 'border-savings-green/40 bg-mint-soft/40'
      : (isFocused ? 'border-light-primary bg-light-surface-container-lowest ring-1 ring-light-primary' : 'border-light-outline-variant bg-light-surface-container-lowest');
    const numBg = st.completed
      ? 'bg-savings-green text-light-on-primary'
      : (isFocused ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-low text-light-primary');

    return `
      <article class="rounded-lg border ${borderClass} p-gutter-md flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md transition-colors duration-state-change">
        <div class="flex items-start gap-gutter-md min-w-0 flex-1">
          <div class="w-8 h-8 rounded-full ${numBg} font-mono text-mono-sm flex items-center justify-center shrink-0">
            ${st.completed ? '<span class="material-symbols-outlined text-title-sm" aria-hidden="true">check</span>' : `0${idx + 1}`}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
              <h3 class="font-title text-title-lg text-light-on-surface ${st.completed ? 'line-through opacity-70' : ''}">${t.title}</h3>
              <span class="px-gutter-sm py-gutter-xs rounded-full bg-amber-bg text-amber-text font-label text-label-sm">${t.heat}</span>
              <span class="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm tabular-nums">${formatTime(t.duration)}</span>
            </div>
            <p class="font-body text-body-md text-light-on-surface-variant text-pretty">${t.subtitle}</p>
          </div>
        </div>

        <div class="flex items-center gap-gutter-xs shrink-0 sm:pt-1">
          <button
            type="button"
            onclick="focusTimer('${t.id}'); toggleTimer('${t.id}')"
            class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md ${st.running ? 'bg-amber-bg text-amber-text' : 'bg-mint-soft text-light-primary'} font-label text-label-sm hover:opacity-90 transition-opacity duration-state-change"
          >
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">${st.running ? 'pause' : 'timer'}</span>
            <span>${st.running ? 'Pause' : (st.completed ? 'Relancer' : 'Minuteur')}</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  // Plating Advice Card
  if (dish.plating) {
    document.getElementById('plating-vessel-badge').textContent = dish.plating.vessel;
    document.getElementById('plating-finish-note').textContent = dish.plating.finishNote;
    document.getElementById('plating-tips-list').innerHTML = dish.plating.steps.map((stepText, i) => `
      <li class="flex items-start gap-gutter-sm">
        <span class="w-5 h-5 rounded-full bg-mint-soft text-light-primary font-mono text-mono-sm flex items-center justify-center shrink-0 mt-0.5">${i + 1}</span>
        <span class="font-body text-body-sm text-light-on-surface text-pretty">${stepText}</span>
      </li>
    `).join('');
  }

  // Ingredient Timer Management List
  document.getElementById('ingredients-timer-count').textContent = `${timers.length} minuteur${timers.length > 1 ? 's' : ''}`;
  document.getElementById('ingredient-timers-list').innerHTML = timers.map((t) => {
    const st = timerState[t.id];
    const statusBg = st.completed
      ? 'bg-mint-soft text-savings-green'
      : (st.running ? 'bg-mint-soft text-savings-green' : 'bg-light-surface-container-low text-light-on-surface-variant');
    const statusText = st.completed ? 'Terminé' : (st.running ? 'En cours' : 'Prêt');
    return `
      <div class="bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-gutter-xs">
            <span class="font-title text-title-sm text-light-on-surface truncate">${t.title}</span>
            <span class="px-gutter-sm py-0.5 rounded-full ${statusBg} font-label text-label-sm">${statusText}</span>
          </div>
          <span class="font-mono text-mono-sm text-light-on-surface-variant">${t.heat} · Durée ${formatTime(t.duration)}</span>
        </div>

        <div class="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onclick="adjustTimerDuration('${t.id}', -30)"
            aria-label="Retirer 30 secondes à ${t.title}"
            class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface hover:bg-mint-soft transition-colors duration-state-change"
          >
            -30s
          </button>
          <span class="font-mono text-mono-md text-light-on-surface tabular-nums w-14 text-center">${formatTime(st.remaining)}</span>
          <button
            type="button"
            onclick="adjustTimerDuration('${t.id}', 30)"
            aria-label="Ajouter 30 secondes à ${t.title}"
            class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface hover:bg-mint-soft transition-colors duration-state-change"
          >
            +30s
          </button>
          <button
            type="button"
            onclick="toggleTimer('${t.id}')"
            aria-label="${st.running ? 'Pause' : 'Démarrer'} ${t.title}"
            class="w-8 h-8 rounded flex items-center justify-center ${st.running ? 'bg-amber-bg text-amber-text' : 'bg-light-primary text-light-on-primary'} hover:opacity-90 transition-opacity duration-state-change"
          >
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">${st.running ? 'pause' : (st.completed ? 'replay' : 'play_arrow')}</span>
          </button>
          ${t.custom ? `
            <button
              type="button"
              onclick="removeCustomTimer('${t.id}')"
              aria-label="Supprimer ${t.title}"
              class="w-8 h-8 rounded bg-light-error-container text-light-on-error-container flex items-center justify-center hover:opacity-90 transition-opacity duration-state-change"
            >
              <span class="material-symbols-outlined text-title-sm" aria-hidden="true">delete</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function adjustTimerDuration(timerId, deltaSeconds) {
  const dish = DISHES[currentDishId];
  const def = dish.timers.find((t) => t.id === timerId);
  const st = timerState[timerId];
  if (!def || !st) return;
  def.duration = Math.max(30, def.duration + deltaSeconds);
  st.remaining = Math.max(0, st.remaining + deltaSeconds);
  st.completed = st.remaining === 0;
  if (st.completed) st.running = false;
  renderAll();
}

function addCustomIngredientTimer() {
  const nameInput = document.getElementById('custom-ing-name');
  const minsInput = document.getElementById('custom-ing-mins');
  const name = escapeHtml((nameInput.value || '').trim());
  const mins = Math.min(120, Math.max(1, parseInt(minsInput.value, 10) || 3));
  if (!name) return;

  const id = `custom-${Date.now()}`;
  const duration = mins * 60;
  DISHES[currentDishId].timers.push({
    id,
    title: name,
    heat: 'Personnalisé',
    duration,
    subtitle: `Cuisson personnalisée de ${mins} min pour ${name}.`,
    tip: 'Surveillez la texture en fin de minuterie.',
    custom: true
  });
  timerState[id] = { remaining: duration, running: false, completed: false };
  nameInput.value = '';
  renderAll();
}

function removeCustomTimer(timerId) {
  const dish = DISHES[currentDishId];
  dish.timers = dish.timers.filter((t) => t.id !== timerId);
  delete timerState[timerId];
  if (focusedTimerId === timerId && dish.timers.length > 0) {
    focusedTimerId = dish.timers[0].id;
  }
  renderAll();
}

function selectDish(dishId) {
  currentDishId = dishId;
  initDishState(dishId);
  focusedTimerId = DISHES[dishId].timers[0].id;
  document.getElementById('dish-select').value = dishId;
  document.getElementById('back-link').href = `/?recette=${dishId}`;
  renderAll();
}

everySecond((elapsed) => {
  const running = Object.values(timerState).filter((timer) => timer.running);
  running.forEach((timer) => {
    timer.remaining = Math.max(0, timer.remaining - elapsed);
    if (timer.remaining === 0) {
      timer.running = false;
      timer.completed = true;
      playChime();
    }
  });
  if (running.length) renderAll();
});

// Les boutons de la page appellent ces fonctions par leur attribut onclick.
Object.assign(window, { addCustomIngredientTimer, adjustFocusedTimer, adjustTimerDuration, completeFocusedTimer, focusNextElement, focusTimer, pauseAllTimers, removeCustomTimer, resetAllTimers, resetFocusedTimer, startAllTimers, toggleFocusedTimer, toggleTimer });

const select = document.getElementById('dish-select');
select.innerHTML = [...RECIPES]
  .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  .map((recipe) => `<option value="${recipe.slug}">${recipe.name}</option>`)
  .join('');
select.addEventListener('change', () => {
  history.replaceState(null, '', `?recette=${select.value}`);
  selectDish(select.value);
});
const requested = new URLSearchParams(window.location.search).get('recette');
selectDish(getRecipe(requested) ? requested : 'ramen-miso-oeuf-mollet');
