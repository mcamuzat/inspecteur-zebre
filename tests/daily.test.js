import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { Actor, WEAPONS } from '../src/actors.js'
import * as classic from '../src/classic.js'
import { NO_STREAK, addWin, currentStreak, dayKey, dayNumber, formatTime, shareText } from '../src/daily.js'
import { dna, fingerprint } from '../src/forensics.js'
import { isEveningWon, newEvening } from '../src/evening.js'
import { accusation, isEnough, isRight, newFlair, starsFor } from '../src/flair.js'
import { areAllSolved, newColdCases } from '../src/cold.js'
import { icon, label, roomWords, weaponWords } from '../src/phrases.js'
import { randomFloat, withDay, withSeed } from '../src/random.js'

const days = Array.from({ length: 20 }, (_, i) => dayKey(new Date(2026, 11, 30 + i)));

const modes = {
  classic: { create: classic.newRiddle, isWon: (r, accused, grid) => classic.isWon(r, grid, accused) },
  evening: { create: newEvening, isWon: isEveningWon },
  flair: { create: newFlair, isWon: isRight },
  cold: { create: newColdCases, isWon: (r, accused, grid) => areAllSolved(r, grid) },
};

for (const [id, { create, isWon }] of Object.entries(modes)) {
  test(`${id} : même jour, même énigme ; la solution donnée gagne`, () => {
    let seen = new Set();
    for (const day of days) {
      let riddle = withDay(day, id, () => create(day));
      let text = JSON.stringify(riddle);
      assert.equal(text, JSON.stringify(withDay(day, id, () => create(day))));
      assert.ok(isWon(riddle, riddle.solution.accused, riddle.solution.grid));
      seen.add(text);
    }
    assert.equal(seen.size, days.length);
  });

  test(`${id} : une partie libre reste au hasard après l'énigme du jour`, () => {
    let draw = () => { withSeed("x", create); return JSON.stringify(create()); };
    assert.notEqual(draw(), draw());
  });
}

test("les énigmes d'avant les traces n'ont pas changé", () => {
  let hash = (day) => createHash("sha256")
    .update(JSON.stringify(withDay(day, "classic", () => classic.newRiddle(day)))).digest("hex").slice(0, 16);
  assert.equal(hash("2026-12-30"), "481dbca7fcad871f");
  assert.equal(hash("2026-12-31"), "d914373277f0d355");
  assert.equal(hash("2027-01-01"), "2cfde6ac7331d731"); // la première avec les traces
});

test("le tirage avec une graine ne tourne pas en rond", () => {
  let draws = (seed) => withSeed(seed, () => Array.from({ length: 200000 }, randomFloat));
  let one = draws("r11");
  assert.ok(new Set(one).size > 199900);
  assert.ok(Math.abs(one.reduce((sum, x) => sum + x) / one.length - 0.5) < 0.005);
  assert.notDeepEqual(one.slice(0, 5), draws("r12").slice(0, 5));
});

test("traces : une ou deux, vraies, chez des suspects différents, sans trahir le menteur", () => {
  let knows = 0;
  for (let i = 0; i < 40; ++i) {
    let { relations, testimonies, solution } = withSeed(`traces ${i}`, () => classic.newRiddle());
    let traces = relations.filter((relation) => relation[4]);
    let people = traces.map((trace) => trace[4].person);
    assert.ok(traces.length === 1 || traces.length === 2);
    assert.equal(new Set(people).size, people.length);
    let told = testimonies.find((t) => t.name === solution.accused).items.map((x) => x.value);
    traces.forEach((trace) => {
      assert.equal(classic.checkRelation(trace, solution.grid), true);
      assert.ok(!told.includes(trace[1][0]));
    });
    relations.filter((relation) => relation[3].includes(" connaît ")).forEach((relation) => {
      knows += 1;
      assert.equal(classic.checkRelation(relation, solution.grid), true);
    });
  }
  assert.ok(knows > 0);
});

test("chaque suspect a son empreinte et son ADN", () => {
  let people = Object.keys(Actor.people);
  assert.equal(new Set(people.map(fingerprint)).size, people.length);
  people.forEach((a, i) => people.slice(i + 1).forEach((b) => {
    let differences = dna(a).filter((band, j) => band !== dna(b)[j]).length;
    assert.ok(differences >= 4, `${a} et ${b} ont un ADN trop proche`);
  }));
});

test("l'ADN des suspects ne change pas d'une version à l'autre", () => {
  let all = JSON.stringify(Object.keys(Actor.people).map(dna));
  assert.equal(createHash("sha256").update(all).digest("hex").slice(0, 16), "0176ee640575ce62");
});

test("flair : les cartes sont vraies, suffisent, et le score se juge", () => {
  for (let i = 0; i < 15; ++i) {
    let { cards, testimonies, solution, par } = withSeed(`flair ${i}`, newFlair);
    let table = solution.grid, culprit = table[0].indexOf(solution.accused);
    cards.forEach(({ relation }) => assert.equal(classic.checkRelation(relation, table), true));
    assert.ok(isEnough(cards, { table, culprit, testimonies }));
    assert.ok(!isEnough([], { table, culprit, testimonies }));
    assert.ok(par.best < par.average);
    assert.equal(starsFor(par.best, par), 3);
    assert.equal(starsFor(par.average, par), 2);
    assert.equal(starsFor(par.average + 1, par), 1);
  }
});

test("flair : seule la fiche de l'accusé compte", () => {
  let riddle = withSeed("fiche", newFlair);
  let { grid, accused } = riddle.solution, col = grid[0].indexOf(accused);
  let only = grid.map((row, y) => row.map((value, x) => (y === 0 || x === col ? value : "")));
  assert.ok(isRight(riddle, accused, only));
  assert.equal(accusation(null, only), null);
  let other = grid[0].find((name) => name !== accused);
  assert.equal(accusation(other, only), null);
  assert.ok(!isRight(riddle, other, grid));
  let wrong = only.map((row, y) => (y === 1 ? row.map((v, x) => (x === col ? grid[1][(col + 1) % 5] : v)) : row));
  assert.ok(!isRight(riddle, accused, wrong));
});

test("numéro du jour", () => {
  assert.equal(dayNumber("2026-12-30"), 1);
  assert.equal(dayNumber("2027-01-01"), 3);
  assert.equal(dayNumber("2027-07-01") - dayNumber("2027-03-01"), 122); // changement d'heure compris
});

test("série", () => {
  let one = addWin(NO_STREAK, "2026-12-30");
  assert.deepEqual(addWin(one, "2026-12-30"), one); // le deuxième mode ne compte pas double
  let two = addWin(one, "2026-12-31");
  assert.equal(two.count, 2);
  assert.equal(currentStreak(two, "2027-01-01"), 2); // pas encore joué aujourd'hui
  assert.equal(currentStreak(two, "2027-01-02"), 0); // un jour manqué
  assert.equal(addWin(two, "2027-01-02").count, 1);
  assert.equal(currentStreak(NO_STREAK, "2026-12-30"), 0);
});

test("partage", () => {
  assert.equal(formatTime(42), "42 s");
  assert.equal(formatTime(3720), "1 h 02");
  assert.equal(shareText({ day: "2027-01-10", mode: "classic", elapsed: 462, mistakes: 2, streak: 5 }), [
    "🦓 Inspecteur Zèbre n°12 · L'enquête",
    "⏱️ 7 min 42 · 🟥🟥🟩 · 🔥 5",
    "https://mcamuzat.github.io/inspecteur-zebre/",
  ].join("\n"));
});

test("partage du flair : le score remplace le temps", () => {
  assert.equal(shareText({ day: "2027-01-10", mode: "flair", elapsed: 462, mistakes: 0, streak: 5, result: "🔎 9 points ⭐⭐⭐" }).split("\n")[1],
    "🔎 9 points ⭐⭐⭐ · 🔥 5");
});

test("chaque lieu et chaque arme a son nom, sa phrase et son dessin", () => {
  let icons = new Set();
  let check = (kind, values, words) => values.forEach((value) => {
    assert.ok(words(value).the);
    assert.notEqual(icon(kind, value), label(kind, value));
    icons.add(icon(kind, value));
  });
  check("Room", Object.keys(Actor.room), roomWords);
  check("Weapon", WEAPONS, weaponWords);
  assert.equal(icons.size, Object.keys(Actor.room).length + WEAPONS.length);
  assert.equal(label("Room", "home-cinema"), "Home cinéma");
});
