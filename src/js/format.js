export const DIETS = {
  vegetarien: { label: 'Végétarien', short: 'Végé', tone: 'green' },
  vegan: { label: 'Vegan', short: 'Vegan', tone: 'green' },
  viande: { label: 'Viande', short: 'Viande', tone: 'rose' },
  poisson: { label: 'Poisson', short: 'Poisson', tone: 'blue' },
  'sans-gluten': { label: 'Sans gluten', short: 'Sans gluten', tone: 'amber' },
};

export const formatEuro = (value) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value);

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
