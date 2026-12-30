// Mode « Soirée mortelle » : où était chaque suspect, heure par heure ?
//
// La solution est un trajet par suspect : paths[suspect] = [pièce à 20 h, à 21 h, ...].
// Pour résoudre, on garde pour chaque suspect la liste des trajets encore possibles,
// et chaque indice raye ceux qu'il exclut, jusqu'à ce qu'il n'en reste qu'un.
import { Actor, WEAPONS } from './actors.js'
import { label, roomWords, weaponWords } from './phrases.js'
import { randomChoice, randomInt, randomShuffle } from './random.js'

const SUSPECTS = 5;
export const HOURS = [20, 21, 22, 23];

// Le plan : deux pièces côte à côte (pas en diagonale) communiquent.
export const PLAN = [
  ["kitchen", "saloon", "balcony"],
  ["garage", "billard room", "chamber"],
];
export const ROOMS = PLAN.flat();

const POSITION = Object.fromEntries(PLAN.flatMap((row, y) => row.map((room, x) => [room, { x, y }])));

// D'une heure à l'autre : rester sur place, ou aller dans une pièce voisine.
export function canMove(from, to) {
  let a = POSITION[from], b = POSITION[to];
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 1;
}

// Tous les trajets possibles d'une personne pendant la soirée.
const ALL_PATHS = HOURS.slice(1).reduce(
  (paths) => paths.flatMap((path) => ROOMS.filter((room) => canMove(path.at(-1), room)).map((room) => [...path, room])),
  ROOMS.map((room) => [room])
);

const at = (h) => `à ${HOURS[h]} h`;
const At = (h) => `À ${HOURS[h]} h`;
const name = (x) => label("Name", x);
const place = (room) => roomWords(room).place;

// ---------------------------------------------------------------- les indices
// Un indice :
//   text         la phrase
//   cells        les cases [suspect, heure] à connaître pour le vérifier
//   test(grid)   est-il vrai dans cette grille ?
//   prune(state) raye de state[suspect] les trajets qu'il exclut

// Un fait sur le trajet d'une seule personne ; hours : les heures dont il dépend.
function aboutPath(s, hours, ok, text) {
  return {
    text,
    cells: hours.map((h) => [s, h]),
    test: (grid) => ok(grid[s]),
    prune: (state) => { state[s] = state[s].filter(ok); },
  };
}

// Parmi `group`, entre min et max personnes sont dans `room` à l'heure h.
function aboutCount(group, h, room, min, max, text) {
  let here = (path) => path[h] === room;
  return {
    text,
    cells: group.map((s) => [s, h]),
    test: (grid) => {
      let n = group.filter((s) => here(grid[s])).length;
      return min <= n && n <= max;
    },
    prune: (state) => {
      let maybe = group.filter((s) => state[s].some(here));
      let sure = maybe.filter((s) => state[s].every(here));
      if (maybe.length < min || sure.length > max) {
        group.forEach((s) => { state[s] = []; });
      } else if (sure.length === max) {
        maybe.filter((s) => !sure.includes(s)).forEach((s) => { state[s] = state[s].filter((p) => !here(p)); });
      } else if (maybe.length === min) {
        maybe.forEach((s) => { state[s] = state[s].filter(here); });
      }
    },
  };
}

// a et b sont dans la même pièce à l'heure h (ou pas, si same est faux).
function aboutPair(a, b, h, same, text) {
  let keep = (state, s, other) => {
    let rooms = new Set(state[other].map((path) => path[h]));
    state[s] = state[s].filter((path) => (
      same ? rooms.has(path[h]) : rooms.size > 1 || !rooms.has(path[h])
    ));
  };
  return {
    text,
    cells: [[a, h], [b, h]],
    test: (grid) => (grid[a][h] === grid[b][h]) === same,
    prune: (state) => { keep(state, a, b); keep(state, b, a); },
  };
}

const TRAITS = [
  ["isMan", "un homme"],
  ["isWoman", "une femme"],
  ["haveTatoo", "quelqu'un avec un tatouage"],
  ["haveHat", "quelqu'un avec un chapeau"],
  ["haveSize", "quelqu'un qui mesure au moins 1,70 m"],
  ["isSmall", "quelqu'un qui mesure moins de 1,70 m"],
  ["isBrown", "quelqu'un aux cheveux bruns"],
  ["isBlond", "quelqu'un aux cheveux blonds"],
  ["isRedhead", "quelqu'un aux cheveux roux"],
  ["isGrey", "quelqu'un aux cheveux gris"],
  ["isOlder", "quelqu'un de 40 ans ou plus"],
  ["isYounger", "quelqu'un de moins de 40 ans"],
];

const COUNTS = ["il n'y avait personne", "il y avait une seule personne"];

// Tous les indices vrais qu'on peut donner, rangés par type.
function trueClues(names, paths, crime) {
  let everyone = names.map((_, s) => s);
  let hours = HOURS.map((_, h) => h);
  let pools = { at: [], notAt: [], same: [], apart: [], count: [], trait: [], never: [], still: [], left: [] };

  everyone.forEach((s) => {
    let who = name(names[s]), path = paths[s];
    hours.forEach((h) => {
      // Dire où était quelqu'un à l'heure du crime trahirait directement le menteur.
      if (h !== crime.hour) {
        pools.at.push(aboutPath(s, [h], (p) => p[h] === path[h], `${who} était ${place(path[h])} ${at(h)}.`));
      }
      ROOMS.filter((room) => room !== path[h]).forEach((room) => {
        pools.notAt.push(aboutPath(s, [h], (p) => p[h] !== room, `${who} n'était pas ${place(room)} ${at(h)}.`));
      });
      everyone.filter((other) => other > s).forEach((other) => {
        let same = paths[other][h] === path[h];
        pools[same ? "same" : "apart"].push(aboutPair(s, other, h, same,
          `${At(h)}, ${who} et ${name(names[other])} ${same ? "étaient" : "n'étaient pas"} dans la même pièce.`));
      });
      if (h > 0) {
        let moved = path[h] !== path[h - 1];
        pools.still.push(aboutPath(s, [h - 1, h], (p) => (p[h] !== p[h - 1]) === moved,
          `${who} ${moved ? "a changé" : "n'a pas changé"} de pièce entre ${HOURS[h - 1]} h et ${HOURS[h]} h.`));
        if (moved) {
          let from = path[h - 1], to = path[h];
          pools.left.push(aboutPath(s, hours, (p) => p.some((room, i) => room === from && p[i + 1] === to),
            `À un moment, ${who} a quitté ${roomWords(from).the} pour ${roomWords(to).the}.`));
        }
      }
    });
    ROOMS.filter((room) => !path.includes(room)).forEach((room) => {
      pools.never.push(aboutPath(s, hours, (p) => !p.includes(room), `${who} n'a jamais été ${place(room)}.`));
    });
  });

  hours.forEach((h) => ROOMS.forEach((room) => {
    if (h === crime.hour && room === crime.room) {
      return; // déjà dit dans le récit du crime
    }
    let present = everyone.filter((s) => paths[s][h] === room);
    let n = present.length;
    pools.count.push(aboutCount(everyone, h, room, n, n,
      `${At(h)}, ${COUNTS[n] ?? `il y avait ${n} personnes`} ${place(room)}.`));
    TRAITS.forEach(([trait, who]) => {
      let group = everyone.filter((s) => Actor.question[trait].lambda(names[s], Actor));
      if (present.some((s) => group.includes(s))) {
        pools.trait.push(aboutCount(group, h, room, 1, group.length, `${At(h)}, il y avait ${who} ${place(room)}.`));
      }
    });
  }));
  return pools;
}

// ------------------------------------------------------------- la résolution

// Déduit tout ce qu'on peut : "solved", "contradiction" ou "stuck".
function deduce(clues, count) {
  let state = Array.from({ length: count }, () => ALL_PATHS);
  let size = () => state.reduce((sum, paths) => sum + paths.length, 0);
  let before;
  do {
    before = size();
    for (const clue of clues) {
      clue.prune(state);
      if (state.some((paths) => paths.length === 0)) {
        return "contradiction";
      }
    }
  } while (size() < before);
  return size() === count ? "solved" : "stuck";
}

// Ce qu'on sait si le suspect `liar` est le coupable.
function hypothesis(liar, { names, crime, alibis }) {
  let { hour, room, store } = crime;
  return names.map((_, s) => (s === liar
    ? aboutPath(s, [], (p) => p[hour] === room && p.slice(0, hour).includes(store))
    : aboutPath(s, [], (p) => p[hour] === alibis[s].room && p[hour] !== room)));
}

// Chaque innocent accusé à tort doit mener à une contradiction, le coupable à la solution.
function isSolvable(clues, riddle, culprit) {
  let result = (s) => deduce([...hypothesis(s, riddle), ...clues], riddle.names.length);
  return result(culprit) === "solved"
    && riddle.names.every((_, s) => s === culprit || result(s) === "contradiction");
}

// --------------------------------------------------------------- le tirage

function randomPath() {
  let path = [randomChoice(ROOMS)];
  while (path.length < HOURS.length) {
    path.push(randomChoice(ROOMS.filter((room) => canMove(path.at(-1), room))));
  }
  return path;
}

// Une soirée où le coupable est seul sur le lieu du crime, après être passé prendre l'arme.
function randomCrime() {
  for (;;) {
    let paths = Array.from({ length: SUSPECTS }, randomPath);
    let culprit = randomInt(0, SUSPECTS - 1);
    let hour = randomInt(1, HOURS.length - 1);
    let room = paths[culprit][hour];
    let stores = paths[culprit].slice(0, hour).filter((x) => x !== room);
    if (stores.length > 0 && paths.every((path, s) => s === culprit || path[hour] !== room)) {
      return { paths, culprit, crime: { hour, room, store: randomChoice(stores), weapon: randomChoice(WEAPONS) } };
    }
  }
}

// Plus le poids est grand, plus ce type d'indice est fréquent.
const WEIGHTS = { at: 1, notAt: 1, same: 3, apart: 1, count: 3, trait: 4, never: 2, still: 2, left: 3 };

// Nombre d'énigmes tirées ; on garde celle qui a le moins d'indices.
const TRIES = 12;

export function newEvening() {
  let evenings = Array.from({ length: TRIES }, drawEvening);
  return evenings.reduce((best, x) => (x.clues.length < best.clues.length ? x : best));
}

function drawEvening() {
  let names = randomShuffle(Object.keys(Actor.people)).slice(0, SUSPECTS).sort((a, b) => name(a).localeCompare(name(b), "fr"));
  let { paths, culprit, crime } = randomCrime();
  let alibis = names.map((who, s) => {
    let room = s === culprit ? randomChoice(ROOMS.filter((x) => x !== crime.room)) : paths[s][crime.hour];
    return { name: who, room, text: `${At(crime.hour)}, j'étais ${place(room)}.` };
  });
  let riddle = { names, crime, alibis };

  // On ajoute des indices vrais jusqu'à pouvoir tout déduire...
  let pools = trueClues(names, paths, crime);
  Object.keys(pools).forEach((type) => { pools[type] = randomShuffle(pools[type]); });
  let bag = Object.entries(WEIGHTS).flatMap(([type, weight]) => Array(weight).fill(type));
  let clues = [];
  do {
    let clue = pools[randomChoice(bag)].pop();
    if (clue && !clues.some((old) => old.text === clue.text)) {
      clues.push(clue);
    }
  } while (!isSolvable(clues, riddle, culprit));

  // ... puis on enlève un à un ceux dont on peut se passer.
  randomShuffle(clues).forEach((candidate) => {
    let without = clues.filter((clue) => clue !== candidate);
    if (isSolvable(without, riddle, culprit)) {
      clues = without;
    }
  });
  return { ...riddle, clues, solution: { grid: paths, accused: names[culprit] } };
}

// -------------------------------------------- vérifier la grille du joueur
// grid[suspect][heure] = pièce, ou "" ; true / false / null (pas encore vérifiable)

export function checkClue(clue, grid) {
  return clue.cells.some(([s, h]) => grid[s][h] === "") ? null : clue.test(grid);
}

// Un alibi doit être faux si on accuse son auteur, vrai sinon.
export function checkAlibi({ crime, names }, alibi, accused, grid) {
  let room = grid[names.indexOf(alibi.name)][crime.hour];
  return accused === null || room === "" ? null : (room === alibi.room) === (alibi.name !== accused);
}

export const isBadMove = (path, h) => h > 0 && path[h] !== "" && path[h - 1] !== "" && !canMove(path[h - 1], path[h]);

// Les règles de l'affaire, écrites comme des indices.
export function crimeFacts({ names, crime }, accused, grid) {
  let { hour, room, store, weapon } = crime;
  let present = names.filter((_, s) => grid[s][hour] === room);
  let unknown = grid.some((path) => path[hour] === "");
  let alone = present.length > 1 || (accused !== null && present.some((x) => x !== accused)) ? false
    : unknown || accused === null ? null : present.length === 1;

  let before = accused === null ? [""] : grid[names.indexOf(accused)].slice(0, hour);
  let armed = before.includes(store) ? true : before.includes("") ? null : false;

  let moves = grid.some((path) => path.some((_, h) => isBadMove(path, h))) ? false
    : grid.flat().includes("") ? null : true;

  let the = weaponWords(weapon).the;
  return [
    { text: `Le crime a eu lieu ${at(hour)} ${place(room)}. Le coupable y était seul.`, valid: alone },
    { text: `L'arme du crime : ${the}, qui se trouvait ${place(store)}. Le coupable y est passé avant ${HOURS[hour]} h.`, valid: armed },
    { text: "D'une heure à l'autre, chacun reste sur place ou va dans une pièce voisine.", valid: moves },
  ];
}

export function isEveningWon(riddle, accused, grid) {
  return accused !== null
    && !grid.flat().includes("")
    && crimeFacts(riddle, accused, grid).every((fact) => fact.valid === true)
    && riddle.alibis.every((alibi) => checkAlibi(riddle, alibi, accused, grid) === true)
    && riddle.clues.every((clue) => checkClue(clue, grid) === true);
}

export function eveningConfession({ crime }, accused) {
  return `${name(accused)} a menti : ${at(crime.hour)}, ${name(accused)} était ${place(crime.room)} avec ${weaponWords(crime.weapon).the}.`;
}
