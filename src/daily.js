// L'énigme du jour : numéro, série de jours réussis et texte à partager.
// Un jour s'écrit "2026-12-30", à l'heure locale du joueur.

export const MODES = { classic: "L'enquête", evening: "Soirée mortelle", flair: "Le flair", cold: "L'affaire classée" };

const URL = "https://mcamuzat.github.io/inspecteur-zebre/";
const FIRST_DAY = "2026-12-30"; // l'énigme n°1

const pad = (n) => String(n).padStart(2, "0");

export const dayKey = (date = new Date()) => (
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
);

// Une date seule est lue en UTC : chaque jour dure bien 24 h, même au changement d'heure.
export const dayNumber = (day) => (Date.parse(day) - Date.parse(FIRST_DAY)) / 86400000 + 1;

// ----------------------------------------------------------------- la série
// { count, last } : count jours réussis de suite, jusqu'au jour last

export const NO_STREAK = { count: 0, last: null };

export function addWin(streak, day) {
  if (streak.last === null) {
    return { count: 1, last: day };
  }
  let gap = dayNumber(day) - dayNumber(streak.last);
  if (gap <= 0) {
    return streak; // l'autre énigme de ce jour a déjà compté
  }
  return { count: gap === 1 ? streak.count + 1 : 1, last: day };
}

// La série reste en vie tant qu'on peut encore jouer aujourd'hui.
export const currentStreak = ({ count, last }, today) => (
  last !== null && dayNumber(today) - dayNumber(last) <= 1 ? count : 0
);

// ---------------------------------------------------------------- le partage

export function formatTime(seconds) {
  let h = Math.floor(seconds / 3600), min = Math.floor(seconds / 60) % 60, s = seconds % 60;
  return h > 0 ? `${h} h ${pad(min)}` : min > 0 ? `${min} min ${pad(s)}` : `${s} s`;
}

// Un carré rouge par fausse piste, puis le vert de la victoire.
const squares = (mistakes) => (mistakes <= 8 ? "🟥".repeat(mistakes) : `🟥×${mistakes} `) + "🟩";

// result : le score du mode, à la place du temps et des fausses pistes
export const shareText = ({ day, mode, elapsed, mistakes, streak, result }) => [
  `🦓 Inspecteur Zèbre n°${dayNumber(day)} · ${MODES[mode]}`,
  `${result ?? `⏱️ ${formatTime(elapsed)} · ${squares(mistakes)}`} · 🔥 ${streak}`,
  URL,
].join("\n");

// ------------------------------------------------------------- la sauvegarde

const PREFIX = "inspecteur-zebre:";

// Navigation privée ou stockage plein : on joue quand même, sans sauvegarde.
export function load(key) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key));
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // voir load
  }
}
