// Minuteur de cuisson : plats, minuteurs et dressage (déplacé du HTML pour respecter la CSP).
const DISHES = {
  ramen: {
    id: 'ramen',
    slug: 'ramen-miso-oeuf-mollet',
    title: 'Ramen Miso & Œuf Mollet',
    photo: '/images/ramen-miso-960.webp',
    photoSrcset: '/images/ramen-miso-480.webp 480w, /images/ramen-miso-960.webp 960w',
    cost: '3,10 € / portion',
    totalTime: '18 min total',
    plating: {
      vessel: 'Bol préchauffé',
      steps: [
        'Réchauffez les bols à l’eau chaude 1 min puis essuyez-les.',
        'Formez un nid de nouilles udon au centre sans les tasser.',
        'Versez le bouillon dashi-miso brûlant sur le bord du bol.',
        'Disposez les 2 demi-œufs mollets, le pak choï, le nori et les graines de sésame.'
      ],
      finishNote: 'Servez aussitôt avec un filet d’huile de sésame grillé et des oignons cébette.'
    },
    timers: [
      {
        id: 'ramen-1',
        title: 'Bouillon dashi & miso',
        heat: 'Feu moyen',
        duration: 240,
        subtitle: 'Frémissement doux sans ébullition pour préserver les arômes du miso blanc.',
        tip: 'Délayez la pâte miso hors du feu à la fin pour préserver ses probiotiques et sa douceur.'
      },
      {
        id: 'ramen-2',
        title: 'Œufs mollets',
        heat: 'Ébullition douce',
        duration: 390,
        subtitle: 'Cuisson précise à 6 min 30 pour un blanc ferme et un jaune crémeux.',
        tip: 'Percez légèrement la base de la coquille avant cuisson pour faciliter l’écalage.'
      },
      {
        id: 'ramen-3',
        title: 'Bain d’eau glacée',
        heat: 'Repos froid',
        duration: 120,
        subtitle: 'Stoppe immédiatement la cuisson des œufs dès la sortie de la casserole.',
        tip: 'Ajoutez quelques glaçons pour créer un choc thermique net.'
      },
      {
        id: 'ramen-4',
        title: 'Nouilles udon fraîches',
        heat: 'Feu vif',
        duration: 180,
        subtitle: 'Plongez les nouilles dans l’eau bouillante en les séparant délicatement.',
        tip: 'Égouttez dès qu’elles deviennent souples pour éviter qu’elles ne ramollissent dans le bouillon.'
      },
      {
        id: 'ramen-5',
        title: 'Pak choï & sésame',
        heat: 'Vapeur / Saisi',
        duration: 120,
        subtitle: 'Blanchissez les quartiers de pak choï pour garder un croquant vert vif.',
        tip: 'Terminez par quelques gouttes d’huile de sésame grillé au moment du dressage.'
      }
    ]
  },
  pesto: {
    id: 'pesto',
    slug: 'pates-pesto-pignons',
    title: 'Pâtes au Pesto & Pignons',
    photo: '/images/pates-pesto-960.webp',
    photoSrcset: '/images/pates-pesto-480.webp 480w, /images/pates-pesto-960.webp 960w',
    cost: '2,45 € / portion',
    totalTime: '14 min total',
    plating: {
      vessel: 'Assiette creuse tiède',
      steps: [
        'Enroulez les pâtes nappées de pesto à l’aide d’une pince et d’une louche pour créer du volume.',
        'Parsemez de pignons de pin dorés et de copeaux de parmesan.',
        'Ajoutez 3 à 4 feuilles de basilic frais au sommet pour la fraîcheur.'
      ],
      finishNote: 'Un tour de poivre noir concassé et un filet d’huile d’olive vierge extra subliment le dressage.'
    },
    timers: [
      {
        id: 'pesto-1',
        title: 'Torréfaction des pignons',
        heat: 'Feu doux',
        duration: 150,
        subtitle: 'Faites dorer à sec dans une poêle en remuant constamment.',
        tip: 'Retirez les pignons de la poêle dès qu’ils sentent bon la noisette.'
      },
      {
        id: 'pesto-2',
        title: 'Eau de cuisson salée',
        heat: 'Feu vif',
        duration: 300,
        subtitle: 'Portez une grande casserole d’eau à franche ébullition.',
        tip: 'Salez généreusement (10 g par litre) une fois l’ébullition atteinte.'
      },
      {
        id: 'pesto-3',
        title: 'Pâtes al dente',
        heat: 'Feu moyen-vif',
        duration: 480,
        subtitle: 'Cuisson exacte pour une mâche ferme qui retient bien le pesto.',
        tip: 'Conservez une louche d’eau de cuisson amidonnée pour lier la sauce.'
      },
      {
        id: 'pesto-4',
        title: 'Émulsion pesto hors du feu',
        heat: 'Hors du feu',
        duration: 90,
        subtitle: 'Mélangez le pesto basilic-parmesan avec un trait d’eau de cuisson.',
        tip: 'Ne faites jamais bouillir le pesto afin de préserver la couleur du basilic frais.'
      }
    ]
  },
  curry: {
    id: 'curry',
    slug: 'curry-vert-thai-poulet',
    title: 'Curry Vert Thaï au Poulet',
    photo: '/images/curry-thai-960.webp',
    photoSrcset: '/images/curry-thai-480.webp 480w, /images/curry-thai-960.webp 960w',
    cost: '3,60 € / portion',
    totalTime: '22 min total',
    plating: {
      vessel: 'Bol large ou assiette creuse',
      steps: [
        'Moulez le riz jasmin en dôme sur un côté de l’assiette creuse.',
        'Nappez l’autre moitié avec le curry vert, les morceaux de poulet et les pois gourmands.',
        'Décorez avec des feuilles de basilic thaï entières et un quartier de citron vert.'
      ],
      finishNote: 'Ajoutez quelques fines rondelles de piment rouge doux pour le contraste de couleur.'
    },
    timers: [
      {
        id: 'curry-1',
        title: 'Riz jasmin (cuisson)',
        heat: 'Feu doux couvert',
        duration: 600,
        subtitle: 'Cuisson à couvert jusqu’à absorption complète de l’eau.',
        tip: 'Rincez le riz deux fois avant cuisson pour des grains légers et séparés.'
      },
      {
        id: 'curry-2',
        title: 'Pâte de curry & lait de coco',
        heat: 'Feu moyen',
        duration: 180,
        subtitle: 'Faites revenir la pâte de curry vert dans la crème de coco épaisse.',
        tip: 'Laissez les huiles aromatiques se libérer avant d’ajouter le reste du lait.'
      },
      {
        id: 'curry-3',
        title: 'Mijotage poulet & légumes',
        heat: 'Feu doux',
        duration: 420,
        subtitle: 'Laissez pocher doucement les aiguillettes de poulet et les pois gourmands.',
        tip: 'Une cuisson douce garde le poulet tendre et juteux.'
      },
      {
        id: 'curry-4',
        title: 'Repos du riz & basilic thaï',
        heat: 'Hors du feu',
        duration: 180,
        subtitle: 'Laissez reposer le riz couvert puis incorporez le basilic thaï et le citron vert.',
        tip: 'Ajoutez le zeste de citron vert juste avant de servir pour un parfum frais.'
      }
    ]
  }
};

let currentDishId = 'ramen';
let focusedTimerId = 'ramen-1';
let timerState = {};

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

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Le temps restant se calcule depuis l'heure de fin. Un onglet en arrière-plan ou un téléphone
// verrouillé ralentit les tics, mais l'heure de fin ne bouge pas : le minuteur reste juste.
function sync(st) {
  if (st.running && st.endsAt) st.remaining = Math.max(0, Math.ceil((st.endsAt - Date.now()) / 1000));
}

function run(st) {
  st.running = true;
  st.endsAt = Date.now() + st.remaining * 1000;
}

function halt(st) {
  sync(st);
  st.running = false;
  st.endsAt = null;
}

function setRemaining(st, seconds) {
  st.remaining = Math.max(0, seconds);
  if (st.running) st.endsAt = Date.now() + st.remaining * 1000;
  st.completed = st.remaining === 0;
  if (st.completed) {
    st.running = false;
    st.endsAt = null;
  }
}

function percent(def, st) {
  return def.duration > 0 ? Math.min(100, Math.max(0, ((def.duration - st.remaining) / def.duration) * 100)) : 100;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch (e) {
    // Ignore audio restrictions in headless or muted browsers
  }
}

function selectDish(dishId) {
  currentDishId = dishId;
  initDishState(dishId);
  focusedTimerId = DISHES[dishId].timers[0].id;

  ['ramen', 'pesto', 'curry'].forEach((id) => {
    const pill = document.getElementById(`dish-pill-${id}`);
    if (id === dishId) {
      pill.className = 'px-gutter-md py-gutter-sm rounded-full font-label text-label-sm transition-colors duration-state-change bg-light-primary text-light-on-primary';
    } else {
      pill.className = 'px-gutter-md py-gutter-sm rounded-full font-label text-label-sm transition-colors duration-state-change bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-mint-soft';
    }
  });

  const more = document.getElementById('dish-more');
  const isMore = !['ramen', 'pesto', 'curry'].includes(dishId);
  more.value = isMore ? dishId : '';
  more.className = 'px-gutter-md py-gutter-sm rounded-full font-label text-label-sm transition-colors duration-state-change max-w-full border ' + (isMore ? 'border-light-primary bg-light-primary text-light-on-primary' : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-mint-soft');
  document.getElementById('back-link').href = `/recette.html?recette=${DISHES[dishId].slug || dishId}`;

  renderAll();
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
  if (state.running) halt(state);
  else run(state);
  renderAll();
}

function toggleFocusedTimer() {
  toggleTimer(focusedTimerId);
}

function adjustFocusedTimer(deltaSeconds) {
  const state = timerState[focusedTimerId];
  if (!state) return;
  sync(state);
  setRemaining(state, state.remaining + deltaSeconds);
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
  setRemaining(timerState[focusedTimerId], 0);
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
    if (!st.running && !st.completed && st.remaining > 0) run(st);
  });
  renderAll();
}

function pauseAllTimers() {
  const timers = DISHES[currentDishId].timers;
  timers.forEach((t) => {
    if (timerState[t.id].running) halt(timerState[t.id]);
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

// Les listes sont reconstruites quand un état change : le focus clavier revient
// sur le même bouton (data-key), sinon il retomberait en haut de la page.
function renderAll() {
  const key = document.activeElement?.dataset?.key;
  draw();
  if (key) document.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}

// Chaque seconde, seuls les chiffres, les barres et le cadran changent : aucun bouton n'est recréé.
function renderTimes() {
  const timers = DISHES[currentDishId].timers;
  const focusedDef = timers.find((t) => t.id === focusedTimerId) || timers[0];
  drawFocusedTime(focusedDef, timerState[focusedDef.id]);
  timers.forEach((t) => {
    const st = timerState[t.id];
    document.querySelectorAll(`[data-remaining="${t.id}"]`).forEach((el) => {
      el.textContent = formatTime(st.remaining);
    });
    document.querySelectorAll(`[data-progress="${t.id}"]`).forEach((el) => {
      el.style.width = `${percent(t, st)}%`;
    });
  });
}

function drawFocusedTime(focusedDef, focusedSt) {
  document.getElementById('main-countdown-display').textContent = formatTime(focusedSt.remaining);
  const pct = percent(focusedDef, focusedSt);
  document.getElementById('main-progress-bar').style.width = `${pct}%`;

  // Cadran animé : l'anneau suit le temps écoulé, l'état choisit l'animation (voir src/styles.css).
  const dial = document.getElementById('main-dial');
  const dialState = focusedSt.completed
    ? 'fini'
    : focusedSt.running
      ? (focusedSt.remaining <= 10 ? 'fin-proche' : 'en-cours')
      : (focusedSt.remaining < focusedDef.duration ? 'pause' : 'pret');
  if (dial.dataset.focus !== focusedDef.id) {
    // Nouvel élément : l'anneau saute à sa place sans glisser depuis l'ancien.
    dial.dataset.focus = focusedDef.id;
    dial.classList.add('sans-transition');
    requestAnimationFrame(() => requestAnimationFrame(() => dial.classList.remove('sans-transition')));
  }
  dial.dataset.etat = dialState;
  document.getElementById('main-dial-arc').style.strokeDashoffset = String(100 - pct);
  document.getElementById('main-dial-label').textContent = {
    pret: 'Prêt',
    'en-cours': 'Ça cuit',
    'fin-proche': 'Presque !',
    pause: 'En pause',
    fini: 'C’est prêt !',
  }[dialState];
}

function draw() {
  const dish = DISHES[currentDishId];
  const timers = dish.timers;
  const focusedIndex = timers.findIndex((t) => t.id === focusedTimerId);
  const focusedDef = timers[focusedIndex] || timers[0];
  const focusedSt = timerState[focusedDef.id];

  // Topbar & Dish Info
  document.getElementById('topbar-dish-title').textContent = dish.title;
  document.getElementById('topbar-total-time').textContent = dish.totalTime;
  // srcset d'abord : sinon le navigateur télécharge un instant l'ancienne version.
  document.getElementById('dish-photo').srcset = dish.photoSrcset || '';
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
    runningDot.className = 'w-2 h-2 rounded-full bg-savings-green motion-safe:animate-pulse';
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
  document.getElementById('main-timer-title').textContent = focusedDef.title;
  document.getElementById('main-timer-subtitle').textContent = focusedDef.subtitle;
  document.getElementById('main-chef-tip').textContent = focusedDef.tip;
  document.getElementById('main-original-duration').textContent = `Durée prévue : ${formatTime(focusedDef.duration)}`;
  drawFocusedTime(focusedDef, focusedSt);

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
  document.getElementById('next-element-name').textContent = `${nextDef.title} (${formatTime(nextDef.duration)})`;

  // Parallel Element Timers Grid
  const grid = document.getElementById('element-timers-grid');
  grid.innerHTML = timers.map((t, idx) => {
    const st = timerState[t.id];
    const isFocused = t.id === focusedTimerId;
    const itemPct = percent(t, st);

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
          <button type="button" data-key="name-${t.id}" data-onclick="focusTimer('${t.id}')" class="text-left min-w-0 flex-1">
            <span class="font-mono text-mono-sm text-light-primary block">0${idx + 1} · ${t.heat}</span>
            <span class="font-title text-title-lg text-light-on-surface block truncate">${t.title}</span>
          </button>
          ${badgeHtml}
        </div>

        <div class="w-full h-1.5 rounded-full bg-light-surface-container-low overflow-hidden">
          <div data-progress="${t.id}" class="h-1.5 rounded-full bg-savings-green transition-[width] duration-state-change" style="width: ${itemPct}%"></div>
        </div>

        <div class="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            data-key="time-${t.id}"
            data-onclick="focusTimer('${t.id}')"
            class="font-mono text-headline-md text-light-on-surface tabular-nums hover:text-light-primary transition-colors duration-state-change"
          >
            <span data-remaining="${t.id}">${formatTime(st.remaining)}</span>
          </button>

          <div class="flex items-center gap-gutter-xs">
            <button
              type="button"
              data-key="show-${t.id}"
              data-onclick="focusTimer('${t.id}')"
              class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-mint-soft transition-colors duration-state-change"
            >
              ${isFocused ? 'Affiché' : 'Afficher'}
            </button>
            <button
              type="button"
              data-key="toggle-${t.id}"
              data-onclick="toggleTimer('${t.id}')"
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
        <button type="button" data-key="seq-${t.id}" data-onclick="focusTimer('${t.id}')" class="flex items-center gap-gutter-xs min-w-0 text-left hover:text-light-on-surface transition-colors">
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
            data-key="guide-${t.id}"
            data-onclick="focusTimer('${t.id}'); toggleTimer('${t.id}')"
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
  document.getElementById('ingredients-timer-count').textContent = `${timers.length} ingrédient${timers.length > 1 ? 's' : ''}`;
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
            data-key="minus-${t.id}"
            data-onclick="adjustTimerDuration('${t.id}', -30)"
            aria-label="Retirer 30 secondes à ${t.title}"
            class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface hover:bg-mint-soft transition-colors duration-state-change"
          >
            -30s
          </button>
          <span data-remaining="${t.id}" class="font-mono text-mono-md text-light-on-surface tabular-nums w-14 text-center">${formatTime(st.remaining)}</span>
          <button
            type="button"
            data-key="plus-${t.id}"
            data-onclick="adjustTimerDuration('${t.id}', 30)"
            aria-label="Ajouter 30 secondes à ${t.title}"
            class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface hover:bg-mint-soft transition-colors duration-state-change"
          >
            +30s
          </button>
          <button
            type="button"
            data-key="itoggle-${t.id}"
            data-onclick="toggleTimer('${t.id}')"
            aria-label="${st.running ? 'Pause' : 'Démarrer'} ${t.title}"
            class="w-8 h-8 rounded flex items-center justify-center ${st.running ? 'bg-amber-bg text-amber-text' : 'bg-light-primary text-light-on-primary'} hover:opacity-90 transition-opacity duration-state-change"
          >
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">${st.running ? 'pause' : (st.completed ? 'replay' : 'play_arrow')}</span>
          </button>
          ${t.custom ? `
            <button
              type="button"
              data-onclick="removeCustomTimer('${t.id}')"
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
  sync(st);
  def.duration = Math.max(30, def.duration + deltaSeconds);
  setRemaining(st, st.remaining + deltaSeconds);
  renderAll();
}

function addCustomIngredientTimer() {
  const nameInput = document.getElementById('custom-ing-name');
  const minsInput = document.getElementById('custom-ing-mins');
  const name = (nameInput.value || '').replace(/[<>&"']/g, ' ').trim();
  const mins = Math.max(1, parseInt(minsInput.value || '3', 10));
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

// Tic rapide et léger : il relit l'heure de fin, met à jour les chiffres,
// et ne reconstruit la page que si un minuteur vient de finir.
function tick() {
  let changed = false;
  let finished = false;
  Object.values(timerState).forEach((st) => {
    if (!st.running) return;
    const before = st.remaining;
    sync(st);
    if (st.remaining !== before) changed = true;
    if (st.remaining === 0) {
      setRemaining(st, 0);
      finished = true;
    }
  });
  if (finished) {
    playChime();
    renderAll();
  } else if (changed) {
    renderTimes();
  }
}
setInterval(tick, 250);
// Retour sur l'onglet : on affiche tout de suite le bon temps, sans attendre le prochain tic.
document.addEventListener('visibilitychange', tick);

// Initialize default dish
selectDish('ramen');


// La CSP du site (script-src 'self') interdit les attributs onclick : les boutons portent
// data-onclick="fonction('arg'); autre(30)" et cet écouteur unique appelle ces fonctions.
const parseArg = (raw) => {
  const value = raw.trim();
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  const quoted = value.match(/^(['"])(.*)\1$/);
  return quoted ? quoted[2] : value;
};
const runActions = (source) => {
  for (const [, name, args] of source.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const fn = window[name];
    if (typeof fn !== 'function') continue;
    fn(...(args.trim() ? args.split(',').map(parseArg) : []));
  }
};
document.addEventListener('click', (event) => {
  // Comme les anciens onclick, un clic déclenche aussi ceux des éléments parents.
  const actions = [];
  for (let el = event.target.closest('[data-onclick]'); el; el = el.parentElement?.closest('[data-onclick]')) {
    actions.push(el.dataset.onclick);
  }
  actions.forEach(runActions);
});
document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-onsubmit]');
  if (!form) return;
  event.preventDefault();
  runActions(form.dataset.onsubmit);
});
