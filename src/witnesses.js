// Trois témoins extérieurs à l'affaire : chacun dit toujours vrai (fiable) ou ment toujours
// (mythomane), et on ne sait pas combien mentent.
import { dayNumber } from './daily.js'
import { sentence } from './phrases.js'
import { randomChoice, randomFloat, randomInt, randomShuffle } from './random.js'

// Premier jour avec des témoins ; ensuite, un jour sur deux.
export const WITNESSES_FROM = "2027-01-03";

export function hasWitnesses(day) {
  let n = dayNumber(day) - dayNumber(WITNESSES_FROM);
  return n >= 0 && n % 2 === 0;
}

// Premier jour avec des jumeaux ; ensuite, un jour à témoins sur deux.
export const TWINS_FROM = "2027-01-05";

export function hasTwins(day) {
  let n = dayNumber(day) - dayNumber(TWINS_FROM);
  return n >= 0 && n % 4 === 0;
}

export const CAST = [
  { icon: "🎩", name: "le majordome" },
  { icon: "👵", name: "la voisine" },
  { icon: "📮", name: "le facteur" },
  { icon: "🧹", name: "la concierge" },
  { icon: "🥖", name: "la boulangère" },
  { icon: "🚕", name: "le chauffeur" },
  { icon: "📜", name: "le notaire" },
  { icon: "💐", name: "la fleuriste" },
];
const COUNT = 3;

// Les jumeaux : l'un dit toujours vrai, l'autre ment toujours, et rien ne les distingue.
const TWINS = [{ icon: "🤵", name: "Castor" }, { icon: "🤵", name: "Pollux" }];
const TWIN_PLACES = [0, 1];

// Tous les classements possibles des trois témoins : true pour fiable.
const ALL_TRUTHS = Array.from({ length: 2 ** COUNT }, (_, n) => (
  Array.from({ length: COUNT }, (_, i) => (n >> i) % 2 === 1)
));

// Ceux qui restent possibles ; twins : les places des jumeaux, ou null.
const possibleTruths = (twins) => (
  twins ? ALL_TRUTHS.filter((truths) => truths[twins[0]] !== truths[twins[1]]) : ALL_TRUTHS
);

const liars = (truths) => truths.filter((x) => !x).length;

// Ce que peut dire un témoin. about : de qui il parle.
//  - others : combien d'autres témoins il cite ;
//  - test(truths, about) : sa phrase est-elle vraie ?
//  - when(truths, about) : pour un fait, la condition sous laquelle il l'affirme.
const SAYINGS = {
  fact: { others: 0, when: () => true, text: (fact) => `${fact}.` },
  ifHonest: { others: 1, when: (t, [a]) => t[a], text: (fact, a) => `Si ${a} dit vrai, alors ${lower(fact)}.` },
  ifLies: { others: 1, when: (t, [a]) => !t[a], text: (fact, a) => `Si ${a} ment, alors ${lower(fact)}.` },
  lies: { others: 1, test: (t, [a]) => !t[a], text: (a) => `${upper(a)} ment.` },
  honest: { others: 1, test: (t, [a]) => t[a], text: (a) => `${upper(a)} dit la vérité.` },
  same: { others: 2, test: (t, [a, b]) => t[a] === t[b],
    text: (a, b) => `${upper(a)} et ${b} disent vrai tous les deux, ou mentent tous les deux.` },
  implies: { others: 2, test: (t, [a, b]) => !t[a] || t[b], text: (a, b) => `Si ${a} dit vrai, ${b} aussi.` },
  oneLiar: { others: 0, test: (t) => liars(t) === 1, text: () => "Exactement un de nous trois ment." },
  twoLiars: { others: 0, test: (t) => liars(t) === 2, text: () => "Exactement deux de nous trois mentent." },
  someLiar: { others: 0, test: (t) => liars(t) >= 1, text: () => "Au moins un de nous trois ment." },
  allLiars: { others: 0, test: (t) => liars(t) === COUNT, text: () => "Nous mentons tous les trois." },
};
const WITH_FACT = ["fact", "ifHonest", "ifLies"];
const WITHOUT_FACT = Object.keys(SAYINGS).filter((type) => !WITH_FACT.includes(type));

const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
// « La personne qui… » en milieu de phrase ; un prénom garde sa majuscule.
const lower = (text) => text.replace(/^La personne/, "la personne");

// Ce que la phrase du témoin i apprend sur son fait, si les témoins sont classés ainsi :
// true, false, null (rien), ou undefined si ce classement est impossible.
function learn({ type, about }, i, truths) {
  let { test, when } = SAYINGS[type];
  if (test) {
    return test(truths, about) === truths[i] ? null : undefined;
  }
  if (when(truths, about)) {
    return truths[i];
  }
  return truths[i] ? null : undefined; // « si P, alors Q » est vrai dès que P est faux
}

// Les hypothèses que les phrases permettent : [{ truths, facts: [{ fact, holds }] }].
// Un témoin dont la phrase est null (voir classic.js) ne dit rien.
export const hypotheses = (sayings, twins = null) => possibleTruths(twins).flatMap((truths) => {
  let facts = [];
  for (const [i, saying] of sayings.entries()) {
    let holds = saying === null ? null : learn(saying, i, truths);
    if (holds === undefined) {
      return [];
    }
    if (holds !== null) {
      facts.push({ fact: saying.fact, holds });
    }
  }
  return [{ truths, facts }];
});

// --------------------------------------------------------------- le tirage

// Un fait sur deux catégories : rows, values, et s'il est vrai.
function randomFact(table, kinds, holds) {
  let [a, b] = randomShuffle(kinds.map((_, row) => row));
  let col = randomInt(0, table[0].length - 1);
  let other = holds ? col : randomChoice(table[0].map((_, x) => x).filter((x) => x !== col));
  let items = [{ kind: kinds[a], value: table[a][col] }, { kind: kinds[b], value: table[b][other] }];
  return { rows: [a, b], values: items.map(({ value }) => value), text: sentence("same", items).slice(0, -1) };
}

function randomSaying(i, truths, table, kinds) {
  let type = randomChoice(randomFloat() < 0.5 ? WITH_FACT : WITHOUT_FACT);
  let about = randomShuffle(truths.map((_, j) => j).filter((j) => j !== i)).slice(0, SAYINGS[type].others);
  if (WITH_FACT.includes(type)) {
    // Un menteur n'affirme que du faux ; un témoin fiable, sous condition, peut dire n'importe quoi.
    let holds = SAYINGS[type].when(truths, about) ? truths[i] : randomFloat() < 0.5;
    return { type, about, fact: randomFact(table, kinds, holds) };
  }
  return { type, about };
}

const MIN_CASES = 2;
const MAX_CASES = 4;

// Trois phrases qui tiennent ensemble, et qui ne disent pas à elles seules qui ment.
export function drawWitnesses(table, kinds, twinned = false) {
  let twins = twinned ? TWIN_PLACES : null;
  let cast = [...(twinned ? TWINS : []), ...randomShuffle(CAST)].slice(0, COUNT);
  // Trois sortes de phrases ; les jumeaux peuvent affirmer chacun un fait.
  let minTypes = twinned ? COUNT - 1 : COUNT;
  for (;;) {
    let truths = randomChoice(possibleTruths(twins));
    let sayings = truths.map((_, i) => randomSaying(i, truths, table, kinds));
    let cases = hypotheses(sayings, twins);
    let types = new Set(sayings.map(({ type }) => type));
    if (types.size < minTypes || !sayings.some(({ fact }) => fact)
      || cases.length < MIN_CASES || cases.length > MAX_CASES
      || !cases.some((one) => one.truths.every((x, i) => x === truths[i]))) {
      continue;
    }
    return {
      truths,
      ...(twins && { twins }),
      people: sayings.map((saying, i) => ({ ...cast[i], saying, text: textOf(sayings, i, cast) })),
    };
  }
}

function textOf(sayings, i, cast) {
  let { type, about, fact } = sayings[i];
  if (type === "lies" && about[0] === i - 1 && sayings[i - 1].type === "fact") {
    return "Pas du tout !";
  }
  let names = about.map((j) => cast[j].name);
  return SAYINGS[type].text(...(fact ? [fact.text] : []), ...names);
}

// ------------------------------------------------------ vérifier la grille

// Le fait est-il vrai dans la grille du joueur ? null si elle ne le dit pas encore.
function checkFact({ rows, values }, grid) {
  let [a, b] = rows.map((row, i) => grid[row].indexOf(values[i]));
  return a === -1 || b === -1 ? null : a === b;
}

// Une façon de classer les témoins colle-t-elle avec la grille (pleine) ?
export const agree = ({ people, twins }, grid) => hypotheses(people.map(({ saying }) => saying), twins)
  .some(({ facts }) => facts.every(({ fact, holds }) => checkFact(fact, grid) === holds));

// La phrase du témoin i colle-t-elle avec les notes (true, false ou null) et la grille ?
// true, false, ou null si on ne peut pas encore le dire.
export function checkSaying({ people, twins }, i, marks, grid) {
  let { saying } = people[i];
  // Les classements compatibles avec les notes du joueur.
  let results = possibleTruths(twins).filter((truths) => truths.every((x, j) => marks[j] === null || marks[j] === x))
    .map((truths) => {
      let holds = learn(saying, i, truths);
      if (holds === undefined || holds === null) {
        return holds === null;
      }
      let found = checkFact(saying.fact, grid);
      return found === null ? null : found === holds;
    });
  return results.every((x) => x === true) ? true : results.every((x) => x === false) ? false : null;
}

// Les notes du joueur, une fois le témoin i noté. Noter un jumeau note aussi l'autre, à l'inverse.
export function markWitness({ twins }, marks, i, mark) {
  let next = marks.with(i, mark);
  if (!twins?.includes(i)) {
    return next;
  }
  return next.with(twins.find((j) => j !== i), mark === null ? null : !mark);
}
