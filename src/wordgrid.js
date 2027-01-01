// La minigrille de mots cachés : « LE CODE SECRET EST COUTEAU ».
import { randomChoice } from './random.js'

export const GRID_SIZE = 10;
const SENTENCE = ["SECRET", "CODE", "EST", "LE"];
const DIRECTIONS = [[1, 0], [0, 1], [1, 1]]; // toujours à l'endroit
const ALPHABET = [..."AAABCDEEEEFGHIIJLLMNNOOPQRRSSTTUUV"];

const cellsOf = (length, [x, y], [dx, dy]) => (
  Array.from({ length }, (_, i) => [x + i * dx, y + i * dy])
);

// Combien de fois un mot se lit dans la grille (une liste de lignes de texte).
export function countWord(rows, word) {
  let count = 0;
  for (let y = 0; y < GRID_SIZE; ++y) {
    for (let x = 0; x < GRID_SIZE; ++x) {
      count += DIRECTIONS.filter((direction) => (
        cellsOf(word.length, [x, y], direction).every(([a, b], i) => rows[b]?.[a] === word[i])
      )).length;
    }
  }
  return count;
}

// Pose un mot au hasard, ou rend false s'il n'y a plus de place.
function place(grid, word) {
  let starts = DIRECTIONS.flatMap((direction) => (
    grid.flatMap((row, y) => row.map((_, x) => cellsOf(word.length, [x, y], direction)))
  ));
  let free = starts.filter((cells) => (
    cells.every(([x, y], i) => y < GRID_SIZE && x < GRID_SIZE && [null, word[i]].includes(grid[y][x]))
  ));
  if (free.length === 0) {
    return false;
  }
  randomChoice(free).forEach(([x, y], i) => { grid[y][x] = word[i]; });
  return true;
}

// word : le mot à trouver ; others : ceux qui ne doivent surtout pas se lire dans la grille.
// Tous en majuscules, sans accents ni espaces.
export function newWordGrid(word, others) {
  for (;;) {
    let grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
    let words = [word, ...SENTENCE].sort((a, b) => b.length - a.length);
    if (!words.every((w) => place(grid, w))) {
      continue;
    }
    let rows = grid.map((row) => row.map((char) => (
      char ?? randomChoice(ALPHABET)
    )).join(""));
    // « Arc » dans « marcher » : un mot contenu dans le bon n'est pas une fausse réponse.
    let unwanted = others.filter((other) => !word.includes(other));
    if (countWord(rows, word) === 1 && unwanted.every((other) => countWord(rows, other) === 0)) {
      return rows;
    }
  }
}
