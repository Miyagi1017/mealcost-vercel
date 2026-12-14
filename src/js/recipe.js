// Fiche recette : histoire, variantes, ingrédients et prix par enseigne.
// Les données et les prix estimés viennent de l'API MealCost (/api/catalogue).
import credits from '../data/image-credits.json';
import { DIETS, formatEuro, formatNumber, formatTime } from './format.js';
import { cookingSteps, formatDuration } from './minuteurs.js';
import { ingredientCooking } from './cuisson-ingredients.js';

const params = new URLSearchParams(window.location.search);
const slug = params.get('recette') || '';
const root = document.getElementById('recipe-root');
const breadcrumb = document.getElementById('breadcrumb-name');
const timerHref = `/minuteur.html${slug ? `?recette=${encodeURIComponent(slug)}` : ''}`;
document.getElementById('nav-minuteur')?.setAttribute('href', timerHref);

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

const dietTone = {
  green: 'bg-mint-soft text-light-primary border-savings-green/30',
  rose: 'bg-amber-bg text-amber-text border-amber-text/20',
  blue: 'bg-light-surface-container-high text-light-primary border-light-outline-variant',
  amber: 'bg-amber-bg text-amber-text border-amber-text/20',
};

const dietBadge = (key) => {
  const diet = DIETS[key];
  if (!diet) return '';
  return `<span class="inline-flex items-center rounded-full border px-gutter-sm py-gutter-xs font-label text-label-sm ${dietTone[diet.tone] ?? dietTone.green}">${diet.label}</span>`;
};

const twoDigits = (value) => String(value).padStart(2, '0');

// mm:ss, ou h:mm:ss à partir d'une heure (marinades, mijotages).
const formatCountdown = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const rest = `${twoDigits(Math.floor((seconds % 3600) / 60))}:${twoDigits(seconds % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
};

// Le son doit être préparé pendant un clic, sinon le navigateur le bloque à la fin du minuteur.
let audio;
const unlockAudio = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audio ??= new AudioCtx();
    audio.resume();
  } catch {
    audio = undefined;
  }
};

const beep = () => {
  window.navigator.vibrate?.([200, 100, 200]);
  if (!audio) return;
  [0, 0.35, 0.7].forEach((delay) => {
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.1, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.25);
  });
};

const stepTimer = ({ label, heat, seconds }) => `
  <div data-timer data-seconds="${seconds}" data-label="${escapeHtml(label)}" class="mt-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
    <div class="min-w-0">
      <p class="font-title text-title-sm text-light-on-surface">${escapeHtml(label)}</p>
      <p class="font-body text-body-sm text-light-on-surface-variant">${escapeHtml(heat)}</p>
    </div>
    <div class="flex flex-wrap items-center gap-gutter-xs">
      <span data-time role="timer" class="font-mono text-mono-md tabular-nums text-light-on-surface">${formatCountdown(seconds)}</span>
      <button type="button" data-toggle class="rounded bg-light-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-white hover:bg-light-primary transition-colors"><span data-action>Démarrer</span><span class="sr-only"> : ${escapeHtml(label)}</span></button>
      <button type="button" data-reset class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface hover:bg-mint-soft transition-colors">Réinitialiser<span class="sr-only"> : ${escapeHtml(label)}</span></button>
    </div>
  </div>`;

const phaseHtml = (ingredient, phase, index) => `
  <li class="border-t border-light-outline-variant pt-gutter-sm">
    <p class="font-title text-title-sm text-light-on-surface">${index + 1}. ${escapeHtml(phase.label)}</p>
    <p class="font-label text-label-sm text-savings-green">Cuisson : ${escapeHtml(phase.heat)} · ${phase.seconds ? formatDuration(phase.seconds) : "à l'œil"}</p>
    <p class="mt-gutter-xs font-body text-body-md text-light-on-surface-variant">${escapeHtml(phase.text)}</p>
    ${phase.cue ? `<p class="mt-gutter-xs font-body text-body-md text-light-on-surface-variant"><span class="font-title text-title-sm text-light-on-surface">Contrôle :</span> ${escapeHtml(phase.cue)}</p>` : ''}
    <p class="mt-gutter-xs font-body text-body-sm text-light-on-surface-variant">Étape ${phase.step} de la recette : ${escapeHtml(phase.stepTitle)}</p>
    ${phase.seconds ? stepTimer({ label: `${ingredient.name} : ${phase.label}`, heat: phase.heat, seconds: phase.seconds }) : ''}
  </li>`;

// Un volet par ingrédient à cuire : préparation, puis chaque cuisson avec son minuteur.
const ingredientCookingHtml = (recipe) => {
  const items = ingredientCooking(recipe);
  if (!items.length) return '';
  return `
    <section aria-labelledby="ingredient-cooking-title" class="flex flex-col gap-gutter-sm">
      <h2 id="ingredient-cooking-title" class="font-headline text-headline-md text-light-on-surface">Cuisson ingrédient par ingrédient</h2>
      <p class="font-body text-body-sm text-light-on-surface-variant">Ouvrez un ingrédient pour voir sa préparation, son feu et ses minuteurs. Les ingrédients cuits ensemble partagent la même durée : un seul minuteur suffit.</p>
      ${items
        .map(({ index, preparation, phases }, position) => {
          const ingredient = recipe.ingredients[index];
          const timers = phases.filter((phase) => phase.seconds).length;
          return `
      <details data-ingredient="${index}" ${position === 0 ? 'open' : ''} class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
        <summary class="cursor-pointer p-gutter-md font-title text-title-lg text-light-on-surface">
          ${escapeHtml(ingredient.name)}
          <span class="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">· ${formatNumber(ingredient.qty)} ${escapeHtml(ingredient.unit)} · ${timers ? `${timers} minuteur${timers > 1 ? 's' : ''}` : "à l'œil"}</span>
          <span data-live class="font-mono text-mono-sm tabular-nums text-savings-green"></span>
        </summary>
        <div class="px-gutter-md pb-gutter-md">
          ${preparation ? `<p class="mb-gutter-sm font-body text-body-md text-light-on-surface-variant"><span class="font-title text-title-sm text-light-on-surface">Préparation :</span> ${escapeHtml(preparation)}</p>` : ''}
          <ol class="flex flex-col gap-gutter-sm">${phases.map((phase, i) => phaseHtml(ingredient, phase, i)).join('')}</ol>
        </div>
      </details>`;
        })
        .join('')}
    </section>`;
};

// Le temps restant vient de l'heure réelle : il reste juste même si l'onglet est en veille.
const setupTimers = (announce) => {
  root.querySelectorAll('[data-timer]').forEach((timer) => {
    const duration = Number(timer.dataset.seconds);
    const { label } = timer.dataset;
    const time = timer.querySelector('[data-time]');
    const action = timer.querySelector('[data-action]');
    // Rappel dans le titre du volet, visible même quand il est fermé.
    const live = timer.closest('details')?.querySelector('[data-live]');
    const remind = (text) => {
      if (live) live.textContent = text;
    };
    let remainingMs = duration * 1000;
    let endsAt = 0;
    let interval = null;

    const show = () => {
      time.textContent = formatCountdown(Math.ceil(remainingMs / 1000));
    };
    const stop = () => {
      window.clearInterval(interval);
      interval = null;
      action.textContent = 'Démarrer';
    };
    const tick = () => {
      remainingMs = Math.max(0, endsAt - Date.now());
      show();
      remind(`· En cours ${time.textContent}`);
      if (remainingMs > 0) return false;
      stop();
      remind('· Terminé');
      beep();
      announce(`Minuteur terminé : ${label}.`);
      return true;
    };

    timer.querySelector('[data-toggle]').addEventListener('click', () => {
      if (interval) {
        if (tick()) return;
        stop();
        remind(`· En pause ${time.textContent}`);
        announce(`Minuteur en pause : ${label}, ${time.textContent} restantes.`);
        return;
      }
      unlockAudio();
      if (remainingMs <= 0) remainingMs = duration * 1000;
      endsAt = Date.now() + remainingMs;
      interval = window.setInterval(tick, 250);
      action.textContent = 'Pause';
      show();
      announce(`Minuteur démarré : ${label}, ${time.textContent}.`);
    });
    timer.querySelector('[data-reset]').addEventListener('click', () => {
      stop();
      remainingMs = duration * 1000;
      show();
      remind('');
      announce(`Minuteur réinitialisé : ${label}.`);
    });
  });
};

const priceInfo = (recipe, storeMode, ratio, stores) => {
  let total = 0;
  const lines = recipe.ingredients.map((ingredient) => {
    const basePrices = ingredient.prices ?? {};
    const best = stores.reduce(
      (current, store) =>
        basePrices[store.id] !== undefined && (!current || basePrices[store.id] < current.price)
          ? { store, price: basePrices[store.id] }
          : current,
      null,
    );
    const chosen =
      storeMode === 'best' || !best
        ? best
        : { store: stores.find((store) => store.id === storeMode) ?? best.store, price: basePrices[storeMode] ?? best.price };
    const price = (chosen?.price ?? 0) * ratio;
    total += price;
    return { ingredient, price, store: chosen?.store };
  });
  return { lines, total };
};

const bestBasketTotal = (recipe, ratio, stores) =>
  recipe.ingredients.reduce((sum, ingredient) => {
    const prices = stores
      .map((store) => ingredient.prices?.[store.id])
      .filter((price) => Number.isFinite(price));
    return sum + (prices.length ? Math.min(...prices) : 0) * ratio;
  }, 0);

const ranking = (recipe, ratio, stores) =>
  stores
    .map((store) => ({
      store,
      total: recipe.ingredients.reduce((sum, ingredient) => sum + (ingredient.prices?.[store.id] ?? 0) * ratio, 0),
    }))
    .sort((a, b) => a.total - b.total);

const init = async () => {
  let catalogue;
  try {
    const response = await fetch('/api/catalogue');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    catalogue = await response.json();
  } catch (error) {
    root.innerHTML = `
      <section class="max-w-2xl mx-auto px-gutter-lg py-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <span class="material-symbols-outlined text-[56px] text-light-primary" aria-hidden="true">cloud_off</span>
        <h1 class="font-display text-display-lg-mobile text-light-on-surface">Catalogue indisponible</h1>
        <p class="font-body text-body-md text-light-on-surface-variant">Les recettes n'ont pas pu être chargées. Réessayez dans un instant.</p>
        <a href="/" class="inline-flex items-center gap-2 rounded bg-light-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-white hover:bg-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
          Retour à l'accueil
        </a>
      </section>`;
    setMeta('meta[name="robots"]', 'content', 'noindex, nofollow');
    return;
  }

  const { recipes = [], stores = [] } = catalogue;
  const recipe = recipes.find((item) => item.slug === slug);

  if (!recipe) {
    document.title = 'Recette introuvable — MealCost';
    if (breadcrumb) breadcrumb.textContent = 'Recette introuvable';
    setMeta('meta[name="robots"]', 'content', 'noindex, nofollow');
    root.innerHTML = `
      <section class="max-w-2xl mx-auto px-gutter-lg py-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <span class="material-symbols-outlined text-[56px] text-light-primary" aria-hidden="true">search_off</span>
        <h1 class="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface">Cette recette n'existe pas encore.</h1>
        <p class="font-body text-body-md text-light-on-surface-variant">Le catalogue compte ${recipes.length} fiches vérifiées. Revenez au catalogue pour explorer les recettes disponibles.</p>
        <a href="/" class="inline-flex items-center gap-2 rounded bg-light-primary-container px-gutter-md py-gutter-sm font-label text-label-lg text-white hover:bg-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
          Retour au catalogue
        </a>
      </section>`;
    return;
  }

  const origin = window.location.origin;
  const canonical = `${origin}/recette.html?recette=${encodeURIComponent(recipe.slug)}`;
  const title = `${recipe.name} — ${recipe.country} | MealCost`;
  document.title = title;
  if (breadcrumb) breadcrumb.textContent = recipe.name;
  setMeta('link[rel="canonical"]', 'href', canonical);
  setMeta('meta[name="description"]', 'content', recipe.description);
  setMeta('meta[name="robots"]', 'content', 'index, follow');
  setMeta('meta[property="og:type"]', 'content', 'article');
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', recipe.description);
  setMeta('meta[property="og:url"]', 'content', canonical);
  setMeta('meta[property="og:image"]', 'content', `${origin}${recipe.image}`);
  setMeta('meta[property="og:image:alt"]', 'content', recipe.name);
  setMeta('meta[name="twitter:title"]', 'content', title);
  setMeta('meta[name="twitter:description"]', 'content', recipe.description);
  setMeta('meta[name="twitter:image"]', 'content', `${origin}${recipe.image}`);

  const index = recipes.findIndex((item) => item.slug === recipe.slug);
  const previous = recipes[(index - 1 + recipes.length) % recipes.length];
  const next = recipes[(index + 1) % recipes.length];
  const sameCountry = recipes.filter((item) => item.countryCode === recipe.countryCode);
  const countryAverage =
    sameCountry.reduce((sum, item) => sum + item.costPerServing, 0) / Math.max(1, sameCountry.length);
  const related = recipes
    .filter((item) => item.slug !== recipe.slug)
    .sort((a, b) => {
      const score = (item) =>
        (item.countryCode === recipe.countryCode ? 2 : 0) +
        (item.diets ?? []).filter((diet) => (recipe.diets ?? []).includes(diet)).length;
      return score(b) - score(a) || a.name.localeCompare(b.name, 'fr');
    })
    .slice(0, 3);

  const credit = credits.find((item) => item.slug === recipe.slug);
  const creditLine = credit
    ? `<p class="font-body text-[11px] text-light-on-surface-variant">
        Photo : <a href="${credit.descriptionUrl}" target="_blank" rel="noopener noreferrer" class="underline decoration-light-outline-variant hover:text-light-primary">${escapeHtml(credit.artist || 'Wikimedia Commons')}</a>
        · <a href="${credit.licenseUrl}" target="_blank" rel="noopener noreferrer" class="underline decoration-light-outline-variant hover:text-light-primary">${escapeHtml(credit.license)}</a>
        · Wikimedia Commons
      </p>`
    : '';

  const timedSteps = cookingSteps(recipe);

  root.innerHTML = `
    <div class="max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-lg lg:gap-gutter-xl">
      <nav class="flex flex-wrap items-center gap-2 font-body text-body-sm text-light-on-surface-variant" aria-label="Fil d'Ariane">
        <a href="/" class="hover:text-light-primary transition-colors">Catalogue</a>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(recipe.country)}</span>
        <span aria-hidden="true">/</span>
        <span class="font-title text-title-sm text-light-on-surface">${escapeHtml(recipe.name)}</span>
      </nav>

      <header class="flex flex-col gap-gutter-md">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-sidebar-bg px-gutter-sm py-gutter-xs font-label text-label-sm uppercase tracking-wider text-mint-accent">
            <span class="font-mono">${escapeHtml(recipe.countryCode)}</span> · ${escapeHtml(recipe.country)}
          </span>
          <span class="font-label text-label-sm uppercase tracking-wider text-savings-green">${escapeHtml(recipe.region)}</span>
        </div>
        <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-gutter-md">
          <div class="max-w-3xl">
            <h1 class="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">${escapeHtml(recipe.name)}</h1>
            <p class="mt-gutter-xs font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">${escapeHtml(recipe.description)}</p>
          </div>
          <div class="flex flex-wrap gap-1.5">${(recipe.diets ?? []).map(dietBadge).join('')}</div>
        </div>
      </header>

      <section class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm" aria-label="Repères de la recette">
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Coût / personne</p>
          <p class="mt-1 font-headline text-headline-md text-savings-green tabular-nums" id="stat-per-serving">${formatEuro(recipe.costPerServing)}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant" id="stat-store-label">Meilleur prix par ingrédient</p>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Temps total</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface tabular-nums">${formatTime(recipe.totalMin)}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">${recipe.prep} min préparation · ${recipe.cook} min cuisson</p>
          <a href="${timerHref}" class="mt-1 inline-flex items-center gap-1 font-label text-label-sm text-light-primary underline hover:text-savings-green">
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">timer</span>
            Ouvrir le minuteur
          </a>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Difficulté</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface">${escapeHtml(recipe.difficulty)}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">${recipe.steps.length} étapes guidées</p>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Recette de base</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface tabular-nums">${recipe.servings} portions</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">Quantités ajustables</p>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        <div class="lg:col-span-2 flex flex-col gap-gutter-lg min-w-0">
          <figure class="flex flex-col gap-2">
            <div class="relative h-64 md:h-96 overflow-hidden rounded-md bg-sidebar-bg">
              <img src="${recipe.image}" alt="${escapeHtml(recipe.name)}" class="dish-photo-motion w-full h-full object-cover" fetchpriority="high">
              <span class="absolute bottom-3 left-3 rounded-full bg-sidebar-bg/95 px-gutter-sm py-1 font-label text-label-sm text-mint-accent">${escapeHtml(recipe.country)} · ${escapeHtml(recipe.region)}</span>
            </div>
            ${creditLine}
          </figure>

          <section class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg" aria-labelledby="history-title">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">auto_stories</span>
              <h2 id="history-title" class="font-headline text-headline-md text-light-on-surface">Histoire de la recette</h2>
            </div>
            <p class="mt-gutter-sm font-body text-body-md text-light-on-surface-variant text-pretty">${escapeHtml(recipe.history)}</p>
          </section>

          ${ingredientCookingHtml(recipe)}

          <section aria-labelledby="steps-title" class="flex flex-col gap-gutter-sm">
            <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 id="steps-title" class="font-headline text-headline-md text-light-on-surface">Étapes de préparation</h2>
              <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${formatTime(recipe.totalMin)} au total</span>
            </div>
            <p id="steps-servings" class="font-body text-body-sm text-light-on-surface-variant"></p>
            ${recipe.steps
              .map(
                ([stepTitle, text, tip, substeps], stepIndex) => `
              <article class="relative rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg pl-14">
                <span class="absolute left-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-full bg-light-primary-container font-mono text-mono-sm text-white">${stepIndex + 1}</span>
                <h3 class="font-title text-title-lg text-light-on-surface">${escapeHtml(stepTitle)}</h3>
                <p class="mt-1 font-body text-body-md text-light-on-surface-variant">${escapeHtml(text)}</p>
                ${
                  Array.isArray(substeps) && substeps.length
                    ? `<ol class="mt-gutter-sm list-decimal pl-5 space-y-2 font-body text-body-md text-light-on-surface-variant">${substeps.map((substep) => `<li>${escapeHtml(substep)}</li>`).join('')}</ol>`
                    : ''
                }
                ${timedSteps[stepIndex].elements.map(stepTimer).join('')}
                ${
                  tip
                    ? `<div class="mt-gutter-sm flex items-start gap-2 rounded bg-mint-soft px-gutter-sm py-gutter-xs">
                        <span class="material-symbols-outlined text-title-sm text-light-primary" aria-hidden="true">lightbulb</span>
                        <p class="font-body text-body-sm text-light-on-surface-variant"><span class="font-label text-label-sm text-light-primary">Astuce · </span>${escapeHtml(tip)}</p>
                      </div>`
                    : ''
                }
              </article>
            `,
              )
              .join('')}
            <p id="timer-status" class="sr-only" aria-live="polite"></p>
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
                    ${escapeHtml(place)}
                  </p>
                  <p class="mt-1 font-body text-body-sm text-light-on-surface-variant">${escapeHtml(text)}</p>
                </div>
              `,
                )
                .join('')}
            </div>
          </section>
        </div>

        <aside class="flex flex-col gap-gutter-md min-w-0">
          <section class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden" aria-labelledby="ingredients-title">
            <div class="p-gutter-lg flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between gap-gutter-sm">
                <h2 id="ingredients-title" class="font-headline text-headline-md text-light-on-surface">Ingrédients</h2>
                <div class="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface-container-low px-1 py-1">
                  <button type="button" id="servings-minus" aria-label="Diminuer les portions" class="inline-flex h-6 w-6 items-center justify-center rounded text-light-on-surface hover:bg-mint-soft disabled:opacity-40 disabled:hover:bg-transparent">
                    <span class="material-symbols-outlined text-title-sm" aria-hidden="true">remove</span>
                  </button>
                  <span id="servings-label" class="px-2 font-mono text-mono-sm tabular-nums text-light-on-surface">${recipe.servings}</span>
                  <button type="button" id="servings-plus" aria-label="Augmenter les portions" class="inline-flex h-6 w-6 items-center justify-center rounded text-light-on-surface hover:bg-mint-soft disabled:opacity-40 disabled:hover:bg-transparent">
                    <span class="material-symbols-outlined text-title-sm" aria-hidden="true">add</span>
                  </button>
                </div>
              </div>
              <p class="font-body text-body-sm text-light-on-surface-variant">Pour <span id="servings-copy">${recipe.servings} portions</span> · quantités ajustables de 1 à 12.</p>
              <div class="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Où faire les courses ?</p>
                  <span class="font-body text-[10px] text-light-on-surface-variant">Prix estimés</span>
                </div>
                <div id="store-picker" class="flex flex-wrap gap-1.5" role="group" aria-label="Choisir une enseigne"></div>
              </div>
              <div id="ingredients-list" class="divide-y divide-light-outline-variant"></div>
              <div class="flex items-baseline justify-between gap-gutter-sm border-t border-light-outline-variant pt-gutter-md">
                <div>
                  <span class="block font-body text-body-sm text-light-on-surface-variant">Total recette</span>
                  <span id="total-cost" class="font-headline text-headline-md text-light-on-surface tabular-nums">${formatEuro(recipe.totalCost)}</span>
                </div>
                <div class="text-right">
                  <span class="block font-body text-body-sm text-light-on-surface-variant">Par portion</span>
                  <span id="per-serving" class="font-headline text-headline-md text-savings-green tabular-nums">${formatEuro(recipe.costPerServing)}</span>
                </div>
              </div>
              <div class="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Panier complet par enseigne</p>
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
              ${escapeHtml(recipe.country)} · moyenne de ${formatEuro(countryAverage)} par personne sur ${sameCountry.length} recette${sameCountry.length > 1 ? 's' : ''} du catalogue, de ${formatEuro(Math.min(...sameCountry.map((item) => item.costPerServing)))} à ${formatEuro(Math.max(...sameCountry.map((item) => item.costPerServing)))}.
            </p>
          </section>

          <section aria-labelledby="related-title" class="flex flex-col gap-gutter-sm">
            <h2 id="related-title" class="font-headline text-headline-md text-light-on-surface">À découvrir aussi</h2>
            ${related
              .map(
                (item) => `
              <a href="/recette.html?recette=${encodeURIComponent(item.slug)}" class="group flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-2 hover:border-light-primary transition-colors">
                <img src="${item.image}" alt="" loading="lazy" class="h-14 w-14 rounded object-cover">
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${escapeHtml(item.name)}</span>
                  <span class="block font-body text-[11px] text-light-on-surface-variant">${escapeHtml(item.country)} · ${formatEuro(item.costPerServing)}/pers.</span>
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
        <a href="/recette.html?recette=${encodeURIComponent(previous.slug)}" class="group flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md hover:border-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-lg text-light-on-surface-variant" aria-hidden="true">arrow_back</span>
          <span>
            <span class="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Précédente</span>
            <span class="block font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${escapeHtml(previous.name)}</span>
          </span>
        </a>
        <a href="/recette.html?recette=${encodeURIComponent(next.slug)}" class="group flex items-center justify-end gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md text-right hover:border-light-primary transition-colors">
          <span>
            <span class="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Suivante</span>
            <span class="block font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${escapeHtml(next.name)}</span>
          </span>
          <span class="material-symbols-outlined text-title-lg text-light-on-surface-variant" aria-hidden="true">arrow_forward</span>
        </a>
      </nav>
    </div>
  `;

  let servings = recipe.servings;
  let storeMode = 'best';

  const renderStorePicker = () => {
    const picker = document.getElementById('store-picker');
    if (!picker) return;
    const options = [{ id: 'best', name: 'Meilleur prix' }, ...stores];
    picker.innerHTML = options
      .map(
        (store) =>
          `<button type="button" data-store="${store.id}" aria-pressed="${storeMode === store.id}">${escapeHtml(store.name)}</button>`,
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

  const renderComparison = (ratio, bestTotal) => {
    const container = document.getElementById('store-comparison');
    if (!container) return;
    const rows = ranking(recipe, ratio, stores);
    const cheapest = rows[0];
    const savings = cheapest.total - bestTotal;
    container.innerHTML = `${rows
      .map(({ store, total }, rowIndex) => {
        const active = storeMode === store.id;
        return `
          <button type="button" data-store-row="${store.id}" class="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left transition-colors ${
            active ? 'bg-mint-soft' : 'hover:bg-light-surface-container-high'
          }">
            <span class="flex min-w-0 flex-wrap items-center gap-1.5 font-body text-body-sm ${
              rowIndex === 0 ? 'font-title text-light-on-surface' : 'text-light-on-surface-variant'
            }">
              ${escapeHtml(store.name)}
              ${
                rowIndex === 0
                  ? '<span class="shrink-0 rounded-full bg-savings-green/10 px-1.5 py-0.5 font-label text-[9px] uppercase tracking-wide text-savings-green">Le moins cher</span>'
                  : ''
              }
              ${
                store.tag
                  ? `<span class="shrink-0 rounded-full bg-light-surface-container-high px-1.5 py-0.5 font-label text-[9px] uppercase tracking-wide text-light-on-surface-variant">${escapeHtml(store.tag)}</span>`
                  : ''
              }
            </span>
            <span class="shrink-0 font-mono text-mono-sm tabular-nums ${
              rowIndex === 0 ? 'text-savings-green' : 'text-light-on-surface-variant'
            }">${formatEuro(total)}</span>
          </button>
        `;
      })
      .join('')}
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
            )} vs ${escapeHtml(cheapest.store.name)}, en répartissant les achats.</p>`
          : `<p class="px-2 pb-1 font-body text-[10px] text-light-on-surface-variant">Identique au panier ${escapeHtml(cheapest.store.name)} : cette enseigne est déjà la moins chère sur chaque ingrédient.</p>`
      }`;
  };

  const render = () => {
    const ratio = servings / recipe.servings;
    const { lines, total } = priceInfo(recipe, storeMode, ratio, stores);
    const bestTotal = bestBasketTotal(recipe, ratio, stores);
    const list = document.getElementById('ingredients-list');
    if (!list) return;
    list.innerHTML = lines
      .map(
        ({ ingredient, price, store }) => `
        <div class="flex items-start justify-between gap-3 py-2.5">
          <div class="min-w-0">
            <p class="font-title text-title-sm text-light-on-surface">${escapeHtml(ingredient.name)}</p>
            <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${formatNumber(ingredient.qty * ratio)} ${escapeHtml(ingredient.unit)}</p>
          </div>
          <div class="shrink-0 text-right">
            <p class="font-mono text-mono-sm text-savings-green tabular-nums">${formatEuro(price)}</p>
            ${storeMode === 'best' ? `<p class="font-label text-[9px] uppercase tracking-wide text-light-primary">${escapeHtml(store?.name ?? '')}</p>` : ''}
          </div>
        </div>
      `,
      )
      .join('');

    document.getElementById('servings-label').textContent = String(servings);
    document.getElementById('steps-servings').textContent =
      servings === recipe.servings
        ? `Quantités et temps donnés pour ${recipe.servings} portions.`
        : `Les quantités citées ci-dessous sont pour ${recipe.servings} portions. Pour ${servings}, suivez la liste des ingrédients et surveillez la cuisson.`;
    document.getElementById('servings-copy').textContent = `${servings} portion${servings > 1 ? 's' : ''}`;
    document.getElementById('total-cost').textContent = formatEuro(total);
    document.getElementById('per-serving').textContent = formatEuro(total / servings);
    document.getElementById('stat-per-serving').textContent = formatEuro(total / servings);
    document.getElementById('stat-store-label').textContent =
      storeMode === 'best'
        ? 'Meilleur prix par ingrédient'
        : `Prix ${stores.find((store) => store.id === storeMode)?.name ?? 'enseigne'}`;
    document.getElementById('servings-minus').disabled = servings <= 1;
    document.getElementById('servings-plus').disabled = servings >= 12;
    renderStorePicker();
    renderComparison(ratio, bestTotal);
  };

  document.getElementById('servings-minus').addEventListener('click', () => {
    servings = Math.max(1, servings - 1);
    render();
  });
  document.getElementById('servings-plus').addEventListener('click', () => {
    servings = Math.min(12, servings + 1);
    render();
  });
  document.getElementById('store-picker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-store]');
    if (!button) return;
    storeMode = button.dataset.store;
    render();
  });
  document.getElementById('store-comparison').addEventListener('click', (event) => {
    const button = event.target.closest('[data-store-row]');
    if (!button) return;
    storeMode = button.dataset.storeRow;
    render();
  });

  render();

  const timerStatus = document.getElementById('timer-status');
  setupTimers((message) => {
    timerStatus.textContent = message;
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.name,
    image: [`${origin}${recipe.image}`],
    description: recipe.description,
    recipeCuisine: recipe.country,
    recipeCategory: (recipe.diets ?? []).map((diet) => DIETS[diet]?.label ?? diet).join(', '),
    keywords: [recipe.name, recipe.country, recipe.region, ...(recipe.diets ?? [])].join(', '),
    prepTime: `PT${recipe.prep}M`,
    cookTime: `PT${recipe.cook}M`,
    totalTime: `PT${recipe.totalMin}M`,
    recipeYield: `${recipe.servings} portions`,
    recipeIngredient: recipe.ingredients.map(
      (ingredient) => `${formatNumber(ingredient.qty)} ${ingredient.unit} ${ingredient.name}`,
    ),
    recipeInstructions: recipe.steps.map(([stepTitle, text], stepIndex) => ({
      '@type': 'HowToStep',
      position: stepIndex + 1,
      name: stepTitle,
      text,
    })),
  };
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(jsonLd);
  document.head.appendChild(script);
};

init();
