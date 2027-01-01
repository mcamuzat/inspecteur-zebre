import assert from 'node:assert/strict'
import test from 'node:test'
import * as classic from '../src/classic.js'
import { dayKey } from '../src/daily.js'
import { withSeed } from '../src/random.js'
import {
  TWINS_FROM, WITNESSES_FROM, agree, checkSaying, hasTwins, hasWitnesses, hypotheses, markWitness,
} from '../src/witnesses.js'

const permutations = (list) => (list.length === 0 ? [[]] : list.flatMap((x, i) => (
  permutations(list.toSpliced(i, 1)).map((rest) => [x, ...rest])
)));
const truthsOf = (sayings) => hypotheses(sayings).map(({ truths }) => truths.map((x) => (x ? "V" : "F")).join(""));
const fact = (rows, values) => ({ rows, values });

test("un jour sur deux, à partir du premier", () => {
  let [year, month, date] = WITNESSES_FROM.split("-").map(Number);
  let day = (i) => dayKey(new Date(year, month - 1, date + i));
  assert.deepEqual([-2, -1, 0, 1, 2, 3].map((i) => hasWitnesses(day(i))), [false, false, true, false, true, false]);
  assert.ok(classic.newRiddle(day(0)).witnesses);
  assert.ok(!("witnesses" in classic.newRiddle(day(1))));
});

test("les phrases se contredisent comme il faut", () => {
  let a = { type: "fact", about: [], fact: fact([1, 2], ["kitchen", "Knife"]) };
  // A : un fait. B : « Pas du tout ! » C : « Si B dit vrai, A aussi. »
  assert.deepEqual(truthsOf([a, { type: "lies", about: [0] }, { type: "implies", about: [1, 0] }]).sort(), ["FVF", "VFV"]);
  // « Nous mentons tous les trois » est forcément faux, et un des autres dit vrai.
  assert.deepEqual(truthsOf([a, a, { type: "allLiars", about: [] }]).sort(), ["FVF", "VFF", "VVF"]);
  // « Si A ment, alors… » dit par un menteur : A ment, et le fait est faux.
  let c = { type: "ifLies", about: [0], fact: fact([0, 2], ["red", "Axe"]) };
  let lie = hypotheses([a, a, c]).filter(({ truths }) => !truths[2]);
  assert.ok(lie.length > 0 && lie.every(({ truths, facts }) => !truths[0] && facts.at(-1).holds === false));
});

test("jumeaux : un jour à témoins sur deux, toujours un menteur sur les deux", () => {
  let [year, month, date] = TWINS_FROM.split("-").map(Number);
  let day = (i) => dayKey(new Date(year, month - 1, date + i));
  let days = Array.from({ length: 41 }, (_, i) => day(i - 4));
  assert.deepEqual(days.filter(hasTwins), Array.from({ length: 10 }, (_, i) => day(4 * i)));
  assert.ok(days.filter(hasTwins).every(hasWitnesses));
  assert.deepEqual(classic.newRiddle(day(0)).witnesses.twins, [0, 1]);
  assert.ok(!("twins" in classic.newRiddle(day(2)).witnesses));

  let a = { type: "fact", about: [], fact: fact([1, 2], ["kitchen", "Knife"]) };
  let all = hypotheses([a, a, a], [0, 1]);
  assert.ok(all.length === 4 && all.every(({ truths }) => truths[0] !== truths[1]));
  let twins = [0, 1], none = [null, null, null];
  assert.deepEqual(markWitness({ twins }, none, 1, true), [false, true, null]);
  assert.deepEqual(markWitness({ twins }, [false, true, true], 0, null), [null, null, true]);
  assert.deepEqual(markWitness({ twins }, none, 2, false), [null, null, false]);
  assert.deepEqual(markWitness({}, none, 1, true), [null, true, null]);
});

for (const twinned of [false, true]) test(`${twinned ? "jumeaux" : "témoins"} : une seule solution, et chaque témoin compte`, () => {
  let orders = permutations([0, 1, 2, 3, 4]);
  for (let n = 0; n < 6; ++n) {
    let riddle = withSeed(`témoins ${n}`, () => classic.newRiddle(null, "reverse", true, twinned));
    let { witnesses, relations, testimonies, solution: { grid, accused } } = riddle;
    assert.ok(classic.isWon(riddle, grid, accused));
    witnesses.people.forEach((_, i) => assert.equal(checkSaying(witnesses, i, witnesses.truths, grid), true));

    // Toutes les grilles où les indices et les témoignages tiennent, sans passer par la déduction du jeu.
    // On place les lieux, puis les armes, puis les mobiles, en coupant dès qu'un indice est faux.
    let wins = 0, withoutOne = [0, 0, 0];
    let sayings = witnesses.people.map(({ saying }) => saying);
    let partly = (g, liar) => relations.every((r) => classic.checkRelation(r, g) !== false)
      && testimonies.every((t) => classic.checkTestimony(t, liar, g) !== false);
    let empty = ["", "", "", "", ""];
    for (const liar of grid[0]) {
      for (const rooms of orders) {
        let g1 = [grid[0], rooms.map((x) => grid[1][x]), empty, empty];
        if (!partly(g1, liar)) continue;
        for (const weapons of orders) {
          let g2 = [g1[0], g1[1], weapons.map((x) => grid[2][x]), empty];
          if (!partly(g2, liar)) continue;
          for (const motives of orders) {
            let g = [g2[0], g2[1], g2[2], motives.map((x) => grid[3][x])];
            if (!partly(g, liar)) continue;
            let fits = (list) => agree({ ...witnesses, people: list.map((saying) => ({ saying })) }, g);
            if (fits(sayings)) {
              wins += 1;
              assert.ok(liar === accused && g.every((row, y) => row.join() === grid[y].join()));
            }
            withoutOne.forEach((_, i) => { withoutOne[i] += fits(sayings.with(i, null)) ? 1 : 0; });
          }
        }
      }
    }
    assert.equal(wins, 1);
    // Sans la phrase d'un témoin, d'autres grilles deviennent possibles.
    assert.ok(withoutOne.every((count) => count > 1), `témoins ${n} : ${withoutOne}`);
  }
});

test("une grille contraire aux témoins ne gagne pas, une note fausse se voit", () => {
  let sayings = [
    { type: "fact", about: [], fact: fact([1, 2], ["kitchen", "Knife"]) },
    { type: "lies", about: [0] },
    { type: "allLiars", about: [] },
  ];
  let witnesses = { people: sayings.map((saying) => ({ saying })) };
  let grid = [["red"], ["kitchen"], ["Knife"]], none = [null, null, null];
  assert.equal(checkSaying(witnesses, 0, none, grid), null);
  assert.equal(checkSaying(witnesses, 0, [true, null, null], grid), true);
  assert.equal(checkSaying(witnesses, 0, [false, null, null], grid), false);
  assert.equal(checkSaying(witnesses, 1, [true, true, null], grid), false);
  assert.equal(checkSaying(witnesses, 2, [null, null, true], grid), false);
  assert.ok(agree(witnesses, grid));
  // B dit « A dit la vérité », C dit « Au moins un de nous trois ment » : C dit vrai, donc A et B mentent.
  let trio = { people: [sayings[0], { type: "honest", about: [0] }, { type: "someLiar", about: [] }].map((saying) => ({ saying })) };
  assert.ok(!agree(trio, grid));
  assert.ok(agree(trio, [["red", "grey"], ["kitchen", "pool"], ["Axe", "Knife"]]));
});
