// Prix par enseigne — modèle d'estimation.
// Chaque ingrédient possède un coût de référence (panier moyen France, EUR).
// Chaque enseigne applique un écart de prix par rayon. Les montants restent indicatifs :
// ils servent à comparer les paniers, pas à garantir un prix en magasin.

export const STORES = [
  {
    id: 'lidl',
    name: 'Lidl',
    index: { produce: 0.82, meat: 0.94, fish: 0.97, dairy: 0.85, bakery: 0.84, pantry: 0.85, drinks: 0.9, spices: 0.88, other: 0.86 },
  },
  {
    id: 'leclerc',
    name: 'E.Leclerc',
    index: { produce: 0.93, meat: 0.9, fish: 0.96, dairy: 0.94, bakery: 0.96, pantry: 0.93, drinks: 0.97, spices: 0.95, other: 0.96 },
  },
  {
    id: 'intermarche',
    name: 'Intermarché',
    index: { produce: 0.98, meat: 0.97, fish: 1.0, dairy: 0.98, bakery: 0.99, pantry: 0.98, drinks: 0.99, spices: 0.97, other: 0.98 },
  },
  {
    id: 'carrefour',
    name: 'Carrefour',
    index: { produce: 1.04, meat: 1.06, fish: 1.04, dairy: 1.03, bakery: 1.02, pantry: 1.03, drinks: 1.05, spices: 1.04, other: 1.04 },
  },
  {
    id: 'tang-freres',
    name: 'Tang Frères',
    tag: 'Asiatique',
    index: { produce: 0.78, meat: 1.02, fish: 0.94, dairy: 1.1, bakery: 1.06, pantry: 0.72, drinks: 1.12, spices: 0.74, other: 0.88 },
  },
  {
    id: 'paris-store',
    name: 'Paris Store',
    tag: 'Asiatique',
    index: { produce: 0.8, meat: 1.04, fish: 0.96, dairy: 1.12, bakery: 1.08, pantry: 0.75, drinks: 1.15, spices: 0.77, other: 0.9 },
  },
];

export const CATEGORY_LABELS = {
  produce: 'Fruits & légumes',
  meat: 'Boucherie',
  fish: 'Poissonnerie',
  dairy: 'Crémerie',
  bakery: 'Boulangerie',
  pantry: 'Épicerie',
  drinks: 'Cave',
  spices: 'Épices & condiments',
  other: 'Divers',
};

const normalize = (value) =>
  String(value)
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ');

// L'ordre compte : les cas spécifiques (ex. « sauce de poisson », « lait de coco »)
// passent avant les familles générales (poisson, crémerie).
const RULES = [
  ['drinks', /\b(vin|tequila|triple sec|whiskey|whisky|pisco|prosecco|cachaca|aperitif|eau gazeuse|ginger ale|sirop de grenadine|jus d ananas|biere|sake|rhum|cognac|calvados|champagne|cidre)\b/],
  [
    'spices',
    /\b(sel|poivre|cumin|paprika|curcuma|cannelle|safran|curry|epices?|muscade|cardamome|girofle|sumac|zaatar|harissa|gochujang|ras el hanout|garam masala|berbere|anis etoile|achiote|tamarin|piments? guajillo|piment aji|pate de piment|pate de curry|moutarde|mayonnaise|ketchup|salsa|sauce)\b/,
  ],
  [
    'pantry',
    /\b(lait de coco|bouillon|dashi|concentre de tomate|tomates? concassees?|huile|vinaigre|farine|riz|nouilles?|pates?|rigatoni|semoule|sucre|miel|nori|algue|tofu|kimchi|farofa|tapioca|fecule|levure|bicarbonate|vanille|chocolat|cacao|confiture|conserve|noix|amandes?|pignons?|cacahuetes?|raisins? secs?|dattes?|pruneaux?|abricots? secs?|sesame|mirin|miso|tahini|mais concasse|graines|pois chiches|haricots? (blancs?|noirs?|rouges?)|lentilles?)\b/,
  ],
  ['dairy', /\b(lait|beurre|creme|fromage|parmesan|mozzarella|feta|halloumi|yaourt|yogourt|oeufs?|pecorino|ricotta|mascarpone|ghee|kajmak|kefalotyri|gruyere)\b/],
  [
    'fish',
    /\b(poissons?|cabillaud|saumon|crevettes?|thon|anchois|morue|maquereau|sardines?|calmar|calamars?|encre de seiche|poulpe|fruits? de mer|truite|dorade|sole|merlan|colin|haddock|rouget|crabe|homard|langoustine|moules?|huitre|palourde|corvina|bonite)\b/,
  ],
  [
    'meat',
    /\b(boeuf|porc|poulet|agneau|veau|canard|dinde|lapin|lardons?|lard|andouille|jambon|saucisses?|merguez|chorizo|bacon|viande|steak|cote|epaule|gigot|cuisses?|poitrine|foie|gesiers?|saucisson|mortadelle|pepperoni|echine|bavette|paleron|joue|os de boeuf)\b/,
  ],
  ['bakery', /\b(pain|baguette|brioche|tortillas?|pita|naan|bagel|buns?|injera)\b/],
  [
    'produce',
    /\b(cresson|radis|betteraves?|panais|gombo|bok choy|plantain|kiwi|fruit de la passion|citronnelle|galanga|combava|carottes?|oignons?|ail|champignons?|aubergines?|courgettes?|poivrons?|piments?|tomates?|pommes? de terre|patates? douces?|chou|salade|laitue|epinards?|citrons?|citron vert|avocats?|concombres?|poireaux?|haricots? verts?|petits pois|mais|gingembre|echalotes?|celeri|fenouil|brocoli|chou fleur|navets?|betterave|potiron|courge|olives?|capres?|cornichons?|oseille|menthe|persil|coriandre|basilic|thym|romarin|laurier|aneth|ciboulette|cebettes?|pak choi|pousses? de soja|bananes?|mangues?|ananas|oranges?|pommes?|poires?|fraises?|peches?|cerises?|pasteque|fruits rouges|feuilles de vigne|crudites|herbes?|bouquet garni)\b/,
  ],
];

export const ingredientCategory = (name) => {
  const normalized = normalize(name);
  for (const [category, pattern] of RULES) {
    if (pattern.test(normalized)) return category;
  }
  return 'pantry';
};

// Arrondi au centime le plus proche, plancher à 5 centimes.
export const roundPrice = (value) => Math.max(0.05, Math.round(value * 100) / 100);

const storeById = (storeId) => STORES.find((store) => store.id === storeId);

export const priceAtStore = (baseCost, storeId, category) => {
  const store = storeById(storeId);
  if (!store) return roundPrice(baseCost);
  return roundPrice(baseCost * (store.index[category] ?? store.index.other));
};

export const bestPrice = (baseCost, category) => {
  let best = null;
  for (const store of STORES) {
    const price = priceAtStore(baseCost, store.id, category);
    if (!best || price < best.price) best = { store, price };
  }
  return best;
};

export const basketFor = (recipe, storeId, ratio = 1) =>
  recipe.ingredients.reduce((sum, ingredient) => {
    const category = ingredientCategory(ingredient.name);
    return sum + priceAtStore(ingredient.cost * ratio, storeId, category);
  }, 0);

export const bestBasket = (recipe, ratio = 1) =>
  recipe.ingredients.reduce((sum, ingredient) => {
    const category = ingredientCategory(ingredient.name);
    return sum + bestPrice(ingredient.cost * ratio, category).price;
  }, 0);

export const storeRanking = (recipe, ratio = 1) =>
  STORES.map((store) => ({ store, total: basketFor(recipe, store.id, ratio) })).sort(
    (a, b) => a.total - b.total,
  );
