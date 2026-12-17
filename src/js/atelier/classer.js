import { coupeDansTexte, coupeParDefaut, sansFeuCoupe, typeDe } from './formes.js';

// Atelier : traduit chaque étape d'une recette en une scène du plan de travail.
// Une scène = un poste (planche, poêle, cocotte...), ce qu'on y met, le feu, la durée
// et les étiquettes reliées aux objets, comme sur un établi de rempotage.

const plain = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/[’']/g, ' ');

// Chaque poste : motifs qui le désignent. Le titre de l'étape compte triple.
const POSTES = [
  ['verre', /\b(shaker|glacons?|verres?|cocktail)\b/],
  ['friture', /\b(fri(re|ture|tes?|ez)|bain d huile|huile chaude|beignets?)\b/],
  ['four', /\b(four|enfourn\w*|gratin\w*|rotir|rotissez|cuire au four|plaque|moule)\b/],
  ['poele', /\b(paella|paellera|poele\w*|saisi\w*|sauter|sautez|dore[rz]|(faites |faire )?revenir|griller|grillez|plancha|wok|crepe|retourne\w*|caramelis\w*|torrefi\w*)\b/],
  ['cocotte', /\b(faites fondre|faire fondre|cocotte|casserole|marmite|mijot\w*|bouill\w*|fremi\w*|poch\w*|blanchi\w*|eau salee|bouillon|reduire|reduisez|deglac\w*|riz|pates|nouilles|vapeur|infus\w*)\b/],
  ['planche', /\b(coupe[rz]|decoupe[rz]|emince[rz]|hache[rz]|tranche[rz]|taille[rz]|epluche[rz]|rape[rz]|cisele[rz]|effiloche[rz]|aplati(r|ssez)|denoyaute[rz])\b/],
  ['saladier', /\b(pile[rz]|pilon|mortier|melang\w*|fouet\w*|petri\w*|batt\w*|marin\w*|assaisonn\w*|pate|appareil|farce|monte[rz]?|faconn\w*|form\w*|roul\w*|mix\w*|ecras\w*|enrob\w*|pan(er|ez)|trempe\w*|saladiers?|bols?)\b/],
  ['repos', /\b(repos\w*|refroidi\w*|refrigerat\w*|frigo|lever|levee|figer|prendre au frais)\b/],
  ['assiette', /\b(repartiss\w* (dans|entre) (les |des )?(\d+ )?(assiettes?|bols?|verres?|coupelles?|ramequins?)|serv(ir|ez)|dress\w*|nappe[rz]|nappant|parsem\w*|garni(r|ssez)|montage|finition|decor\w*)\b/],
];

// Un ustensile nommé dans le texte (« dans une cocotte en fonte ») pèse plus qu'un verbe.
const USTENSILES = {
  cocotte: /\b(cocotte|casserole|marmite|faitout)\b/,
  poele: /\b(poele|wok|sauteuse|plancha|paella|paellera)\b/,
  four: /\b(four|enfourn\w*)\b/,
  friture: /\b(friteuse|bain d huile)\b/,
};

const score = (motif, title, body) => {
  const t = (title.match(new RegExp(motif.source, 'g')) ?? []).length;
  const b = (body.match(new RegExp(motif.source, 'g')) ?? []).length;
  return t * 3 + b;
};

// Le lieu dit en toutes lettres (« dans une casserole », « au four ») décide avant les verbes.
const LIEUX = [
  [/\b(serv(ez|ir)|dress(ez|er)) [^.]*\bdans (un|une|des|les|le|la|\d+) (grand |petit )?(bols?|assiettes?|plats?|coupelles?)/, 'assiette'],
  [/\b(sur|au-dessus d) (une|la|le|un) (casserole|bain-marie)|bain-marie/, 'cocotte'],
  [/\bdans (une|la|le|un|votre) (grande |petite |grosse |large )?(cocotte|casserole|marmite|faitout)/, 'cocotte'],
  [/\bdans (une|la|le|un|votre) (grande |petite |large )?(poele|wok|sauteuse|paella)/, 'poele'],
  [/\benfourn|\bau four\b|dans le four/, 'four'],
  [/\bdans (un|le|une|la|deux|trois|les|des) (grands? |petits? )?(saladiers?|bols?|culs?-de-poule|jattes?)/, 'saladier'],
  [/\bshaker\b|\bdans (un|le|les|des|chaque|\d+) verres?/, 'verre'],
  [/plat de service|plat de presentation/, 'assiette'],
];
export const lieuDit = (texte) => LIEUX.find(([m]) => m.test(texte))?.[1] ?? null;
export const FEU = /\ba feu (tres )?(vif|moyen|doux)|faites (dorer|revenir|fondre|chauffer|griller|sauter|bouillir|cuire)|portez a (ebullition|fremissement)|\bcuis(ez|son)\b|chauffez|mijote[rz]?|\bfaire bouillir/;

export const posteDe = (step, recipe, { strict = false } = {}) => {
  const [title, text, , gestures = []] = step;
  const t = sansFeuCoupe(plain(title));
  const b = sansFeuCoupe(plain(`${text} ${gestures.join(' ')}`));
  if (strict) {
    const lieu = lieuDit(t);
    if (lieu) return lieu;
  }
  if (recipe?.type === 'cocktail' && !/\b(sirop|infus|caramel|chauff|bouill|feu)/.test(t)) return 'verre';
  const premier = Object.entries(USTENSILES)
    .map(([id, m]) => [id, `${t} ${b}`.search(m)])
    .filter(([, i]) => i >= 0)
    .sort((x, y) => x[1] - y[1])[0]?.[0];
  const scores = POSTES.map(([id, motif]) => [id, score(motif, t, b) + (id === premier ? 4 : 0), motif.test(t)]);
  // « Dorer le poulet et servir » : le geste de cuisson du titre passe avant le service.
  const autreDansTitre = scores.some(([id, , dansTitre]) => dansTitre && id !== 'assiette');
  let best = ['saladier', 0];
  for (const [id, s] of scores) {
    if (id === 'assiette' && autreDansTitre) continue;
    if (s > best[1]) best = [id, s];
  }
  return strict && best[1] === 0 ? null : best[0];
};

// Couleur d'un ingrédient pour ses morceaux dans la scène.
const TEINTES = [
  [/carott|potiron|courge|patate douce|mangue|abricot|orange|curry|safran|paprika/, '#E8823A'],
  [/tomat|poivron rouge|piment|fraise|framboise|betterave|chorizo|harissa|pasteque|grenade/, '#D2392E'],
  [/oignon|ail|echalote|poireau|celeri|navet|chou-fleur|pomme de terre|panais|fenouil/, '#F1E3BF'],
  [/boeuf|veau|agneau|porc|lardon|saucisse|merguez|viande|canard|gibier|joue|paleron|jarret/, '#8A3B2B'],
  [/poulet|dinde|volaille|cuisse|blanc/, '#E9B98A'],
  [/poisson|cabillaud|saumon|thon|crevette|morue|bacalhau|moule|calamar|lotte/, '#F2B9A5'],
  [/persil|coriandre|basilic|menthe|aneth|ciboulette|epinard|salade|courgette|haricot vert|petit pois|brocoli|chou|avocat|citron vert|feve|gombo/, '#4E9A4A'],
  [/champignon|cepe|morille/, '#B89A78'],
  [/riz|lait|creme|yaourt|fromage blanc|coco|sucre|farine|semoule|mozzarella|feta|tofu/, '#FBF5EA'],
  [/pates|nouilles|spaghetti|tagliatelle|oeuf|beurre|emmental|comte|parmesan|mais|polenta|ble|boulgour|pois chiche|lentille/, '#F2CF6B'],
  [/chocolat|cacao|cafe|sauce soja|vin rouge|haricot noir|datte|pruneau/, '#4A2A22'],
  [/huile|miel|sirop|bouillon|vin blanc|biere|rhum|whisky|vodka|gin|tequila|cognac|liqueur/, '#E3B54A'],
  [/pomme|poire|banane|ananas|citron|peche/, '#F3E08A'],
];

export const teinte = (name) => {
  const n = plain(name);
  return TEINTES.find(([m]) => m.test(n))?.[1] ?? '#D9B48F';
};

// Nom court pour une étiquette : « Bœuf à braiser (joue ou paleron) » devient « Bœuf à braiser ».
export const nomCourt = (name) => {
  const court = String(name).replace(/\s*\(.*?\)\s*/g, ' ').split(/,| ou /)[0].trim();
  return court.length > 26 ? `${court.slice(0, 25).trimEnd()}…` : court;
};

export const mentionne = (name, texte) => {
  const t = ` ${plain(texte).replace(/[^a-z]+/g, ' ')} `;
  return plain(name)
    .replace(/\(.*?\)/g, ' ')
    .split(/[^a-z]+/)
    .filter((w) => w.length > 3 && !['frais', 'fraiche', 'rouge', 'blanc', 'pour', 'huile'].includes(w))
    .some((w) => new RegExp(` ${w.replace(/(aux|s|x)$/, '')}(s|x|aux)? `).test(t));
};

// Durée de l'étape en minutes : les minuteurs de cuisson, sinon les durées citées.
const minutesCitees = (texte) => {
  const p = plain(texte);
  let total = 0;
  for (const [, h, m] of p.matchAll(/(\d+) ?h(?: ?(\d+))?(?![a-z])/g)) total = Math.max(total, Number(h) * 60 + Number(m ?? 0));
  for (const [, a, b] of p.matchAll(/(\d+)(?: a (\d+))? ?min/g)) total = Math.max(total, Number(b ?? a));
  return total;
};

const formatDuree = (min) => {
  if (!min) return '';
  if (min < 1) return `${Math.round(min * 60)} s`;
  if (min < 60) return `${Math.round(min)} min`;
  min = Math.round(min / 5) * 5;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
};

// Feu : 0 éteint, 1 très doux, 2 doux, 3 moyen, 4 vif.
export const niveauFeu = (heat) => {
  const h = plain(heat);
  if (!h) return 0;
  if (/tres doux/.test(h)) return 1;
  if (/doux|fremiss|petit feu/.test(h)) return 2;
  if (/moyen/.test(h)) return 3;
  if (/vif|fort|ebullition|bouill/.test(h)) return 4;
  return 0;
};

const AVEC_FEU = new Set(['poele', 'cocotte', 'friture']);
const SANS_FEU = new Set(['planche', 'saladier', 'assiette', 'verre', 'repos']);

// Les ancres que chaque poste expose à la scène 3D.
// Les étiquettes s'y accrochent ; la scène en donne la position à l'écran à chaque image.
export const ANCRES = {
  planche: ['contenu', 'outil', 'poste'],
  poele: ['contenu', 'feu', 'outil', 'poste'],
  cocotte: ['contenu', 'feu', 'vapeur', 'poste'],
  friture: ['contenu', 'feu', 'vapeur', 'poste'],
  four: ['contenu', 'feu', 'poste'],
  saladier: ['contenu', 'outil', 'poste'],
  repos: ['contenu', 'poste'],
  assiette: ['contenu', 'garniture', 'poste'],
  verre: ['contenu', 'garniture', 'poste'],
};

const OUTIL = {
  planche: 'Au couteau, doigts repliés',
  saladier: 'Au fouet ou à la cuillère',
  poele: 'Spatule',
};

export const sceneDe = (recipe, stepIndex, cuissons = []) => {
  const step = recipe.steps[stepIndex];
  const [title, text, tip, gestures = []] = step;
  const poste = posteDe(step, recipe);
  const tout = `${title} ${text} ${gestures.join(' ')}`;

  const deCuisson = cuissons.flatMap((c) => c.ingredients ?? []);
  const cites = recipe.ingredients.filter((ing) => mentionne(ing.name, tout));
  const vus = new Set();
  const ingredients = [...deCuisson, ...cites].filter((ing) => !vus.has(ing.name) && vus.add(ing.name)).slice(0, 4);

  // Le feu de l'étape est celui de sa plus longue cuisson.
  const principale = [...cuissons].filter((c) => niveauFeu(c.heat)).sort((a, b) => b.seconds - a.seconds)[0];
  const feu = AVEC_FEU.has(poste)
    ? principale
      ? niveauFeu(principale.heat)
      : niveauFeu(plain(tout).match(/feu (tres )?(doux|moyen|vif)|ebullition|fremiss/)?.[0] ?? '') || 3
    : 0;
  const heatLabel = principale?.heat ?? ['', 'Feu très doux', 'Feu doux', 'Feu moyen', 'Feu vif'][feu];
  const minutes = cuissons.length ? cuissons.reduce((s, c) => s + c.seconds / 60, 0) : minutesCitees(tout);
  const four = poste === 'four' ? plain(tout).match(/(\d{3}) ?°?c/)?.[1] : null;

  const etiquettes = [];
  ingredients.slice(0, 2).forEach((ing, i) =>
    etiquettes.push({ texte: nomCourt(ing.name), icone: 'nutrition', ancre: 'contenu', cote: i ? 'gauche' : 'droite', dy: i ? 26 : -30 }),
  );
  if (feu) etiquettes.push({ texte: heatLabel.charAt(0).toUpperCase() + heatLabel.slice(1), icone: 'local_fire_department', ancre: 'feu', cote: 'gauche', ton: feu >= 4 ? 'vif' : 'ok' });
  if (four) etiquettes.push({ texte: `Four à ${four} °C`, icone: 'local_fire_department', ancre: 'feu', cote: 'gauche', ton: 'vif' });
  if (minutes) etiquettes.push({ texte: formatDuree(minutes), icone: 'timer', ancre: poste === 'cocotte' || poste === 'friture' ? 'vapeur' : 'poste', cote: 'droite', dy: -10 });
  if (!feu && !four && OUTIL[poste] && etiquettes.length < 3) etiquettes.push({ texte: OUTIL[poste], icone: 'back_hand', ancre: 'outil', cote: 'gauche' });

  return {
    poste,
    titre: title,
    texte: text,
    astuce: tip ?? '',
    gestes: gestures,
    feu,
    minutes,
    duree: formatDuree(minutes),
    ingredients: ingredients.map((ing) => ({ nom: ing.name, couleur: teinte(ing.name) })),
    etiquettes: etiquettes.slice(0, 4),
    liquide: poste === 'cocotte' ? (/\b(vin|bouillon|eau|lait|creme|sauce|mouill|deglac)/.test(plain(tout)) ? teinteLiquide(tout) : '#C9733E') : null,
  };
};

const teinteLiquide = (texte) => {
  const t = plain(texte);
  if (/vin rouge/.test(t)) return '#6E1F2A';
  if (/lait|creme|coco|bechamel/.test(t)) return '#F6EEDD';
  if (/tomat/.test(t)) return '#C2412D';
  if (/curry|safran/.test(t)) return '#DB9A2F';
  if (/eau|pates|nouilles|riz|blanchi|poch/.test(t)) return '#BFD9DE';
  return '#A85A2E';
};

// Une scène par geste : chaque étape est jouée geste après geste, puis le dressage.
// Le poste vient du geste lui-même ; s'il ne dit rien (« Réservez »), on garde celui de l'étape.
export const scenesDe = (recipe, cuissonsParEtape = []) => {
  const scenes = [];
  // Coupe de chaque ingrédient, retenue d'un geste à l'autre : les carottes coupées en rondelles
  // sur la planche restent des rondelles dans la cocotte.
  const coupes = new Map();
  // Liquide présent dans la cocotte : il arrive avec un geste (« Versez le vin ») et reste ensuite.
  let liquide = null;
  let dernierFeu = null;
  recipe.steps.forEach((step, i) => {
    const [titre, texte, astuce, gestes = []] = step;
    const deLEtape = sceneDe(recipe, i, cuissonsParEtape[i] ?? []);
    const liste = gestes.length ? gestes : [texte];
    let precedent = deLEtape.poste;
    liste.forEach((geste, g) => {
      const cuissons = (cuissonsParEtape[i] ?? []).filter((c) => c.gesture === g);
      const p0 = sansFeuCoupe(plain(geste));
      let poste = posteDe([geste, '', '', []], recipe, { strict: true });
      const chauffe = FEU.test(p0);
      const lieu = lieuDit(p0);
      // On commence par couper, sans feu ni service : c'est la planche.
      if (!lieu && !chauffe && /^(coupez|emincez|hachez|tranchez|ciselez|taillez|detaillez)\b/.test(p0)) poste = 'planche';
      // On chauffe là où rien ne chauffe : on reprend le dernier feu de la recette, sinon la cocotte.
      if (!lieu && chauffe && (!poste || SANS_FEU.has(poste))) poste = dernierFeu ?? (/huile|dorer|revenir|sauter|griller/.test(p0) ? 'poele' : 'cocotte');
      // Rien de reconnu après une coupe : on ne reste pas sur la planche sans couteau.
      if (!poste && precedent === 'planche') poste = deLEtape.poste !== 'planche' ? deLEtape.poste : 'planche';
      poste ??= precedent;
      if (recipe.type === 'cocktail' && poste === 'assiette') poste = 'verre';
      if (AVEC_FEU.has(poste) || poste === 'four') dernierFeu = poste === 'four' ? dernierFeu : poste;
      precedent = poste;
      const p = plain(geste);
      if (/\b(vin|bouillon|eau|lait|creme|sauce|mouill\w*|deglac\w*|fumet|dashi|coco|tomates? concassees?|couvr\w* d eau|bouillante|fremiss\w*|ebullition)\b/.test(p)) liquide = teinteLiquide(geste);
      if (poste !== 'cocotte' && poste !== 'friture' && !/cocotte|casserole/.test(p)) liquide = poste === 'saladier' || poste === 'planche' ? liquide : null;
      const sc = sceneGeste(recipe, { poste, geste, cuissons, titre, astuce, etape: i, rang: g, total: liste.length, repli: deLEtape, coupes });
      sc.liquide = poste === 'cocotte' ? liquide : sc.liquide;
      scenes.push(sc);
    });
  });
  const [assietteNom, dressage = [], conseil] = recipe.cuisson?.dressage ?? [];
  dressage.forEach((geste, g) => {
    const poste = recipe.type === 'cocktail' ? 'verre' : 'assiette';
    scenes.push(
      sceneGeste(recipe, { poste, geste, cuissons: [], titre: assietteNom ? `Dressage · ${assietteNom}` : 'Dressage', astuce: conseil ?? '', etape: recipe.steps.length, rang: g, total: dressage.length, repli: scenes.at(-1) ?? null, dressage: true, coupes }),
    );
  });
  return scenes;
};

// Ce que fait la main dans le geste, pour l'animer : verser, remuer, couvrir, saupoudrer, dorer.
const ACTIONS = [
  ['verser', /\bvers(ez|er)\b|mouill(ez|er)|deglac\w*|arros(ez|er)|nappe[rz]|\bajoutez (les |le |la )?\d+ ?(ml|cl|l)\b|couvrez d.eau|delayez/],
  ['remuer', /\bremu(ez|er|ant)|melang(ez|er|eant)|tourn(ez|ant)|incorpor(ez|er)|grattant/],
  ['couvrir', /\bcouvr(ez|ir|ez-|ant)|a couvert|couvercle/],
  ['saupoudrer', /saupoudr|\bsalez|poivrez|parsem|assaisonn|une pincee|pincee de/],
  ['dorer', /\bdor(ez|er|es|ee|ent)|saisi|color(ez|er)|griller|grillez|roussi|caramelis|blondi/],
];
// « sans la remuer », « sans couvrir » : une négation annule le geste.
export const actionsDe = (texte) => {
  const t = texte.replace(/sans (le |la |les |l )?(remu\w*|melang\w*|couvr\w*|tourn\w*)/g, ' ');
  return ACTIONS.filter(([, m]) => m.test(t)).map(([a]) => a);
};

const sceneGeste = (recipe, { poste, geste, cuissons, titre, astuce, etape, rang, total, repli, dressage = false, coupes = new Map() }) => {
  const cites = recipe.ingredients.filter((ing) => mentionne(ing.name, geste));
  const vus = new Set();
  let ingredients = [...cuissons.flatMap((c) => c.ingredients ?? []), ...cites].filter((ing) => !vus.has(ing.name) && vus.add(ing.name)).slice(0, 3);
  // Un geste sans ingrédient nommé (« Couvrez et laissez mijoter ») garde ceux de son étape pour la scène, sans étiquette.
  const tout = plain(geste);
  const coupeGeste = coupeDansTexte(geste);
  const decoupe = poste === 'planche' && (!!coupeGeste || /\b(coupe[rz]|decoupe[rz]|emince[rz]|hache[rz]|tranche[rz]|taille[rz]|cisele[rz]|rape[rz])\b/.test(tout));
  const principale = [...cuissons].filter((c) => niveauFeu(c.heat)).sort((a, b) => b.seconds - a.seconds)[0];
  const feuTexte = tout.match(/feu (tres )?(doux|moyen|vif)|ebullition|fremiss\w*|bouillante/)?.[0] ?? '';
  const feu = AVEC_FEU.has(poste) ? (principale ? niveauFeu(principale.heat) : niveauFeu(feuTexte) || repli?.feu || 3) : 0;
  const heatLabel = principale?.heat ?? (feuTexte && niveauFeu(feuTexte) ? feuTexte : '') ?? '';
  const minutes = cuissons.length ? cuissons.reduce((s, c) => s + c.seconds / 60, 0) : minutesCitees(geste);
  const four = poste === 'four' ? tout.match(/(\d{3}) ?°?c/)?.[1] : null;

  const etiquettes = [];
  ingredients.slice(0, 2).forEach((ing, i) =>
    etiquettes.push({ texte: nomCourt(ing.name), icone: 'nutrition', ancre: 'contenu', cote: i ? 'gauche' : 'droite', dy: i ? 26 : -30 }),
  );
  if (feu && heatLabel) etiquettes.push({ texte: heatLabel.charAt(0).toUpperCase() + heatLabel.slice(1), icone: 'local_fire_department', ancre: 'feu', cote: 'gauche', ton: feu >= 4 ? 'vif' : 'ok' });
  if (four) etiquettes.push({ texte: `Four à ${four} °C`, icone: 'local_fire_department', ancre: 'feu', cote: 'gauche', ton: 'vif' });
  if (minutes) etiquettes.push({ texte: formatDuree(minutes), icone: 'timer', ancre: poste === 'cocotte' || poste === 'friture' ? 'vapeur' : 'poste', cote: 'droite', dy: -10 });
  // L'outil n'est nommé que s'il sert vraiment : couteau quand on coupe, fouet quand on mélange.
  if (!etiquettes.length && OUTIL[poste] && (poste !== 'planche' || decoupe)) etiquettes.push({ texte: OUTIL[poste], icone: 'back_hand', ancre: 'outil', cote: 'gauche' });

  // « Coupez les oignons en lamelles et les carottes en rondelles » : chaque ingrédient prend la coupe de sa proposition.
  const propositions = geste.split(/,|;| et | puis /);
  const coupePour = (ing) => {
    const ici = propositions.find((p) => mentionne(ing.name, p));
    return (ici && coupeDansTexte(ici)) ?? coupeGeste;
  };
  const spec = (ing) => {
    const type = typeDe(ing.name);
    const coupe = coupePour(ing);
    if (coupe && (poste === 'planche' || /coupez|hachez|emincez|ciselez|rapez|taillez/.test(tout))) coupes.set(ing.name, coupe);
    return { nom: ing.name, couleur: teinte(ing.name), type, coupe: coupes.get(ing.name) ?? coupeParDefaut(type) };
  };
  const specs = ingredients.map(spec);
  const liquideTexte = `${geste} ${repli?.texte ?? ''}`;
  return {
    poste,
    titre,
    texte: geste,
    astuce: rang === total - 1 ? astuce ?? '' : '',
    etape,
    rang,
    total,
    dressage,
    feu,
    minutes,
    duree: formatDuree(minutes),
    ingredients: specs,
    specs: specs.length ? specs : repli?.specs?.length ? repli.specs : (repli?.ingredients ?? []).map((x) => ({ type: typeDe(x.nom), coupe: coupes.get(x.nom) ?? coupeParDefaut(typeDe(x.nom)), couleur: x.couleur, nom: x.nom })),
    decoupe,
    actions: actionsDe(tout),
    etiquettes: etiquettes.slice(0, 4),
    liquide: poste === 'cocotte' ? (repli?.liquide && repli.poste === 'cocotte' ? repli.liquide : teinteLiquide(liquideTexte)) : null,
  };
};
