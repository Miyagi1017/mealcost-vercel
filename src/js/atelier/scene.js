// Atelier : le plan de travail en 3D. Un poste à la fois (planche, poêle, cocotte...),
// ustensiles coupés en deux pour voir ce qui se passe dedans, comme le pot de l'établi de rempotage.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { creerEntier, creerMorceau, nombrePour } from './formes.js';
import { ajouterGestes, textureBois, textureCarrelage } from './gestes3d.js';

const TAU = Math.PI * 2;
const COUPE = Math.PI * 0.5; // quart retiré, face à la caméra
const easeOut = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
const easeInOut = (t) => {
  t = Math.min(Math.max(t, 0), 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const rand = (seed) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...extra });

// Révolution d'un profil, ouverte sur un quart, avec les deux tranches fermées.
const enCoupe = (profil, materiau, tranche, segments = 56) => {
  const g = new THREE.Group();
  const pts = profil.map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, segments, COUPE / 2, TAU - COUPE), materiau);
  lathe.castShadow = lathe.receiveShadow = true;
  g.add(lathe);
  const forme = new THREE.Shape(pts);
  const plan = new THREE.ShapeGeometry(forme);
  for (const angle of [COUPE / 2, -COUPE / 2]) {
    const face = new THREE.Mesh(plan, tranche);
    // La forme est dans le plan XY ; on la tourne autour de Y vers l'angle de coupe.
    face.rotation.y = angle - Math.PI / 2;
    face.receiveShadow = true;
    g.add(face);
  }
  return g;
};

// Contenu plein (liquide, pâte) coupé comme son récipient.
const volume = (rayonBas, rayonHaut, hauteur, couleur) =>
  enCoupe(
    [[0, 0], [rayonBas, 0], [rayonHaut, hauteur], [0, hauteur]],
    mat(couleur, { roughness: 0.35, side: THREE.DoubleSide }),
    mat(new THREE.Color(couleur).multiplyScalar(0.86), { roughness: 0.5, side: THREE.DoubleSide }),
  );

// Paroi épaisse : extérieur, lèvre, intérieur.
const paroi = (rBas, rHaut, h, e) => [
  [0, 0], [rBas, 0], [rHaut, h], [rHaut - e * 0.2, h + e * 0.6], [rHaut - e, h], [rBas - e, e], [0, e],
];

const ancre = (parent, nom, x, y, z) => {
  const o = new THREE.Object3D();
  o.name = `ancre:${nom}`;
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};

// Brûleur : plaque sombre et couronne de flammes, plus nombreuses et hautes selon le feu.
const bruleur = (feu, rayon = 0.62) => {
  const g = new THREE.Group();
  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(rayon + 0.12, rayon + 0.16, 0.06, 48), mat('#2E2427', { roughness: 0.4, metalness: 0.4 }));
  plaque.position.y = 0.03;
  plaque.receiveShadow = true;
  g.add(plaque);
  const flammes = [];
  const n = [0, 10, 14, 18, 24][feu];
  const flammeMat = new THREE.MeshBasicMaterial({ color: '#4F7BFF', transparent: true, opacity: 0.9 });
  const coeurMat = new THREE.MeshBasicMaterial({ color: '#FFB04A', transparent: true, opacity: 0.95 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 8), i % 3 ? flammeMat : coeurMat);
    f.position.set(Math.cos(a) * rayon * 0.62, 0.1, Math.sin(a) * rayon * 0.62);
    f.userData.phase = i * 1.7;
    g.add(f);
    flammes.push(f);
  }
  g.userData.anime = (t) => {
    const haut = 0.5 + feu * 0.25;
    for (const f of flammes) f.scale.set(1, haut * (0.8 + 0.25 * Math.sin(t * 14 + f.userData.phase)), 1);
  };
  return g;
};

// Bulles qui montent dans un liquide coupé ; leur débit suit le feu.
const bulles = (parent, rayon, bas, haut, feu, couleur = '#FFFFFF') => {
  const n = [0, 4, 8, 14, 22][feu];
  const liste = [];
  const m = new THREE.MeshStandardMaterial({ color: couleur, transparent: true, opacity: 0.75, roughness: 0.1 });
  const aleat = rand(n * 31 + 7);
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.025 + aleat() * 0.03, 10, 8), m);
    // Les bulles restent dans la partie visible de la coupe (vers la caméra).
    const a = Math.PI / 2 + (aleat() - 0.5) * 1.3;
    const r = rayon * (0.2 + aleat() * 0.7);
    b.position.set(Math.cos(a) * r * 0.9, bas, Math.sin(a) * r * 0.9);
    b.userData = { depart: aleat() * 3, vitesse: 0.25 + feu * 0.12 + aleat() * 0.2 };
    parent.add(b);
    liste.push(b);
  }
  return (t) => {
    for (const b of liste) {
      const p = ((t * b.userData.vitesse + b.userData.depart) % 1 + 1) % 1;
      b.position.y = bas + p * (haut - bas);
      b.scale.setScalar(p > 0.92 ? (1 - p) * 12 : 1);
    }
  };
};

// Vapeur : petites boules douces qui montent et s'effacent.
const vapeur = (parent, y, force) => {
  const liste = [];
  const n = Math.round(3 + force * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }));
    v.userData.decalage = i / n;
    v.position.set(((i * 37) % 7) / 7 - 0.5, y, 0.1);
    parent.add(v);
    liste.push(v);
  }
  return (t) => {
    for (const v of liste) {
      const p = (t * 0.22 + v.userData.decalage) % 1;
      v.position.y = y + p * 1.1;
      v.position.x = (v.userData.decalage - 0.5) * 0.9 + Math.sin(t + v.userData.decalage * 9) * 0.08;
      v.scale.setScalar(0.6 + p * 1.6);
      v.material.opacity = Math.sin(p * Math.PI) * 0.32 * Math.min(force, 1);
    }
  };
};

// Les morceaux tombent dans l'ustensile, un par un, puis vivent selon le poste.
// Matière : une spec d'ingrédient (type, coupe, couleur) ou une simple couleur.
const enSpec = (m) => (typeof m === 'string' ? { type: 'autre', coupe: 'des', couleur: m, nom: '' } : m);

const pluie = (parent, matieres, nombre, centre, rayon, seed) => {
  const aleat = rand(seed);
  // Les liquides colorent le fond, ils ne tombent pas en morceaux.
  const specs = matieres.map((m, rang) => ({ ...enSpec(m), rang })).filter((x) => x.type !== 'liquide');
  if (!specs.length) return [];
  const voulus = specs.map(nombrePour);
  const k = Math.min(1, Math.max(nombre, 18) / voulus.reduce((a, b) => a + b, 0));
  const liste = [];
  const total = voulus.reduce((a, b) => a + Math.max(2, Math.round(b * k)), 0);
  let i = 0;
  specs.forEach((spec, j) => {
    for (let n = 0; n < Math.max(2, Math.round(voulus[j] * k)); n++, i++) {
      const m = creerMorceau(spec, aleat);
      m.rotation.set((aleat() - 0.5) * 0.5, aleat() * TAU, (aleat() - 0.5) * 0.5);
      const a = Math.PI / 2 + (aleat() - 0.5) * 2.4;
      const r = rayon * Math.sqrt(aleat());
      m.userData = {
        cible: new THREE.Vector3(centre.x + Math.cos(a) * r, centre.y + aleat() * 0.05, centre.z + Math.sin(a) * r),
        depart: 0.25 + i * (1.2 / total),
        phase: aleat() * TAU,
        rot: m.rotation.clone(),
      };
      m.userData.ing = spec.rang;
      m.position.copy(m.userData.cible).setY(centre.y + 1.6);
      parent.add(m);
      liste.push(m);
    }
  });
  ancresIngredients(parent, liste);
  return liste;
};

// Une ancre par ingrédient, au milieu de ses morceaux : chaque étiquette pointe sur son ingrédient.
const ancresIngredients = (parent, morceaux, decalage = 0) => {
  const groupes = new Map();
  for (const m of morceaux) {
    const k = m.userData.ing + decalage;
    if (!groupes.has(k)) groupes.set(k, []);
    groupes.get(k).push(m.userData.cible);
  }
  for (const [k, cibles] of groupes) {
    if (parent.getObjectByName(`ancre:ing${k}`)) continue;
    const c = cibles.reduce((acc, v) => acc.add(v), new THREE.Vector3()).divideScalar(cibles.length);
    // Le point vise le morceau le plus proche du centre du tas, pas un trou entre deux morceaux.
    const proche = cibles.reduce((best, v) => (v.distanceTo(c) < best.distanceTo(c) ? v : best), cibles[0]);
    ancre(parent, `ing${k}`, proche.x, proche.y + 0.04, proche.z);
  }
};

const chute = (m, t) => {
  const p = (t - m.userData.depart) / 0.55;
  m.visible = p > 0;
  if (p <= 0) return false;
  const c = m.userData.cible;
  const e = p >= 1 ? 1 : 1 - Math.pow(1 - p, 2) * Math.abs(Math.cos(p * 4.5));
  m.position.set(c.x, c.y + 1.6 * (1 - Math.min(e, 1)), c.z);
  return p >= 1;
};

// ---------------------------------------------------------------- postes

const POSTES = {
  cocotte(sc) {
    const g = new THREE.Group();
    const feu = sc.feu || 2;
    g.add(bruleur(feu));
    const pot = new THREE.Group();
    pot.position.y = 0.2;
    g.add(pot);
    const corps = enCoupe(paroi(0.78, 0.86, 0.95, 0.07), mat('#A52E55', { roughness: 0.35 }), mat('#F4E6DA', { roughness: 0.5, side: THREE.DoubleSide }));
    pot.add(corps);
    const fond = enCoupe(paroi(0.78, 0.86, 0.95, 0.07).slice(0, 2).concat([[0.78, 0.07], [0, 0.07]]), mat('#F4E6DA'), mat('#F4E6DA', { side: THREE.DoubleSide }));
    pot.add(fond);
    for (const s of [-1, 1]) {
      const anse = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 20, Math.PI), mat('#A52E55', { roughness: 0.35 }));
      anse.position.set(s * 0.93, 0.82, 0);
      anse.rotation.set(0, s > 0 ? 0 : Math.PI, Math.PI / 2 * -s);
      pot.add(anse);
    }
    // Sans liquide (on saisit, on fait revenir) : juste un fond de matière grasse, sans bulles.
    const sec = !sc.liquide;
    const niveau = sec ? 0.05 : 0.62;
    const liquide = volume(0.71, sec ? 0.715 : 0.76, niveau, sc.liquide ?? '#D9A441');
    liquide.position.y = 0.07;
    liquide.scale.y = 0.001;
    pot.add(liquide);
    const morceaux = pluie(pot, sc.specs, 14, new THREE.Vector3(0, 0.07 + niveau - 0.02, 0), 0.55, sc.seed, 0.15);
    const bouillir = bulles(pot, 0.7, 0.12, 0.07 + niveau, sec ? 0 : feu);
    const gestes = ajouterGestes(g, sc, { rebord: 0.2 + 0.95, surface: 0.2 + 0.07 + niveau, rayon: 0.75, couleur: '#A52E55', enCoupe, morceaux, couleurLiquide: sc.liquide });
    const verse = (sc.actions ?? []).includes('verser');
    const fumer = vapeur(g, 1.05, sec ? feu / 6 : feu / 3);
    ancre(g, 'contenu', 0.15, 0.55, 0.55);
    ancre(g, 'feu', -0.45, 0.1, 0.55);
    ancre(g, 'vapeur', 0.2, 1.5, 0);
    ancre(g, 'poste', 0.75, 0.5, 0.35);
    g.userData.anime = (t, reduit) => {
      g.children[0].userData.anime(t);
      // Quand on verse, le niveau monte avec le filet ; sinon il est déjà là.
      liquide.scale.y = Math.max(0.001, verse && !reduit ? easeOut((t - 0.9) / 2.2) : easeOut(t / 0.9));
      gestes(t, reduit);
      for (const m of morceaux) if (chute(m, t) && !reduit) m.position.y = m.userData.cible.y + Math.sin(t * (1 + feu * 0.6) + m.userData.phase) * 0.02 * feu;
      if (!reduit) {
        bouillir(t);
        fumer(t);
      }
    };
    return { groupe: g, camera: [0, 2.6, 4.2], cible: [0, 0.62, 0] };
  },

  friture(sc) {
    const out = POSTES.cocotte({ ...sc, liquide: '#E6B34A', feu: Math.max(sc.feu, 4) });
    out.groupe.traverse((o) => {
      if (o.material?.color?.getHexString() === 'a52e55') o.material = mat('#3B3336', { roughness: 0.3, metalness: 0.5 });
    });
    return out;
  },

  poele(sc) {
    const g = new THREE.Group();
    const feu = sc.feu || 3;
    g.add(bruleur(feu, 0.7));
    const poele = enCoupe(
      [[0, 0], [0.82, 0], [0.98, 0.2], [0.95, 0.22], [0.78, 0.05], [0, 0.05]],
      mat('#3B3336', { roughness: 0.35, metalness: 0.55 }),
      mat('#55494D', { side: THREE.DoubleSide }),
    );
    poele.position.y = 0.2;
    g.add(poele);
    const manche = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.07, 0.13, 2, 0.03), mat('#6B394D'));
    manche.position.set(1.42, 0.4, -0.25);
    manche.rotation.set(0, 0.32, 0.12);
    manche.castShadow = true;
    g.add(manche);
    const huile = volume(0.78, 0.8, 0.012, '#EFC45A');
    huile.position.y = 0.25;
    g.add(huile);
    const morceaux = pluie(g, sc.specs, 12, new THREE.Vector3(0, 0.32, 0), 0.6, sc.seed, 0.17);
    const gestes = ajouterGestes(g, sc, { rebord: 0.42, surface: 0.3, rayon: 0.8, couleur: '#3B3336', enCoupe, morceaux, spatule: true });
    const spatule = new THREE.Group();
    const lame = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.02, 0.26, 2, 0.01), mat('#D6C3A6'));
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 10), mat('#D6C3A6'));
    tige.position.set(0.48, 0.38, 0);
    tige.rotation.z = -1.05;
    spatule.add(lame, tige);
    spatule.position.set(0.25, 0.45, 0.3);
    g.add(spatule);
    const gouttes = [];
    for (let i = 0; i < feu * 3; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat('#FFE7A6', { emissive: '#FFB84A', emissiveIntensity: 0.4 }));
      d.userData.phase = i * 0.61;
      g.add(d);
      gouttes.push(d);
    }
    ancre(g, 'contenu', 0.05, 0.25, 0.4);
    ancre(g, 'feu', -0.5, 0.12, 0.5);
    ancre(g, 'outil', 0.6, 0.6, 0.3);
    ancre(g, 'poste', 0.8, 0.3, 0.2);
    g.userData.anime = (t, reduit) => {
      g.children[0].userData.anime(t);
      gestes(t, reduit);
      for (const m of morceaux) {
        if (chute(m, t) && !reduit) {
          m.position.x = m.userData.cible.x + Math.sin(t * 30 + m.userData.phase) * 0.004 * feu;
          // Les morceaux se retournent de temps en temps, comme sous la spatule.
          const tour = Math.max(0, Math.sin(t * 0.9 + m.userData.phase) - 0.96) * 25;
          m.rotation.x = m.userData.rot.x + tour * Math.PI;
        }
      }
      if (!reduit) {
        const s = (t % 2.4) / 2.4;
        spatule.position.x = 0.25 - Math.sin(s * TAU) * 0.3;
        spatule.position.y = 0.43 + Math.max(0, Math.sin(s * TAU * 2)) * 0.06;
        for (const d of gouttes) {
          const p = (t * 1.4 + d.userData.phase) % 1;
          d.position.set(Math.cos(d.userData.phase * 7) * 0.5, 0.33 + Math.sin(p * Math.PI) * 0.35, 0.15 + Math.sin(d.userData.phase * 5) * 0.35);
          d.visible = t > 1;
        }
      }
    };
    return { groupe: g, camera: [0.2, 2.2, 3.1], cible: [0.15, 0.25, 0] };
  },

  four(sc) {
    const g = new THREE.Group();
    const caisse = new THREE.Group();
    const emaille = mat('#F3DDE2', { roughness: 0.45 });
    const dedans = mat('#3A2A2F', { roughness: 0.8, side: THREE.DoubleSide });
    const panneaux = [
      [2.2, 0.08, 1.4, 0, 0.04, 0],
      [2.2, 0.08, 1.4, 0, 1.36, 0],
      [0.08, 1.4, 1.4, -1.06, 0.7, 0],
      [0.08, 1.4, 1.4, 1.06, 0.7, 0],
      [2.2, 1.4, 0.08, 0, 0.7, -0.66],
    ];
    for (const [i, [w, h, d, x, y, z]] of panneaux.entries()) {
      // La sole du four est sombre, comme l'intérieur ; le reste est émaillé.
      const p = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.03), i === 0 ? mat('#4A3439', { roughness: 0.8 }) : emaille);
      p.position.set(x, y, z);
      p.castShadow = p.receiveShadow = true;
      caisse.add(p);
    }
    const fondNoir = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.24), dedans);
    fondNoir.position.set(0, 0.7, -0.61);
    caisse.add(fondNoir);
    const resistances = [];
    for (const y of [0.16, 1.24]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 48), new THREE.MeshStandardMaterial({ color: '#5A2A20', emissive: '#FF6A2A', emissiveIntensity: 0 }));
      r.rotation.x = Math.PI / 2;
      r.scale.set(1.2, 0.6, 1);
      r.position.y = y;
      caisse.add(r);
      resistances.push(r);
    }
    const lumiere = new THREE.PointLight('#FFB070', 0, 3);
    lumiere.position.set(0, 0.9, 0);
    caisse.add(lumiere);
    g.add(caisse);
    const plat = enCoupe([[0, 0], [0.62, 0], [0.7, 0.2], [0.66, 0.2], [0.58, 0.04], [0, 0.04]], mat('#FFFFFF', { roughness: 0.3 }), mat('#F0E4E6', { side: THREE.DoubleSide }));
    plat.scale.set(1, 1, 0.7);
    plat.position.y = 0.32;
    caisse.add(plat);
    const garniture = volume(0.58, 0.64, 0.14, sc.specs[0]?.couleur ?? '#F2CF6B');
    garniture.scale.set(1, 1, 0.7);
    garniture.position.y = 0.36;
    caisse.add(garniture);
    const croute = garniture.children[0].material;
    const base = croute.color.clone();
    const dore = new THREE.Color('#B8742F');
    ancre(g, 'contenu', 0.2, 0.55, 0.35);
    ancre(g, 'feu', -0.6, 1.2, 0.1);
    ancre(g, 'poste', 0.95, 1.1, 0.5);
    g.userData.anime = (t, reduit) => {
      const chauffe = easeOut(t / 1.2) * (reduit ? 1 : 0.8 + 0.2 * Math.sin(t * 3));
      for (const r of resistances) r.material.emissiveIntensity = chauffe * 1.6;
      lumiere.intensity = chauffe * 2.2;
      // La surface dore doucement pendant que l'étape est affichée.
      croute.color.copy(base).lerp(dore, reduit ? 0.45 : Math.min(0.55, t / 14));
    };
    return { groupe: g, camera: [0, 1.9, 3.7], cible: [0, 0.6, 0] };
  },

  planche(sc) {
    const g = new THREE.Group();
    const bois = new THREE.MeshStandardMaterial({ map: textureBois('#C98F5B', '#A86E3E', 1), roughness: 0.7 });
    const planche = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.1, 1.3, 3, 0.05), bois);
    planche.position.y = 0.05;
    planche.castShadow = planche.receiveShadow = true;
    g.add(planche);
    const spec = sc.specs[0] ?? { type: 'carotte', coupe: 'rondelles', couleur: '#E8823A', nom: 'carotte' };
    // L'ingrédient entier, avec sa vraie silhouette, raccourci à chaque coup de couteau.
    const { objet, longueur, hauteur } = creerEntier(spec);
    const gauche = -0.15 - longueur / 2;
    const pivot = new THREE.Group();
    pivot.position.set(gauche, 0.1 + hauteur, 0.05);
    objet.position.x += longueur / 2;
    pivot.add(objet);
    g.add(pivot);
    const couteau = new THREE.Group();
    const lame = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.34, 0.9, 1, 0.01), mat('#D9DCE0', { metalness: 0.7, roughness: 0.25 }));
    const manche = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.1, 0.55, 2, 0.03), mat('#3F1E2B'));
    manche.position.set(0, 0.12, -0.7);
    couteau.add(lame, manche);
    couteau.rotation.y = 0.55;
    g.add(couteau);
    const aleat = rand(sc.seed);
    const nb = sc.decoupe && spec.type !== 'liquide' ? Math.min(14, nombrePour(spec)) : 0;
    const tranches = [];
    for (let i = 0; i < nb; i++) {
      const tr = creerMorceau(spec, aleat);
      tr.rotation.set((aleat() - 0.5) * 0.3, aleat() * TAU, (aleat() - 0.5) * 0.3);
      tr.userData.cible = new THREE.Vector3(0.5 + (i % 4) * 0.14 + aleat() * 0.05, 0.14, 0.3 - Math.floor(i / 4) * 0.17 + aleat() * 0.04);
      g.add(tr);
      tranches.push(tr);
    }
    const tas = sc.specs.length > 1 ? pluie(new THREE.Group(), sc.specs.slice(1), 8, new THREE.Vector3(-0.65, 0.14, -0.38), 0.18, sc.seed + 3) : [];
    for (const m of tas) {
      m.userData.ing += 1;
      g.add(m);
    }
    ancresIngredients(g, tas);
    // L'ingrédient coupé : son étiquette vise le tas de morceaux, ou l'ingrédient entier s'il n'est pas coupé.
    if (tranches.length) ancresIngredients(g, tranches.map((tr) => ({ userData: { ing: 0, cible: tr.userData.cible } })));
    else ancre(g, 'ing0', gauche + longueur / 2, 0.12 + hauteur * 2, 0.05);
    const gestes = ajouterGestes(g, { ...sc, actions: (sc.actions ?? []).filter((a) => a === 'saupoudrer') }, { rebord: 0.1, surface: 0.14, rayon: 0.6 });
    ancre(g, 'contenu', sc.decoupe ? 0.65 : gauche + longueur / 2, 0.2, 0.3);
    ancre(g, 'outil', 0.17, 0.75, 0.3);
    ancre(g, 'poste', -0.85, 0.2, 0.45);
    const periode = 0.62;
    const reste = 0.45;
    g.userData.anime = (t, reduit) => {
      const coups = !nb ? 0 : reduit ? Math.ceil(nb * 0.6) : Math.min(nb, Math.floor(Math.max(0, t - 0.5) / periode));
      const part = nb ? 1 - (coups / nb) * (1 - reste) : 1;
      pivot.scale.x = part;
      const bout = gauche + longueur * part;
      tranches.forEach((tr, i) => {
        tr.visible = i < coups;
        if (!tr.visible) return;
        const p = reduit ? 1 : easeOut((t - 0.5 - (i + 1) * periode) / 0.35 + 1);
        tr.position.lerpVectors(new THREE.Vector3(bout + 0.04, 0.16, 0.05), tr.userData.cible, Math.min(Math.max(p, 0), 1));
      });
      const s = reduit || !nb ? 0.5 : ((t - 0.5) % periode) / periode;
      couteau.position.x = nb ? bout + 0.02 : 0.45;
      couteau.position.z = 0.1;
      couteau.position.y = nb ? 0.32 + hauteur + (s < 0.35 ? 0 : Math.sin(((s - 0.35) / 0.65) * Math.PI) * 0.26) + (t < 0.5 ? 0.26 : 0) : 0.25;
      if (!nb) couteau.rotation.set(0, 0.9, Math.PI / 2);
      for (const m of tas) chute(m, reduit ? 9 : t);
      gestes(t, reduit);
    };
    return { groupe: g, camera: [0, 2.2, 2.7], cible: [0, 0.18, 0] };
  },

  saladier(sc) {
    const g = new THREE.Group();
    const bol = enCoupe(
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 11) * (Math.PI / 2);
        return [Math.sin(a) * 0.95 + 0.0001, (1 - Math.cos(a)) * 0.75];
      })
        .concat([[0.88, 0.75], ...Array.from({ length: 11 }, (_, i) => {
          const a = ((10 - i) / 10) * (Math.PI / 2);
          return [Math.sin(a) * 0.88 + 0.0001, (1 - Math.cos(a)) * 0.68 + 0.07];
        })]),
      mat('#FADBE0', { roughness: 0.4 }),
      mat('#FFF8F8', { side: THREE.DoubleSide }),
      48,
    );
    g.add(bol);
    const couleur = sc.specs[0]?.couleur ?? '#F2CF6B';
    const pate = volume(0.55, 0.8, 0.32, couleur);
    pate.position.y = 0.09;
    pate.scale.y = 0.001;
    g.add(pate);
    const morceaux = pluie(g, sc.specs.length > 1 ? sc.specs.slice(1) : sc.specs, 10, new THREE.Vector3(0, 0.44, 0), 0.55, sc.seed, 0.12);
    const gestes = ajouterGestes(g, { ...sc, actions: (sc.actions ?? []).filter((a) => a !== 'couvrir' && a !== 'dorer') }, { rebord: 0.75, surface: 0.42, rayon: 0.8, spatule: true, couleurLiquide: '#F6EEDD' });
    const fouet = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const brin = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 6, 24, Math.PI), mat('#D9DCE0', { metalness: 0.8, roughness: 0.2 }));
      brin.rotation.set(0, (i / 5) * Math.PI, Math.PI);
      brin.scale.y = 2.2;
      fouet.add(brin);
    }
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 10), mat('#3F1E2B'));
    tige.position.y = 0.3;
    fouet.add(tige);
    fouet.position.set(0.1, 0.72, 0.1);
    fouet.rotation.z = -0.35;
    g.add(fouet);
    ancre(g, 'contenu', 0.1, 0.45, 0.6);
    ancre(g, 'outil', 0.35, 1.1, 0.1);
    ancre(g, 'poste', -0.85, 0.5, 0.35);
    g.userData.anime = (t, reduit) => {
      pate.scale.y = Math.max(0.001, easeOut(t / 0.8));
      gestes(t, reduit);
      if (reduit) {
        for (const m of morceaux) chute(m, 9);
        return;
      }
      const a = t * 4.2;
      fouet.position.x = Math.cos(a) * 0.25;
      fouet.position.z = Math.sin(a) * 0.18;
      fouet.rotation.y = -a;
      for (const m of morceaux) {
        if (chute(m, t)) {
          // Une fois tombés, les morceaux tournent avec le fouet et s'enfoncent.
          const c = m.userData.cible;
          const r = Math.hypot(c.x, c.z);
          const ang = Math.atan2(c.z, c.x) + (t - m.userData.depart - 0.55) * 1.2;
          m.position.set(Math.cos(ang) * r, c.y - Math.min(0.08, (t - m.userData.depart) * 0.02), Math.sin(ang) * r);
        }
      }
    };
    return { groupe: g, camera: [0, 2.3, 3.1], cible: [0, 0.4, 0] };
  },

  repos(sc) {
    const out = POSTES.saladier(sc);
    const g = out.groupe;
    g.children.filter((c) => c.children?.length === 6).forEach((c) => (c.visible = false));
    const linge = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 12, 0, TAU, 0, 0.55), mat('#FFFFFF', { roughness: 0.9, side: THREE.DoubleSide }));
    linge.material.color.set('#F7F1EC');
    const posLinge = 0.75 - 1.05 * Math.cos(0.55);
    g.add(linge);
    const rayures = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.025, 6, 48), mat('#A52E55'));
    rayures.rotation.x = Math.PI / 2;
    rayures.position.y = 0.66;
    g.add(rayures);
    const anime = g.userData.anime;
    g.userData.anime = (t, reduit) => {
      anime(reduit ? 9 : Math.min(t, 0.9), true);
      const p = easeOut((t - 0.6) / 0.8);
      linge.visible = rayures.visible = reduit || t > 0.6;
      linge.position.y = posLinge + (1 - (reduit ? 1 : p)) * 0.8;
      // Le linge se soulève à peine, comme une pâte qui respire.
      if (!reduit) linge.scale.y = 1 + Math.sin(t * 1.4) * 0.04;
    };
    return { ...out, camera: [0, 2.6, 3.0] };
  },

  assiette(sc) {
    const g = new THREE.Group();
    const assiette = new THREE.Mesh(
      new THREE.LatheGeometry([[0, 0], [0.7, 0], [0.75, 0.04], [1.05, 0.12], [1.08, 0.1], [0.74, 0.02], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 64),
      mat('#FFFFFF', { roughness: 0.25 }),
    );
    assiette.castShadow = assiette.receiveShadow = true;
    g.add(assiette);
    const liseré = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.012, 6, 64), mat('#A52E55'));
    liseré.rotation.x = Math.PI / 2;
    liseré.position.y = 0.105;
    g.add(liseré);
    const morceaux = pluie(g, sc.specs, 16, new THREE.Vector3(0, 0.1, 0), 0.5, sc.seed, 0.17);
    const herbes = pluie(g, [{ type: 'herbe', coupe: 'brunoise', couleur: '#4E9A4A', nom: 'persil' }], 14, new THREE.Vector3(0, 0.28, 0), 0.55, sc.seed + 9, 0.05);
    herbes.forEach((h) => (h.userData.depart += 1.1));
    const gestes = ajouterGestes(g, { ...sc, actions: (sc.actions ?? []).filter((a) => a === 'verser' || a === 'saupoudrer') }, { rebord: 0.15, surface: 0.14, rayon: 0.8, couleurLiquide: '#A85A2E' });
    ancre(g, 'contenu', 0.1, 0.25, 0.4);
    ancre(g, 'garniture', -0.3, 0.35, 0.2);
    ancre(g, 'poste', 0.95, 0.15, 0.35);
    g.userData.anime = (t, reduit) => {
      for (const m of [...morceaux, ...herbes]) chute(m, reduit ? 9 : t);
      gestes(t, reduit);
    };
    return { groupe: g, camera: [0, 2.5, 2.7], cible: [0, 0.15, 0] };
  },

  verre(sc) {
    const g = new THREE.Group();
    const verre = new THREE.Mesh(
      new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.5, 1.35], [0.47, 1.35], [0.39, 0.06], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 48),
      new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }),
    );
    g.add(verre);
    const couleur = sc.specs.find((c) => c.type !== 'herbe' && c.type !== 'glace')?.couleur ?? '#E3B54A';
    const boisson = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.39, 1, 40), mat(couleur, { transparent: true, opacity: 0.85, roughness: 0.15 }));
    boisson.position.y = 0.07;
    g.add(boisson);
    const glacons = [];
    const aleat = rand(sc.seed);
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.2, 0.2, 2, 0.04), new THREE.MeshStandardMaterial({ color: '#EAF6FA', transparent: true, opacity: 0.7, roughness: 0.05 }));
      c.userData = { cible: new THREE.Vector3((aleat() - 0.5) * 0.35, 0.2 + i * 0.18, (aleat() - 0.5) * 0.35), depart: 0.2 + i * 0.18, phase: i, rot: c.rotation.clone() };
      c.rotation.set(aleat(), aleat(), aleat());
      g.add(c);
      glacons.push(c);
    }
    const menthe = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6), mat('#4E9A4A', { flatShading: true }));
      f.scale.set(1, 0.25, 0.6);
      f.position.set(Math.cos(i * 1.6) * 0.08, i * 0.03, Math.sin(i * 1.6) * 0.08);
      f.rotation.z = i;
      menthe.add(f);
    }
    menthe.position.set(0.15, 1.42, 0.1);
    g.add(menthe);
    ancre(g, 'contenu', 0.25, 0.6, 0.4);
    ancre(g, 'garniture', 0.15, 1.45, 0.1);
    ancre(g, 'poste', -0.45, 1.0, 0.2);
    g.userData.anime = (t, reduit) => {
      const p = reduit ? 1 : easeInOut((t - 0.9) / 1.4);
      boisson.scale.y = Math.max(0.001, p * 1.18);
      boisson.position.y = 0.07 + boisson.scale.y / 2;
      for (const c of glacons) {
        if (chute(c, reduit ? 9 : t) && !reduit) c.position.y = Math.max(c.userData.cible.y, Math.min(c.userData.cible.y + 0.3, 0.07 + boisson.scale.y - 0.12)) + Math.sin(t * 2 + c.userData.phase) * 0.01;
      }
      menthe.visible = reduit || t > 2.4;
      menthe.scale.setScalar(reduit ? 1 : easeOut((t - 2.4) / 0.4));
    };
    return { groupe: g, camera: [0, 1.9, 3.0], cible: [0, 0.75, 0] };
  },
};

// ---------------------------------------------------------------- atelier

export const creerScene = (canvas, { reduit: reduitInitial = false } = {}) => {
  // « reduit » : animations réduites demandées par le système, jusqu'à ce que la personne appuie sur lecture.
  let reduit = reduitInitial;
  let enBoucle = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight('#FFF4F0', '#C9A58A', 1.25));
  const soleil = new THREE.DirectionalLight('#FFF1E4', 2.1);
  soleil.position.set(-3, 6, 4);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  soleil.shadow.camera.left = soleil.shadow.camera.bottom = -3;
  soleil.shadow.camera.right = soleil.shadow.camera.top = 3;
  soleil.shadow.radius = 6;
  soleil.shadow.bias = -0.0008;
  scene.add(soleil);

  // Plan de travail en bois clair, comme l'établi.
  const plan = new THREE.Mesh(new RoundedBoxGeometry(30, 0.3, 20, 3, 0.08), new THREE.MeshStandardMaterial({ map: textureBois('#E7C9A0', '#C99B68', 6), roughness: 0.8 }));
  // Crédence carrelée derrière le plan de travail, pour situer la scène dans une cuisine.
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ map: textureCarrelage(), roughness: 0.4 }));
  mur.position.set(0, 4, -2.3);
  mur.receiveShadow = true;
  scene.add(mur);
  plan.position.set(0, -0.15, 7.8);
  plan.receiveShadow = true;
  scene.add(plan);

  let actuel = null;
  let sortant = null;
  let debut = 0;
  let transition = 0;
  const camDe = new THREE.Vector3(0, 2.4, 3.4);
  const camVers = camDe.clone();
  const cibleDe = new THREE.Vector3(0, 0.4, 0);
  const cibleVers = cibleDe.clone();
  const cible = cibleDe.clone();
  camera.position.copy(camDe);
  const t0 = performance.now();
  const horloge = { getElapsedTime: () => (performance.now() - t0) / 1000 };
  let gele = null;
  let decalage = 0;
  const maintenant = () => gele ?? horloge.getElapsedTime() - decalage;
  const abonnes = new Set();
  let largeur = 1;
  let hauteur = 1;
  let vivant = true;
  // Animation fermée par la personne : plus aucune image n'est calculée.
  let suspendu = false;
  let visible = true;
  const dureeTransition = () => (reduit ? 0 : 0.4);

  let posBase = [0, 2.4, 3.4];
  const placerCamera = () => {
    camVers.set(...posBase).multiplyScalar(recul());
    camVers.y = posBase[1] * (0.9 + recul() * 0.1);
    // En portrait, la caméra monte et plonge davantage : l'ustensile remplit l'écran au lieu du bois vide.
    if (largeur / hauteur < 1) {
      camVers.y *= 1.35;
      camVers.z *= 0.82;
    }
  };
  const recul = () => (largeur / hauteur < 1 ? 1.45 : largeur / hauteur < 1.3 ? 1.18 : 1);

  // Un geste remplacé libère sa géométrie et ses matériaux propres : sur téléphone, sans cela,
  // la mémoire grossit à chaque geste jusqu'à ce que le navigateur recharge la page.
  const liberer = (g) => {
    if (!g) return;
    scene.remove(g);
    g.traverse((o) => {
      o.geometry?.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) if (!m.userData?.partage) m.dispose();
    });
  };

  const montrer = (sc) => {
    const fabrique = POSTES[sc.poste] ?? POSTES.saladier;
    const { groupe, camera: pos, cible: c = [0, 0.4, 0] } = fabrique(sc);
    // L'ancien ustensile disparaît tout de suite : jamais deux postes à moitié à l'écran.
    const memePoste = actuel?.userData.poste === sc.poste;
    liberer(sortant);
    liberer(actuel);
    sortant = null;
    actuel = groupe;
    groupe.userData.poste = sc.poste;
    scene.add(groupe);
    camDe.copy(camera.position);
    cibleDe.copy(cible);
    posBase = pos;
    placerCamera();
    cibleVers.set(...c);
    // En pause, le nouveau poste s'affiche directement dans son état final.
    transition = gele === null && !memePoste ? dureeTransition() : 0;
    debut = maintenant() - (gele === null ? 0 : 9);
    rendu();
  };

  const tmp = new THREE.Vector3();
  const ancreEcran = (nom) => {
    // Une étiquette d'ingrédient sans ancre à elle (ingrédient absent de la scène) vise le contenu.
    const o = actuel?.getObjectByName(`ancre:${nom}`) ?? (nom.startsWith('ing') ? actuel?.getObjectByName('ancre:contenu') : null);
    if (!o) return null;
    o.getWorldPosition(tmp).project(camera);
    return { x: ((tmp.x + 1) / 2) * largeur, y: ((1 - tmp.y) / 2) * hauteur, visible: tmp.z < 1 };
  };

  const rendu = () => {
    const t = maintenant() - debut;
    const p = transition ? easeInOut(t / transition) : 1;
    camera.position.lerpVectors(camDe, camVers, p);
    cible.lerpVectors(cibleDe, cibleVers, p);
    camera.lookAt(cible);
    if (actuel) {
      // Le nouveau poste apparaît sur place, avec un léger grossissement, pendant que la caméra se recadre.
      actuel.scale.setScalar(0.92 + 0.08 * p);
      actuel.userData.anime?.(Math.max(0, t - transition * 0.5), reduit);
    }
    renderer.render(scene, camera);
    for (const f of abonnes) f(ancreEcran, largeur, hauteur);
  };

  const boucle = () => {
    enBoucle = vivant;
    if (!vivant) return;
    if (visible && !suspendu && !document.hidden) rendu();
    requestAnimationFrame(boucle);
  };

  const redimensionner = () => {
    const r = canvas.getBoundingClientRect();
    largeur = Math.max(1, r.width);
    hauteur = Math.max(1, r.height);
    renderer.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    camera.updateProjectionMatrix();
    placerCamera();
    if (!transition || maintenant() - debut > transition) camDe.copy(camVers);
    rendu();
  };

  const ro = new ResizeObserver(redimensionner);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  if (reduit) {
    // Sans animation : on dessine seulement quand quelque chose change.
    const dessin = () => vivant && rendu();
    window.addEventListener('resize', dessin);
  } else {
    enBoucle = true;
    requestAnimationFrame(boucle);
  }

  return {
    montrer,
    surImage: (f) => abonnes.add(f),
    horloge: () => maintenant() - debut - transition,
    suspendre: (oui) => {
      suspendu = oui;
    },
    pause: (oui) => {
      if (oui && gele === null) gele = maintenant();
      else if (!oui && gele !== null) {
        decalage = horloge.getElapsedTime() - gele;
        gele = null;
      }
      if (!oui && reduit) {
        // La personne a choisi de lancer l'animation malgré le réglage du système.
        reduit = false;
        if (!enBoucle) {
          enBoucle = true;
          requestAnimationFrame(boucle);
        }
      }
      rendu();
    },
    rendu,
    redimensionner,
    detruire: () => {
      vivant = false;
      ro.disconnect();
      io.disconnect();
      renderer.dispose();
    },
  };
};
