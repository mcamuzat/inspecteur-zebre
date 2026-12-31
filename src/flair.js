// Mode « Le flair » : on achète ses indices un par un, et on accuse dès qu'on en sait assez.
//
// On voit le type et le prix d'une carte avant de la prendre, pas ce qu'elle dit.
// Il suffit de trouver le coupable, son lieu, son arme et son mobile, en un seul essai.
import {
  DIFFERENT, RULES, SAME, chosenKinds, deduce, drawCase, makeRelation, randomTrait, testimonyRelation,
} from './classic.js'
import { traceText } from './phrases.js'
import { randomChoice, randomInt, randomShuffle } from './random.js'

// Le jeu de cartes : le prix de chaque type, et combien il y en a.
export const CARD_TYPES = [
  { type: "knows", title: "Connaissance", cost: 1, count: 5 },
  { type: "note", title: "Note d'enquête", cost: 2, count: 5 },
  { type: "trait", title: "Signalement", cost: 2, count: 6 },
  { type: "link", title: "Lien", cost: 3, count: 4 },
  { type: "print", title: "Empreinte", cost: 4, count: 3 },
  { type: "dna", title: "ADN", cost: 4, count: 3 },
];
const COSTS = Object.fromEntries(CARD_TYPES.map(({ type, cost }) => [type, cost]));

const NAME = chosenKinds.indexOf("Name");
// Pas de « ou pas les deux » (notBoth) : cette note n'apprend presque rien.
const NOTES = RULES.filter(({ type }) => ["oneOf", "anyOf"].includes(type));

const randomRows = (count, rows = chosenKinds.map((_, row) => row)) => randomShuffle(rows).slice(0, count);
const randomColumn = (table) => randomInt(0, table[0].length - 1);

function traceRelation(table, kind) {
  let row = chosenKinds.indexOf(kind), col = randomColumn(table);
  let value = table[row][col], person = table[NAME][col];
  return [[row, NAME], [value, person], SAME, traceText({ kind, value }), { kind, person }];
}

// Un fait vrai de chaque type, dans le format des indices de « L'enquête », ou null s'il
// faut retenter sa chance.
const DRAW = {
  knows: (table) => {
    let [a, b] = randomShuffle(table[0].map((_, col) => col));
    let [i, j] = randomRows(2);
    return makeRelation([[i, a], [j, b]], DIFFERENT, "knows", table);
  },
  note: (table) => {
    let { type, size, test } = randomChoice(NOTES);
    let cells = randomRows(size).map((row) => [row, randomColumn(table)]);
    return test(...cells.map(([, col]) => col)) ? makeRelation(cells, test, type, table) : null;
  },
  trait: (table) => randomTrait([randomInt(0, chosenKinds.length - 1), randomColumn(table)], table),
  // Sans prénom : une réponse directe, c'est le rôle des traces.
  link: (table) => {
    let col = randomColumn(table);
    let rows = randomRows(2, chosenKinds.map((_, row) => row).filter((row) => row !== NAME));
    return makeRelation(rows.map((row) => [row, col]), SAME, "same", table);
  },
  print: (table) => traceRelation(table, "Weapon"),
  dna: (table) => traceRelation(table, "Room"),
};

// « A était en B » et « B était en A » : la même carte.
const sameCard = (a, b) => a[2] === b[2] && a[1].slice().sort().join() === b[1].slice().sort().join();

function drawCards(table) {
  let cards = [];
  CARD_TYPES.forEach(({ type, count }) => {
    let last = cards.length + count;
    while (cards.length < last) {
      let relation = DRAW[type](table);
      if (relation && !cards.some((card) => sameCard(card.relation, relation))) {
        cards.push({ type, relation });
      }
    }
  });
  return cards;
}

export const costOf = (cards) => cards.reduce((sum, { type }) => sum + COSTS[type], 0);

// Ces cartes suffisent-elles ? Tous les innocents sont écartés, et il ne reste
// qu'un lieu, une arme et un mobile pour le coupable.
export function isEnough(cards, { table, culprit, testimonies }) {
  let relations = cards.map((card) => card.relation);
  return testimonies.every(({ name }, col) => {
    let spoken = testimonies.map((t) => testimonyRelation(t, t.name === name));
    let { status, ranges } = deduce([...spoken, ...relations], table);
    return col === culprit
      ? ranges.every((row) => row[col].size === 1)
      : status === "contradiction";
  });
}

const PLAYERS = 9;
const MIN_BEST = 5;
const MAX_AVERAGE = 40;

// Deux repères pour juger un score. average : ce que dépense un joueur qui prend les
// cartes au hasard (la médiane). best : le moins qu'on ait trouvé en sachant ce qu'elles
// disent, donc presque impossible à égaler sans chance.
function findPar(cards, riddle) {
  let costs = [], best = Infinity;
  for (let i = 0; i < PLAYERS; ++i) {
    let order = randomShuffle(cards);
    // Une carte de plus n'enlève jamais rien : on peut chercher par moitiés.
    let low = 0, high = order.length;
    while (low < high) {
      let middle = (low + high) >> 1;
      if (isEnough(order.slice(0, middle), riddle)) {
        high = middle;
      } else {
        low = middle + 1;
      }
    }
    let hand = order.slice(0, low);
    costs.push(costOf(hand));
    hand.slice().sort((a, b) => COSTS[b.type] - COSTS[a.type]).forEach((card) => {
      let without = hand.filter((other) => other !== card);
      if (isEnough(without, riddle)) {
        hand = without;
      }
    });
    best = Math.min(best, costOf(hand));
  }
  return { best, average: costs.sort((a, b) => a - b)[PLAYERS >> 1] };
}

export function newFlair() {
  for (;;) {
    let riddle = drawCase();
    let cards = drawCards(riddle.table);
    if (!isEnough(cards, riddle)) {
      continue;
    }
    let par = findPar(cards, riddle);
    // Ni donnée en deux cartes, ni à acheter en entier.
    if (par.best >= MIN_BEST && par.average <= MAX_AVERAGE) {
      let { testimonies, solution, options } = riddle;
      return { cards, testimonies, solution, options, par };
    }
  }
}

// Ce qu'on voit au dos d'une carte : les catégories dont elle parle.
export const backOf = ({ relation }) => (
  relation[4] ? [relation[4].kind] : chosenKinds.filter((_, row) => relation[0].includes(row))
);

// 3 étoiles : plus près du meilleur score que du hasard ; 2 : au moins aussi bien que le hasard.
export const starsFor = (cost, { best, average }) => (
  cost <= (best + average) / 2 ? 3 : cost <= average ? 2 : 1
);

// L'accusation telle qu'elle est notée sur la fiche de l'accusé, ou null s'il manque quelque chose.
export function accusation(accused, grid) {
  let col = grid[NAME].indexOf(accused);
  let values = grid.map((row) => row[col]);
  return col === -1 || values.includes("") ? null : values;
}

export function isRight({ solution }, accused, grid) {
  let values = accusation(accused, grid);
  return values !== null && accused === solution.accused
    && values.every((value, y) => value === solution.grid[y][solution.grid[NAME].indexOf(accused)]);
}
