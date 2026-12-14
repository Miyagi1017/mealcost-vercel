// Outils partagés par les minuteurs de l'accueil et de la page Minuteur.

export const formatCountdown = (seconds) => {
  const total = Math.max(0, Math.floor(seconds));
  const pad = (value) => String(value).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  const rest = `${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
};

const formatDuration = (seconds) => {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return minutes % 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes / 60} h`;
  return seconds % 60 ? `${minutes} min ${seconds % 60}` : `${minutes} min`;
};

export const cookingSteps = (recipe) =>
  recipe.steps.map(([title, detail, tip], index) => {
    const elements = recipe.cuisson.etapes[index].map(([label, heat, minutes]) => ({ label, heat, seconds: minutes * 60 }));
    const seconds = elements.reduce((sum, element) => sum + element.seconds, 0);
    return { title: `${index + 1}. ${title}`, detail, tip, elements, seconds, total: seconds ? formatDuration(seconds) : 'Préparation' };
  });

// Temps réel écoulé : le décompte reste juste même si l'onglet passe en arrière-plan.
export const everySecond = (tick) => {
  let last = Date.now();
  setInterval(() => {
    const elapsed = Math.floor((Date.now() - last) / 1000);
    if (elapsed < 1) return;
    last += elapsed * 1000;
    tick(elapsed);
  }, 250);
};

// Le rendu remplace les boutons : on rend le focus à celui qui l'avait.
export const keepFocus = (render) => {
  const action = document.activeElement?.getAttribute('onclick');
  render();
  if (action && document.activeElement === document.body) {
    document.querySelector(`[onclick="${action}"]`)?.focus({ preventScroll: true });
  }
};

// Un navigateur n'autorise le son qu'après un clic : le contexte est ouvert au premier.
let audio = null;
document.addEventListener('click', () => {
  try {
    audio ??= new AudioContext();
    audio.resume();
  } catch {
    audio = null;
  }
});

export const playChime = () => {
  if (!audio) return;
  const start = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(660, start);
  oscillator.frequency.exponentialRampToValueAtTime(880, start + 0.18);
  gain.gain.setValueAtTime(0.2, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.9);
};
