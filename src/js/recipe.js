// Fiche recette : histoire, variantes, ingrédients et prix par enseigne.
// Les données et les prix estimés viennent de l'API MealCost (/api/catalogue).
import credits from '../data/image-credits.json';
import { RECIPE_STEP_PHOTOS, STEP_PHOTOS } from '../data/photos-etapes.js';
import { DIETS, formatEuro, formatNumber, formatTime, photo } from './format.js';
import { formatDuration } from './minuteurs.js';
import { stepCooking } from './cuisson-ingredients.js';
import { adultHelp, heatHelp, simpleSteps, toolsFor } from './gestes-simples.js';

const params = new URLSearchParams(window.location.search);
// Sur les URLs propres /recette/<slug>.html, le slug vient de la balise meta du prérendu,
// sinon du chemin ; ?recette=<slug> reste lu pour les liens existants.
const pathSlug = decodeURIComponent(window.location.pathname.match(/^\/recette\/([^/]+)\.html$/)?.[1] ?? '');
const slug =
  document.querySelector('meta[name="mealcost-slug"]')?.content || pathSlug || params.get('recette') || '';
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

// Une cuisson sous son geste : ingrédients et quantités, feu, durée et minuteur.
const cookingCard = ({ label, heat, seconds, ingredients }) => {
  const title = `${label}${ingredients.length ? ` : ${ingredients.map(({ name }) => name).join(', ')}` : ''}`;
  return `
  <div ${seconds ? `data-timer data-seconds="${seconds}" data-label="${escapeHtml(title)}"` : 'data-no-timer'} class="mt-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
    <div class="min-w-0 flex-1 basis-56">
      <p class="font-title text-title-sm text-light-on-surface">${escapeHtml(label)}</p>
      <p class="font-label text-label-sm text-savings-green">${escapeHtml(heat)} · ${seconds ? formatDuration(seconds) : "à l'œil"}</p>
      ${heatHelp(heat) ? `<p class="font-body text-body-sm text-light-on-surface-variant">${tidy(heatHelp(heat))}</p>` : ''}
      ${ingredients.length ? `<ul class="mt-gutter-xs font-body text-body-sm text-light-on-surface-variant">${ingredients.map(({ name, qty, unit }) => `<li>${escapeHtml(name)} · <span class="font-mono text-mono-sm tabular-nums">${formatNumber(qty)} ${escapeHtml(unit)}</span></li>`).join('')}</ul>` : ''}
    </div>
    ${
      seconds
        ? `<div class="flex flex-wrap items-center gap-gutter-xs">
      <span data-time role="timer" class="font-mono text-mono-md tabular-nums text-light-on-surface">${formatCountdown(seconds)}</span>
      <button type="button" data-toggle class="rounded bg-light-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-white hover:bg-light-primary transition-colors"><span data-action>Démarrer</span><span class="sr-only"> : ${escapeHtml(title)}</span></button>
      <button type="button" data-reset class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface hover:bg-mint-soft transition-colors">Réinitialiser<span class="sr-only"> : ${escapeHtml(title)}</span></button>
    </div>
    <div class="minuteur-barre basis-full" aria-hidden="true"><span data-barre></span></div>`
        : ''
    }
  </div>`;
};

// Photo d'illustration de l'étape. Si elle ne charge pas, elle disparaît sans laisser de trou.
const stepPhoto = (recipe, stepIndex) => {
  const key = (RECIPE_STEP_PHOTOS[recipe.slug] ?? recipe.photosEtapes)?.split(' ')[stepIndex];
  if (!key) return '';
  const photo = STEP_PHOTOS[key];
  const unsplash = photo?.source === 'Unsplash';
  const sized = (width) => `${photo.src}?w=${width}&h=${Math.round((width * 9) / 16)}&fit=crop&q=70&auto=format`;
  const src = photo ? (unsplash ? sized(480) : photo.src) : recipe.image;
  const label = photo?.label ?? (stepIndex === recipe.steps.length - 1 ? 'Le plat terminé' : `Le plat : ${recipe.name}`);
  return `
    <figure class="mt-gutter-sm w-48 shrink-0 sm:mt-0">
      <img src="${escapeHtml(src)}" ${unsplash ? `srcset="${escapeHtml(`${sized(240)} 240w, ${sized(480)} 480w, ${sized(720)} 720w`)}" sizes="192px"` : ''} alt="${escapeHtml(label)}" width="800" height="450" loading="lazy" decoding="async" data-step-photo class="aspect-video" w-full rounded object-cover bg-light-surface-container-low">
      <figcaption class="mt-gutter-xs font-body text-body-sm text-light-on-surface-variant">${photo ? 'Illustration : ' : ''}${escapeHtml(label)}${photo ? ` · Photo : <a href="${escapeHtml(photo.page)}" target="_blank" rel="noopener noreferrer" class="underline">${escapeHtml(photo.artist)}</a> (${escapeHtml(photo.source)})` : ''}</figcaption>
    </figure>`;
};

// Garde « : », « ? » et les guillemets collés à leur mot en fin de ligne.
const tidy = (value) => escapeHtml(value).replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

// L'explication simple d'un geste, pour quelqu'un qui n'a jamais cuisiné.
const simpleNote = (help) =>
  help
    ? `<p data-explication class="mt-gutter-xs border-l-2 border-savings-green pl-gutter-sm font-body text-body-sm text-light-on-surface-variant"><strong class="font-title text-light-on-surface">${escapeHtml(help.title)}.</strong> ${tidy(help.text)}</p>`
    : '';

const TYPE_LABELS = { entree: 'Entrée', plat: 'Plat', dessert: 'Dessert', cocktail: 'Cocktail' };

const beforeYouStart = (recipe) => {
  const dangers = recipe.alcool ? [] : adultHelp(recipe);
  return `
    <div id="avant-de-commencer" class="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg font-body text-body-md text-light-on-surface-variant">
      <h3 class="font-title text-title-lg text-light-on-surface">Avant de commencer</h3>
      <ol class="mt-gutter-sm list-decimal space-y-2 pl-5">
        <li>Lisez toute la recette une fois, sans rien faire.</li>
        <li>Lavez-vous les mains, attachez vos cheveux et remontez vos manches.</li>
        <li>Pesez tous les ingrédients et posez-les devant vous.</li>
        <li>Sortez le matériel : ${escapeHtml(toolsFor(recipe).join(', ').toLowerCase())}.</li>
      </ol>
      ${recipe.alcool ? `<p id="alcool" class="mt-gutter-sm rounded bg-amber-bg px-gutter-sm py-gutter-xs text-amber-text"><strong class="font-title">Boisson alcoolisée, réservée aux adultes.</strong> Jamais pour un mineur, une femme enceinte ou quelqu'un qui doit conduire. L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p>` : ''}
      ${dangers.length ? `<p class="mt-gutter-sm"><strong class="font-title text-light-on-surface">Si vous êtes jeune ou débutant</strong>, gardez un adulte près de vous pour : ${escapeHtml(dangers.join(', '))}. Tournez toujours les manches des casseroles vers l'intérieur.</p>` : ''}
    </div>`;
};

const gesturesHtml = (gestures, cookings, helps) => {
  const cards = (index) => cookings.filter(({ gesture }) => gesture === index).map(cookingCard).join('');
  return `
    <ol class="mt-gutter-sm list-decimal pl-5 space-y-2 font-body text-body-md text-light-on-surface-variant">${gestures.map((text, index) => `<li>${escapeHtml(text)}${simpleNote(helps[index])}${cards(index)}</li>`).join('')}</ol>
    ${cards(-1)}`;
};

// Petite fenêtre flottante : les minuteurs lancés restent visibles quand leur carte sort de l'écran.
// Elle se range en bas, loin de l'animation qui reste collée en haut, et disparaît quand la carte est visible.
const creerMiniMinuteurs = () => {
  const fenetre = document.createElement('aside');
  fenetre.className = 'mini-minuteurs';
  fenetre.setAttribute('aria-label', 'Minuteurs lancés');
  fenetre.hidden = true;
  fenetre.dataset.cote = 'bas';
  fenetre.innerHTML = '<ul class="mini-minuteurs-liste"></ul><p class="mini-minuteurs-plus" hidden></p>';
  document.body.append(fenetre);
  const liste = fenetre.querySelector('ul');
  const plus = fenetre.querySelector('.mini-minuteurs-plus');
  const entrees = [];
  const MAX = 3;

  const majFenetre = () => {
    const montrees = entrees.filter((e) => e.actif() && !e.carteVisible);
    entrees.forEach((e) => {
      e.li.hidden = !montrees.slice(0, MAX).includes(e);
    });
    plus.hidden = montrees.length <= MAX;
    plus.textContent = `+ ${montrees.length - MAX} autre${montrees.length - MAX > 1 ? 's' : ''} minuteur${montrees.length - MAX > 1 ? 's' : ''}`;
    fenetre.hidden = montrees.length === 0;
    demanderPlacement();
  };

  // La fenêtre se range en bas ou en haut : du côté où elle ne couvre pas l'animation ni son bandeau.
  const recouvre = (a, b) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const placer = () => {
    if (fenetre.hidden) return;
    const entete = document.querySelector('[data-entete]');
    const basEntete = entete && getComputedStyle(entete).position === 'sticky' ? Math.max(0, entete.getBoundingClientRect().bottom) : 0;
    fenetre.style.setProperty('--mini-haut', `${basEntete + 12}px`);
    const obstacles = [...document.querySelectorAll('.atelier-slot.est-actif .atelier-scene, .atelier-bandeau')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.height > 0 && r.bottom > 0 && r.top < innerHeight);
    const cout = (cote) => {
      fenetre.dataset.cote = cote;
      const r = fenetre.getBoundingClientRect();
      return obstacles.reduce((total, o) => total + recouvre(r, o), 0);
    };
    const bas = cout('bas');
    if (bas === 0) return;
    if (cout('haut') >= bas) fenetre.dataset.cote = 'bas';
  };
  let placement = 0;
  const demanderPlacement = () => {
    if (placement) return;
    placement = requestAnimationFrame(() => {
      placement = 0;
      placer();
    });
  };
  window.addEventListener('scroll', demanderPlacement, { passive: true });
  window.addEventListener('resize', demanderPlacement);

  const vue = new IntersectionObserver(
    (changes) => {
      changes.forEach(({ target, isIntersecting }) => {
        const entree = entrees.find((e) => e.carte === target);
        if (entree) entree.carteVisible = isIntersecting;
      });
      majFenetre();
    },
    { threshold: 0.6 },
  );

  const ajouter = ({ carte, label, actif, enMarche, basculer, terminer }) => {
    const li = document.createElement('li');
    li.className = 'mini-minuteur';
    li.hidden = true;
    li.innerHTML = `
      <button type="button" class="mini-minuteur-aller" data-aller>
        <span class="mini-minuteur-nom">${escapeHtml(label)}</span>
        <span class="mini-minuteur-temps" data-mini-temps></span>
        <span class="sr-only"> : voir ce minuteur dans la recette</span>
      </button>
      <button type="button" class="mini-minuteur-bouton" data-mini-action>
        <span class="material-symbols-outlined" aria-hidden="true" data-mini-icone>pause</span>
      </button>
      <span class="mini-minuteur-barre" aria-hidden="true"><span data-mini-barre></span></span>`;
    liste.append(li);
    const entree = { carte, li, actif, carteVisible: false };
    entrees.push(entree);
    vue.observe(carte);

    li.querySelector('[data-aller]').addEventListener('click', () => {
      const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      carte.scrollIntoView({ block: 'center', behavior: reduit ? 'auto' : 'smooth' });
      carte.querySelector('[data-toggle]')?.focus({ preventScroll: true });
    });
    li.querySelector('[data-mini-action]').addEventListener('click', () => {
      if (carte.dataset.etat === 'fini') terminer();
      else basculer();
    });

    entree.maj = (temps, part) => {
      const etat = carte.dataset.etat;
      li.dataset.etat = etat;
      li.querySelector('[data-mini-temps]').textContent = etat === 'fini' ? 'Terminé' : temps;
      li.querySelector('[data-mini-barre]').style.width = `${part}%`;
      const bouton = li.querySelector('[data-mini-action]');
      const icone = etat === 'fini' ? 'check' : enMarche() ? 'pause' : 'play_arrow';
      li.querySelector('[data-mini-icone]').textContent = icone;
      bouton.setAttribute(
        'aria-label',
        `${etat === 'fini' ? 'Fermer' : enMarche() ? 'Mettre en pause' : 'Reprendre'} : ${label}`,
      );
      majFenetre();
    };
    return entree;
  };

  return { ajouter };
};

// Le temps restant vient de l'heure réelle : il reste juste même si l'onglet est en veille.
const setupTimers = (announce) => {
  const mini = creerMiniMinuteurs();
  root.querySelectorAll('[data-timer]').forEach((timer) => {
    const duration = Number(timer.dataset.seconds);
    const { label } = timer.dataset;
    const time = timer.querySelector('[data-time]');
    const action = timer.querySelector('[data-action]');
    let remainingMs = duration * 1000;
    let endsAt = 0;
    let interval = null;

    const bar = timer.querySelector('[data-barre]');
    const nomCourt = timer.querySelector('.font-title')?.textContent.trim() || label;
    let miniEntree = null;
    // L'état choisit l'animation de la carte (voir src/styles.css) : en cours, presque fini, fini.
    const show = () => {
      const seconds = Math.ceil(remainingMs / 1000);
      time.textContent = formatCountdown(seconds);
      bar.style.width = `${100 - (remainingMs / (duration * 1000)) * 100}%`;
      const started = remainingMs < duration * 1000;
      timer.dataset.etat =
        remainingMs <= 0 ? 'fini' : !interval ? (started ? 'pause' : 'pret') : seconds <= 10 ? 'fin-proche' : 'en-cours';
      miniEntree?.maj(time.textContent, 100 - (remainingMs / (duration * 1000)) * 100);
    };
    const stop = () => {
      window.clearInterval(interval);
      interval = null;
      action.textContent = 'Démarrer';
      show();
    };
    const tick = () => {
      remainingMs = Math.max(0, endsAt - Date.now());
      show();
      if (remainingMs > 0) return false;
      stop();
      beep();
      announce(`Minuteur terminé : ${label}.`);
      return true;
    };

    const basculer = () => {
      if (interval) {
        if (tick()) return;
        stop();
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
    };
    const reinitialiser = () => {
      stop();
      remainingMs = duration * 1000;
      show();
      announce(`Minuteur réinitialisé : ${label}.`);
    };
    timer.querySelector('[data-toggle]').addEventListener('click', basculer);
    timer.querySelector('[data-reset]').addEventListener('click', reinitialiser);
    miniEntree = mini.ajouter({
      carte: timer,
      label: nomCourt,
      // Visible dès qu'il a été lancé, jusqu'à la remise à zéro.
      actif: () => remainingMs < duration * 1000,
      enMarche: () => Boolean(interval),
      basculer,
      terminer: reinitialiser,
    });
    show();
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

// Une photo d'étape qui ne charge pas est retirée avec sa légende. Écouteur en phase de capture,
// car l'événement error ne remonte pas : la CSP interdit les attributs onerror.
root?.addEventListener(
  'error',
  (event) => {
    if (event.target instanceof HTMLImageElement && event.target.matches('[data-step-photo]')) {
      event.target.closest('figure')?.remove();
    }
  },
  true,
);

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
  // Canonical = l'URL propre prérendue, identique pour la variante ?recette= et /recette/<slug>.html
  // (évite le contenu dupliqué ; une seule URL indexée par recette).
  const canonical = `${origin}/recette/${encodeURIComponent(recipe.slug)}.html`;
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
  setMeta('meta[property="og:image"]', 'content', new URL(recipe.image, origin).href);
  setMeta('meta[property="og:image:alt"]', 'content', recipe.name);
  setMeta('meta[name="twitter:title"]', 'content', title);
  setMeta('meta[name="twitter:description"]', 'content', recipe.description);
  setMeta('meta[name="twitter:image"]', 'content', new URL(recipe.image, origin).href);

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
        · ${/unsplash/i.test(credit.license) ? 'Unsplash' : 'Wikimedia Commons'}
      </p>`
    : '';

  const cookings = stepCooking(recipe);
  const helps = simpleSteps(recipe);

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
          <span class="inline-flex items-center rounded-full border border-light-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface">${TYPE_LABELS[recipe.type] ?? 'Plat'}</span>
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
        <details id="cout-details" class="group rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md open:col-span-2 lg:open:col-span-4 open:order-last">
          <summary class="flex cursor-pointer list-none items-start justify-between gap-2 rounded [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
            <span class="min-w-0">
              <span class="block font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Coût / personne</span>
              <span class="mt-1 block font-headline text-headline-md text-savings-green tabular-nums" id="stat-per-serving">${formatEuro(recipe.costPerServing)}</span>
              <span class="block font-body text-[11px] text-light-on-surface-variant" id="stat-store-label">Meilleur prix par ingrédient</span>
              <span class="block font-body text-[11px] text-light-primary group-open:hidden">Ingrédients et prix par magasin</span>
            </span>
            <span class="shrink-0 material-symbols-outlined text-title-lg text-light-on-surface-variant transition-transform group-open:rotate-90" aria-hidden="true">chevron_right</span>
          </summary>
          <section class="mt-gutter-sm flex flex-col gap-gutter-md border-t border-light-outline-variant pt-gutter-md" aria-labelledby="ingredients-title">
              <div class="flex items-center justify-between gap-gutter-sm">
                <h2 id="ingredients-title" class="font-headline text-headline-md text-light-on-surface">Ingrédients et prix</h2>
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
              <details class="group/comparer rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-2 rounded font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
                Chaque ingrédient dans les 6 magasins
                <span class="material-symbols-outlined text-title-sm transition-transform group-open/comparer:rotate-90" aria-hidden="true">chevron_right</span>
              </summary>
              <div id="cout-magasins" class="mt-gutter-sm border-t border-light-outline-variant pt-gutter-sm"></div>
            </details>
          </section>
        </details>
        <details class="group rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <summary class="flex cursor-pointer list-none items-start justify-between gap-2 [&::-webkit-details-marker]:hidden">
            <span class="min-w-0">
              <span class="block font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Ingrédients</span>
              <span class="mt-1 block font-headline text-headline-md text-light-on-surface tabular-nums">${recipe.ingredients.length} ingrédients</span>
              <span class="block font-body text-[11px] text-light-on-surface-variant">Afficher la liste</span>
            </span>
            <span class="shrink-0 material-symbols-outlined text-title-lg text-light-on-surface-variant transition-transform group-open:rotate-90" aria-hidden="true">chevron_right</span>
          </summary>
          <ul id="ingredients-tab-list" class="mt-gutter-sm flex flex-col gap-1 border-t border-light-outline-variant pt-gutter-sm"></ul>
        </details>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Recette de base</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface tabular-nums">${recipe.servings} portions</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">Quantités ajustables</p>
        </div>
        <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Temps total</p>
          <p class="mt-1 font-headline text-headline-md text-light-on-surface tabular-nums">${formatTime(recipe.totalMin)}</p>
          <p class="font-body text-[11px] text-light-on-surface-variant">${recipe.prep} min préparation · ${recipe.cook} min cuisson</p>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        <div class="lg:col-span-2 flex flex-col gap-gutter-lg min-w-0">
          <figure class="flex flex-col gap-2">
            <div class="relative h-64 md:h-96 overflow-hidden rounded-md bg-sidebar-bg">
              <img ${photo(recipe.image)} sizes="(min-width: 1024px) 60vw, 100vw" alt="${escapeHtml(recipe.name)}" class="dish-photo-motion w-full h-full object-cover" fetchpriority="high">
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

          <section aria-labelledby="steps-title" class="flex flex-col gap-gutter-sm">
            <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 id="steps-title" class="font-headline text-headline-md text-light-on-surface">Étapes de préparation</h2>
              <div class="flex flex-wrap items-center gap-gutter-sm">
                <span class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">${formatTime(recipe.totalMin)} au total</span>
                <a href="${timerHref}" class="inline-flex min-h-11 items-center gap-gutter-xs rounded bg-light-primary-container px-gutter-md font-label text-label-lg text-white hover:bg-light-primary transition-colors">
                  <span class="material-symbols-outlined text-title-lg" aria-hidden="true">timer</span>
                  Ouvrir le minuteur
                </a>
              </div>
            </div>
            <p id="steps-servings" class="font-body text-body-sm text-light-on-surface-variant"></p>
            ${beforeYouStart(recipe)}
            ${recipe.steps
              .map(
                ([stepTitle, text, tip, substeps], stepIndex) => `
              <article class="relative rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg pl-14">
                <span class="absolute left-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-full bg-light-primary-container font-mono text-mono-sm text-white">${stepIndex + 1}</span>
                <div class="sm:flex sm:items-start sm:justify-between sm:gap-gutter-md">
                  <div class="min-w-0">
                    <h3 class="font-title text-title-lg text-light-on-surface">${escapeHtml(stepTitle)}</h3>
                    <p class="mt-1 font-body text-body-md text-light-on-surface-variant">${escapeHtml(text)}</p>
                  </div>
                  ${stepPhoto(recipe, stepIndex)}
                </div>
                <div class="atelier-slot" data-etape="${stepIndex}">
                  <div class="atelier-attente" aria-hidden="true"><span class="atelier-chargement-pot"></span><span>Animation de l'étape ${stepIndex + 1}</span></div>
                </div>
                ${gesturesHtml(substeps ?? [], cookings[stepIndex], helps[stepIndex]).replace('<ol ', `<ol data-gestes="${stepIndex}" `)}
                ${
                  tip
                    ? `<div class="mt-gutter-sm flex items-start gap-2 rounded bg-mint-soft px-gutter-sm py-gutter-xs">
                        <span class="shrink-0 material-symbols-outlined text-title-sm text-light-primary" aria-hidden="true">lightbulb</span>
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
              <a href="/recette/${encodeURIComponent(item.slug)}.html" class="group flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-2 hover:border-light-primary transition-colors">
                <img ${photo(item.image)} sizes="56px" alt="" loading="lazy" class="h-14 w-14 rounded object-cover">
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
        <a href="/recette/${encodeURIComponent(previous.slug)}.html" class="group flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md hover:border-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-lg text-light-on-surface-variant" aria-hidden="true">arrow_back</span>
          <span>
            <span class="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant">Précédente</span>
            <span class="block font-title text-title-sm text-light-on-surface group-hover:text-light-primary">${escapeHtml(previous.name)}</span>
          </span>
        </a>
        <a href="/recette/${encodeURIComponent(next.slug)}.html" class="group flex items-center justify-end gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md text-right hover:border-light-primary transition-colors">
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

    // Onglet « Coût / personne » : le prix de chaque ingrédient dans chaque magasin, pour les portions
    // choisies. Le moins cher est en vert ; un tiret quand le magasin n'a pas l'ingrédient.
    const coutMagasins = document.getElementById('cout-magasins');
    if (coutMagasins) {
      const totaux = stores.map((store) => ({
        store,
        total: recipe.ingredients.reduce((sum, ingredient) => sum + (ingredient.prices?.[store.id] ?? 0) * ratio, 0),
        complet: recipe.ingredients.every((ingredient) => Number.isFinite(ingredient.prices?.[store.id])),
      }));
      const moinsCherTotal = Math.min(...totaux.filter((t) => t.complet).map((t) => t.total));
      const prixCase = (prix, moinsCher) =>
        Number.isFinite(prix)
          ? `<span class="font-mono text-mono-sm tabular-nums ${moinsCher ? 'font-semibold text-savings-green' : 'text-light-on-surface'}">${formatEuro(prix)}</span>`
          : `<span class="font-mono text-mono-sm text-light-on-surface-variant" aria-label="non disponible">—</span>`;
      coutMagasins.innerHTML = `
        <p class="font-body text-body-sm text-light-on-surface-variant">Prix pour ${servings} portion${servings > 1 ? 's' : ''}, ingrédient par ingrédient. Le moins cher est en vert.</p>
        <ul class="mt-gutter-sm flex flex-col divide-y divide-light-outline-variant">
          ${lines
            .map(({ ingredient }) => {
              const prix = stores.map((store) => ({ store, prix: Number.isFinite(ingredient.prices?.[store.id]) ? ingredient.prices[store.id] * ratio : NaN }));
              const min = Math.min(...prix.filter((x) => Number.isFinite(x.prix)).map((x) => x.prix));
              return `
              <li class="py-gutter-sm">
                <p class="flex items-baseline justify-between gap-2">
                  <span class="min-w-0 font-title text-title-sm text-light-on-surface">${escapeHtml(ingredient.name)}</span>
                  <span class="shrink-0 font-mono text-mono-sm tabular-nums text-light-on-surface-variant">${formatNumber(ingredient.qty * ratio)} ${escapeHtml(ingredient.unit)}</span>
                </p>
                <dl class="mt-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-gutter-sm gap-y-1">
                  ${prix
                    .map(
                      ({ store, prix: p }) => `
                    <div class="flex items-baseline justify-between gap-1 rounded px-1.5 py-0.5 ${Number.isFinite(p) && p === min ? 'bg-mint-soft' : ''}">
                      <dt class="font-body text-[12px] text-light-on-surface-variant">${escapeHtml(store.name)}</dt>
                      <dd>${prixCase(p, Number.isFinite(p) && p === min)}</dd>
                    </div>`,
                    )
                    .join('')}
                </dl>
              </li>`;
            })
            .join('')}
        </ul>
        <div class="mt-gutter-sm border-t border-light-outline-variant pt-gutter-sm">
          <p class="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">Par personne, tout acheté au même endroit</p>
          <dl class="mt-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-gutter-sm gap-y-1">
            ${totaux
              .map(
                ({ store, total, complet }) => `
              <div class="flex items-baseline justify-between gap-1 rounded px-1.5 py-0.5 ${complet && total === moinsCherTotal ? 'bg-mint-soft' : ''}">
                <dt class="font-body text-[12px] text-light-on-surface-variant">${escapeHtml(store.name)}</dt>
                <dd class="font-mono text-mono-sm tabular-nums ${complet && total === moinsCherTotal ? 'font-semibold text-savings-green' : 'text-light-on-surface'}">${complet ? formatEuro(total / servings) : 'incomplet'}</dd>
              </div>`,
              )
              .join('')}
          </dl>
        </div>`;
    }

    const tabList = document.getElementById('ingredients-tab-list');
    if (tabList) {
      tabList.innerHTML = lines
        .map(
          ({ ingredient }) => `
          <li class="flex items-baseline justify-between gap-2 font-body text-body-sm">
            <span class="min-w-0 text-light-on-surface">${escapeHtml(ingredient.name)}</span>
            <span class="shrink-0 font-mono text-mono-sm tabular-nums text-light-on-surface-variant">${formatNumber(ingredient.qty * ratio)} ${escapeHtml(ingredient.unit)}</span>
          </li>
        `,
        )
        .join('');
    }

    document.getElementById('servings-label').textContent = String(servings);
    document.getElementById('steps-servings').textContent =
      servings === recipe.servings
        ? `Chaque minuteur est sous le geste concerné, avec les ingrédients qui cuisent. Quantités et temps pour ${recipe.servings} portions.`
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
  // L'atelier 3D n'est chargé qu'à l'approche de la première étape ; il passe ensuite
  // d'une carte d'étape à l'autre au fil du défilement.
  // On surveille toutes les cartes : on peut arriver directement à la troisième étape.
  const cartesEtapes = root.querySelectorAll('.atelier-slot');
  const chargerAtelier = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      chargerAtelier.disconnect();
      import('./atelier/atelier.js')
        .then(({ monterAtelier }) => monterAtelier(root, recipe, cookings))
        .catch((err) => {
          console.warn('Atelier non chargé', err);
          root.querySelectorAll('.atelier-slot').forEach((slot) => {
            slot.innerHTML = `<p class="atelier-erreur">L'animation n'a pas pu se charger. Les gestes restent détaillés ci-dessous.</p>`;
          });
        });
    },
    { rootMargin: '400px 0px' },
  );
  cartesEtapes.forEach((carte) => chargerAtelier.observe(carte));

  setupTimers((message) => {
    timerStatus.textContent = message;
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.name,
    image: [new URL(recipe.image, origin).href],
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
