// Étapes d'une recette avec leurs minuteurs (durées : src/data/cuisson.js).

export const formatDuration = (seconds) => {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return minutes % 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes / 60} h`;
  return seconds % 60 ? `${minutes} min ${seconds % 60}` : `${minutes} min`;
};

export const cookingSteps = (recipe) =>
  recipe.steps.map(([title, detail, tip], index) => {
    const elements = recipe.cuisson.etapes[index].map(([label, heat, minutes]) => ({ label, heat, seconds: Math.round(minutes * 60) }));
    const seconds = elements.reduce((sum, element) => sum + element.seconds, 0);
    return { title: `${index + 1}. ${title}`, detail, tip, elements, seconds, total: seconds ? formatDuration(seconds) : 'Préparation' };
  });
