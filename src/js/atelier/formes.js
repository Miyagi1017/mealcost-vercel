// Formes des ingrédients : chaque légume ou morceau a sa vraie silhouette, entier et coupé.
// Échelle : 1 unité ≈ 15 cm (la cocotte de la scène fait 24 cm de diamètre).
// Tailles de coupe d'après les taillages classiques : rondelle 3 à 10 mm, brunoise 2 à 3 mm,
// macédoine 4 à 5 mm, mirepoix 1 à 1,5 cm, julienne 1 à 3 mm sur 4 à 6 cm, paysanne 1 à 2 mm.
// Les très petites coupes sont légèrement grossies pour rester visibles à l'écran.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CM = 1 / 15;
const VISIBLE = 0.032; // plus petite épaisseur affichée
const cm = (v) => Math.max(VISIBLE, v * CM);

const plain = (t) =>
  String(t ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe');

const cache = new Map();
const mat = (color, extra = {}) => {
  const key = `${color}|${JSON.stringify(extra)}`;
  if (!cache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
    // Matériau partagé entre les gestes : on ne le libère jamais.
    m.userData.partage = true;
    cache.set(key, m);
  }
  return cache.get(key);
};
const mesh = (geo, m) => {
  const x = new THREE.Mesh(geo, m);
  x.castShadow = true;
  x.receiveShadow = true;
  return x;
};
const groupe = (...enfants) => {
  const g = new THREE.Group();
  g.add(...enfants);
  return g;
};

// ---------------------------------------------------------------- reconnaître l'ingrédient

const TYPES = [
  // Cas particuliers d'abord : un nom qui ressemble à une famille mais n'en a pas la forme.
  ['liquide', /encre de seiche|pate d.arachide|beurre de cacahuete|melasse/],
  ['poudre', /lait en poudre|cafe moulu|coriandre (en grains|moulue)|vermicelles de chocolat|piment en flocons|noix de coco rapee|gelatine/],
  ['pain', /pate feuilletee|feuilles de brick|feuilles a gyoza|galettes? de riz|tortillas?|pain d.epices/],
  ['nouilles', /nouilles de riz|vermicelles de riz/],
  ['fruit', /cerises au sirop|raisins secs/],
  ['grain', /semoule|noisettes/],
  ['haricotvert', /haricots? verts?/],
  ['moule', /\bmoules?\b/],
  ['calamar', /calamar|encornet|seiche(?! encre)/],
  ['lardon', /saucisse/],
  ['herbe', /ciboulette/],
  ['oignon', /citronnelle/],
  ['herbe', /bouquet garni|pak choi|bok choy|\bchou\b|chou (blanc|vert|kale)|kale|kimchi|choucroute|nori|algue|wakame|kombu|herbes|hibiscus/],
  ['fromage', /tofu|mascarpone|ricotta|kajmak/],
  ['liquide', /miso|tahini|moutarde|mayonnaise|harissa|ketchup|chutney|confiture|\bmiel\b|ghee|grenadine|triple sec|angostura|extrait|tamarin|doubanjiang|pate de|pate miso|jameed|ginger ale|whiskey|\bvin\b|bouillon|\beau\b|\blait\b|creme(?! glacee)|sauce|huile|\bjus\b|sirop|rhum|whisky|vodka|\bgin\b|tequila|cognac|pisco|liqueur|biere|vinaigre|dashi|fumet|mirin|sake|concentre|cafe|\bthe\b|nuoc|yaourt|lait de coco|ginger beer|soda|tonic|cachaca|vermouth|campari|aperol|prosecco|champagne/],
  ['poudre', /safran|achiote|berbere|anis|allspice|girofle|genievre|cassonade|vanille|origan|marjolaine|polenta|farofa|bonite|farine|sucre|\bsel\b|poivre\b|poivre noir|cannelle|cumin|paprika|curry|curcuma|epice|muscade|levure|cacao|fecule|maizena|chapelure|en poudre|ras el|garam|zaatar|sumac|cardamome|gingembre moulu|origan seche|bicarbonate/],
  ['carotte', /carott/],
  ['oignon', /oignon|echalote|poireau|cebette|\bciboules?\b/],
  ['ail', /\bail\b|gousse/],
  ['tomate', /tomat/],
  ['champignon', /champignon|cepe|morille|shiitake|girolle/],
  ['poivron', /poivron|piment/],
  ['courgette', /courgette|concombre/],
  ['aubergine', /aubergine/],
  ['pdt', /pomme de terre|pommes de terre|patate|manioc|igname|taro/],
  ['racine', /navet|radis|betterave|panais|celeri-rave|courge|potiron|potimarron/],
  ['courgette', /celeri|gombo/],
  ['lardon', /lardon|lard fume|bacon|pancetta|chorizo|jambon|andouille/],
  ['hache', /hache|kefta|merguez|saucisse/],
  ['viande', /boeuf|veau|agneau|porc|viande|joue|paleron|jarret|gibier|canard|mouton|chevre(?! frais)/],
  ['poulet', /lapin|poulet|dinde|volaille|cuisse|blanc de/],
  ['crevette', /crevette|gambas|langoustine/],
  ['poisson', /poisson|lieu|anchois|\bmoules?\b|cabillaud|saumon|thon|morue|bacalhau|lotte|bar\b|dorade|sardine|maquereau|calamar|seiche|poulpe/],
  ['oeuf', /oeuf/],
  ['citron', /citron|lime|orange|pamplemousse|yuzu/],
  ['herbe', /persil|coriandre|basilic|menthe|aneth|ciboulette|thym|romarin|laurier|estragon|sauge|feuille|epinard|blette|cresson|roquette|salade|laitue/],
  ['riz', /\briz\b/],
  ['pates', /pates|spaghetti|tagliatelle|penne|rigatoni|macaroni|linguine|fettuccine|lasagne/],
  ['nouilles', /nouille|ramen|udon|soba|vermicelle/],
  ['grain', /orge|sagou|olive|tapioca|frik|graines|pistache|chataigne|pois chiche|lentille|haricot|feve|pois\b|petits pois|mais|quinoa|boulgour|semoule|couscous|arachide|cacahuete|pignon|amande|noix|noisette|cajou|sesame/],
  ['fromage', /fromage|parmesan|emmental|comte|feta|mozzarella|cheddar|gruyere|kefalotyri|pecorino|halloumi/],
  ['beurre', /beurre/],
  ['pain', /biscuit|pate filo|arepa|pain|baguette|pita|tortilla|injera|naan|galette|brioche/],
  ['gingembre', /pousses de soja|gingembre|curcuma frais|galanga/],
  ['fruit', /plantain|chocolat|pruneau|mangue|ananas|pomme(?! de terre)|poire|banane|peche|abricot|fraise|framboise|myrtille|cerise|raisin|datte|figue|kiwi|papaye|pasteque|melon|avocat|grenade|fruit/],
  ['glace', /glacon|glace pilee/],
];

export const typeDe = (nom) => TYPES.find(([, m]) => m.test(plain(nom)))?.[0] ?? 'autre';

// La coupe dite dans un geste, sinon celle qu'on attend de ce type d'ingrédient.
// La forme dite (« en dés », « en rondelles ») passe avant le verbe (« émincez »).
const COUPES = [
  ['demilune', /demi-rondelle|demi-lune/],
  ['rondelles', /rondelle/],
  ['des', /en (petits )?des\b|des de \d|en cubes?|cubes de|macedoine|mirepoix|en morceaux|morceaux de|troncons?/],
  ['julienne', /julienne|allumette|batonnets?|frites?/],
  ['lanieres', /laniere|en bandes/],
  ['quartiers', /quartier|en quatre|en 4\b|en deux|moitie|en 2\b|en huit|en 8\b/],
  ['tranches', /tranche/],
  ['rape', /\brap(e|ez|er|es)\b/],
  ['brunoise', /brunoise|hache(z|r)? fin|finement hache|cisele|ciselez|hachez|hacher|mixe|concass/],
  ['demilune', /lamelle|emincez|emincer|emince/],
  ['emiette', /emiett|effiloch/],
];

const COUPE_PAR_DEFAUT = {
  carotte: 'rondelles',
  oignon: 'demilune',
  ail: 'brunoise',
  tomate: 'des',
  champignon: 'quartiers',
  poivron: 'lanieres',
  courgette: 'rondelles',
  aubergine: 'des',
  pdt: 'des',
  haricotvert: 'entier',
  moule: 'entier',
  calamar: 'rondelles',
  racine: 'des',
  poudre: 'des',
  liquide: 'des',
  lardon: 'lardons',
  hache: 'emiette',
  viande: 'des',
  poulet: 'des',
  crevette: 'entier',
  poisson: 'des',
  oeuf: 'entier',
  citron: 'quartiers',
  herbe: 'feuilles',
  riz: 'grains',
  pates: 'entier',
  nouilles: 'entier',
  grain: 'grains',
  fromage: 'rape',
  beurre: 'des',
  pain: 'tranches',
  gingembre: 'julienne',
  fruit: 'des',
  glace: 'entier',
  autre: 'des',
};

// « Coupez le feu » n'est pas une découpe.
export const sansFeuCoupe = (t) => t.replace(/coupe(z|r)? (le|les) feux?/g, 'eteignez le feu');
export const coupeDansTexte = (texte) => COUPES.find(([, m]) => m.test(sansFeuCoupe(plain(texte))))?.[0] ?? null;
export const coupeParDefaut = (type) => COUPE_PAR_DEFAUT[type] ?? 'des';

// ---------------------------------------------------------------- palettes

const PEAU = {
  carotte: ['#E8762C', '#F39A4E'],
  oignon: ['#C98B4B', '#F4ECD6'],
  oignonRouge: ['#7B2D4A', '#F2DCE6'],
  ail: ['#EFE5D2', '#FBF6EC'],
  tomate: ['#D2392E', '#E8705F'],
  champignon: ['#CDAE88', '#F1E6D4'],
  courgette: ['#3F6B2E', '#E8EDC4'],
  concombre: ['#356A33', '#DDEBC2'],
  aubergine: ['#3E2142', '#EFE6CC'],
  pdt: ['#C9A06A', '#F4E3A6'],
  viande: ['#8E3A2C', '#A94A38'],
  poulet: ['#E7B98E', '#F3D3B2'],
  poisson: ['#F2C2AE', '#FBE8DE'],
  citron: ['#F2D23A', '#FBF0A2'],
  lime: ['#7DAE3A', '#D6EBA0'],
  gingembre: ['#C9A46B', '#F2DC93'],
};

const RACINES = [
  [/betterave/, ['#5E1A33', '#A3245C']],
  [/radis/, ['#D2405A', '#FBF5F2']],
  [/courge|potiron|potimarron/, ['#E3B778', '#F29A3B']],
  [/navet/, ['#C9B3DA', '#FBF8F1']],
  [/panais/, ['#E2D0A2', '#F5EDD3']],
  [/celeri/, ['#CDBE97', '#F3EEDC']],
];

const peauDe = (type, nom) => {
  const n = plain(nom);
  if (type === 'racine') return RACINES.find(([m]) => m.test(n))?.[1] ?? PEAU.pdt;
  if (type === 'courgette' && /celeri/.test(n)) return ['#8DB85A', '#DDEBB8'];
  if (type === 'gingembre' && /soja/.test(n)) return ['#F4F1E2', '#FBF8EE'];
  if (type === 'oignon' && /rouge/.test(n)) return PEAU.oignonRouge;
  if (type === 'oignon' && /poireau|cebette|ciboule|citronnelle/.test(n)) return ['#5E9A45', '#EEF3D9'];
  if (type === 'courgette' && /concombre/.test(n)) return PEAU.concombre;
  if (type === 'citron' && /vert|lime/.test(n)) return PEAU.lime;
  if (type === 'citron' && /orange|pamplemousse/.test(n)) return ['#F08A24', '#F8B35C'];
  if (type === 'poivron') return /vert/.test(n) ? ['#3E8C34', '#5DA84F'] : /jaune/.test(n) ? ['#F2C230', '#F6D768'] : ['#C9302A', '#DD5146'];
  if (type === 'tomate' && /cerise/.test(n)) return PEAU.tomate;
  return PEAU[type];
};

// ---------------------------------------------------------------- pièces coupées

const disque = (r, h, peau, chair, anneau = 0.16) => {
  // Rondelle : chair claire au centre, liseré de peau sur le tour.
  const ext = mesh(new THREE.CylinderGeometry(r, r, h, 24), mat(peau));
  const int = mesh(new THREE.CylinderGeometry(r * (1 - anneau), r * (1 - anneau), h * 1.04, 24), mat(chair, { roughness: 0.5 }));
  return groupe(ext, int);
};

const demiAnneaux = (r, couleur, couches = 3) => {
  // Lamelle d'oignon : une demi-lune faite de couches concentriques.
  const g = new THREE.Group();
  for (let i = 0; i < couches; i++) {
    const t = mesh(new THREE.TorusGeometry(r * (1 - i * 0.22), cm(0.18), 6, 18, Math.PI), mat(couleur, { roughness: 0.45, transparent: true, opacity: 0.92 }));
    t.scale.z = 1.6;
    g.add(t);
  }
  return g;
};

const quartier = (r, peau, chair, ry = 1) => {
  // Quart de sphère, la peau dehors, la chair sur les faces coupées.
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r, 16, 12, 0, Math.PI / 2), mat(peau, { side: THREE.DoubleSide })));
  for (const a of [0, Math.PI / 2]) {
    const f = mesh(new THREE.CircleGeometry(r, 16, 0, Math.PI), mat(chair, { side: THREE.DoubleSide }));
    f.rotation.y = a;
    f.rotation.z = Math.PI / 2;
    g.add(f);
  }
  g.scale.y = ry;
  return g;
};

const cube = (a, b, c, couleur, rayon = 0.2) => mesh(new RoundedBoxGeometry(a, b, c, 2, Math.min(a, b, c) * rayon), mat(couleur));

const baton = (long, ep, couleur) => mesh(new RoundedBoxGeometry(ep, ep, long, 1, ep * 0.25), mat(couleur));

const miette = (taille, couleur, aleat) => {
  const m = mesh(new THREE.IcosahedronGeometry(taille, 0), mat(couleur, { flatShading: true }));
  m.scale.set(0.8 + aleat() * 0.5, 0.6 + aleat() * 0.4, 0.8 + aleat() * 0.5);
  return m;
};

const feuille = (long, couleur) => {
  const f = mesh(new THREE.SphereGeometry(long / 2, 10, 6), mat(couleur, { side: THREE.DoubleSide, roughness: 0.5 }));
  f.scale.set(0.55, 0.08, 1);
  return f;
};

// Chaque morceau est posé à plat dans un groupe : on peut ensuite le tourner au hasard sans le mettre debout.
export const creerMorceau = (spec, aleat) => {
  const brut = morceauBrut(spec, aleat);
  const w = new THREE.Group();
  w.add(brut);
  return w;
};

const aPlat = (o) => {
  o.rotation.x = -Math.PI / 2;
  return o;
};

const morceauBrut = (spec, aleat) => {
  const { type, coupe, nom, couleur } = spec;
  if (type === 'poudre') {
    // Une pincée : de fins grains clairs ou colorés.
    const n = plain(nom);
    const c = /noix de coco/.test(n) ? '#FFFFFF' : /chocolat|cafe/.test(n) ? '#3B2420' : /paprika|piment|sumac/.test(n) ? '#C0392B' : /curry|curcuma/.test(n) ? '#E0A526' : /cannelle|cumin|cacao|muscade/.test(n) ? '#8A5A33' : /poivre/.test(n) ? '#3B3330' : '#FBF8F1';
    return miette(cm(0.25), c, aleat);
  }
  const [peau = couleur, chair = couleur] = peauDe(type, nom) ?? [couleur, couleur];
  const r = aleat;

  switch (type) {
    case 'moule': {
      // Moule : coquille bleu nuit allongée, entrouverte sur la chair orangée.
      const valve = mesh(new THREE.SphereGeometry(cm(1.4), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#1F2540', { roughness: 0.3, side: THREE.DoubleSide }));
      valve.scale.set(0.6, 0.35, 1.3);
      const chair = mesh(new THREE.SphereGeometry(cm(1), 10, 8), mat('#E9A15C'));
      chair.scale.set(0.5, 0.3, 1.1);
      return groupe(valve, chair);
    }
    case 'calamar':
      // Anneau de calamar.
      return aPlat(mesh(new THREE.TorusGeometry(cm(1.3), cm(0.35), 8, 20), mat('#F6EFE4', { roughness: 0.4 })));
    case 'haricotvert':
      // Haricot vert : un fin bâtonnet arrondi, entier ou en tronçons.
      return mesh(new THREE.CapsuleGeometry(cm(0.35), coupe === 'des' || coupe === 'quartiers' ? cm(2) : cm(7), 3, 8), mat('#5E9F3E')).rotateZ(Math.PI / 2);
    case 'carotte':
      if (coupe === 'julienne') return baton(cm(5), cm(0.3), peau);
      if (coupe === 'brunoise' || coupe === 'des') return cube(cm(coupe === 'des' ? 1 : 0.3), cm(coupe === 'des' ? 1 : 0.3), cm(coupe === 'des' ? 1 : 0.3), peau);
      if (coupe === 'rape') return baton(cm(3), cm(0.15), peau);
      return disque(cm(1.3 + r() * 0.4), cm(0.5), peau, chair, 0.25);
    case 'oignon':
    case 'ail':
      if (type === 'ail' && coupe === 'entier') {
        const g = mesh(new THREE.SphereGeometry(cm(1), 12, 10), mat(PEAU.ail[0]));
        g.scale.set(0.7, 0.6, 1.2);
        return g;
      }
      if (coupe === 'demilune' || coupe === 'rondelles' || coupe === 'tranches') return aPlat(demiAnneaux(cm(type === 'ail' ? 1 : 2.8), chair, type === 'ail' ? 1 : 3));
      if (coupe === 'quartiers') return quartier(cm(3.2), peau, chair, 0.85);
      return cube(cm(0.5), cm(0.3), cm(0.5), chair, 0.3);
    case 'tomate':
      if (coupe === 'quartiers' || coupe === 'entier') return quartier(cm(3), peau, chair, 0.85);
      if (coupe === 'rondelles' || coupe === 'tranches') return disque(cm(3), cm(0.6), peau, chair, 0.12);
      return cube(cm(1), cm(0.8), cm(1), aleat() > 0.4 ? peau : chair, 0.25);
    case 'champignon': {
      if (coupe === 'des' || coupe === 'brunoise') return cube(cm(1), cm(0.8), cm(1), chair, 0.3);
      // Quartier ou lamelle : un morceau de chapeau et de pied.
      const g = new THREE.Group();
      const chapeau = mesh(new THREE.SphereGeometry(cm(2), 14, 10, 0, coupe === 'quartiers' ? Math.PI / 2 : Math.PI * 2, 0, Math.PI / 2), mat(peau, { side: THREE.DoubleSide }));
      const pied = mesh(new THREE.CylinderGeometry(cm(0.6), cm(0.7), cm(1.8), 10), mat(chair));
      pied.position.y = -cm(0.8);
      g.add(chapeau, pied);
      if (coupe === 'demilune' || coupe === 'tranches') g.scale.z = 0.25;
      return g;
    }
    case 'poivron': {
      // Lanière : un arc de paroi épaisse.
      const t = mesh(new THREE.TorusGeometry(cm(3), cm(0.35), 6, 12, Math.PI / 3), mat(peau, { roughness: 0.35 }));
      t.scale.z = 2.2;
      if (coupe === 'des' || coupe === 'brunoise') return cube(cm(1), cm(0.4), cm(1), peau, 0.2);
      return aPlat(t);
    }
    case 'courgette':
    case 'aubergine':
      if (coupe === 'des' || coupe === 'brunoise') {
        const g = cube(cm(1.5), cm(1.5), cm(1.5), chair, 0.15);
        const peauFace = cube(cm(1.5), cm(0.2), cm(1.5), peau, 0.1);
        peauFace.position.y = cm(0.7);
        return groupe(g, peauFace);
      }
      if (coupe === 'julienne') return baton(cm(5), cm(0.4), chair);
      return disque(cm(type === 'aubergine' ? 3.2 : 1.8), cm(0.8), peau, chair, 0.08);
    case 'pdt':
    case 'racine':
      if (coupe === 'julienne') return baton(cm(6), cm(1), chair);
      if (coupe === 'rondelles' || coupe === 'tranches') return disque(cm(2.4), cm(0.4), peau, chair, 0.05);
      if (coupe === 'entier' || coupe === 'quartiers') {
        const p = mesh(new THREE.SphereGeometry(cm(2.5), 14, 10), mat(peau));
        p.scale.set(1.25, 0.85, 0.95);
        return p;
      }
      return cube(cm(1.5), cm(1.5), cm(1.5), chair, 0.18);
    case 'lardon': {
      // Lardon : bâtonnet rosé avec sa bande de gras.
      const maigre = cube(cm(2.5), cm(0.6), cm(0.6), '#C96E6A', 0.2);
      const gras = cube(cm(2.5), cm(0.35), cm(0.62), '#F3E3D8', 0.2);
      gras.position.y = cm(0.45);
      return groupe(maigre, gras);
    }
    case 'hache':
      return miette(cm(0.5 + r() * 0.3), r() > 0.3 ? '#8E3A2C' : '#A85440', r);
    case 'viande': {
      if (coupe === 'emiette' || coupe === 'brunoise') return miette(cm(0.6), '#8E3A2C', r);
      if (coupe === 'tranches' || coupe === 'julienne' || coupe === 'lanieres') return cube(cm(4), cm(0.5), cm(1.5), '#9A4232', 0.2);
      // Cube de 4 cm, persillé d'une veine de gras.
      const c = cube(cm(3.5), cm(3), cm(3.5), r() > 0.5 ? '#8E3A2C' : '#7C3226', 0.18);
      const veine = cube(cm(3.6), cm(0.25), cm(1.2), '#EAD3C6', 0.3);
      veine.position.set(0, cm(0.4), cm(0.6));
      veine.rotation.y = r() * 1.5;
      return groupe(c, veine);
    }
    case 'poulet':
      if (coupe === 'entier') {
        // Cuisse : une goutte charnue et l'os qui dépasse.
        const chair = mesh(new THREE.SphereGeometry(cm(3), 14, 10), mat('#E2AE7E'));
        chair.scale.set(1, 0.7, 1.5);
        const os = mesh(new THREE.CylinderGeometry(cm(0.35), cm(0.45), cm(3), 8), mat('#F3E6D2'));
        os.rotation.x = Math.PI / 2;
        os.position.z = cm(4);
        return groupe(chair, os);
      }
      return cube(cm(2.5), cm(1.8), cm(2.5), '#E7B98E', 0.3);
    case 'poisson': {
      // Saumon orangé, poisson blanc nacré, avec les lignes claires de la chair.
      const saumon = /saumon|truite/.test(plain(nom));
      const f = cube(cm(4), cm(1.2), cm(2.5), saumon ? '#F39A6B' : '#F7EEE6', 0.3);
      const ligne = cube(cm(4.05), cm(0.1), cm(0.15), saumon ? '#FBD9C4' : '#E9DDD2', 0.3);
      ligne.position.y = cm(0.55);
      return groupe(f, ligne);
    }
    case 'crevette': {
      const corps = mesh(new THREE.TorusGeometry(cm(1.4), cm(0.55), 8, 14, Math.PI * 1.2), mat('#F08A6B', { roughness: 0.4 }));
      const queue = mesh(new THREE.ConeGeometry(cm(0.6), cm(1), 6), mat('#E0563E'));
      queue.position.set(cm(1.4), 0, 0);
      queue.rotation.z = Math.PI;
      return aPlat(groupe(corps, queue));
    }
    case 'oeuf': {
      if (coupe === 'brunoise' || coupe === 'des' || coupe === 'emiette') return cube(cm(0.6), cm(0.6), cm(0.6), r() > 0.4 ? '#FFFDF6' : '#F5C542', 0.3);
      if (coupe === 'quartiers') {
        // Demi-œuf mollet : le blanc et le jaune coulant.
        const blanc = mesh(new THREE.SphereGeometry(cm(2.2), 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FFFDF6', { side: THREE.DoubleSide }));
        blanc.scale.set(0.8, 1.3, 0.8);
        blanc.rotation.x = Math.PI;
        const jaune = mesh(new THREE.CircleGeometry(cm(1), 16), mat('#F2A22C', { roughness: 0.25 }));
        jaune.rotation.x = -Math.PI / 2;
        jaune.position.y = 0.002;
        return groupe(blanc, jaune);
      }
      const o = mesh(new THREE.SphereGeometry(cm(2.2), 16, 12), mat('#F2E2C8'));
      o.scale.set(0.8, 1.05, 0.8);
      return o;
    }
    case 'citron': {
      if (coupe === 'rondelles' || coupe === 'tranches') {
        // Rondelle d'agrume : zeste, peau blanche, quartiers en étoile.
        const g = disque(cm(2.3), cm(0.4), peau, chair, 0.1);
        for (let i = 0; i < 8; i++) {
          const s = cube(cm(2), cm(0.42), cm(0.06), '#FFFDF2', 0);
          s.rotation.y = (i / 8) * Math.PI;
          g.add(s);
        }
        return g;
      }
      return quartier(cm(2.5), peau, chair, 1.15);
    }
    case 'herbe':
      if (coupe === 'brunoise' || coupe === 'rape') return feuille(cm(0.7), r() > 0.5 ? '#4E9A4A' : '#3E8540');
      return feuille(cm(2.2 + r()), r() > 0.5 ? '#4E9A4A' : '#5FAE55');
    case 'riz': {
      // Grain de riz : environ 7 mm de long, légèrement grossi.
      const g = mesh(new THREE.CapsuleGeometry(0.011, 0.04, 2, 6), mat('#FBF7EC', { roughness: 0.4 }));
      g.rotation.z = Math.PI / 2;
      return g;
    }
    case 'pates': {
      if (/spaghetti|linguine|tagliatelle|fettuccine/.test(plain(nom))) {
        const t = mesh(new THREE.TorusGeometry(cm(3 + r() * 2), cm(0.12), 4, 20, Math.PI * (0.6 + r() * 0.6)), mat('#F2CF6B'));
        t.scale.y = 0.4;
        return aPlat(t);
      }
      // Penne ou rigatoni : un tube coupé en biais.
      const t = mesh(new THREE.CylinderGeometry(cm(0.55), cm(0.55), cm(4), 12, 1, true), mat('#F2CF6B', { side: THREE.DoubleSide }));
      t.rotation.z = Math.PI / 2;
      return t;
    }
    case 'nouilles': {
      const t = mesh(new THREE.TorusGeometry(cm(2 + r() * 2), cm(0.14), 4, 24, Math.PI * (0.8 + r())), mat('#F0D58A'));
      t.scale.y = 0.35;
      return aPlat(t);
    }
    case 'grain': {
      const n = plain(nom);
      const couleur = /orge/.test(n) ? '#E8D9B5' : /sagou/.test(n) ? '#F4F0E6' : /semoule/.test(n) ? '#EBCB7A' : /noisette/.test(n) ? '#A66A3A' : /olive noire|olives noires/.test(n) ? '#2E2526' : /olive/.test(n) ? '#7D8A3A' : /tapioca/.test(n) ? '#2B2224' : /lentille/.test(n) ? '#B87A3A' : /haricot noir/.test(n) ? '#2B1F20' : /haricot rouge/.test(n) ? '#8C2F2A' : /chiche/.test(n) ? '#E3C68E' : /pistache|petits pois|pois\b|feve/.test(n) ? '#7DAE3A' : '#E3C68E';
      const g = mesh(new THREE.SphereGeometry(cm(/semoule/.test(n) ? 0.2 : /lentille/.test(n) ? 0.35 : 0.6), 10, 8), mat(couleur));
      if (/lentille|haricot|feve|amande|cajou/.test(n)) g.scale.set(1.3, 0.7, 1);
      return g;
    }
    case 'fromage':
      if (coupe === 'rape') return baton(cm(1.5), cm(0.15), '#F4D97C');
      if (/feta|mozzarella/.test(plain(nom))) return cube(cm(1.5), cm(1.5), cm(1.5), '#FBF8EF', 0.15);
      return cube(cm(2), cm(1), cm(2), '#F4D97C', 0.1);
    case 'beurre':
      return cube(cm(1.5), cm(1), cm(1.5), '#F7E08A', 0.15);
    case 'pain': {
      const mie = cube(cm(5), cm(1), cm(4), '#F2DDB0', 0.25);
      const croute = cube(cm(5.2), cm(1.05), cm(0.5), '#B9762F', 0.25);
      croute.position.z = cm(2);
      return groupe(mie, croute);
    }
    case 'gingembre':
      return coupe === 'brunoise' ? cube(cm(0.3), cm(0.3), cm(0.3), PEAU.gingembre[1]) : baton(cm(4), cm(0.25), PEAU.gingembre[1]);
    case 'fruit': {
      const n = plain(nom);
      const c = /raisins secs/.test(n) ? '#5B2C3A' : /cerise/.test(n) ? '#9E1B32' : /chocolat|pruneau/.test(n) ? '#4A2A22' : /plantain/.test(n) ? '#E8C35A' : /mangue/.test(n) ? '#F5A623' : /ananas/.test(n) ? '#F4D35E' : /fraise|framboise|grenade|pasteque/.test(n) ? '#D7263D' : /avocat|kiwi/.test(n) ? '#A7C957' : /banane/.test(n) ? '#F6E7A1' : '#F2D7A0';
      if (/cerise|raisin/.test(n)) return mesh(new THREE.SphereGeometry(cm(/raisin/.test(n) ? 0.5 : 1.1), 12, 10), mat(c, { roughness: 0.3 }));
      if (/fraise/.test(n)) {
        // Fraise : un cœur arrondi, pointe en bas, avec sa collerette verte.
        const profil = [[0, 0], [cm(0.6), cm(0.5)], [cm(1.2), cm(1.6)], [cm(1.25), cm(2.2)], [cm(0.9), cm(2.6)], [0, cm(2.7)]].map(([x, y]) => new THREE.Vector2(x, y));
        const f = mesh(new THREE.LatheGeometry(profil, 16), mat(c, { roughness: 0.35 }));
        const col = mesh(new THREE.ConeGeometry(cm(1), cm(0.4), 6), mat('#4E9A4A'));
        col.position.y = cm(2.75);
        return groupe(f, col);
      }
      return cube(cm(1.6), cm(1.6), cm(1.6), c, 0.18);
    }
    case 'glace':
      return mesh(new RoundedBoxGeometry(cm(2.5), cm(2.5), cm(2.5), 2, cm(0.4)), new THREE.MeshStandardMaterial({ color: '#EAF6FA', transparent: true, opacity: 0.7, roughness: 0.05 }));
    default:
      return cube(cm(1.5), cm(1.2), cm(1.5), couleur ?? '#D9B48F', 0.25);
  }
};

// Combien de morceaux pour faire une poignée de cette coupe.
export const nombrePour = (spec) =>
  spec.type === 'liquide' ? 0 : spec.type === 'poudre' ? 16 :
  ({ brunoise: 22, grains: 26, emiette: 20, rape: 18, feuilles: 9, julienne: 12, lardons: 10, demilune: 9, rondelles: 10, lanieres: 9, des: 10, quartiers: 6, tranches: 6, entier: 4 })[spec.coupe] ??
  (spec.type === 'riz' || spec.type === 'grain' ? 26 : 8);

// ---------------------------------------------------------------- ingrédient entier, sur la planche

// Renvoie un groupe posé sur la planche, couché selon l'axe X, et sa longueur à trancher.
export const creerEntier = (spec) => {
  const { type, nom, couleur } = spec;
  const [peau = couleur, chair = couleur] = peauDe(type, nom) ?? [couleur, couleur];
  const g = new THREE.Group();
  let longueur = cm(10);
  let hauteur = cm(2);

  if (type === 'carotte') {
    // Racine conique, plus large côté fanes, avec ses fines stries.
    const profil = [[0, 0], [cm(0.4), cm(0.3)], [cm(1.1), cm(5)], [cm(1.5), cm(12)], [cm(1.4), cm(13)], [0, cm(13.2)]].map(([x, y]) => new THREE.Vector2(x, y));
    const racine = mesh(new THREE.LatheGeometry(profil, 20), mat(peau, { roughness: 0.7 }));
    racine.rotation.z = Math.PI / 2;
    racine.position.x = cm(6.5);
    g.add(racine);
    for (let i = 0; i < 4; i++) {
      const fane = mesh(new THREE.ConeGeometry(cm(0.25), cm(5), 5), mat('#4E9A4A'));
      fane.rotation.z = -Math.PI / 2 + (i - 1.5) * 0.25;
      fane.position.set(-cm(9.5), (i - 1.5) * cm(0.5), 0);
      g.add(fane);
    }
    longueur = cm(13);
    hauteur = cm(1.5);
  } else if (['courgette', 'aubergine', 'pdt', 'racine', 'gingembre'].includes(type)) {
    const r = type === 'aubergine' ? cm(3.2) : type === 'pdt' || type === 'racine' ? cm(2.6) : type === 'gingembre' ? cm(1.2) : cm(1.8);
    const l = type === 'pdt' || type === 'racine' ? cm(8) : type === 'gingembre' ? cm(7) : cm(16);
    const corps = mesh(new THREE.CapsuleGeometry(r, l - r * 2, 6, 18), mat(peau, { roughness: type === 'aubergine' ? 0.25 : 0.6 }));
    corps.rotation.z = Math.PI / 2;
    if (type === 'pdt' || type === 'racine') corps.scale.set(0.9, 1, 1.1);
    g.add(corps);
    if (type === 'gingembre') {
      // Rhizome noueux : des bosses qui partent du corps.
      for (let i = 0; i < 3; i++) {
        const b = mesh(new THREE.CapsuleGeometry(r * 0.8, cm(1.5), 4, 10), mat(peau));
        b.position.set((i - 1) * cm(2), r * 0.6, (i % 2 ? 1 : -1) * r * 0.5);
        b.rotation.z = 0.8 * (i % 2 ? 1 : -1);
        g.add(b);
      }
    }
    if (type === 'aubergine') {
      const calice = mesh(new THREE.ConeGeometry(r * 0.8, cm(2.5), 6), mat('#4E7A3A'));
      calice.rotation.z = Math.PI / 2;
      calice.position.x = -l / 2 - cm(0.5);
      g.add(calice);
    }
    longueur = l;
    hauteur = r;
  } else if (type === 'oignon' || type === 'ail' || type === 'tomate' || type === 'citron' || type === 'fruit') {
    // Fruit rond coupé en deux : on voit sa chair et, pour l'oignon, ses couches.
    const r = type === 'ail' ? cm(2.5) : type === 'citron' ? cm(3) : cm(3.8);
    const moitie = mesh(new THREE.SphereGeometry(r, 24, 16, 0, Math.PI), mat(peau, { side: THREE.DoubleSide, roughness: type === 'tomate' || type === 'citron' ? 0.3 : 0.6 }));
    moitie.rotation.y = Math.PI / 2;
    moitie.scale.y = type === 'oignon' ? 0.9 : 1;
    const face = mesh(new THREE.CircleGeometry(r, 32), mat(chair, { side: THREE.DoubleSide }));
    face.rotation.y = Math.PI / 2;
    g.add(moitie, face);
    if (type === 'oignon' || type === 'ail') {
      for (let i = 1; i < 5; i++) {
        const c = mesh(new THREE.TorusGeometry(r * (1 - i * 0.18), cm(0.05), 4, 32), mat(peau === PEAU.oignonRouge[0] ? '#B3628A' : '#E2D3AE'));
        c.rotation.y = Math.PI / 2;
        c.position.x = 0.002;
        g.add(c);
      }
    }
    if (type === 'tomate') {
      for (let i = 0; i < 3; i++) {
        const loge = mesh(new THREE.CircleGeometry(r * 0.28, 12), mat('#C2412D', { side: THREE.DoubleSide }));
        loge.rotation.y = Math.PI / 2;
        loge.position.set(0.003, Math.cos((i / 3) * Math.PI * 2) * r * 0.45, Math.sin((i / 3) * Math.PI * 2) * r * 0.45);
        g.add(loge);
      }
    }
    g.rotation.y = Math.PI;
    g.position.x = r * 0.1;
    longueur = r * 2;
    hauteur = r * 0.9;
  } else if (type === 'champignon') {
    const chapeau = mesh(new THREE.SphereGeometry(cm(2.5), 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(peau));
    chapeau.position.y = cm(1.5);
    const dessous = mesh(new THREE.CircleGeometry(cm(2.5), 24), mat('#B99A78'));
    dessous.rotation.x = Math.PI / 2;
    dessous.position.y = cm(1.5);
    const pied = mesh(new THREE.CylinderGeometry(cm(0.8), cm(0.9), cm(2), 12), mat(chair));
    pied.position.y = cm(0.6);
    g.add(chapeau, dessous, pied);
    longueur = cm(5);
    hauteur = 0;
  } else if (type === 'poivron') {
    const corps = mesh(new THREE.SphereGeometry(cm(4), 18, 14), mat(peau, { roughness: 0.25 }));
    corps.scale.set(1, 1.1, 1);
    const queue = mesh(new THREE.CylinderGeometry(cm(0.4), cm(0.6), cm(1.5), 8), mat('#4E7A3A'));
    queue.position.y = cm(4.6);
    g.add(corps, queue);
    longueur = cm(8);
    hauteur = cm(4);
  } else if (type === 'herbe') {
    // Bouquet : tiges et feuilles en éventail.
    for (let i = 0; i < 12; i++) {
      const f = feuille(cm(2.2), i % 2 ? '#4E9A4A' : '#5FAE55');
      f.position.set(-cm(3) + i * cm(0.6), cm(0.3), (i % 3 - 1) * cm(0.8));
      f.rotation.y = i * 0.7;
      g.add(f);
      const tige = mesh(new THREE.CylinderGeometry(cm(0.08), cm(0.08), cm(4), 4), mat('#6F9E4E'));
      tige.rotation.z = Math.PI / 2;
      tige.position.set(cm(2) + i * cm(0.1), cm(0.1), (i % 3 - 1) * cm(0.5));
      g.add(tige);
    }
    longueur = cm(8);
    hauteur = cm(0.2);
  } else if (type === 'viande' || type === 'poulet' || type === 'poisson' || type === 'lardon') {
    const c = type === 'poisson' ? (/saumon|truite/.test(plain(nom)) ? '#F39A6B' : '#F7EEE6') : type === 'poulet' ? '#EBC09A' : type === 'lardon' ? '#D98C8C' : '#9A3E2E';
    const bloc = mesh(new RoundedBoxGeometry(cm(12), cm(3.5), cm(7), 3, cm(1)), mat(c));
    g.add(bloc);
    if (type === 'viande' || type === 'lardon') {
      for (let i = 0; i < 3; i++) {
        const v = cube(cm(11), cm(0.2), cm(0.3), '#EFDDD0', 0.3);
        v.position.set(0, cm(1.78), -cm(2) + i * cm(2));
        v.rotation.y = 0.15 * (i - 1);
        g.add(v);
      }
    }
    longueur = cm(12);
    hauteur = cm(1.75);
  } else {
    const bloc = creerMorceau({ ...spec, coupe: 'entier' }, () => 0.5);
    bloc.scale.multiplyScalar(2.2);
    g.add(bloc);
    longueur = cm(6);
    hauteur = cm(1.5);
  }
  return { objet: g, longueur, hauteur };
};
