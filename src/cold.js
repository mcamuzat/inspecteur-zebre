// Mode « L'affaire classée » : un mot d'un vieux dossier est effacé, mais on sait que
// l'inspecteur a trouvé le coupable. Quel mot le lui a permis ?
import { Actor } from './actors.js'
import { label, sentence } from './phrases.js'
import { randomChoice, randomInt, randomShuffle } from './random.js'
import { CAST } from './witnesses.js'

const COUNT = 3; // trois suspects, trois témoins
const PLACES = Array.from({ length: COUNT }, (_, i) => i);
export const ERASED = "▓▓▓";

const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// « porte un chapeau », « est une femme »…
const TRAITS = Object.keys(Actor.question).filter((trait) => Actor.question[trait].line === "Name");
const describe = (trait) => sentence(trait, [{ kind: "Name", value: "x" }]).slice(2, -1);

// Un cas : { culprit, truths }, le coupable et qui dit vrai. Il y en a 24.
const ALL_CASES = PLACES.flatMap((culprit) => Array.from({ length: 2 ** COUNT }, (_, n) => (
  { culprit, truths: PLACES.map((i) => (n >> i) % 2 === 1) }
)));

// Ce que dit un témoin.
//  - slot : la nature du mot qu'on peut effacer (voir WORDS), null s'il n'y en a pas ;
//  - test(cas, mot, autre, people) : sa phrase est-elle vraie ?
//  - text(mot, autre) : la phrase, avec un des deux autres témoins si other est vrai.
const SAYINGS = {
  guilty: { slot: "suspect", test: ({ culprit }, x) => culprit === x, text: (x) => `Le coupable, c'est ${x}.` },
  innocent: { slot: "suspect", test: ({ culprit }, x) => culprit !== x, text: (x) => `Ce n'est pas ${x}.` },
  ifHonest: { slot: "suspect", other: true, test: ({ culprit, truths }, x, a) => !truths[a] || culprit === x,
    text: (x, a) => `Si ${a} dit vrai, le coupable est ${x}.` },
  ifLies: { slot: "suspect", other: true, test: ({ culprit, truths }, x, a) => truths[a] || culprit === x,
    text: (x, a) => `Si ${a} ment, le coupable est ${x}.` },
  trait: { slot: "trait", test: ({ culprit }, x, _, people) => Actor.question[x].lambda(people[culprit], Actor),
    text: (x) => `Le coupable ${x}.` },
  lies: { slot: "witness", test: ({ truths }, x) => !truths[x], text: (x) => `${upper(x)} ment.` },
  honest: { slot: "witness", test: ({ truths }, x) => truths[x], text: (x) => `${upper(x)} dit la vérité.` },
  liars: { slot: "number", test: ({ truths }, x) => truths.filter((t) => !t).length === x,
    text: (x) => `Parmi nous trois, le nombre de menteurs est ${x}.` },
};

const TRAIT_WORDS = 4;

// Les mots que le témoin i a pu dire, et comment on les écrit.
const WORDS = {
  suspect: { list: () => PLACES, write: (x, { people }) => label("Name", people[x]) },
  witness: { list: (i) => PLACES.filter((j) => j !== i), write: (x, { witnesses }) => witnesses[x].name },
  number: { list: () => [0, 1, 2, 3], write: (x) => String(x) },
  // Un trait que tous ont, ou que personne n'a, n'apprendrait rien.
  trait: {
    list: (_, people) => randomShuffle(TRAITS.filter((trait) => {
      let count = people.filter((name) => Actor.question[trait].lambda(name, Actor)).length;
      return count > 0 && count < COUNT;
    })).slice(0, TRAIT_WORDS),
    write: describe,
  },
};

function randomSaying(i, people) {
  let type = randomChoice(Object.keys(SAYINGS));
  let words = WORDS[SAYINGS[type].slot].list(i, people);
  let other = SAYINGS[type].other ? randomChoice(PLACES.filter((j) => j !== i)) : null;
  return { type, words, word: randomChoice(words), other };
}

// Les cas que trois phrases permettent : un témoin dit vrai exactement quand sa phrase est vraie.
const casesFor = (sayings, people) => ALL_CASES.filter((one) => (
  sayings.every(({ type, word, other }, i) => SAYINGS[type].test(one, word, other, people) === one.truths[i])
));

// Ce que donne chaque mot possible à la place du mot effacé : les coupables possibles.
// status : "none" (impossible), "many" (on hésite) ou "one" (on sait).
function tryWords(sayings, erased, people) {
  return sayings[erased].words.map((word) => {
    let cases = casesFor(sayings.with(erased, { ...sayings[erased], word }), people);
    let culprits = PLACES.filter((x) => cases.some(({ culprit }) => culprit === x));
    return { cases, culprits, status: culprits.length === 0 ? "none" : culprits.length === 1 ? "one" : "many" };
  });
}

// Le nombre de cas à examiner, et un peu plus pour les phrases avec « si ».
const difficulty = (sayings, results) => (
  results.reduce((sum, { cases }) => sum + cases.length, results.length)
  + 2 * sayings.filter(({ other }) => other !== null).length
);

const AFFAIRS = [
  "Le collier volé", "Le tableau disparu", "Le testament déchiré", "La recette secrète", "La montre en or",
  "Le violon brisé", "Le coffre vide", "La lettre anonyme", "Le train de nuit", "Le gâteau empoisonné",
  "La statue fêlée", "Le perroquet muet",
];

// Le seul suspect que les deux autres témoins citent serait presque toujours la réponse :
// on la trouverait sans réfléchir.
function isGivenAway(sayings, erased, word) {
  let cited = sayings.filter(({ type }, i) => i !== erased && SAYINGS[type].slot === "suspect").map((x) => x.word);
  return SAYINGS[sayings[erased].type].slot === "suspect" && cited.length > 0 && cited.every((x) => x === word);
}

// Un dossier au hasard, ou null s'il ne convient pas.
function drawFile() {
  let people = randomShuffle(Object.keys(Actor.people)).slice(0, COUNT)
    .sort((a, b) => label("Name", a).localeCompare(label("Name", b), "fr"));
  let sayings = PLACES.map((i) => randomSaying(i, people));
  let erased = randomInt(0, COUNT - 1);
  let results = tryWords(sayings, erased, people);
  let known = results.filter(({ status }) => status === "one");
  if (known.length !== 1 || known[0].cases.length !== 1 || !results.some(({ status }) => status === "many")
    || new Set(sayings.map(({ type }) => type)).size === 1
    || isGivenAway(sayings, erased, sayings[erased].words[results.indexOf(known[0])])) {
    return null;
  }

  let witnesses = randomShuffle(CAST).slice(0, COUNT);
  let { slot } = SAYINGS[sayings[erased].type];
  let write = (x) => WORDS[slot].write(x, { people, witnesses });
  let textOf = ({ type, word, other }, isErased) => {
    let words = WORDS[SAYINGS[type].slot];
    return SAYINGS[type].text(
      isErased ? ERASED : words.write(word, { people, witnesses }), other === null ? null : witnesses[other].name,
    );
  };
  return {
    title: randomChoice(AFFAIRS),
    year: randomInt(1925, 1989),
    people,
    witnesses: witnesses.map((witness, i) => ({ ...witness, text: textOf(sayings[i], i === erased) })),
    erased,
    slot,
    words: sayings[erased].words.map(write),
    results: results.map(({ culprits, status }) => ({ status, culprits: culprits.map((x) => people[x]) })),
    answer: { culprit: people[known[0].culprits[0]], word: results.indexOf(known[0]), truths: known[0].cases[0].truths },
    difficulty: difficulty(sayings, results),
  };
}

// --------------------------------------------------------- les trois dossiers

export const FILES = 3;
const MIN_SPREAD = 5; // écart de difficulté entre le premier et le dernier

function drawFileAbout(slot) {
  for (;;) {
    let file = drawFile();
    if (file?.slot === slot) {
      return file;
    }
  }
}

// Des mots effacés de nature différente, et pas deux fois le même coupable ni le même titre.
export function newColdCases() {
  let allDifferent = (values) => new Set(values).size === FILES;
  for (;;) {
    let files = randomShuffle(Object.keys(WORDS)).slice(0, FILES).map(drawFileAbout)
      .sort((a, b) => a.difficulty - b.difficulty);
    if (files.at(-1).difficulty - files[0].difficulty >= MIN_SPREAD
      && allDifferent(files.map(({ answer }) => answer.culprit)) && allDifferent(files.map(({ title }) => title))) {
      return { files, solution: { accused: null, grid: files.map(solved) } };
    }
  }
}

// ---------------------------------------------------------- les réponses du joueur
// Une ligne par dossier : [coupable, mot, état, puis une note par mot possible].
// état : "" (pas encore répondu), "wrong" ou "ok" ; mot : sa place dans words, en texte.

export const CULPRIT = 0, WORD = 1, STATE = 2, NOTES = 3;

const solved = ({ answer, results }) => (
  [answer.culprit, String(answer.word), "ok", ...results.map(({ status }) => status)]
);

export const emptyFiles = ({ files }) => files.map(({ words }) => (
  Array.from({ length: NOTES + words.length }, () => ({ value: "", out: [] }))
));

export const isRightAnswer = ({ answer }, row) => (
  row[CULPRIT] === answer.culprit && row[WORD] === String(answer.word)
);

export const areAllSolved = ({ files }, grid) => (
  files.every((file, i) => grid[i][STATE] === "ok" && isRightAnswer(file, grid[i]))
);

// Une réponse fausse compte comme une fausse piste (voir useGame.js).
export const checkAnswers = (_, grid) => grid.map((row) => ({ ok: true, wrong: false })[row[STATE]] ?? null);

// Change une case d'un dossier. Changer sa réponse efface l'avis sur la précédente.
export const setCell = (cells, file, column, value) => cells.map((row, i) => (i !== file ? row : row.map((cell, j) => {
  if (j === column) {
    return { ...cell, value };
  }
  return j === STATE && column < STATE ? { ...cell, value: "" } : cell;
})));
