// Gestes visibles dans la scène : verser, remuer, couvrir, saupoudrer, dorer.
// Chaque geste ajoute ses objets à l'ustensile et renvoie une fonction d'animation (t en secondes).
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (v) => Math.min(Math.max(v, 0), 1);
const ease = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });

// Verser : un pichet arrive au-dessus de l'ustensile, se penche, un filet coule, puis il repart.
const verser = (g, { rebord, surface, couleur }) => {
  const pichet = new THREE.Group();
  const profil = [[0, 0], [0.16, 0], [0.19, 0.08], [0.17, 0.34], [0.2, 0.42], [0.18, 0.44], [0.15, 0.36], [0.16, 0.08], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y));
  const corps = new THREE.Mesh(new THREE.LatheGeometry(profil, 28), mat('#F7F1EA', { roughness: 0.25, side: THREE.DoubleSide }));
  corps.castShadow = true;
  const contenu = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 24), mat(couleur, { roughness: 0.2 }));
  contenu.position.y = 0.14;
  const anse = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI), mat('#F7F1EA', { roughness: 0.25 }));
  anse.position.set(0.2, 0.24, 0);
  anse.rotation.z = -Math.PI / 2;
  const bec = new THREE.Group();
  bec.add(corps, contenu, anse);
  bec.position.set(0.18, -0.42, 0); // le bec est à l'origine du pivot
  pichet.add(bec);
  pichet.position.set(0.32, rebord + 0.28, 0.25);
  g.add(pichet);
  const filet = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 10), mat(couleur, { roughness: 0.15, transparent: true, opacity: 0.9 }));
  g.add(filet);
  return (t, reduit) => {
    const entree = reduit ? 1 : ease(t / 0.5);
    const penche = reduit ? 0.9 : ease((t - 0.45) / 0.5) - ease((t - 2.6) / 0.6);
    pichet.position.x = 0.32 + (1 - entree) * 1.2;
    pichet.position.y = rebord + 0.28 + (1 - entree) * 0.4 + Math.max(0, (t - 3.1) * 0.8) * (reduit ? 0 : 1);
    pichet.rotation.z = penche * 1.2;
    contenu.scale.y = Math.max(0.05, 1 - clamp((t - 0.9) / 1.8) * 0.9);
    const coule = !reduit && penche > 0.75;
    filet.visible = coule;
    if (coule) {
      const haut = pichet.position.y - 0.02;
      const bas = surface;
      filet.scale.y = Math.max(0.01, haut - bas);
      filet.position.set(pichet.position.x - 0.02, (haut + bas) / 2, 0.25);
      filet.scale.x = filet.scale.z = 0.85 + Math.sin(t * 30) * 0.15;
    }
  };
};

// Remuer : une cuillère en bois qui tourne dans l'ustensile.
const remuer = (g, { surface, rayon }) => {
  const cuillere = new THREE.Group();
  const bois = mat('#C8935A', { roughness: 0.7 });
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.15, 10), bois);
  manche.position.y = 0.58;
  const creux = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), bois);
  creux.scale.set(1, 0.35, 1.5);
  cuillere.add(manche, creux);
  cuillere.castShadow = true;
  cuillere.rotation.z = -0.35;
  g.add(cuillere);
  return (t, reduit) => {
    const a = reduit ? 0.6 : t * 2.4;
    cuillere.position.set(Math.cos(a) * rayon * 0.45, surface - 0.02, Math.sin(a) * rayon * 0.35 + 0.05);
    cuillere.rotation.y = -a;
  };
};

// Couvrir : le couvercle (coupé, lui aussi) descend sur l'ustensile et tressaute si ça bout fort.
const couvrir = (g, { rebord, rayon, couleur, feu, enCoupe }) => {
  const profil = [[0, 0.2], [rayon * 0.5, 0.17], [rayon * 0.9, 0.06], [rayon + 0.03, 0], [rayon + 0.03, -0.03], [rayon * 0.9, 0.03], [rayon * 0.5, 0.14], [0, 0.17]];
  const couvercle = enCoupe(profil, mat(couleur, { roughness: 0.35, side: THREE.DoubleSide }), mat('#F4E6DA', { side: THREE.DoubleSide }));
  const bouton = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat('#3F1E2B', { roughness: 0.3 }));
  bouton.position.set(0, 0.24, -0.05);
  couvercle.add(bouton);
  g.add(couvercle);
  return (t, reduit) => {
    const p = reduit ? 1 : ease((t - 0.5) / 0.8);
    couvercle.position.y = rebord + 0.02 + (1 - p) * 0.9;
    couvercle.visible = reduit || t > 0.4;
    couvercle.position.x = (1 - p) * 0.5;
    if (!reduit && p >= 1 && feu >= 3) couvercle.position.y += Math.max(0, Math.sin(t * 22)) * 0.012 * (feu - 2);
  };
};

// Saupoudrer : une pincée tombe en pluie fine depuis les doigts.
const saupoudrer = (g, { surface, couleur }) => {
  const grains = [];
  const m = mat(couleur, { roughness: 0.8 });
  for (let i = 0; i < 40; i++) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.012, 0), m);
    p.userData = { phase: (i * 0.137) % 1, x: (Math.sin(i * 12.9) * 0.5) * 0.25, z: (Math.cos(i * 7.3) * 0.5) * 0.25 };
    g.add(p);
    grains.push(p);
  }
  const haut = surface + 0.9;
  return (t, reduit) => {
    for (const p of grains) {
      const q = reduit ? p.userData.phase : (t * 0.9 + p.userData.phase) % 1;
      p.visible = reduit ? q > 0.6 : t > 0.4 && t < 3.6;
      p.position.set(p.userData.x * (0.4 + q), haut - q * (haut - surface), p.userData.z * (0.4 + q) + 0.1);
    }
  };
};

// Dorer : les morceaux brunissent pendant que le geste dure.
const dorer = (morceaux, feu) => {
  const brun = new THREE.Color('#7A4A22');
  const suivis = [];
  for (const m of morceaux) {
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      suivis.push({ mat: o.material, base: o.material.color.clone() });
    });
  }
  return (t, reduit) => {
    const p = reduit ? 0.45 : clamp((t - 1) / (10 - feu)) * 0.6;
    for (const s of suivis) s.mat.color.copy(s.base).lerp(brun, p);
  };
};

// Couleur de la pincée : celle de l'épice, sinon blanc (sel, sucre, farine).
const couleurPincee = (sc) => {
  const poudre = sc.specs?.find((x) => x.type === 'poudre' || x.type === 'herbe');
  if (!poudre) return '#FBF8F1';
  return poudre.type === 'herbe' ? '#4E9A4A' : /paprika|piment/.test(poudre.nom.toLowerCase()) ? '#C0392B' : /curry|curcuma|safran/.test(poudre.nom.toLowerCase()) ? '#E0A526' : /cannelle|cumin|cacao/.test(poudre.nom.toLowerCase()) ? '#8A5A33' : '#FBF8F1';
};

export const ajouterGestes = (g, sc, contexte) => {
  const anims = [];
  const actions = sc.actions ?? [];
  if (actions.includes('verser')) anims.push(verser(g, { ...contexte, couleur: sc.liquide ?? contexte.couleurLiquide ?? '#BFD9DE' }));
  if (actions.includes('remuer') && contexte.spatule !== true) anims.push(remuer(g, contexte));
  if (actions.includes('couvrir') && contexte.enCoupe) anims.push(couvrir(g, { ...contexte, feu: sc.feu ?? 0 }));
  if (actions.includes('saupoudrer')) anims.push(saupoudrer(g, { ...contexte, couleur: couleurPincee(sc) }));
  if (actions.includes('dorer') && contexte.morceaux?.length) anims.push(dorer(contexte.morceaux, sc.feu || 3));
  return (t, reduit) => {
    for (const a of anims) a(t, reduit);
  };
};

// Textures peintes à la main : veinage du bois et carrelage crème derrière le plan de travail.
const cacheTextures = new Map();
export const textureBois = (base = '#E7C9A0', veine = '#D2A878', echelle = 1) => {
  const cle = `${base}${veine}${echelle}`;
  if (!cacheTextures.has(cle)) cacheTextures.set(cle, peindreBois(base, veine, echelle));
  return cacheTextures.get(cle);
};

const peindreBois = (base, veine, echelle) => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 512, 512);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const y = r() * 512;
    x.strokeStyle = veine;
    x.globalAlpha = 0.15 + r() * 0.3;
    x.lineWidth = 0.6 + r() * 2.2;
    x.beginPath();
    x.moveTo(0, y);
    for (let k = 0; k <= 8; k++) x.lineTo(k * 64, y + Math.sin(k * 0.8 + i) * (2 + r() * 6));
    x.stroke();
  }
  // Quelques nœuds dans le bois.
  for (let i = 0; i < 3; i++) {
    x.globalAlpha = 0.25;
    x.strokeStyle = veine;
    const cx = r() * 512;
    const cy = r() * 512;
    for (let k = 1; k < 5; k++) {
      x.beginPath();
      x.ellipse(cx, cy, k * 9, k * 3.5, 0, 0, TAU);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(echelle, echelle);
  t.anisotropy = 4;
  return t;
};

export const textureCarrelage = () => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#E8D8D2';
  x.fillRect(0, 0, 512, 256);
  // Carreaux métro crème, posés en quinconce.
  const w = 128;
  const h = 64;
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col < 5; col++) {
      const ox = col * w + (row % 2 ? w / 2 : 0);
      const grad = x.createLinearGradient(0, row * h, 0, row * h + h);
      grad.addColorStop(0, '#FFFBF6');
      grad.addColorStop(1, '#F6ECE6');
      x.fillStyle = grad;
      x.fillRect(ox + 3, row * h + 3, w - 6, h - 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 4);
  return t;
};
