import { useState } from 'react'
import './App.css'
import random  from 'random';
import { kindLabel, label, sentence } from './phrases.js'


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

// Chance d'essayer d'abord un trait (homme/femme, tatouage, chapeau, taille, intérieur)
// comme prochain indice ; plus c'est haut, plus il y en a dans l'énigme.
const TRAIT_CHANCE = 0.85;

function generateRiddle(
  table,
  level,
  tries = 10) {
  if (level < 1 || level > 20) {
      return null;
  }
  let table_wo_left = table.map(row => row.slice(1, row.length));

  // nbsOfAttributes (fixed)
  let n_attributes = table_wo_left.length;
  let m_objects = table_wo_left[0].length;

  let changed = true;
  if (level >= 19 && m_objects === 2) {
      return null;
  }

  else if (m_objects <= 1 || n_attributes <= 0 || tries <= 0) {
      return null;
  }
  // si impair get the center
  let rules_for_relations = generateRules(m_objects, level);

  
  let min_solutions = [];
  let min_relations = null;
  let relations = [];
  let solutions = [];

  // boucle 
  while (true) {
      // On transforme tout en set ?
      let ranges = generateRange(table_wo_left);
      
      relations = [];
      solutions = [];
      let fail = false;
      while (fail === false) {
          let { solved, no_solutions, needs_clarification } = isSolved(ranges);

          solutions = [ranges];
          // on essaye d'avoir un solution 
          if (solved || min_relations != null && relations.length >= min_relations.length) {
              tries -= 1;
              if (min_relations == null || relations.length < min_relations.length) {
                  min_relations = relations;
                  min_solutions = solutions;
              }
              if (tries > 0) {
                  fail = true;
                  continue;
              }
          }
          // on a tous essayé
          if (tries <= 0) {
              relations = removeUselessRelations(min_relations, table_wo_left);
              solutions = min_solutions;
              break;
          }
          if (no_solutions || needs_clarification.length === 0) {
              fail = true;
              continue;
          }
          let itemIndex = randomInt(0, needs_clarification.length - 1);
          let item = needs_clarification.pop(itemIndex);
          let i = item[0], j = item[1];
          let next2_i = null, next2_j = null;
          if (level >= 2 && needs_clarification.length > 0) {
              let next2_item = randomChoice(needs_clarification);
              next2_i = next2_item[0];
              next2_j = next2_item[1];
          }
          let neighbours = [];
          let right_neighbours = [];
          for (let dj = -1; dj <= 1; ++dj) {
              if (j + dj < 0 || j + dj >= m_objects) {
                  continue;
              }
              for (let new_i = 0; new_i < n_attributes; ++new_i) {
                  if (new_i === i && dj === 0) {
                      continue;
                  }
                  let new_item = [new_i, j + dj];
                  neighbours.push(new_item);
                  if (level >= 2 && dj === 1) {
                      right_neighbours.push(new_item);
                  }
              }
          }
          if (neighbours.length === 0) {
              continue;
          }
          let next_item = randomChoice(neighbours);
          let next_i = next_item[0];
          let next_j = next_item[1];
          if (level >= 2 && next2_i == null && right_neighbours.length > 0) {
              let next2_item = randomChoice(right_neighbours);
              next2_i = next2_item[0];
              next2_j = next2_item[1];
          }
          let permutations3 = next2_i != null ? [
              [[i, j], [next_i, next_j], [next2_i, next2_j]], [[i, j], [next2_i, next2_j], [next_i, next_j]],
              [[next_i, next_j], [i, j], [next2_i, next2_j]], [[next_i, next_j], [next2_i, next2_j], [i, j]],
              [[next2_i, next2_j], [i, j], [next_i, next_j]], [[next2_i, next2_j], [next_i, next_j], [i, j]]
          ] : [];
          let permutations2 = next2_i != null ? [
              [[i, j], [next_i, next_j]], [[next_i, next_j], [next2_i, next2_j]], [[i, j], [next2_i, next2_j]],
              [[next_i, next_j], [i, j]], [[next2_i, next2_j], [next_i, next_j]], [[next2_i, next2_j], [i, j]],
          ] : [
              [[i, j], [next_i, next_j]], [[next_i, next_j], [i, j]]
          ];
          let possible_variants = [];
          
          rules_for_relations.forEach(arg => {
              let use_data = arg[0];
              let n_args = arg[1];
              let cmp_function = arg[2];
              let sentence_type = arg[3];
              let except_flag = arg.length >= 4 ? arg[4] : null;
              if (n_args === 3) {
                  permutations3.forEach(items => {
                      let ti = items[0][0];
                      let tj = items[0][1];
                      let t_next_i = items[1][0];
                      let t_next_j = items[1][1];
                      let t_next2_i = items[2][0];
                      let t_next2_j = items[2][1];
                      if (except_flag === true &&
                          (ti === t_next_i ||
                              ti === t_next2_i ||
                              t_next_i === t_next2_i)) {
                          return;
                      }
                      if (cmp_function(tj, t_next_j, t_next2_j)) {
                          possible_variants.push([items, cmp_function, sentence_type]);
                      }
                  });
              }
              else if (n_args === 2) {
                  permutations2.forEach(items => {
                      let ti = items[0][0];
                      let tj = items[0][1];
                      let t_next_i = items[1][0];
                      let t_next_j = items[1][1];
                      if (except_flag === true && ti === t_next_i) {
                          return;
                      }
                      if (ti === t_next_i && tj === t_next_j) {
                          return;
                      }
                      if (cmp_function(tj, t_next_j)) {
                          possible_variants.push([items, cmp_function, sentence_type]);
                      }
                  });
              }
              else if (n_args === 1 && use_data == false && cmp_function(j)) {
                  possible_variants.push([[[i, j]], cmp_function, sentence_type]);
              }
              else if (n_args === 1 && use_data) {
                  let { line, lambda } = Actor.question[cmp_function];
                  let line_index = table.findIndex(row => row[0] === line);
                  // « Red est un homme » est déjà dans le carnet : on ne le donne pas en indice
                  if (line_index !== i && lambda(table_wo_left[line_index][j], Actor)) {
                      possible_variants.push([[[i, j]], cmp_function, sentence_type]);
                  }
              }
          });
          if (possible_variants.length === 0) {
              continue;
          }
          let traits = possible_variants.filter(v => typeof v[1] !== "function");
          let variant = randomChoice(
              traits.length > 0 && random.float() < TRAIT_CHANCE ? traits : possible_variants
          );
          let list_of_ij = variant[0];
          let cmp_function = variant[1];
          let sentence_type = variant[2];
          let items = [], ins = [], wns = [];
          list_of_ij.forEach(ij => {
              let i = ij[0], j = ij[1];
              items.push({ kind: table[i][0], value: table_wo_left[i][j] });
              ins.push(i);
              wns.push(table_wo_left[i][j]);
          });
          // Un trait qui n'apprend rien à ce stade n'est pas donné en indice.
          if (typeof cmp_function !== "function" && !updateTrait(ins, wns, cmp_function, ranges)) {
              continue;
          }
          relations.push([ins, wns, cmp_function, sentence(sentence_type, items)]);
          changed = true;
          while (changed) {
              changed = updateRanges(relations, ranges);
          }
      }
      if (!fail) {
          break;
      }
  }
  let premises = relations.map(t => t[t.length - 1]);
  return [solutions, premises,relations];
}




// Enlève un à un les indices dont la déduction peut se passer. Les traits sont
// essayés en dernier, pour en garder le plus possible.
function removeUselessRelations(relations, table_wo_left) {
    let isTrait = (relation) => typeof relation[2] !== "function";
    let candidates = randomShuffle(relations).sort((a, b) => isTrait(a) - isTrait(b));
    let kept = relations;
    candidates.forEach(candidate => {
        let without = kept.filter(relation => relation !== candidate);
        let ranges = generateRange(table_wo_left);
        while (updateRanges(without, ranges));
        if (isSolved(ranges).solved) {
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

function generateRange(table_wo_left) {
    let ranges = [];
    table_wo_left.forEach(item => {
        let rng = [];
        item.forEach(() => {
            rng.push(new Set(item));
        });
        ranges.push(rng);
    });
    return ranges;
}

function generateRules(m_objects, level) {
    let center = Math.floor(m_objects / 2);
    // except (pourquoi ..)
    let except_flag = true;


    // Ajout des règles
    let rules_for_relations = [
        [false, 2, (j1, j2) => j1 === j2, 'same'],
        [false, 2, (j1, j2) => j1 === j2, 'same'],
        [false, 2, (j1, j2) => j1 === j2 - 1, 'justLeft'],
        [false, 2, (j1, j2) => j1 === j2 + 1, 'justRight'],
        [false, 1, (j1) => j1 === 0, 'farLeft'],
        [false, 1, (j1, last_index = m_objects - 1) => j1 === last_index,'farRight'],
        [true, 1, "isMan", 'isMan'],
        [true, 1, "isWoman", 'isWoman'], 
        [true, 1, "haveTatoo", 'haveTatoo'], 
        [true, 1, "haveHat", 'haveHat'],
        [true, 1, "haveSize", 'haveSize'],
        [true, 1, "isSmall", 'isSmall'],
        [true, 1, "isInside", 'isInside'], 
    ];
    if (m_objects % 2 !== 0) {
        rules_for_relations.push(...[
            [false, 1, (j1, mid = center) => j1 === mid, 'middle']
        ]);
    }
    if (level >= 2) {
        rules_for_relations.push(...[
            [false, 3, (j1, j2, j3) => j2 + 1 === j1 && j1 === j3 - 1 || j3 + 1 === j1 && j1 === j2 - 1,
                'justBetween'],
        ]);
    }
    if (level >= 3) {
        rules_for_relations.push(...[
            [false, 2, (j1, j2) => j1 === j2 - 1 || j1 === j2 + 1,
                'nextTo'],
            [false, 1, (j1, last_index = m_objects - 1) => j1 === 0 || j1 === last_index,
                'farEnd'],
        ]);
    }
    if (level >= 4) {
        rules_for_relations.push(...[
            [false, 1, (j1) => (j1 + 1) % 2 !== 0, 'odd'],
            [false, 1, (j1) => (j1 + 1) % 2 === 0, 'even'],
        ]);
    }
    if (level >= 5) {
        rules_for_relations.push(...[
            [false, 2, (j1, j2) => j1 < j2, 'left'],
            [false, 2, (j1, j2) => j1 > j2, 'right'],
        ]);
    }
    if (level >= 6) {
        rules_for_relations.push(...[
            [false, 2, (j1, j2) => j1 !== j2, 'different', except_flag],
        ]);
    }
    if (level >= 7) {
        rules_for_relations.push(...[
            [false, 3, (j1, j2, j3) => j2 < j1 && j1 < j3 || j3 < j1 && j1 < j2,
                'between'],
        ]);
    }
    if (level >= 8) {
        rules_for_relations.push(...[
            [false, 2, (j1, j2) => j1 >= j2, 'notLeft'],
            [false, 2, (j1, j2) => j1 <= j2, 'notRight'],
        ]);
    }
    if (level >= 9) {
        rules_for_relations.push(...[
            [false, 2, (j1, j2) => j1 % 2 !== j2 % 2,
                'otherParity', except_flag],
            [false, 2, (j1, j2) => j1 % 2 === j2 % 2,
                'sameParity', except_flag],
        ]);
    }
    if (level >= 10) {
        rules_for_relations.push(...[
            [false, 3, (j1, j2, j3) => (j1 === j2 && j1 !== j3) || (j1 !== j2 && j1 === j3),
                'oneOf', except_flag],
            [false, 3, (j1, j2, j3) => (j1 === j2 && j1 !== j3) || (j1 !== j2 && j1 === j3),
                'oneOf', except_flag],
        ]);
    }
    if (level >= 11) {
        rules_for_relations.push(...[
            [false, 3, (j1, j2, j3) => j1 === j2 || j1 === j3,
                'anyOf', except_flag],
            [false, 3, (j1, j2, j3) => j1 === j2 || j1 === j3,
                'anyOf', except_flag],
        ]);
    }
    if (level >= 12) {
        rules_for_relations.push(...[
            [false, 3, (j1, j2, j3) => j1 !== j2 || j1 !== j3,
                'notBoth', except_flag],
            [false, 3, (j1, j2, j3) => j1 !== j2 || j1 !== j3,
                'notBoth', except_flag],
        ]);
    }
    if (level >= 13) {
        rules_for_relations.pop(0); // pop '=='
    }
    if (level >= 14) {
        rules_for_relations.pop(0); // pop 'is on the left of'
        rules_for_relations.pop(0); // pop 'is on the right of'
    }
    if (level >= 15) {
        rules_for_relations.pop(0); // pop 'is on the far left'
        rules_for_relations.pop(0); // pop 'is on the far right'
        if (m_objects % 2 !== 0) {
            rules_for_relations.pop(0); // pop 'is in the middle'
        }
    }
    if (level >= 16) {
        rules_for_relations.pop(0); // pop 'is between'
    } if (level >= 17) {
        rules_for_relations.pop(0); // pop 'is on the left or right of'
        rules_for_relations.pop(0); // pop 'is on the far left or far right'
    } if (level >= 18) {
        rules_for_relations.pop(0); // pop 'is in an odd position'
        rules_for_relations.pop(0); // pop 'is in an even position'
    } if (level >= 19) {
        rules_for_relations.pop(0); // pop 'is somewhere to the left of'
        rules_for_relations.pop(0); // pop 'is somewhere to the right of'
    } if (level >= 20) {
        rules_for_relations.pop(0); // pop '!='
    }
    return rules_for_relations;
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

// Tire une nouvelle énigme : table[catégorie] = [nom, valeur du suspect 1, 2, 3, 4]
function newRiddle() {
  let table = chosenKinds.map((kind) => [kind, ...randomShuffle(kinds_dict[kind]).slice(0, 4)]);
  let [solutions, premises, relations] = generateRiddle(table, 12);
  // Triées par ordre alphabétique : dans l'ordre d'origine, elles donneraient la solution.
  let options = solutions[0].map((row, y) => (
    row.map((set) => [...set][0])
      .sort((a, b) => label(chosenKinds[y], a).localeCompare(label(chosenKinds[y], b)))
  ));
  return { premises, relations, options };
}

// grid[catégorie][suspect], "" tant que rien n'est choisi
const emptyGrid = () => chosenKinds.map(() => ["", "", "", ""]);

const Suspect = ({options, grid, index, onChange}) => (
  <section className="suspect">
    <h2>Suspect n°{index + 1}</h2>
    {chosenKinds.map((kind, y) => (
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
)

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

const Clues = ({grid, premises, relations}) => (
  <section className="panel">
    <h2>Indices</h2>
    <ul className="clues">
      {premises.map((text, i) => (
        <li key={i} className={clueClass(checkRelation(relations[i], grid))}>{text}</li>
      ))}
    </ul>
  </section>
)

const Notebook = () => {
  let outside = Object.keys(Actor.room).filter((x) => !Actor.room[x].inside);
  return (
    <section className="panel">
      <h2>Carnet</h2>
      <ul className="people">
        {Object.entries(Actor.people).map(([name, x]) => (
          <li key={name}>
            <strong>{label("Name", name)}</strong>
            <span>{x.sex === "man" ? "homme" : "femme"}, {(x.size / 100).toFixed(2).replace(".", ",")} m</span>
            {x.tatoo && <span className="tag">tatouage</span>}
            {x.hat && <span className="tag">chapeau</span>}
          </li>
        ))}
      </ul>
      <p className="outside">
        <strong>Lieux à l&apos;extérieur :</strong> {outside.map((x) => label("Room", x)).join(", ")}
      </p>
    </section>
  );
}

export default function App() {
  const [riddle, setRiddle] = useState(newRiddle);
  const [grid, setGrid] = useState(emptyGrid);

  const onChange = (value, x, y) => {
    setGrid(grid.map((row, i) => (i === y ? row.map((old, j) => (j === x ? value : old)) : row)));
  };

  const restart = () => {
    setRiddle(newRiddle());
    setGrid(emptyGrid());
  };

  return (
    <>
      <header>
        <h1>Zebra</h1>
        <button type="button" onClick={restart}>Nouvelle énigme</button>
      </header>
      <main>
        <div className="suspects">
          {grid[0].map((_, i) => (
            <Suspect key={i} options={riddle.options} grid={grid} index={i} onChange={onChange}/>
          ))}
        </div>
        <div className="panels">
          <Clues grid={grid} premises={riddle.premises} relations={riddle.relations}/>
          <Notebook/>
        </div>
      </main>
    </>
  )
}
