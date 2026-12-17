// Atelier : l'interface autour de la scène. Étape par étape, avec des étiquettes reliées
// aux objets par un trait, qui apparaissent une fois l'ustensile en place.
import { creerScene } from './scene.js';
import { scenesDe } from './classer.js';

const ICONES_POSTE = {
  planche: 'restaurant',
  poele: 'local_fire_department',
  cocotte: 'soup_kitchen',
  friture: 'local_fire_department',
  four: 'oven_gen',
  saladier: 'blender',
  repos: 'schedule',
  assiette: 'restaurant',
  verre: 'local_bar',
};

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

export const monterAtelier = (racine, recipe, cuissons) => {
  const reduitMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const reduit = reduitMQ.matches;
  const scenes = scenesDe(recipe, cuissons).map((s, i) => ({
    ...s,
    seed: semer(`${recipe.slug}-${i}`),
    couleurs: s.ingredients.length ? s.ingredients.map((x) => x.couleur) : s.couleursRepli?.length ? s.couleursRepli : ['#E8823A', '#4E9A4A', '#F1E3BF'],
  }));

  if (!webglDispo()) {
    racine.innerHTML = `<p class="atelier-erreur">L'atelier en 3D ne fonctionne pas sur cet appareil. Toutes les étapes restent détaillées ci-dessous.</p>`;
    return null;
  }

  racine.innerHTML = `
    <div class="atelier-scene" role="group" aria-roledescription="carrousel" aria-label="Atelier : ${esc(recipe.name)} étape par étape" tabindex="0">
      <canvas class="atelier-canvas" aria-hidden="true"></canvas>
      <svg class="atelier-traits" aria-hidden="true"></svg>
      <div class="atelier-etiquettes" aria-hidden="true"></div>
      <div class="atelier-chargement" aria-hidden="true">
        <span class="atelier-chargement-pot"></span>
        <span>Mise en place du plan de travail</span>
      </div>
      <div class="atelier-commandes">
        <button type="button" class="atelier-bouton" data-prec aria-label="Étape précédente"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
        <button type="button" class="atelier-bouton" data-pause aria-label="Mettre l'animation en pause"><span class="material-symbols-outlined" aria-hidden="true">pause</span></button>
        <button type="button" class="atelier-bouton" data-suiv aria-label="Étape suivante"><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>
      </div>
    </div>
    <div class="atelier-legende" aria-live="polite">
      <p class="atelier-numero"></p>
      <h3 class="atelier-titre"></h3>
      <p class="atelier-texte"></p>
      <p class="atelier-astuce"></p>
    </div>
    <ol class="atelier-pistes" aria-label="Choisir une étape">
      ${scenes
        .map(
          (s, i) => `<li><button type="button" class="atelier-piste" data-etape="${i}" aria-label="Geste ${i + 1} sur ${scenes.length} : ${esc(s.texte)}">
            <span class="atelier-piste-icone"><span class="material-symbols-outlined" aria-hidden="true">${ICONES_POSTE[s.poste]}</span></span>
            <span class="atelier-piste-texte"><span class="atelier-piste-num">${s.dressage ? 'Dressage' : `Étape ${s.etape + 1}`} · ${s.rang + 1}/${s.total}</span><span class="atelier-piste-titre">${esc(s.texte)}</span></span>
          </button></li>`,
        )
        .join('')}
    </ol>`;

  const $ = (s) => racine.querySelector(s);
  const canvas = $('.atelier-canvas');
  const traits = $('.atelier-traits');
  const boite = $('.atelier-etiquettes');
  const zone = $('.atelier-scene');

  let atelier;
  try {
    atelier = creerScene(canvas, { reduit });
  } catch (err) {
    console.warn('Atelier 3D indisponible', err);
    racine.innerHTML = `<p class="atelier-erreur">L'atelier en 3D n'a pas pu démarrer. Toutes les étapes restent détaillées ci-dessous.</p>`;
    return null;
  }

  let etape = 0;
  let pastilles = [];
  let enPause = reduit;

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
    pastilles = sc.etiquettes.map((spec, i) => {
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
      // Elles arrivent l'une après l'autre, une fois les ingrédients tombés.
      return { spec, el, g, ligne, point, delai: 1.5 + i * 0.35 };
    });
  };

  atelier.surImage((ancreEcran, l, h) => {
    traits.setAttribute('viewBox', `0 0 ${l} ${h}`);
    const t = atelier.horloge();
    const etroit = l < 520;
    const poses = [];
    for (const p of pastilles) {
      const a = ancreEcran(p.spec.ancre);
      const montre = !!a && a.visible && (reduit || t > p.delai);
      p.el.classList.toggle('est-visible', montre);
      p.g.style.opacity = montre ? 1 : 0;
      if (!a) continue;
      const long = (etroit ? 34 : 60) + (p.spec.ancre === 'contenu' ? 10 : 0);
      const w = p.el.offsetWidth;
      const demi = p.el.offsetHeight / 2;
      const droite = p.spec.cote !== 'gauche';
      let x = droite ? a.x + long : a.x - long - w;
      x = Math.max(8, Math.min(l - w - 8, x));
      let y = Math.max(8, Math.min(h - 64 - demi * 2, a.y - demi + (p.spec.dy ?? 0) * (etroit ? 0.6 : 1)));
      // Deux étiquettes ne se recouvrent jamais : la suivante descend juste sous la précédente.
      for (let essai = 0; essai < 4; essai++) {
        const gene = poses.find((r) => x < r.x + r.w + 6 && x + w + 6 > r.x && y < r.y + r.h + 6 && y + demi * 2 + 6 > r.y);
        if (!gene) break;
        y = gene.y + gene.h + 8;
      }
      if (montre) poses.push({ x, y, w, h: demi * 2 });
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const bout = droite ? x : x + w;
      p.ligne.setAttribute('points', `${a.x.toFixed(1)},${a.y.toFixed(1)} ${bout.toFixed(1)},${(y + demi).toFixed(1)}`);
      p.point.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
    }
  });

  const aller = (i, { focus = false } = {}) => {
    etape = (i + scenes.length) % scenes.length;
    const sc = scenes[etape];
    atelier.montrer(sc);
    poserEtiquettes(sc);
    const ou = sc.dressage ? `Dressage, geste ${sc.rang + 1} sur ${sc.total}` : `Étape ${sc.etape + 1}, geste ${sc.rang + 1} sur ${sc.total}`;
    $('.atelier-numero').textContent = `${etape + 1} / ${scenes.length} · ${ou} · ${NOMS_POSTE[sc.poste]}${sc.duree ? ` · ${sc.duree}` : ''}`;
    $('.atelier-titre').textContent = sc.titre;
    $('.atelier-texte').textContent = sc.texte;
    $('.atelier-astuce').textContent = sc.astuce ? `Astuce : ${sc.astuce}` : '';
    $('.atelier-astuce').hidden = !sc.astuce;
    racine.querySelectorAll('.atelier-piste').forEach((b, j) => {
      b.setAttribute('aria-current', j === etape ? 'step' : 'false');
      if (j === etape) {
        if (focus) b.focus();
        b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduit ? 'auto' : 'smooth' });
      }
    });
    if (reduit || enPause) atelier.rendu();
  };

  const majPause = () => {
    const b = $('[data-pause]');
    b.querySelector('span').textContent = enPause ? 'play_arrow' : 'pause';
    b.setAttribute('aria-label', enPause ? "Reprendre l'animation" : "Mettre l'animation en pause");
    atelier.pause?.(enPause);
  };

  $('[data-prec]').addEventListener('click', () => aller(etape - 1));
  $('[data-suiv]').addEventListener('click', () => aller(etape + 1));
  $('[data-pause]').addEventListener('click', () => {
    enPause = !enPause;
    majPause();
  });
  racine.querySelectorAll('.atelier-piste').forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.etape))));
  zone.addEventListener('keydown', (e) => {
    if (e.target !== zone) return;
    if (e.key === 'ArrowRight') aller(etape + 1);
    else if (e.key === 'ArrowLeft') aller(etape - 1);
    else return;
    e.preventDefault();
  });

  aller(0);
  majPause();
  requestAnimationFrame(() => zone.classList.add('est-pret'));
  return { aller, detruire: atelier.detruire };
};
