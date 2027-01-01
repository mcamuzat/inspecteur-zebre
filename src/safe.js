// Le coffre : trouver trois chiffres différents, A B C, avec trois essais et deux conditions.
// Repris du « Code secret » des posts Instagram : une seule solution, aucun indice inutile,
// et il faut tous les croiser.
import { randomChoice, randomShuffle } from './random.js'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const CODES = DIGITS.flatMap((a) => DIGITS.flatMap((b) => DIGITS.map((c) => [a, b, c])))
  .filter((code) => new Set(code).size === 3);

const NAMES = ["A", "B", "C"];
const evens = (code) => code.filter((x) => x % 2 === 0).length;

const CONDITIONS = [
  ...[[0, 1], [0, 2], [1, 2]].flatMap(([i, j]) => [
    { text: `${NAMES[i]} > ${NAMES[j]}`, ok: (n) => n[i] > n[j] },
    { text: `${NAMES[i]} < ${NAMES[j]}`, ok: (n) => n[i] < n[j] },
  ]),
  ...NAMES.flatMap((name, i) => [
    { text: `${name} est pair`, ok: (n) => n[i] % 2 === 0 },
    { text: `${name} est impair`, ok: (n) => n[i] % 2 === 1 },
  ]),
  { text: "Un seul chiffre est pair", ok: (n) => evens(n) === 1 },
  { text: "Un seul chiffre est impair", ok: (n) => evens(n) === 2 },
  ...[[0, 1, 2], [0, 2, 1], [1, 2, 0]].flatMap(([i, j, k]) => [
    { text: `${NAMES[i]} + ${NAMES[j]} < ${NAMES[k]}`, ok: (n) => n[i] + n[j] < n[k] },
    { text: `${NAMES[i]} + ${NAMES[j]} > ${NAMES[k]}`, ok: (n) => n[i] + n[j] > n[k] },
  ]),
  ...Array.from({ length: 28 }, (_, sum) => (
    { text: `A + B + C = ${sum}`, ok: (n) => n[0] + n[1] + n[2] === sum }
  )),
];

// Combien de chiffres de l'essai sont bien placés, et combien sont présents mais mal placés.
export function compare(guess, code) {
  let right = guess.filter((x, i) => x === code[i]).length;
  return { right, misplaced: guess.filter((x) => code.includes(x)).length - right };
}

function makeTry(digits, code) {
  let { right, misplaced } = compare(digits, code);
  let ok = (other) => {
    let result = compare(digits, other);
    return result.right === right && result.misplaced === misplaced;
  };
  return { digits, right, misplaced, ok };
}

const TRIES = 3;
const PICKED_CONDITIONS = 2;
const MIN_LEFT = 8; // deux indices seuls laissent toujours au moins 8 codes

const codesLeft = (clues) => CODES.filter((code) => clues.every((clue) => clue.ok(code))).length;
const isHard = (clues) => clues.every((a, i) => (
  clues.slice(i + 1).every((b) => codesLeft([a, b]) >= MIN_LEFT)
));

export function newSafe() {
  for (;;) {
    let code = randomChoice(CODES);
    let tries = Array.from({ length: TRIES }, () => makeTry(randomChoice(CODES), code));
    // Un essai donne un ou deux bons chiffres : zéro élimine trop, trois livrent le code.
    if (tries.some(({ right, misplaced }) => right + misplaced < 1 || right + misplaced > 2)) {
      continue;
    }
    let conditions = randomShuffle(CONDITIONS.filter(({ ok }) => ok(code))).slice(0, PICKED_CONDITIONS);
    let clues = [...tries, ...conditions];
    if (codesLeft(clues) === 1 && isHard(clues)
      && clues.every((clue) => codesLeft(clues.filter((other) => other !== clue)) > 1)) {
      return {
        code: code.join(""),
        tries: tries.map(({ digits, right, misplaced }) => ({ digits, right, misplaced })),
        conditions: conditions.map(({ text }) => text),
      };
    }
  }
}

// Les codes que les indices d'un coffre laissent possibles (pour les tests).
export const solveSafe = ({ tries, conditions }) => CODES.filter((code) => (
  tries.every(({ digits, right, misplaced }) => {
    let result = compare(digits, code);
    return result.right === right && result.misplaced === misplaced;
  }) && conditions.every((text) => CONDITIONS.find((condition) => condition.text === text).ok(code))
)).map((code) => code.join(""));
