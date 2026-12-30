import assert from 'node:assert/strict'
import test from 'node:test'
import { Actor, WEAPONS } from '../src/actors.js'
import * as classic from '../src/classic.js'
import { NO_STREAK, addWin, currentStreak, dayKey, dayNumber, formatTime, shareText } from '../src/daily.js'
import { isEveningWon, newEvening } from '../src/evening.js'
import { icon, label, roomWords, weaponWords } from '../src/phrases.js'
import { withSeed } from '../src/random.js'

const days = Array.from({ length: 20 }, (_, i) => dayKey(new Date(2026, 11, 30 + i)));

const modes = {
  classic: { create: classic.newRiddle, isWon: (r, accused, grid) => classic.isWon(r, grid, accused) },
  evening: { create: newEvening, isWon: isEveningWon },
};

for (const [id, { create, isWon }] of Object.entries(modes)) {
  test(`${id} : même jour, même énigme ; la solution donnée gagne`, () => {
    let seen = new Set();
    for (const day of days) {
      let riddle = withSeed(`${day}:${id}`, create);
      let text = JSON.stringify(riddle);
      assert.equal(text, JSON.stringify(withSeed(`${day}:${id}`, create)));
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
