// L'indice codé de « L'enquête » : quel code chaque jour, quel indice, et la bonne réponse.
import { Actor } from './actors.js'
import { ENCODERS, isScrambled, letters, normalize } from './codes.js'
import { dayNumber } from './daily.js'
import { complement, label } from './phrases.js'
import { randomChoice, randomInt, randomShuffle, withSeed } from './random.js'
import { newSafe } from './safe.js'
import { GRID_SIZE, newWordGrid } from './wordgrid.js'
import { spellWith } from './wordlist.js'

// Premier jour avec un indice codé. Les énigmes du jour d'avant restent comme elles étaient.
export const CODES_FROM = "2027-01-02";

// Le nom de chaque code, donné par la première aide.
export const CODE_NAMES = {
  reverse: "la phrase entière est écrite à l'envers",
  words: "chaque mot est écrit à l'envers, mais les mots sont dans l'ordre",
  scramble: "dans chaque mot, les lettres sont mélangées, sauf la première et la dernière",
  caesar: "c'est un code César, où chaque lettre est décalée d'autant de rangs dans l'alphabet",
  base64: "c'est du Base64",
  vigenere: "c'est un code de Vigenère : un César dont le décalage suit les lettres de la clé",
  grid: "c'est une grille de mots cachés : la phrase commence par « Le code secret est… »",
  nato: "c'est l'alphabet international : Alpha pour A, Bravo pour B…",
  safe: "c'est un coffre à trois chiffres, tous différents",
  list: "une seule lettre compte dans chaque mot : la première, ou alors la dernière",
};
export const CODES = Object.keys(CODE_NAMES);

// -------------------------------------------------------------- la rotation

const MIN_GAP = 5; // jours entre deux parutions d'un même code

const isFarEnough = (order, previous) => order.every((code, i) => (
  !previous.includes(code) || i + CODES.length - previous.indexOf(code) >= MIN_GAP
));

// Les dix codes, mélangés par tranche de dix jours. null avant CODES_FROM.
export function codeOfDay(day) {
  let n = dayNumber(day) - dayNumber(CODES_FROM);
  if (n < 0) {
    return null;
  }
  return withSeed("codes", () => {
    let order = [];
    for (let block = 0; block <= Math.floor(n / CODES.length); ++block) {
      let next;
      do {
        next = randomShuffle(CODES);
      } while (!isFarEnough(next, order));
      order = next;
    }
    return order[n % CODES.length];
  });
}

// -------------------------------------------------------- l'indice et son code

const HIDDEN = "🔐";

// Ce que cite un indice, sauf les prénoms : [{ kind, value }]
const citedBy = ([rows, values], kinds) => (
  values.map((value, i) => ({ kind: kinds[rows[i]], value })).filter(({ kind }) => kind !== "Name")
);

const word = ({ kind, value }) => letters(label(kind, value));

// Ce qu'on peut demander quand les lettres sont mélangées : pas « arc », qui resterait lisible.
const askable = (relation, kinds) => (
  citedBy(relation, kinds).filter(({ kind, value }) => isScrambled(label(kind, value)))
);

// Tout l'indice est chiffré.
function encodeSentence(code, [, , , text], names) {
  let message = normalize(text);
  let secret = { answer: letters(message) };
  if (code === "caesar") {
    return { ...secret, cipher: ENCODERS.caesar(message, randomInt(1, 25)) };
  }
  if (code === "vigenere") {
    let byAge = names.slice().sort((a, b) => Actor.people[a].age - Actor.people[b].age);
    let [key, who] = randomChoice([[byAge[0], "jeune"], [byAge.at(-1), "âgé"]]);
    return {
      ...secret,
      cipher: ENCODERS.vigenere(message, label("Name", key)),
      note: `La clé est le prénom du suspect le plus ${who}.`,
    };
  }
  return { ...secret, cipher: ENCODERS[code](message) };
}

// Seule une valeur est cachée, article compris : « avait la 🔐 » dirait déjà quelque chose.
function encodeWord(code, [, , , text], item, options) {
  let secret = {
    answer: word(item), item, masked: text.replaceAll(complement(item), HIDDEN),
  };
  if (code === "grid") {
    let others = options.filter((value) => value !== item.value).map((value) => word({ ...item, value }));
    return { ...secret, grid: newWordGrid(secret.answer, others) };
  }
  if (code === "safe") {
    let { code: answer, ...safe } = newSafe();
    return { ...secret, answer, safe };
  }
  let list = spellWith(secret.answer);
  return list && { ...secret, cipher: list.join(", ") };
}

const WORD_CODES = ["grid", "safe", "list"];

// Cache un des indices, ou rend null si aucun ne convient à ce code.
// kinds : les catégories, dans l'ordre des lignes de options.
export function makeSecret(code, { relations, options }, kinds) {
  let candidates = randomShuffle(relations.map((relation, index) => ({ relation, index })))
    .filter(({ relation }) => !relation[4]); // ni empreinte ni ADN
  if (WORD_CODES.includes(code)) {
    for (const { relation, index } of candidates) {
      let item = randomShuffle(citedBy(relation, kinds))
        .find((x) => code !== "grid" || word(x).length <= GRID_SIZE);
      let secret = item && encodeWord(code, relation, item, options[kinds.indexOf(item.kind)]);
      if (secret) {
        return { code, index, ...secret };
      }
    }
    return null;
  }

  candidates = candidates.filter(({ relation }) => !/\d/.test(relation[3]));
  if (code === "scramble") {
    candidates = candidates.filter(({ relation }) => askable(relation, kinds).length > 0);
  }
  if (code === "nato") { // un mot par lettre : autant prendre la phrase la plus courte
    candidates.sort((a, b) => letters(a.relation[3]).length - letters(b.relation[3]).length);
  }
  if (candidates.length === 0) {
    return null;
  }
  let { relation, index } = candidates[0];
  let secret = { code, index, ...encodeSentence(code, relation, options[kinds.indexOf("Name")]) };
  return code === "scramble" ? { ...secret, item: randomChoice(askable(relation, kinds)) } : secret;
}

// ---------------------------------------------------------------- la réponse

// Le décodeur affiche-t-il le message ?
export const isDecoded = ({ answer }, text) => letters(text) === answer;

// La réponse tapée à la main : « couteau », « le couteau », « Dans la cuisine », ou « 407 ».
export function isGuess({ item, safe, answer }, text) {
  if (safe) {
    return text.replace(/\D/g, "") === answer;
  }
  let phrase = complement(item);
  return [label(item.kind, item.value), phrase, phrase.replace(/^(dans|sur|à|par|pour) /, "")]
    .some((accepted) => letters(accepted) === letters(text));
}
