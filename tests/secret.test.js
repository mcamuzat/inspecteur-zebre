import assert from 'node:assert/strict'
import test from 'node:test'
import * as classic from '../src/classic.js'
import { runSteps } from '../src/codes.js'
import { dayKey } from '../src/daily.js'
import { complement, label } from '../src/phrases.js'
import { randomFloat, withSeed } from '../src/random.js'
import { CODES, CODES_FROM, codeOfDay, isDecoded, isGuess } from '../src/secret.js'
import { countWord } from '../src/wordgrid.js'
import { letters } from '../src/codes.js'

const PER_CODE = 20;
const MORE_SCRAMBLES = 60; // « arc » et « vol » sont rares
const riddles = CODES.flatMap((code) => Array.from({ length: code === "scramble" ? MORE_SCRAMBLES : PER_CODE }, (_, i) => (
  withSeed(`${code} ${i}`, () => classic.newRiddle(null, code))
)));

test("un tirage dans un autre ne le dérange pas", () => {
  let inside = withSeed("a", () => { withSeed("b", randomFloat); return randomFloat(); });
  assert.equal(inside, withSeed("a", randomFloat));
});

test("rotation : dix codes par tranche, cinq jours au moins entre deux fois le même", () => {
  let [year, month, date] = CODES_FROM.split("-").map(Number);
  let day = (i) => dayKey(new Date(year, month - 1, date + i));
  assert.equal(codeOfDay(day(-1)), null);
  let codes = Array.from({ length: 200 }, (_, i) => codeOfDay(day(i)));
  for (let i = 0; i < codes.length; i += 10) {
    assert.equal(new Set(codes.slice(i, i + 10)).size, 10);
  }
  codes.forEach((code, i) => assert.ok(!codes.slice(i + 1, i + 5).includes(code)));
  assert.equal(classic.newRiddle(CODES_FROM).secret.code, codeOfDay(CODES_FROM));
});

test("l'indice codé est vrai, et sa forme chiffrée ne le montre pas", () => {
  for (const { relations, secret, solution } of riddles) {
    let relation = relations[secret.index];
    assert.equal(relation[4], undefined);
    assert.equal(classic.checkRelation(relation, solution.grid), true);
    let shown = [secret.cipher, secret.masked, secret.note].filter(Boolean).join(" ");
    assert.ok(!letters(shown).includes(letters(relation[3])));
    if (secret.masked) {
      assert.ok(secret.masked.includes("🔐"));
      assert.ok(!secret.masked.includes(label(secret.item.kind, secret.item.value).toLowerCase()), secret.masked);
    }
  }
});

test("chaque code se résout", () => {
  for (const { options, secret } of riddles) {
    let { code, cipher, item } = secret;
    let solvers = {
      caesar: Array.from({ length: 25 }, (_, i) => String(i + 1)),
      vigenere: options[0].map((name) => label("Name", name)),
    }[code] ?? [""];
    if (code === "list") {
      assert.ok(["first", "last"].some((id) => isDecoded(secret, runSteps(cipher, [{ id }])[0].text)));
    } else if (cipher && code !== "scramble") {
      let right = solvers.filter((param) => isDecoded(secret, runSteps(cipher, [{ id: code, param }])[0].text));
      assert.equal(right.length, 1, code);
    }
    if (code === "safe") {
      assert.ok(isGuess(secret, secret.answer.split("").join(" ")) && !isGuess(secret, "1"));
    } else if (item) {
      assert.ok(isGuess(secret, label(item.kind, item.value)));
      assert.ok(isGuess(secret, ` ${complement(item).toUpperCase()} `));
      assert.ok(!isGuess(secret, "") && !isGuess(secret, "zèbre"));
    }
    if (code === "scramble") {
      let word = letters(label(item.kind, item.value));
      assert.ok(!letters(cipher).includes(word), `${word} se lit dans ${cipher}`);
    }
    if (code === "grid") {
      options[["Name", "Room", "Weapon", "Motivation"].indexOf(item.kind)].forEach((value) => {
        let word = letters(label(item.kind, value));
        if (!secret.answer.includes(word)) {
          assert.equal(countWord(secret.grid, word), 0);
        }
      });
    }
  }
});

test("un indice encore codé n'a pas d'état, même contredit", () => {
  for (const riddle of riddles.slice(0, 20)) {
    let { secret, relations, solution } = riddle;
    let grid = solution.grid.map((row, y) => (y === 0 ? row : [...row.slice(1), row[0]]));
    let hidden = classic.checkClues(riddle, grid, false);
    let shown = classic.checkClues(riddle, grid, true);
    assert.equal(hidden[secret.index], null);
    assert.equal(shown[secret.index], classic.checkRelation(relations[secret.index], grid));
    assert.deepEqual(hidden.toSpliced(secret.index, 1), shown.toSpliced(secret.index, 1));
  }
});
