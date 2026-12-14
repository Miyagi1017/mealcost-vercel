export const DIETS = {
  vegetarien: { label: 'Végétarien', short: 'Végé', tone: 'green' },
  vegan: { label: 'Vegan', short: 'Vegan', tone: 'green' },
  viande: { label: 'Viande', short: 'Viande', tone: 'rose' },
  poisson: { label: 'Poisson', short: 'Poisson', tone: 'blue' },
  'sans-gluten': { label: 'Sans gluten', short: 'Sans gluten', tone: 'amber' },
};

// La petite marge évite qu'un même prix (0,755 €) s'arrondisse à 0,75 sur une page et 0,76 sur l'autre.
export const formatEuro = (value) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Math.round(value * 100 + 1e-6) / 100);

export const formatNumber = (value) => {
  const rounded = Math.round(value * 100) / 100;
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(rounded);
};

export const formatTime = (minutes) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
};
