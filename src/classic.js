// Mode « L'enquête » : tirer une énigme et vérifier la grille du joueur.
import { Actor, WEAPONS } from './actors.js'
import { confession, label, sentence, testimony, traceText } from './phrases.js'
import { randomChoice, randomFloat, randomInt, randomShuffle } from './random.js'
import { CODES, codeOfDay, makeSecret } from './secret.js'
import { agree, drawWitnesses, hasTwins, hasWitnesses, hypotheses } from './witnesses.js'

function setDifference(setA, setB) {
  let _difference = new Set(setA);
  for (const elem of setB) {
      _difference.delete(elem);
  }
  return _difference;
}

// Nombre de suspects : au plus 5, car il n'y a que 5 mobiles dans kinds_dict.
const SUSPECTS = 5;

// Chance d'essayer d'abord un trait (homme/femme, cheveux, âge, taille, chapeau, intérieur...)
// comme prochain indice ; plus c'est haut, plus il y en a dans l'énigme.
const TRAIT_CHANCE = 0.4;

// Premier jour avec les traces (empreintes, ADN) et les « X connaît Y ». Les énigmes
// du jour d'avant restent tirées comme avant.
export const TRACES_FROM = "2027-01-01";

// Nombre de « X connaît la personne qui... » proposés au départ ; ceux dont la déduction
// peut se passer sont enlevés ensuite. Plus c'est haut, plus il en reste.
const KNOWS = 4;

// Les types d'indices. test reçoit les colonnes (les suspects) des valeurs citées :
// a === b veut dire « c'est la même personne ».
export const RULES = [
    { type: "same", size: 2, test: (a, b) => a === b },
    { type: "different", size: 2, test: (a, b) => a !== b },
    { type: "oneOf", size: 3, test: (a, b, c) => (a === b) !== (a === c) },
    { type: "anyOf", size: 3, test: (a, b, c) => a === b || a === c },
    { type: "notBoth", size: 3, test: (a, b, c) => a !== b || a !== c },
];

// Un indice : [lignes, valeurs, test ou nom du trait, phrase]
export function makeRelation(cells, test, type, table) {
    let items = cells.map(([i, j]) => ({ kind: chosenKinds[i], value: table[i][j] }));
    return [cells.map(([i]) => i), items.map(x => x.value), test, sentence(type, items)];
}

// Un trait vrai de la personne en [i, j]. « Red est un homme » est déjà sur sa fiche.
export function randomTrait([i, j], table) {
    let traits = Object.keys(Actor.question).filter(trait => {
        let { line, lambda } = Actor.question[trait];
        return line !== chosenKinds[i] && lambda(table[chosenKinds.indexOf(line)][j], Actor);
    });
    let trait = traits.length > 0 ? randomChoice(traits) : null;
    return trait ? makeRelation([[i, j]], trait, trait, table) : null;
}

// Un fait vrai qui cite la case [i, j] et d'autres catégories, dans le désordre.
function randomFact([i, j], table) {
    let rule = randomChoice(RULES);
    let others = randomShuffle(chosenKinds.map((_, row) => row).filter(row => row !== i))
        .slice(0, rule.size - 1)
        .map(row => [row, randomInt(0, table[row].length - 1)]);
    let cells = randomShuffle([[i, j], ...others]);
    return rule.test(...cells.map(([, col]) => col)) ? makeRelation(cells, rule.test, rule.type, table) : null;
}

// table[catégorie][suspect] est la solution. On ajoute des faits vrais, un par un,
// jusqu'à ce que la déduction remplisse la grille. Le meilleur de plusieurs essais est gardé.
// known : ce que le joueur sait déjà par ailleurs (les traces et les « connaît »).
function generateClues(table, known = [], tries = 10) {
    let best = null;
    for (let i = 0; i < tries; ++i) {
        let relations = [];
        let ranges = generateRange(table);
        while (updateRanges(known, ranges));
        let state = isSolved(ranges);
        while (!state.solved) {
            let cell = randomChoice(state.needs_clarification);
            let relation = randomFloat() < TRAIT_CHANCE ? randomTrait(cell, table) : randomFact(cell, table);
            if (relation === null || relations.some(old => old[3] === relation[3])) {
                continue;
            }
            let changed = updateRanges([relation], ranges);
            // Un trait qui n'apprend rien à ce stade n'est pas donné en indice.
            if (typeof relation[2] !== "function" && !changed) {
                continue;
            }
            relations.push(relation);
            while (updateRanges([...known, ...relations], ranges));
            state = isSolved(ranges);
        }
        if (best === null || relations.length < best.length) {
            best = relations;
        }
    }
    return best;
}

export const SAME = (j1, j2) => j1 === j2;
export const DIFFERENT = (j1, j2) => j1 !== j2;

// Chaque suspect dit avoir vu quelqu'un quelque part, ou avec une arme.
// Le coupable ment, les autres disent la vérité.
function generateTestimonies(table, culprit) {
    let rows = Object.fromEntries(chosenKinds.map((kind, i) => [kind, table[i]]));
    let columns = rows.Name.map((_, col) => col);
    let testimonies = [];
    rows.Name.forEach((name, speaker) => {
        let text, items;
        do {
            let seen_kind = randomChoice(["Room", "Weapon"]);
            let who_kind = randomChoice(["Name", "Weapon", "Motivation"].filter(kind => kind !== seen_kind));
            // On ne témoigne pas sur soi-même.
            let who_col = randomChoice(columns.filter(col => col !== speaker));
            let seen_col = speaker === culprit
                ? randomChoice(columns.filter(col => col !== who_col))
                : who_col;
            items = [
                { kind: who_kind, value: rows[who_kind][who_col] },
                { kind: seen_kind, value: rows[seen_kind][seen_col] },
            ];
            text = testimony(...items);
        } while (testimonies.some(t => t.text === text));
        testimonies.push({ name, items, text });
    });
    return testimonies;
}

// Un témoignage vu comme un indice : « même personne », ou l'inverse s'il est faux.
export function testimonyRelation({ items }, isLie) {
    return [
        items.map(x => chosenKinds.indexOf(x.kind)),
        items.map(x => x.value),
        isLie ? DIFFERENT : SAME,
    ];
}

// Déduit tout ce qu'on peut des indices. status : "solved", "contradiction" ou "stuck" ;
// ranges[catégorie][suspect] : les valeurs encore possibles.
export function deduce(relations, table) {
    let ranges = generateRange(table);
    // Une case vide le restera : inutile de continuer.
    while (updateRanges(relations, ranges) && ranges.every(row => row.every(set => set.size > 0)));
    let { solved, no_solutions } = isSolved(ranges);
    let impossible = no_solutions || ranges.some((row, i) => {
        let placed = row.filter(set => set.size === 1).map(set => [...set][0]);
        return new Set(placed).size !== placed.length
            || table[i].some(value => !row.some(set => set.has(value)));
    });
    return { status: impossible ? "contradiction" : solved ? "solved" : "stuck", ranges };
}

// Une empreinte sur une arme, un ADN dans un lieu, ou les deux (chez deux suspects).
// Un indice comme « c'est la même personne », avec en plus la personne à dessiner.
function generateTraces(table, { items }) {
    let name_row = chosenKinds.indexOf("Name");
    // Une trace sur ce que cite le menteur le trahirait tout de suite.
    let told = items.map(x => x.value);
    let kinds = randomChoice([["Weapon"], ["Room"], ["Weapon", "Room"]]);
    let taken = [];
    return kinds.map(kind => {
        let row = chosenKinds.indexOf(kind);
        let col = randomChoice(table[row].map((_, col) => col)
            .filter(col => !taken.includes(col) && !told.includes(table[row][col])));
        taken.push(col);
        let value = table[row][col], person = table[name_row][col];
        return [[row, name_row], [value, person], SAME, traceText({ kind, value }), { kind, person }];
    });
}

// « Ruby connaît la personne qui avait la hache » : ce n'est donc pas Ruby.
function generateKnows(table) {
    let relations = [];
    while (relations.length < KNOWS) {
        let [i, i2] = randomShuffle(chosenKinds.map((_, row) => row));
        let [j, j2] = randomShuffle(table[i].map((_, col) => col));
        let relation = makeRelation([[i, j], [i2, j2]], DIFFERENT, "knows", table);
        if (!relations.some(old => old[3] === relation[3])) {
            relations.push(relation);
        }
    }
    return relations;
}

// On suppose tour à tour que chaque suspect ment : la bonne hypothèse doit donner
// toute la grille, les autres doivent mener à une contradiction.
// cases : les façons de classer les témoins, à essayer elles aussi. Une seule est la bonne.
const NO_WITNESSES = [{ isTrue: true, relations: [] }];

// Les hypothèses à essayer : ce qu'on y suppose, et ce que la déduction doit donner.
const listCases = (testimonies, culpritName, cases) => testimonies.flatMap(({ name }) => {
    let spoken = testimonies.map(t => testimonyRelation(t, t.name === name));
    return cases.map(({ isTrue, relations }) => ({
        assumed: [...spoken, ...relations],
        expected: name === culpritName && isTrue ? "solved" : "contradiction",
    }));
});

function isSolvable(relations, hypotheses, table) {
    let failed = hypotheses.findIndex(({ assumed, expected }) => (
        deduce([...assumed, ...relations], table).status !== expected
    ));
    // Celle qui vient d'échouer a des chances d'échouer encore : on commencera par elle.
    if (failed > 0) {
        hypotheses.unshift(...hypotheses.splice(failed, 1));
    }
    return failed === -1;
}

// Ce que les phrases des témoins apprennent, pour chaque façon de les classer.
const witnessCases = ({ people, truths, twins }) => hypotheses(people.map(({ saying }) => saying), twins).map((one) => ({
    isTrue: one.truths.every((x, i) => x === truths[i]),
    relations: one.facts.map(({ fact, holds }) => [fact.rows, fact.values, holds ? SAME : DIFFERENT]),
}));

// Enlève un à un les indices dont la déduction peut se passer. Les traits sont
// essayés en dernier, pour en garder le plus possible. Les traces (known) restent toujours.
function removeUselessRelations(relations, testimonies, culpritName, table, known = [], cases = NO_WITNESSES) {
    let tries = listCases(testimonies, culpritName, cases);
    // Les « connaît » passent encore après les traits : sinon il n'en resterait presque jamais.
    let rank = ([, , test]) => (test === DIFFERENT ? 2 : typeof test !== "function" ? 1 : 0);
    let candidates = randomShuffle(relations).sort((a, b) => rank(a) - rank(b));
    let kept = relations;
    candidates.forEach(candidate => {
        let without = kept.filter(relation => relation !== candidate);
        if (isSolvable([...known, ...without], tries, table)) {
            kept = without;
        }
    });
    return kept;
}

function isSolved(ranges) {
    let needs_clarification = [];
    let no_solutions = false;
    let solved = true;

    // On ajoute une condition si 
    for (let i = 0, n = ranges.length; i < n; ++i) {
        let rng = ranges[i];
        for (let j = 0, m = rng.length; j < m; ++j) {
            let rs = rng[j];
            // si aucune solution on quite la boucle 
            if (rs.size === 0) {
                no_solutions = true;
                solved = false;
                break;
            }

            // si plus d'une solution on rajoute une
            else if (rs.size > 1) {
                solved = false;
                needs_clarification.push([i, j]);
            }
        }
        if (no_solutions) {
            break;
        }
    }
    return { solved, no_solutions, needs_clarification };
}

// Ce que le joueur sait au départ : tout est possible, sauf les noms, écrits sur les fiches.
function generateRange(table) {
    return table.map((row, i) => row.map(value => new Set(chosenKinds[i] === "Name" ? [value] : row)));
}

function setIntersection(setA, setB) {
  let _intersection = new Set();
  for (const elem of setB) {
      if (setA.has(elem)) {
          _intersection.add(elem);
      }
  }
  return _intersection;
}

// Règles de base de la grille : une valeur déjà placée est barrée ailleurs sur sa
// ligne, et une valeur qui n'a plus qu'une case possible y est placée.
function eliminate(rns) {
  let changed = false;

  rns.forEach(rn => {
      let classified_words = new Set();
      rn.forEach((set_of_words) => {
          if (set_of_words.size === 1) {
              classified_words.add(set_of_words.keys().next().value);
          }
      });
      let word_to_cols = {};
      rn.forEach((set_of_words, n_col) => {
          if (set_of_words.size !== 1) {
              let prev_length = set_of_words.size;
              set_of_words = setDifference(set_of_words, classified_words);
              rn[n_col] = set_of_words;
              changed |= prev_length != set_of_words.size;
              set_of_words.forEach(word => {
                  if (word_to_cols[word] == undefined) {
                      word_to_cols[word] = new Set();
                  }
                  word_to_cols[word].add(n_col);
              });
          }
      });
      for (const word in word_to_cols) {
          let cols = word_to_cols[word];
          if (cols.size === 1) {
              let x = rn[cols.keys().next().value];
              if (x.size != 1) {
                  x.clear();
                  x.add(word);
                  changed = true;
              }
          }
      }
  });
  return changed;
}

// « La personne qui avait la hache est une femme » :
//  - la hache ne peut pas être chez un suspect qui ne peut plus être une femme ;
//  - une fois la hache placée, ce suspect ne peut plus être un homme.
function updateTrait(ins, wns, trait, ranges) {
  let { line, lambda } = Actor.question[trait];
  let word_row = ranges[ins[0]];
  let trait_row = ranges[chosenKinds.indexOf(line)];
  let word = wns[0];
  let changed = eliminate([word_row, trait_row]);

  word_row.forEach((words, col) => {
      if (words.has(word) && ![...trait_row[col]].some(x => lambda(x, Actor))) {
          word_row[col] = setDifference(words, [word]);
          changed = true;
      }
  });
  let cols = word_row.map((_, col) => col).filter(col => word_row[col].has(word));
  if (cols.length === 1) {
      let possible = trait_row[cols[0]];
      let kept = new Set([...possible].filter(x => lambda(x, Actor)));
      if (kept.size !== possible.size) {
          trait_row[cols[0]] = kept;
          changed = true;
      }
  }
  return changed;
}

function updateRange(wns, rns, cmp) {
  let changed = eliminate(rns);
  let new_rns = [];
  for (let i = 0, n = wns.length; i < n; ++i) {
      let wn = wns[i];
      let rn = rns[i];
      let new_rn = [];
      for (let xs of rn) {
          let new_set = new Set();
          for (let x of xs) {
              if (x != wn) {
                  new_set.add(x);
              }
          }
          new_rn.push(new_set);
      }
      new_rns.push(new_rn);
  }

  let pairs = [];
  for (let i = 0, n = wns.length; i < n; ++i) {
      let wn = wns[i];
      let rn = rns[i];
      let new_pairs = [];
      let break_condition = true;
      rn.forEach((setn, cn) => {
          if (setn.has(wn)) {
              break_condition = false;
              if (pairs.length === 0) {
                  pairs = [[]];
              }
              pairs.forEach(v => {
                  new_pairs.push([...v, cn]);
              });
          }
      });
      pairs = new_pairs;
      if (break_condition) {
          break;
      }
  }
  pairs.forEach(pair => {
      if (cmp(...pair)) {
          for (let i = 0, n = new_rns.length; i < n; ++i) {
              let nrn = new_rns[i];
              let cn = pair[i];
              let wn = wns[i];
              nrn[cn].add(wn);
          }
      }
  });
  for (let i = 0, n = rns.length; i < n; ++i) {
      let rn = rns[i];
      let new_rn = new_rns[i];
      for (let j = 0, m = rn.length; j < m; ++j) {
          let prev_length = rn[j].size;
          rn[j] = setIntersection(rn[j], new_rn[j]);
          changed |= prev_length != rn[j].size;
      }
  }
  return changed;
}

function updateRanges(relations, ranges) {
  let changed = false;
  relations.forEach(relation => {
      let [ins, wns, callable_object, _] = relation;
      if (typeof callable_object !== "function") {
          changed |= updateTrait(ins, wns, callable_object, ranges);
          return;
      }
      changed |= updateRange(
          wns,
          ins.map(i => ranges[i]),
          callable_object
        );
  });
  return changed;
}

let kinds_dict = {
  "Name": Object.keys(Actor.people),
  "Room": Object.keys(Actor.room),
  "Weapon": WEAPONS,
  "Motivation": [
      "robbing", "money", "love", "hate", "blackmail"
  ],
};
let kinds = Array.from(Object.keys(kinds_dict));
export const chosenKinds = kinds.slice(0, 4);

// Une affaire, sans ses indices : table[catégorie][suspect] est la solution.
export function drawCase() {
  let byLabel = (kind) => (a, b) => label(kind, a).localeCompare(label(kind, b), "fr"); // « fr » : même ordre chez tout le monde
  let table = chosenKinds.map((kind) => randomShuffle(kinds_dict[kind]).slice(0, SUSPECTS));
  let name_row = chosenKinds.indexOf("Name");
  table[name_row].sort(byLabel("Name"));
  let names = table[name_row];
  let culprit = randomInt(0, names.length - 1);
  let testimonies = generateTestimonies(table, culprit);
  // Triées par ordre alphabétique : dans l'ordre d'origine, elles donneraient la solution.
  let options = table.map((row, y) => row.slice().sort(byLabel(chosenKinds[y])));
  return { table, culprit, testimonies, options, solution: { grid: table, accused: names[culprit] } };
}

// Tous les ordres possibles d'une liste.
const permutations = (list) => (list.length === 0 ? [[]] : list.flatMap((x, i) => (
  permutations(list.filter((_, j) => j !== i)).map((rest) => [x, ...rest])
)));
const ORDERS = permutations(Array.from({ length: SUSPECTS }, (_, i) => i));

// Une autre grille serait-elle possible si le témoin muet se taisait ? On les essaie toutes, une
// catégorie après l'autre, en s'arrêtant dès qu'un indice est contredit.
export function hasOtherSolution({ relations, testimonies, witnesses, solution }, mute = null) {
  let sayings = witnesses.people.map((person, i) => (i === mute ? { saying: null } : person));
  let search = (grid, accused, y) => {
    if (relations.some((relation) => checkRelation(relation, grid) === false)
      || testimonies.some((t) => checkTestimony(t, accused, grid) === false)) {
      return false;
    }
    if (y === grid.length) {
      return agree({ ...witnesses, people: sayings }, grid) && (accused !== solution.accused
        || grid.some((row, i) => row.some((value, x) => value !== solution.grid[i][x])));
    }
    return ORDERS.some((order) => (
      search(grid.with(y, order.map((x) => solution.grid[y][x])), accused, y + 1)
    ));
  };
  let names = solution.grid[0];
  let start = [names, ...solution.grid.slice(1).map((row) => row.map(() => ""))];
  return names.some((accused) => search(start, accused, 1));
}

// Nombre de trios de témoins essayés avant de changer d'affaire.
const WITNESS_TRIES = 20;

// Une énigme, avant d'en coder un indice.
function drawRiddle(day, witnessed, twinned) {
  let { table, culprit, testimonies, options, solution } = drawCase();
  let withTraces = day === null || day >= TRACES_FROM;
  let traces = withTraces ? generateTraces(table, testimonies[culprit]) : [];
  let knows = withTraces ? generateKnows(table) : [];
  let clues = [...knows, ...generateClues(table, [...traces, ...knows])];
  let who = solution.accused;
  let kept = removeUselessRelations(clues, testimonies, who, table, traces);
  let riddle = { relations: [...traces, ...kept], testimonies, solution, options };
  if (!witnessed) {
    return riddle;
  }
  for (let i = 0; i < WITNESS_TRIES; ++i) {
    let witnesses = drawWitnesses(table, chosenKinds, twinned);
    let cases = witnessCases(witnesses);
    // Une énigme complète sans eux : on enlève ce que les témoins permettent de savoir.
    let fewer = removeUselessRelations(kept, testimonies, who, table, traces, cases);
    let candidate = { ...riddle, relations: [...traces, ...fewer], witnesses };
    if (fewer.length < kept.length
      && isSolvable(candidate.relations, listCases(testimonies, who, cases), table)
      && witnesses.people.every((_, j) => hasOtherSolution(candidate, j))) {
      return candidate;
    }
  }
  return drawRiddle(day, witnessed, twinned);
}

// Tire une nouvelle énigme. day : le jour de l'énigme du jour, rien pour une partie libre.
// code, witnessed, twinned : pour les imposer, dans les tests.
export function newRiddle(
  day = null,
  code = day === null ? randomChoice(CODES) : codeOfDay(day),
  witnessed = day === null ? randomFloat() < 0.5 : hasWitnesses(day),
  twinned = day === null ? randomFloat() < 0.5 : hasTwins(day),
) {
  for (;;) {
    let riddle = drawRiddle(day, witnessed, twinned);
    if (code === null) {
      return riddle;
    }
    let secret = makeSecret(code, riddle, chosenKinds);
    if (secret !== null) {
      return { ...riddle, secret };
    }
  }
}

// L'état de chaque indice ; celui qui est encore codé ne dit rien.
export const checkClues = ({ relations, secret }, grid, decoded) => relations.map((relation, i) => (
  secret?.index === i && !decoded ? null : checkRelation(relation, grid)
));

// cells[catégorie][suspect] = { value, out } : le choix du joueur ("" s'il hésite encore)
// et les valeurs qu'il a barrées. Les noms sont connus dès le départ.
export const emptyCells = ({ options }) => (
  options.map((row, y) => row.map((x) => ({ value: chosenKinds[y] === "Name" ? x : "", out: [] })))
);

// true : indice respecté, false : contredit, null : pas encore vérifiable
export function checkRelation([, values, func], grid) {
    let columns = values.map((value) => {
        for (const row of grid) {
            let x = row.indexOf(value);
            if (x !== -1) {
                return x;
            }
        }
        return -1;
    });
    if (columns.includes(-1)) {
        return null;
    }
    if (typeof func === "function") {
        return func(...columns);
    }
    let { line, lambda } = Actor.question[func];
    let value = grid[chosenKinds.indexOf(line)][columns[0]];
    return value === "" ? null : lambda(value, Actor);
}

// Un témoignage doit être faux si on accuse son auteur, vrai sinon.
export function checkTestimony(testimony, accused, grid) {
  return accused === null
    ? null
    : checkRelation(testimonyRelation(testimony, testimony.name === accused), grid);
}

// La solution est unique : si tout est rempli et cohérent, c'est gagné.
export function isWon({ relations, testimonies, witnesses }, grid, accused) {
  return accused !== null
    && grid.every((row) => !row.includes("") && new Set(row).size === row.length)
    && relations.every((relation) => checkRelation(relation, grid) === true)
    && testimonies.every((t) => checkTestimony(t, accused, grid) === true)
    && (!witnesses || agree(witnesses, grid));
}

// Le mot de la fin, une fois l'affaire résolue
export function verdict(accused, grid) {
  let col = grid[chosenKinds.indexOf("Name")].indexOf(accused);
  return confession(chosenKinds.map((kind, y) => ({ kind, value: grid[y][col] })));
}
