// Cuisson détaillée de chaque ingrédient, tirée des étapes de la recette.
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

// Le texte donne-t-il la quantité juste avant le nom ? « 250 g de champignons », « les 2 oignons ».
const measures = (name, qty, text) => {
  const plain = normalize(text).replace(/(\d) (?=\d{3})/g, '$1');
  const amount = String(qty).replace('.', ',');
  return [...plain.matchAll(/\d+(?:,\d+)?/g)].some(
    (match) => match[0] === amount && mentions(name, plain.slice(match.index + match[0].length, match.index + match[0].length + 38)),
  );
};

// Préparation de l'ingrédient avant sa première cuisson : le geste qui donne sa quantité, sinon le premier qui le cite.
const preparationFor = (name, qty, before, firstText) => {
  const useful = before.filter((text) => mentions(name, text) && !/^(Lavez la planche|Lavez mains|Laissez tiédir)/.test(text));
  const measured = useful.find((text) => measures(name, qty, text));
  if (measured) return measured;
  return measures(name, qty, firstText) ? '' : (useful[0] ?? '');
};

const near = (a, b) => Math.abs(a - b) < 0.02;

// Le geste suivant dit-il comment reconnaître une cuisson réussie ?
const CUE = /^(Vérifiez|Goûtez (un|une|le grain)|Goûtez : |(Ils?|Elles?) (est|sont)|(Le|La|Les) [^.;:]{2,40} (est|sont|doit|doivent|s'attendrit|nappe) )/;

const parsePhase = (recipe, name, code) => {
  if (code.startsWith('+')) {
    const [position, minutes, heat, label] = code.slice(1).split('@');
    const [step, substep] = position.split('.').map(Number);
    return { step, substep: substep - 1, minutes: Number(minutes), heat, label };
  }
  const [step, timer] = code.split('.').map(Number);
  const [label, heat, minutes] = recipe.cuisson.etapes[step - 1][timer];
  const gestures = recipe.steps[step - 1][3];
  const timed = gestures.map((text, index) => index).filter((index) => minutesIn(gestures[index]).some((value) => near(value, minutes)));
  const substep = timed.find((index) => mentions(label, gestures[index])) ?? timed.find((index) => mentions(name, gestures[index])) ?? timed[0] ?? -1;
  return { step, substep, minutes, heat, label };
};

export const ingredientCooking = (recipe) => {
  const plan = INGREDIENT_COOKING[recipe.slug];
  if (!plan) return [];
  return plan.split(';').map((entry) => {
    const cutAt = entry.indexOf(':');
    const index = Number(entry.slice(0, cutAt));
    const { name } = recipe.ingredients[index];
    const phases = entry
      .slice(cutAt + 1)
      .split(',')
      .map((code) => parsePhase(recipe, name, code))
      .map((phase) => {
        const [stepTitle, stepText, , gestures] = recipe.steps[phase.step - 1];
        return { ...phase, seconds: Math.round(phase.minutes * 60), stepTitle, text: gestures[phase.substep] ?? stepText, cue: CUE.test(gestures[phase.substep + 1] ?? '') ? gestures[phase.substep + 1] : '' };
      });
    const [first] = phases;
    const before = recipe.steps
      .slice(0, first.step)
      .flatMap(([, , , gestures], step) => (step === first.step - 1 ? gestures.slice(0, Math.max(0, first.substep)) : gestures));
    const { qty } = recipe.ingredients[index];
    return { index, preparation: preparationFor(name, qty, before, first.text), phases };
  });
};
