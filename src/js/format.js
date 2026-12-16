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

// Attributs src et srcset d'une photo : le navigateur prend la plus petite version assez nette
// pour la place qu'elle occupe (sizes). Photos locales : versions WebP de scripts/optimize-images.mjs.
// Wikimedia et Unsplash : leurs propres vignettes. Les autres adresses restent telles quelles.
export const photoSources = (url) => {
  const set = (small, large, smallWidth = 480) => ({ src: large, srcset: `${small} ${smallWidth}w, ${large} 960w` });
  if (/^\/images\/.+\.jpe?g$/i.test(url)) {
    const base = url.replace(/\.jpe?g$/i, '');
    return set(`${base}-480.webp`, `${base}-960.webp`);
  }
  if (/^https:\/\/(upload|thumb)\.wikimedia\.org\/.+\/thumb\/.+\/960px-/.test(url)) {
    return set(url.replace('/960px-', '/500px-'), url, 500);
  }
  if (/^https:\/\/images\.unsplash\.com\/.+[?&]w=\d+/.test(url)) {
    return set(url.replace(/([?&]w=)\d+/, '$1480'), url.replace(/([?&]w=)\d+/, '$1960'));
  }
  return { src: url, srcset: '' };
};

// Même chose, prêt à placer dans une balise <img>.
export const photo = (url) => {
  const attr = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const { src, srcset } = photoSources(url);
  return srcset ? `src="${attr(src)}" srcset="${attr(srcset)}"` : `src="${attr(src)}"`;
};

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
