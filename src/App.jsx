import { useState } from 'react'
import './App.css'
import random  from 'random';
import { confession, kindLabel, label, sentence, testimony } from './phrases.js'


// https://www.shadertoy.com/view/4t3SWN
//random.use('toto');
//random.use('122333223');
function randomShuffle(unshuffled) {
  let shuffled = unshuffled
      .map((value) => ({ value, sort: random.float() }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ value }) => value);
  return shuffled;
}

function randomInt(min, max) {
  return Math.floor(random.float() * (max - min + 1)) + min;
}

function randomChoice(unshuffled) {
  return unshuffled[randomInt(0, unshuffled.length - 1)];
}

function setDifference(setA, setB) {
  let _difference = new Set(setA);
  for (const elem of setB) {
      _difference.delete(elem);
  }
  return _difference;
}

// Nombre de suspects : au plus 5, car il n'y a que 5 mobiles dans kinds_dict.
const SUSPECTS = 5;

// Chance d'essayer d'abord un trait (homme/femme, tatouage, chapeau, taille, intérieur)
// comme prochain indice ; plus c'est haut, plus il y en a dans l'énigme.
const TRAIT_CHANCE = 0.4;

// Les types d'indices. test reçoit les colonnes (les suspects) des valeurs citées :
// a === b veut dire « c'est la même personne ».
const RULES = [
    { type: "same", size: 2, test: (a, b) => a === b },
    { type: "different", size: 2, test: (a, b) => a !== b },
    { type: "oneOf", size: 3, test: (a, b, c) => (a === b) !== (a === c) },
    { type: "anyOf", size: 3, test: (a, b, c) => a === b || a === c },
    { type: "notBoth", size: 3, test: (a, b, c) => a !== b || a !== c },
];

// Un indice : [lignes, valeurs, test ou nom du trait, phrase]
function makeRelation(cells, test, type, table) {
    let items = cells.map(([i, j]) => ({ kind: chosenKinds[i], value: table[i][j] }));
    return [cells.map(([i]) => i), items.map(x => x.value), test, sentence(type, items)];
}

// Un trait vrai de la personne en [i, j]. « Red est un homme » est déjà sur sa fiche.
function randomTrait([i, j], table) {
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
function generateClues(table, tries = 10) {
    let best = null;
    for (let i = 0; i < tries; ++i) {
        let relations = [];
        let ranges = generateRange(table);
        let state = isSolved(ranges);
        while (!state.solved) {
            let cell = randomChoice(state.needs_clarification);
            let relation = random.float() < TRAIT_CHANCE ? randomTrait(cell, table) : randomFact(cell, table);
            if (relation === null || relations.some(old => old[3] === relation[3])) {
                continue;
            }
            let changed = updateRanges([relation], ranges);
            // Un trait qui n'apprend rien à ce stade n'est pas donné en indice.
            if (typeof relation[2] !== "function" && !changed) {
                continue;
            }
            relations.push(relation);
            while (updateRanges(relations, ranges));
            state = isSolved(ranges);
        }
        if (best === null || relations.length < best.length) {
            best = relations;
        }
    }
    return best;
}

const SAME = (j1, j2) => j1 === j2;
const DIFFERENT = (j1, j2) => j1 !== j2;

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
function testimonyRelation({ items }, isLie) {
    return [
        items.map(x => chosenKinds.indexOf(x.kind)),
        items.map(x => x.value),
        isLie ? DIFFERENT : SAME,
    ];
}

// Déduit tout ce qu'on peut des indices : "solved", "contradiction" ou "stuck".
function deduce(relations, table) {
    let ranges = generateRange(table);
    while (updateRanges(relations, ranges));
    let { solved, no_solutions } = isSolved(ranges);
    let impossible = no_solutions || ranges.some((row, i) => {
        let placed = row.filter(set => set.size === 1).map(set => [...set][0]);
        return new Set(placed).size !== placed.length
            || table[i].some(value => !row.some(set => set.has(value)));
    });
    return impossible ? "contradiction" : solved ? "solved" : "stuck";
}

// On suppose tour à tour que chaque suspect ment : la bonne hypothèse doit donner
// toute la grille, les autres doivent mener à une contradiction.
function isSolvable(relations, testimonies, culpritName, table) {
    return testimonies.every(({ name }) => {
        let spoken = testimonies.map(t => testimonyRelation(t, t.name === name));
        let expected = name === culpritName ? "solved" : "contradiction";
        return deduce([...spoken, ...relations], table) === expected;
    });
}

// Enlève un à un les indices dont la déduction peut se passer. Les traits sont
// essayés en dernier, pour en garder le plus possible.
function removeUselessRelations(relations, testimonies, culpritName, table) {
    let isTrait = (relation) => typeof relation[2] !== "function";
    let candidates = randomShuffle(relations).sort((a, b) => isTrait(a) - isTrait(b));
    let kept = relations;
    candidates.forEach(candidate => {
        let without = kept.filter(relation => relation !== candidate);
        if (isSolvable(without, testimonies, culpritName, table)) {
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

const Actor = {
    question: {
        isMan: {
            line: "Name", 
            lambda: (x,data) => (data['people'][x]['sex'] === "man") 
        },
        isWoman: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['sex'] !== "man") 
        },
        haveTatoo: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['tatoo'] === true) 
        },
        haveHat: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['hat'] === true) 
        },
        haveSize: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['size'] >= 170) 
        },
        isSmall: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['size'] < 170) 
        },
        isInside: {
            line: "Room",
            lambda: (x,data) => (data['room'][x]['inside'] === true)
        },
    }, 
    people:{
    "red": {
        sex: 'man',
        tatoo: true,        
        hat: true,
        size: 180        
    }, 
    "grey": {
        sex: 'man',
        tatoo: false,
        hat: true,        
        size: 160
    }, 
    "oliver": {
        sex: 'man',
        tatoo: false,
        size: 163
    },
    "pink": {
        sex: 'man',
        tatoo: true,
        size: 155

    }, 
    "brown": {
        sex: 'woman',
        tatoo: true,
        size: 170


    },
    "black":{
        sex: 'woman',
        tatoo: false,
        size: 150

    } , 
    "canary": {
        sex: 'woman',
        tatoo: false,
        size: 180
    }},
    room:{
      kitchen: {
        inside: true
      },
      saloon: {
        inside: true
      },
      balcony:{
        inside: false
      },
      chamber: {
        inside: true
      },
      pool: {
        inside: false
      },
      "home-cinema": {
        inside: true
      },
      "billard room": {
        inside: true
      },
      "train": {
        inside: false

      }, 
      "garage": {
        inside: true
      }
    }
}

let kinds_dict = {
  "Name": [
      "red", "grey", "oliver", "pink", "brown",
      "black", "canary" 
  ],
  "Room": [
      "kitchen", "saloon", "balcony", "chamber", "home-cinema",
      "pool", "billard room", "train", "garage"
  ],
  "Weapon": [
      "Gun", "Axe", "Sword", "Snake", "Knife",
      "Blowgun", "Poison", "String"
  ],
  "Motivation": [
      "robbing", "money", "love", "hate", "blackmail"
  ],
};
let kinds = Array.from(Object.keys(kinds_dict));
let chosenKinds = kinds.slice(0, 4);

// Tire une nouvelle énigme : table[catégorie][suspect] est la solution.
function newRiddle() {
  let byLabel = (kind) => (a, b) => label(kind, a).localeCompare(label(kind, b));
  let table = chosenKinds.map((kind) => randomShuffle(kinds_dict[kind]).slice(0, SUSPECTS));
  let name_row = chosenKinds.indexOf("Name");
  table[name_row].sort(byLabel("Name"));
  let names = table[name_row];
  let culprit = randomInt(0, names.length - 1);
  let testimonies = generateTestimonies(table, culprit);
  let relations = removeUselessRelations(generateClues(table), testimonies, names[culprit], table);
  return {
    relations,
    testimonies,
    // Triées par ordre alphabétique : dans l'ordre d'origine, elles donneraient la solution.
    options: table.map((row, y) => row.slice().sort(byLabel(chosenKinds[y]))),
  };
}

// grid[catégorie][suspect] : les noms sont connus, le reste est "" tant que rien n'est choisi
const emptyGrid = ({ options }) => (
  options.map((row, y) => (chosenKinds[y] === "Name" ? row : row.map(() => "")))
);

const Suspect = ({name, options, grid, index, onChange}) => {
  let { sex, size, tatoo, hat } = Actor.people[name];
  return (
    <section className="suspect">
      <div>
        <h2>{label("Name", name)}</h2>
        <p className="traits">
          <span>{sex === "man" ? "homme" : "femme"}, {(size / 100).toFixed(2).replace(".", ",")} m</span>
          {tatoo && <span className="tag">tatouage</span>}
          {hat && <span className="tag">chapeau</span>}
        </p>
      </div>
      {chosenKinds.map((kind, y) => kind !== "Name" && (
        <label key={kind}>
          <span>{kindLabel(kind)}</span>
          <select value={grid[y][index]} onChange={(e) => onChange(e.target.value, index, y)}>
            <option value="">?</option>
            {options[y].map((option) => (
              <option key={option} value={option}>{label(kind, option)}</option>
            ))}
          </select>
        </label>
      ))}
    </section>
  );
}

// true : indice respecté, false : contredit, null : pas encore vérifiable
function checkRelation([, values, func], grid) {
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

const clueClass = (valid) => (valid === null ? "" : valid ? "ok" : "wrong");

// Un témoignage doit être faux si on accuse son auteur, vrai sinon.
function checkTestimony(testimony, accused, grid) {
  return accused === null
    ? null
    : checkRelation(testimonyRelation(testimony, testimony.name === accused), grid);
}

// La solution est unique : si tout est rempli et cohérent, c'est gagné.
function isWon({ relations, testimonies }, grid, accused) {
  return accused !== null
    && grid.every((row) => !row.includes("") && new Set(row).size === row.length)
    && relations.every((relation) => checkRelation(relation, grid) === true)
    && testimonies.every((t) => checkTestimony(t, accused, grid) === true);
}

const Testimonies = ({testimonies, grid, accused, onAccuse}) => (
  <section className="panel">
    <h2>Témoignages</h2>
    <p className="hint">Le coupable ment, les autres disent la vérité. Qui accuses-tu&nbsp;?</p>
    <ul className="clues">
      {testimonies.map((t) => (
        <li key={t.name} className={"testimony " + clueClass(checkTestimony(t, accused, grid))}>
          <span className="words"><strong>{label("Name", t.name)} :</strong> « {t.text} »</span>
          <button type="button" className="accuse" aria-pressed={accused === t.name}
            aria-label={"Accuser " + label("Name", t.name)}
            onClick={() => onAccuse(accused === t.name ? null : t.name)}>
            {accused === t.name ? "Coupable" : "Accuser"}
          </button>
        </li>
      ))}
    </ul>
  </section>
)

const Victory = ({accused, grid}) => {
  let col = grid[chosenKinds.indexOf("Name")].indexOf(accused);
  let items = chosenKinds.map((kind, y) => ({ kind, value: grid[y][col] }));
  return (
    <section className="victory">
      <h2>Affaire résolue&nbsp;!</h2>
      <p>{confession(items)}</p>
    </section>
  );
}

const Clues = ({grid, relations, rooms}) => {
  let outside = rooms.filter((x) => !Actor.room[x].inside);
  return (
    <section className="panel">
      <h2>Indices</h2>
      {outside.length > 0 && (
        <p className="hint">À l&apos;extérieur : {outside.map((x) => label("Room", x)).join(", ")}.</p>
      )}
      <ul className="clues">
        {relations.map((relation, i) => (
          <li key={i} className={clueClass(checkRelation(relation, grid))}>
            <span className="words">{relation[3]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  const [riddle, setRiddle] = useState(newRiddle);
  const [grid, setGrid] = useState(() => emptyGrid(riddle));
  const [accused, setAccused] = useState(null);

  const onChange = (value, x, y) => {
    setGrid(grid.map((row, i) => (i === y ? row.map((old, j) => (j === x ? value : old)) : row)));
  };

  const restart = () => {
    let next = newRiddle();
    setRiddle(next);
    setGrid(emptyGrid(next));
    setAccused(null);
  };

  return (
    <>
      <header>
        <h1>Zebra</h1>
        <button type="button" onClick={restart}>Nouvelle énigme</button>
      </header>
      <main>
        <div role="status" className="status">
          {isWon(riddle, grid, accused) && <Victory accused={accused} grid={grid}/>}
        </div>
        <div className="suspects">
          {grid[chosenKinds.indexOf("Name")].map((name, i) => (
            <Suspect key={name} name={name} options={riddle.options} grid={grid} index={i} onChange={onChange}/>
          ))}
        </div>
        <div className="panels">
          <Testimonies testimonies={riddle.testimonies} grid={grid} accused={accused} onAccuse={setAccused}/>
          <Clues grid={grid} relations={riddle.relations} rooms={riddle.options[chosenKinds.indexOf("Room")]}/>
        </div>
      </main>
    </>
  )
}
