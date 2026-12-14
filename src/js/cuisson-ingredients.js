// Cuissons de chaque étape : quel geste, quels ingrédients, quel feu, combien de temps.
import { INGREDIENT_COOKING } from '../data/cuisson-ingredients.js';

const normalize = (text) =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[’']/g, ' ');

// Durées citées dans un geste, en minutes.
const minutesIn = (text) => {
  const plain = normalize(text);
  const found = [];
  for (const [, hours, rest] of plain.matchAll(/(\d+) ?h(?: (\d+))?(?![a-z])/g)) found.push(Number(hours) * 60 + Number(rest ?? 0));
  for (const [, from, to, half] of plain.matchAll(/(\d+)(?: a (\d+))? ?min(?: (\d+))?/g)) {
    found.push(Number(from) + (half === '30' ? 0.5 : 0));
    if (to) found.push(Number(to));
  }
  for (const [, seconds] of plain.matchAll(/(\d+) secondes/g)) found.push(Number(seconds) / 60);
  return found;
};

// Premier mot distinctif du nom : « Cuisses de poulet » se retrouve sous « cuisses » ou « poulet ».
const VAGUE = new Set(['terre', 'frais', 'fraiche', 'fraiches', 'rouge', 'rouges', 'vert', 'verts', 'vertes', 'blanc', 'blancs', 'noir', 'noirs', 'grain', 'grains', 'plein', 'air', 'secs', 'seches', 'braiser', 'joue', 'cuisses', 'ferme', 'doux', 'fume', 'fumee', 'fumes', 'long', 'rape', 'mie', 'brune', 'brunes', 'mures', 'epaule', 'entier', 'petits', 'huile', 'feuilles', 'filet', 'fin']);
const mentions = (name, text) => {
  const plain = ` ${normalize(text).replace(/[^a-z]+/g, ' ')} `;
  return normalize(name)
    .replace(/\(.*?\)/g, ' ')
    .split(/[^a-z]+/)
    .filter((word) => word.length > 2 && !VAGUE.has(word) && !['des', 'les', 'aux', 'pour', 'haches', 'hache', 'hachee'].includes(word))
    .some((word) => new RegExp(` ${word.replace(/(aux|s|x)$/, '')}(s|x|aux)? `).test(plain));
};

const near = (a, b) => Math.abs(a - b) < 0.02;

// Ingrédients de chaque cuisson : Map « code de phase » → ingrédients.
const ingredientsByPhase = (recipe) => {
  const phases = new Map();
  for (const entry of (INGREDIENT_COOKING[recipe.slug] ?? recipe.cuissonIngredients ?? '').split(';').filter(Boolean)) {
    const cutAt = entry.indexOf(':');
    const ingredient = recipe.ingredients[Number(entry.slice(0, cutAt))];
    for (const code of entry.slice(cutAt + 1).split(',')) phases.set(code, [...(phases.get(code) ?? []), ingredient]);
  }
  return phases;
};

// Pour chaque étape, la liste de ses cuissons. « gesture » est le rang du geste concerné (-1 : fin de l'étape).
export const stepCooking = (recipe) => {
  const byPhase = ingredientsByPhase(recipe);
  const steps = recipe.cuisson.etapes.map((timers, step) => {
    const gestures = recipe.steps[step][3] ?? [];
    return timers.flatMap(([label, heat, minutes], timer) => {
      const code = `${step + 1}.${timer}`;
      if (byPhase.delete(`-${code}`)) return [];
      const ingredients = byPhase.get(code) ?? [];
      byPhase.delete(code);
      const timed = gestures.map((_, index) => index).filter((index) => minutesIn(gestures[index]).some((value) => near(value, minutes)));
      const gesture =
        timed.find((index) => mentions(label, gestures[index])) ??
        timed.find((index) => ingredients.some(({ name }) => mentions(name, gestures[index]))) ??
        timed[0] ??
        -1;
      return { gesture, label, heat, seconds: Math.round(minutes * 60), ingredients };
    });
  });
  for (const [code, ingredients] of byPhase) {
    if (!code.startsWith('+')) throw new Error(`minuteur inconnu : ${code}`);
    const [position, minutes, heat, label] = code.slice(1).split('@');
    const [step, gesture] = position.split('.').map(Number);
    if (!recipe.steps[step - 1]?.[3]?.[gesture - 1]) throw new Error(`geste inconnu : ${code}`);
    steps[step - 1].push({ gesture: gesture - 1, label, heat, seconds: Math.round(Number(minutes) * 60), ingredients });
  }
  return steps;
};
