// Atelier : une seule scène 3D qui suit la lecture. Elle se place dans la carte d'étape
// qu'on a sous les yeux et y joue ses gestes l'un après l'autre, en surlignant le geste
// en cours dans la liste de la carte. Les étiquettes sont reliées aux objets par un trait.
import { creerScene } from './scene.js';
import { scenesDe } from './classer.js';

const NOMS_POSTE = {
  planche: 'Planche',
  poele: 'Poêle',
  cocotte: 'Cocotte',
  friture: 'Friture',
  four: 'Four',
  saladier: 'Saladier',
  repos: 'Repos',
  assiette: 'Assiette',
  verre: 'Verre',
};

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const svg = (tag, attrs) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

const webglDispo = () => {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
};

const semer = (texte) => [...texte].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Temps passé sur un geste avant le suivant : assez pour voir tomber les morceaux et lire les étiquettes.
const dureeGeste = (sc) => (sc.decoupe ? 6.5 : 4.8);

// Choix « animation fermée » gardé d'une recette à l'autre sur cet appareil.
const CLE_FERME = 'mealcost:atelier-ferme';
const lireFerme = () => {
  try {
    return localStorage.getItem(CLE_FERME) === '1';
  } catch {
    return false;
  }
};
const ecrireFerme = (oui) => {
  try {
    if (oui) localStorage.setItem(CLE_FERME, '1');
    else localStorage.removeItem(CLE_FERME);
  } catch {
    /* stockage indisponible : le choix vaut pour cette page seulement */
  }
};

const boutonRouvrir = (i) => `<button type="button" class="atelier-rouvrir" data-rouvrir="${i}">
  <span class="material-symbols-outlined" aria-hidden="true">view_in_ar</span>
  <span>Afficher l'animation</span>
</button>`;

const boutonAttente = (i, n) => `<button type="button" class="atelier-attente" data-activer="${i}">
  <span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>
  <span>Voir l'animation de l'étape ${i + 1} · ${n} gestes</span>
</button>`;

export const monterAtelier = (racine, recipe, cuissons) => {
  const slots = [...racine.querySelectorAll('.atelier-slot[data-etape]')];
  if (!slots.length) return null;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const erreur = (texte) => {
    for (const s of slots) s.innerHTML = `<p class="atelier-erreur">${texte} Les gestes restent détaillés ci-dessous.</p>`;
  };

  if (!webglDispo()) {
    erreur("L'animation en 3D ne fonctionne pas sur cet appareil.");
    return null;
  }

  const toutes = scenesDe(recipe, cuissons).map((s, i) => ({
    ...s,
    seed: semer(`${recipe.slug}-${i}`),
    specs: s.specs?.length ? s.specs : [{ type: 'autre', coupe: 'des', couleur: '#D9B48F', nom: '' }],
  }));
  // Gestes groupés par étape ; le dressage se joue à la suite de la dernière étape.
  const derniere = slots.length - 1;
  const parEtape = slots.map((_, i) => toutes.filter((s) => (s.dressage ? derniere : s.etape) === i));

  // La scène et ses commandes, déplacées d'une carte à l'autre.
  const scene = document.createElement('div');
  scene.className = 'atelier-scene';
  scene.tabIndex = 0;
  scene.setAttribute('role', 'group');
  scene.setAttribute('aria-roledescription', 'animation');
  scene.innerHTML = `
    <canvas class="atelier-canvas" aria-hidden="true"></canvas>
    <svg class="atelier-traits" aria-hidden="true"></svg>
    <div class="atelier-etiquettes" aria-hidden="true"></div>
    <p class="atelier-geste" aria-live="polite"></p>
    <button type="button" class="atelier-fermer" data-fermer aria-label="Fermer l'animation"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
    <div class="atelier-progression" aria-hidden="true"></div>
    <div class="atelier-commandes">
      <button type="button" class="atelier-bouton" data-prec aria-label="Geste précédent"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
      <button type="button" class="atelier-bouton" data-pause aria-label="Mettre l'animation en pause"><span class="material-symbols-outlined" aria-hidden="true">pause</span></button>
      <button type="button" class="atelier-bouton" data-suiv aria-label="Geste suivant"><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>
    </div>`;
  // Sous la scène, le geste en cours et son minuteur : on lit et on lance la cuisson sans quitter l'animation.
  const scenePlus = document.createElement('div');
  scenePlus.className = 'atelier-poste';
  const bandeau = document.createElement('div');
  bandeau.className = 'atelier-bandeau';
  bandeau.innerHTML = `
    <p class="atelier-bandeau-texte"></p>
    <div class="atelier-bandeau-minuteur" hidden>
      <span class="atelier-bandeau-label"></span>
      <span class="atelier-bandeau-temps" role="timer"></span>
      <button type="button" class="atelier-bandeau-bouton" data-lancer></button>
      <button type="button" class="atelier-bandeau-bouton est-secondaire" data-remettre>Réinitialiser</button>
      <span class="atelier-bandeau-barre" aria-hidden="true"><span></span></span>
    </div>`;
  scenePlus.append(scene);
  const $ = (s) => scene.querySelector(s);
  const canvas = $('.atelier-canvas');
  const traits = $('.atelier-traits');
  const boite = $('.atelier-etiquettes');

  // Les cartes sans scène gardent un bouton pour l'y amener, au clavier comme au doigt.
  slots.forEach((slot, i) => (slot.innerHTML = boutonAttente(i, parEtape[i].length)));
  slots[0].replaceChildren(scenePlus);
  slots[0].classList.add('est-actif');
  // Le bandeau suit la carte active mais hors de la partie collée : au défilement, seule l'animation reste.
  slots[0].after(bandeau);

  // Hauteur de l'en-tête quand il reste fixe (grand écran) : la scène se colle juste dessous.
  const entete = document.querySelector('[data-entete]');
  const mesurerEntete = () => {
    const fixe = entete && getComputedStyle(entete).position === 'sticky';
    document.documentElement.style.setProperty('--entete', `${fixe ? entete.offsetHeight : 0}px`);
  };
  mesurerEntete();
  addEventListener('resize', mesurerEntete);

  let atelier;
  try {
    atelier = creerScene(canvas, { reduit });
  } catch (err) {
    console.warn('Atelier 3D indisponible', err);
    erreur("L'animation en 3D n'a pas pu démarrer.");
    return null;
  }

  let etape = 0;
  let geste = 0;
  let pastilles = [];
  let enPause = reduit;
  let minuteur = null;

  const filtre = svg('filter', { id: 'atelier-ombre', x: '-20%', y: '-20%', width: '140%', height: '140%' });
  filtre.appendChild(svg('feDropShadow', { dx: 0, dy: 1, stdDeviation: 1.2, 'flood-color': '#3F1E2B', 'flood-opacity': 0.35 }));
  const defs = svg('defs', {});
  defs.appendChild(filtre);
  traits.appendChild(defs);

  const poserEtiquettes = (sc) => {
    for (const p of pastilles) {
      p.el.remove();
      p.g.remove();
    }
    // Sur une petite scène (téléphone), la durée est déjà dans le repère du geste en haut :
    // on ne la répète pas en étiquette, il reste plus de place pour les ingrédients.
    const petite = scene.clientWidth < 520;
    pastilles = sc.etiquettes.filter((spec) => !(petite && spec.icone === 'timer')).map((spec, i) => {
      const el = document.createElement('div');
      el.className = `atelier-pastille${spec.ton === 'vif' ? ' est-vif' : ''}`;
      el.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${spec.icone}</span><span>${esc(spec.texte)}</span>`;
      boite.appendChild(el);
      const g = svg('g', { filter: 'url(#atelier-ombre)' });
      const ligne = svg('polyline', { fill: 'none', stroke: '#FFFDF6', 'stroke-width': 2, 'stroke-linejoin': 'round' });
      const point = svg('g', {});
      point.append(svg('circle', { r: 7, fill: '#FFFDF6' }), svg('circle', { r: 4.5, fill: spec.ton === 'vif' ? '#C2412D' : '#2F7A62' }));
      g.append(ligne, point);
      traits.appendChild(g);
      return { spec, el, g, ligne, point, delai: 1.4 + i * 0.3 };
    });
  };

  // Placement des étiquettes : pour chacune, plusieurs places sont essayées (au-dessus, en dessous,
  // à droite, à gauche de son objet) et on garde celle qui ne chevauche aucune autre étiquette,
  // ne cache aucun point d'objet et reste dans le cadre, au plus près de son objet.
  atelier.surImage((ancreEcran, l, h) => {
    traits.setAttribute('viewBox', `0 0 ${l} ${h}`);
    const t = atelier.horloge();
    const etroit = l < 520;
    const dejaVus = new Map();
    const items = pastilles.map((p) => {
      let a = ancreEcran(p.spec.ancre);
      // Deux étiquettes sur le même point (un liquide et un ingrédient du fond) : on écarte la seconde.
      if (a) {
        const cle = `${Math.round(a.x)}:${Math.round(a.y)}`;
        const n = dejaVus.get(cle) ?? 0;
        dejaVus.set(cle, n + 1);
        if (n) a = { ...a, x: a.x + n * 22, y: a.y - n * 14 };
      }
      const montre = !!a && a.visible && (reduit || t > p.delai);
      p.el.classList.toggle('est-visible', montre);
      p.g.style.opacity = montre ? 1 : 0;
      return { p, a, montre };
    });
    const points = items.filter((i) => i.a && i.montre).map((i) => i.a);
    // Zones interdites : le repère du geste en haut à gauche, les boutons en bas à droite, la croix en haut à droite.
    const repere = $('.atelier-geste > span')?.getBoundingClientRect();
    const cadre = scene.getBoundingClientRect();
    const poses = [
      { x: 0, y: 0, w: (repere ? repere.right - cadre.left : 200) + 4, h: 60 },
      { x: l - 172, y: h - 64, w: 172, h: 64 },
      { x: l - 58, y: 0, w: 58, h: 58 },
    ];
    const chevauche = (r) => poses.reduce((s, q) => {
      const ix = Math.min(r.x + r.w, q.x + q.w) + 6 - Math.max(r.x, q.x);
      const iy = Math.min(r.y + r.h, q.y + q.h) + 6 - Math.max(r.y, q.y);
      return s + (ix > 0 && iy > 0 ? ix * iy : 0);
    }, 0);
    const cachePoint = (r) => points.filter((pt) => pt.x > r.x - 10 && pt.x < r.x + r.w + 10 && pt.y > r.y - 10 && pt.y < r.y + r.h + 10).length;
    for (const { p, a, montre } of items) {
      if (!a) continue;
      const w = p.el.offsetWidth;
      const hh = p.el.offsetHeight;
      const droite = p.spec.cote === 'auto' ? a.x > l / 2 : p.spec.cote !== 'gauche';
      const ecart = etroit ? 34 : 60;
      const dx = droite ? 24 : -24;
      // Places essayées, de la plus naturelle à la plus éloignée : au-dessus, en dessous, sur les côtés,
      // puis les mêmes décalées d'un ou deux rangs pour contourner une étiquette déjà posée.
      const pas = hh + 8;
      const base = [
        ['dessus', a.x - w / 2 + dx, a.y - ecart - hh],
        ['dessous', a.x - w / 2 + dx, a.y + ecart],
        [droite ? 'droite' : 'gauche', droite ? a.x + ecart : a.x - ecart - w, a.y - hh / 2],
        [droite ? 'gauche' : 'droite', droite ? a.x - ecart - w : a.x + ecart, a.y - hh / 2],
      ];
      // Grand écran : le côté d'abord, comme sur l'établi de rempotage.
      if (!etroit) base.unshift(base.splice(2, 1)[0]);
      const places = [];
      for (const k of [0, 1, -1, 2, -2]) {
        for (const [sens, x0, y0] of base) {
          const lateral = sens === 'droite' || sens === 'gauche';
          places.push([sens, lateral ? x0 : x0 + k * (w * 0.6), lateral ? y0 + k * pas : y0 + (sens === 'dessus' ? -1 : 1) * Math.abs(k) * pas * 0.5]);
        }
      }
      let meilleure = null;
      places.forEach(([sens, x0, y0], rang) => {
        const x = Math.max(8, Math.min(l - w - 8, x0));
        const y = Math.max(8, Math.min(h - hh - 8, y0));
        const r = { x, y, w, h: hh, sens };
        const deplace = Math.abs(x - x0) + Math.abs(y - y0);
        const score = chevauche(r) * 60 + cachePoint(r) * 3000 + deplace * 3 + rang * 6;
        if (!meilleure || score < meilleure.score) meilleure = { ...r, score };
      });
      const { x, y, sens } = meilleure;
      if (montre) poses.push({ x, y, w, h: hh });
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      // Le trait part du bord de l'étiquette le plus proche de l'objet.
      let bx = Math.max(x + 12, Math.min(x + w - 12, a.x));
      let by = a.y < y ? y : a.y > y + hh ? y + hh : y + hh / 2;
      if (sens === 'droite' || sens === 'gauche') {
        bx = a.x < x ? x : x + w;
        by = y + hh / 2;
      }
      p.ligne.setAttribute('points', `${a.x.toFixed(1)},${a.y.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`);
      p.point.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
    }
  });

  // Le geste en cours est surligné dans la liste de la carte.
  const surligner = () => {
    racine.querySelectorAll('[data-gestes] li.est-joue').forEach((li) => li.classList.remove('est-joue'));
    const sc = parEtape[etape][geste];
    if (!sc || sc.dressage) return;
    racine.querySelector(`[data-gestes="${etape}"]`)?.children[sc.rang]?.classList.add('est-joue');
  };

  // Quand on fait défiler la liste des gestes, c'est la lecture qui mène : l'enchaînement
  // automatique attend 10 s sans défilement avant de reprendre.
  let pilotageJusqua = 0;
  // Le minuteur du bandeau est un reflet de celui de la carte (même temps, mêmes boutons) :
  // il n'y a qu'un minuteur par cuisson, qu'on le lance d'ici ou de la liste.
  let minuteurCarte = null;
  const zoneMinuteur = bandeau.querySelector('.atelier-bandeau-minuteur');
  const refleter = () => {
    if (!minuteurCarte) return;
    bandeau.querySelector('.atelier-bandeau-temps').textContent = minuteurCarte.querySelector('[data-time]').textContent;
    bandeau.querySelector('[data-lancer]').textContent = minuteurCarte.querySelector('[data-action]').textContent;
    bandeau.querySelector('.atelier-bandeau-barre span').style.width = minuteurCarte.querySelector('[data-barre]')?.style.width || '0%';
    zoneMinuteur.dataset.etat = minuteurCarte.dataset.etat ?? 'pret';
  };
  setInterval(refleter, 250);
  bandeau.querySelector('[data-lancer]').addEventListener('click', () => {
    minuteurCarte?.querySelector('[data-toggle]').click();
    refleter();
  });
  bandeau.querySelector('[data-remettre]').addEventListener('click', () => {
    minuteurCarte?.querySelector('[data-reset]').click();
    refleter();
  });
  const majBandeau = (sc) => {
    bandeau.querySelector('.atelier-bandeau-texte').textContent = sc.texte;
    const li = sc.dressage ? null : racine.querySelector(`[data-gestes="${etape}"]`)?.children[sc.rang];
    minuteurCarte = li?.querySelector('[data-timer]') ?? null;
    zoneMinuteur.hidden = !minuteurCarte;
    if (minuteurCarte) {
      bandeau.querySelector('.atelier-bandeau-label').textContent = minuteurCarte.querySelector('p')?.textContent ?? '';
      refleter();
    }
  };

  const programmer = () => {
    clearTimeout(minuteur);
    const liste = parEtape[etape];
    if (enPause || liste.length < 2) return;
    const attenteLecture = pilotageJusqua - Date.now();
    if (attenteLecture > 0) {
      minuteur = setTimeout(programmer, attenteLecture);
      return;
    }
    // Les gestes défilent tout seuls dans l'étape, puis reprennent au premier.
    minuteur = setTimeout(() => jouer(geste + 1), dureeGeste(liste[geste]) * 1000);
  };

  const jouer = (g) => {
    const liste = parEtape[etape];
    if (!liste.length) return;
    geste = (g + liste.length) % liste.length;
    const sc = liste[geste];
    atelier.montrer(sc);
    poserEtiquettes(sc);
    const ou = sc.dressage ? `Dressage ${sc.rang + 1}/${sc.total}` : `Geste ${sc.rang + 1}/${sc.total}`;
    $('.atelier-geste').innerHTML = `<span>${ou} · ${NOMS_POSTE[sc.poste]}${sc.duree ? ` · ${esc(sc.duree)}` : ''}</span>${sc.dressage ? `<span class="atelier-geste-texte">${esc(sc.texte)}</span>` : ''}`;
    $('.atelier-progression').innerHTML = liste.map((_, i) => `<span class="${i === geste ? 'est-courant' : i < geste ? 'est-fait' : ''}"></span>`).join('');
    scene.setAttribute('aria-label', `Animation de l'étape ${etape + 1}, ${ou} : ${sc.texte}`);
    surligner();
    majBandeau(sc);
    if (reduit || enPause) atelier.rendu();
    programmer();
  };

  const activer = (i) => {
    if (i === etape && slots[i].contains(scenePlus)) return;
    const ancien = etape;
    etape = i;
    if (ancien !== i && slots[ancien]) {
      slots[ancien].innerHTML = boutonAttente(ancien, parEtape[ancien].length);
      slots[ancien].classList.remove('est-actif');
    }
    slots[i].replaceChildren(scenePlus);
    slots[i].classList.add('est-actif');
    slots[i].after(bandeau);
    dernierLu = -1;
    clearTimeout(attenteLu);
    atelier.redimensionner();
    jouer(0);
  };

  racine.addEventListener('click', (e) => {
    const b = e.target.closest('[data-activer]');
    if (!b) return;
    activer(Number(b.dataset.activer));
    scene.focus({ preventScroll: true });
  });

  // Défilement : l'étape dont la carte occupe le milieu de l'écran prend la scène.
  let attente = false;
  const suivreDefilement = () => {
    attente = false;
    if (ferme) return;
    const milieu = innerHeight / 2;
    let meilleur = -1;
    let ecart = Infinity;
    slots.forEach((slot, i) => {
      const r = (slot.closest('article') ?? slot).getBoundingClientRect();
      if (r.bottom < innerHeight * 0.2 || r.top > innerHeight * 0.8) return;
      const d = r.top <= milieu && r.bottom >= milieu ? 0 : Math.min(Math.abs(r.top - milieu), Math.abs(r.bottom - milieu));
      if (d < ecart) {
        ecart = d;
        meilleur = i;
      }
    });
    if (meilleur >= 0 && meilleur !== etape) activer(meilleur);
    // Le bandeau qui passe sous l'animation collée est masqué (sans changer la mise en page) :
    // au défilement, on ne voit que l'animation, jamais un bandeau à moitié caché.
    bandeau.style.visibility = bandeau.getBoundingClientRect().top < scenePlus.getBoundingClientRect().bottom - 2 ? 'hidden' : '';
    suivreGestes();
  };

  // Geste lu : celui de la liste qui passe sous la scène, un peu plus bas que son bord.
  let dernierLu = -1;
  let attenteLu = null;
  const suivreGestes = () => {
    const liste = racine.querySelector(`[data-gestes="${etape}"]`);
    if (!liste) return;
    const bas = scenePlus.getBoundingClientRect().bottom;
    const ligne = bas + (innerHeight - bas) * 0.3;
    const items = [...liste.children];
    let lu = -1;
    items.forEach((li, k) => {
      if (li.getBoundingClientRect().top <= ligne) lu = k;
    });
    // La liste n'a pas encore atteint la ligne de lecture : on laisse l'enchaînement automatique.
    if (lu < 0 || lu === dernierLu) return;
    dernierLu = lu;
    // On attend que la lecture se pose (pas de changement pendant 250 ms) : un défilement rapide
    // ne fait pas défiler les gestes à toute vitesse dans l'animation.
    clearTimeout(attenteLu);
    attenteLu = setTimeout(() => {
      if (dernierLu !== lu) return;
      const g = parEtape[etape].findIndex((sc) => !sc.dressage && sc.rang === lu);
      if (g < 0 || g === geste) return;
      pilotageJusqua = Date.now() + 10000;
      jouer(g);
    }, 250);
  };
  addEventListener(
    'scroll',
    () => {
      if (attente) return;
      attente = true;
      requestAnimationFrame(suivreDefilement);
    },
    { passive: true },
  );

  const majPause = () => {
    const b = $('[data-pause]');
    b.querySelector('span').textContent = enPause ? 'play_arrow' : 'pause';
    b.setAttribute('aria-label', enPause ? "Reprendre l'animation" : "Mettre l'animation en pause");
    atelier.pause?.(enPause);
    programmer();
  };

  $('[data-prec]').addEventListener('click', () => jouer(geste - 1));
  $('[data-suiv]').addEventListener('click', () => jouer(geste + 1));
  $('[data-pause]').addEventListener('click', () => {
    enPause = !enPause;
    majPause();
  });
  scene.addEventListener('keydown', (e) => {
    if (e.target !== scene) return;
    if (e.key === 'ArrowRight') jouer(geste + 1);
    else if (e.key === 'ArrowLeft') jouer(geste - 1);
    else return;
    e.preventDefault();
  });

  // Glisser du doigt sur le bandeau ou la scène : geste suivant ou précédent.
  let depart = null;
  scenePlus.addEventListener('touchstart', (e) => (depart = e.touches[0]), { passive: true });
  scenePlus.addEventListener(
    'touchend',
    (e) => {
      if (!depart) return;
      const dx = e.changedTouches[0].clientX - depart.clientX;
      const dy = e.changedTouches[0].clientY - depart.clientY;
      depart = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      pilotageJusqua = Date.now() + 10000;
      jouer(geste + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );

  // Fermer l'animation : elle disparaît de toutes les étapes, ne calcule plus rien, et chaque
  // carte garde un petit bouton pour la rouvrir. Le choix est retenu pour les autres recettes.
  let ferme = false;
  const fermer = (memoriser = true) => {
    ferme = true;
    if (memoriser) ecrireFerme(true);
    clearTimeout(minuteur);
    clearTimeout(attenteLu);
    atelier.pause?.(true);
    atelier.suspendre(true);
    scenePlus.remove();
    bandeau.remove();
    racine.querySelectorAll('[data-gestes] li.est-joue').forEach((li) => li.classList.remove('est-joue'));
    slots.forEach((slot, i) => {
      slot.classList.remove('est-actif');
      slot.classList.add('est-ferme');
      slot.innerHTML = boutonRouvrir(i);
    });
  };
  const rouvrir = (i) => {
    ferme = false;
    ecrireFerme(false);
    slots.forEach((slot, j) => {
      slot.classList.remove('est-ferme');
      slot.innerHTML = boutonAttente(j, parEtape[j].length);
    });
    atelier.suspendre(false);
    atelier.pause?.(enPause);
    etape = -1;
    activer(i);
    scene.focus({ preventScroll: true });
  };
  scene.querySelector('[data-fermer]').addEventListener('click', () => {
    const i = etape;
    fermer();
    racine.querySelector(`[data-rouvrir="${i}"]`)?.focus({ preventScroll: true });
  });
  racine.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rouvrir]');
    if (b) rouvrir(Number(b.dataset.rouvrir));
  });

  jouer(0);
  majPause();
  if (lireFerme()) fermer(false);
  else suivreDefilement();
  requestAnimationFrame(() => scene.classList.add('est-pret'));
  return { activer, jouer, detruire: atelier.detruire };
};
