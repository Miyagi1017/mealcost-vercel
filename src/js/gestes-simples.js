// Choisit, pour chaque geste d'une recette, l'explication simple à montrer dessous.
import { HEATS, TECHNIQUES, TOOLS } from '../data/gestes-simples.js';

const plain = (text) =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'").replace(/[  ]/g, ' ');

// Une explication n'est montrée qu'une fois par recette, au premier geste concerné.
export const simpleSteps = (recipe) => {
  const shown = new Set();
  return recipe.steps.map(([, , , gestures = []]) =>
    gestures.map((gesture) => {
      const text = plain(gesture);
      const rule = TECHNIQUES.find(([id, pattern]) => !shown.has(id) && pattern.test(text));
      if (!rule) return null;
      shown.add(rule[0]);
      return { id: rule[0], title: rule[2], text: rule[3] };
    }),
  );
};

export const heatHelp = (heat) => HEATS.find(([pattern]) => pattern.test(plain(heat)))?.[1] ?? '';

export const toolsFor = (recipe) => {
  const text = plain(recipe.steps.flatMap(([, , , gestures = []]) => gestures).join(' '));
  const tools = TOOLS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
  return recipe.type === 'cocktail' ? [...tools, 'Des verres', 'Un verre doseur', 'Une longue cuillère'] : tools;
};

// Les moments où un jeune cuisinier doit avoir un adulte à côté.
export const adultHelp = (recipe) => {
  const text = plain(recipe.steps.flatMap(([, , , gestures = []]) => gestures).join(' '));
  return [
    [/\bfri(re|ture)|bain d'huile|huile[^.]*1[4-8]0 °c/, "l'huile très chaude"],
    [/enfournez|du four|au four|le four/, 'le four'],
    [/coupez(?! le feu)|emincez|hachez|tranchez|taillez/, 'le couteau'],
    [/mixe/, 'le mixeur'],
    [/\bfeu (tres )?(doux|moyen|vif)|a feu|poele|\bgril/, 'les plaques et les poêles chaudes'],
    [/eau bouillante|ebullition|vapeur|bouillons|fremiss/, "l'eau bouillante et la vapeur"],
  ]
    .filter(([pattern]) => pattern.test(text))
    .map(([, name]) => name);
};
