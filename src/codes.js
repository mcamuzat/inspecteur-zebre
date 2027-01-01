// Les codes secrets : chiffrer un message, et les opérations du décodeur.
import { randomShuffle } from './random.js'

// « À l'intérieur » -> « A L INTERIEUR » : les messages sont chiffrés sous cette forme.
export const normalize = (text) => text
  .normalize("NFD").replace(/\p{M}/gu, "").replace(/œ/gi, "oe").toUpperCase()
  .replace(/[^A-Z0-9]+/g, " ").trim();

// Pour comparer deux textes sans s'occuper des espaces.
export const letters = (text) => normalize(text).replaceAll(" ", "");

const reverse = (text) => [...text].reverse().join("");
const reverseWords = (text) => text.replace(/\S+/g, reverse);

// Fait avancer une lettre de step rangs dans l'alphabet ; le reste ne change pas.
const shiftLetter = (char, step) => {
  let first = char >= "a" ? 97 : 65;
  return String.fromCharCode((char.charCodeAt(0) - first + step % 26 + 26) % 26 + first);
};
const caesar = (text, step) => text.replace(/[A-Za-z]/g, (char) => shiftLetter(char, step));

// La clé n'avance que sur les lettres.
function vigenere(text, key, sign) {
  let steps = [...letters(key).replace(/\d/g, "")].map((char) => char.charCodeAt(0) - 65);
  let i = 0;
  return text.replace(/[A-Za-z]/g, (char) => shiftLetter(char, sign * steps[i++ % steps.length]));
}

// « ARC » n'a rien à mélanger : il faut au moins deux lettres différentes au milieu.
const canScramble = (word) => new Set(word.slice(1, -1)).size >= 2;
export const isScrambled = (text) => normalize(text).split(" ").some(canScramble);

// « COUTEAU » -> « CETUOAU »
function scrambleWord(word) {
  if (!canScramble(word)) {
    return word;
  }
  let middle = [...word.slice(1, -1)];
  let mixed;
  do {
    mixed = randomShuffle(middle).join("");
  } while (mixed === middle.join(""));
  return word[0] + mixed + word.at(-1);
}

const NATO = [
  "Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India", "Juliett",
  "Kilo", "Lima", "Mike", "November", "Oscar", "Papa", "Quebec", "Romeo", "Sierra", "Tango",
  "Uniform", "Victor", "Whiskey", "Xray", "Yankee", "Zulu",
];
const NATO_LETTERS = new Map([...NATO, "Alfa", "Juliet"].map((word) => [word.toUpperCase(), word[0]]));

// Chaque code reçoit un message déjà normalisé.
export const ENCODERS = {
  reverse,
  words: reverseWords,
  scramble: (text) => text.replace(/\S+/g, scrambleWord),
  caesar,
  base64: (text) => btoa(text),
  vigenere: (text, key) => vigenere(text, key, 1),
  nato: (text) => text.split(" ")
    .map((word) => [...word].map((char) => NATO[char.charCodeAt(0) - 65]).join(" ")).join(" / "),
};

// ------------------------------------------------------------- le décodeur

const fail = (message) => { throw new Error(message); };

const MORSE = new Map(Object.entries({
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..",
  J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
  S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...",
  8: "---..", 9: "----.",
}).map(([char, code]) => [code, char]));

// Des octets qui ne forment pas un texte lisible : ce n'était pas ce code-là.
function readBytes(bytes, message) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    return fail(message);
  }
}

// Une suite de chiffres de la base donnée, par paquets de size, avec ou sans espaces.
function readNumbers(text, digits, size, base, message) {
  let compact = text.replace(/\s/g, "");
  if (!digits.test(compact) || compact.length % size !== 0) {
    fail(message);
  }
  let groups = compact.match(new RegExp(`.{${size}}`, "g"));
  return readBytes(groups.map((group) => parseInt(group, base)), message);
}

function readBase64(text) {
  let message = "Ce n'est pas du Base64.";
  let binary;
  try {
    binary = atob(text);
  } catch {
    fail(message);
  }
  return readBytes([...binary].map((char) => char.charCodeAt(0)), message);
}

// Des mots séparés par des espaces, et des groupes séparés par « / ».
const readSymbols = (text, symbols, message) => text.trim().split(/\s*\/\s*/).map((group) => (
  group.split(/\s+/).map((symbol) => symbols.get(symbol.toUpperCase()) ?? fail(message)).join("")
)).join(" ");

const pickLetters = (text, position) => (
  text.match(/\p{L}+/gu)?.map((word) => word.at(position).toUpperCase()).join("")
  ?? fail("Il n'y a pas de mots ici.")
);

function readUrl(text) {
  try {
    return decodeURIComponent(text.replaceAll("+", " "));
  } catch {
    return fail("Ce n'est pas un texte encodé pour une adresse web.");
  }
}

// run(texte, réglage) rend le texte décodé, ou lève une Error dont le message s'affiche.
const TOOLS = [
  { id: "reverse", label: "Tout à l'envers", run: reverse },
  { id: "words", label: "Chaque mot à l'envers", run: reverseWords },
  { id: "caesar", label: "César", param: { label: "Décalage", type: "number", initial: "1" },
    run: (text, step) => caesar(text, -(Number.parseInt(step, 10) || 0)) },
  { id: "vigenere", label: "Vigenère", param: { label: "Clé", type: "text", initial: "" },
    run: (text, key) => (/[A-Z]/.test(letters(key)) ? vigenere(text, key, -1) : fail("Il faut une clé.")) },
  { id: "base64", label: "Base64", run: readBase64 },
  { id: "nato", label: "Alphabet international (Alpha, Bravo…)",
    run: (text) => readSymbols(text, NATO_LETTERS, "Ce n'est pas l'alphabet international.") },
  { id: "first", label: "Première lettre de chaque mot", run: (text) => pickLetters(text, 0) },
  { id: "last", label: "Dernière lettre de chaque mot", run: (text) => pickLetters(text, -1) },
  { id: "morse", label: "Morse", run: (text) => readSymbols(text, MORSE, "Ce n'est pas du morse.") },
  { id: "hex", label: "Hexadécimal",
    run: (text) => readNumbers(text, /^[0-9a-f]+$/i, 2, 16, "Ce n'est pas de l'hexadécimal.") },
  { id: "binary", label: "Binaire",
    run: (text) => readNumbers(text, /^[01]+$/, 8, 2, "Ce n'est pas du binaire.") },
  { id: "url", label: "Adresse web (%20)", run: readUrl },
];

export const OPERATIONS = TOOLS.map((tool) => ({
  ...tool,
  run: (text, param) => (text.trim() === "" ? fail("Il n'y a rien à décoder.") : tool.run(text, param)),
}));

const operation = (id) => OPERATIONS.find((tool) => tool.id === id);

// Le résultat de chaque étape : { text } ou { error }. Après une erreur, on s'arrête.
export function runSteps(input, steps) {
  let results = [];
  for (const { id, param } of steps) {
    try {
      results.push({ text: operation(id).run(results.at(-1)?.text ?? input, param) });
    } catch (error) {
      results.push({ error: error.message });
      break;
    }
  }
  return results;
}
