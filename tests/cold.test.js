import assert from 'node:assert/strict'
import test from 'node:test'
import { Actor } from '../src/actors.js'
import {
  CULPRIT, ERASED, NOTES, STATE, WORD, areAllSolved, checkAnswers, emptyFiles, newColdCases, setCell,
} from '../src/cold.js'
import { label } from '../src/phrases.js'
import { withSeed } from '../src/random.js'

const riddles = Array.from({ length: 60 }, (_, i) => withSeed(`classée ${i}`, newColdCases));
const files = riddles.flatMap((riddle) => riddle.files);

// Relit une phrase telle que le joueur la voit, sans passer par le moteur : est-elle vraie ?
function isTrue(text, { people, witnesses }, culprit, truths) {
  let person = (name) => people.findIndex((x) => label("Name", x) === name);
  let witness = (name) => witnesses.findIndex((w) => w.name.toLowerCase() === name.toLowerCase());
  let match;
  if ((match = /^Le coupable, c'est (.+)\.$/.exec(text))) return culprit === person(match[1]);
  if ((match = /^Ce n'est pas (.+)\.$/.exec(text))) return culprit !== person(match[1]);
  if ((match = /^Si (.+) dit vrai, le coupable est (.+)\.$/.exec(text))) return !truths[witness(match[1])] || culprit === person(match[2]);
  if ((match = /^Si (.+) ment, le coupable est (.+)\.$/.exec(text))) return truths[witness(match[1])] || culprit === person(match[2]);
  if ((match = /^Parmi nous trois, le nombre de menteurs est (\d)\.$/.exec(text))) return truths.filter((t) => !t).length === Number(match[1]);
  if ((match = /^(.+) ment\.$/.exec(text))) return !truths[witness(match[1])];
  if ((match = /^(.+) dit la vérité\.$/.exec(text))) return truths[witness(match[1])];
  let { sex, size, age, hair, tatoo, hat } = Actor.people[people[culprit]];
  let traits = {
    "est un homme": sex === "man", "est une femme": sex === "woman", "a un tatouage": tatoo, "porte un chapeau": hat,
    "mesure au moins 1,70 m": size >= 170, "mesure moins de 1,70 m": size < 170,
    "a les cheveux bruns": hair === "brun", "a les cheveux blonds": hair === "blond",
    "a les cheveux roux": hair === "roux", "a les cheveux gris": hair === "gris",
    "a 40 ans ou plus": age >= 40, "a moins de 40 ans": age < 40,
  };
  let trait = /^Le coupable (.+)\.$/.exec(text)?.[1];
  assert.ok(trait in traits, `phrase inconnue : ${text}`);
  return traits[trait];
}

test("un seul mot permet de conclure, et il donne le bon coupable", () => {
  for (const file of files) {
    let statuses = file.words.map((word, w) => {
      let texts = file.witnesses.map(({ text }) => text.replace(ERASED, word));
      // « La voisine » en début de phrase
      texts = texts.map((text) => text.charAt(0).toUpperCase() + text.slice(1));
      let cases = [0, 1, 2].flatMap((culprit) => Array.from({ length: 8 }, (_, n) => [0, 1, 2].map((i) => (n >> i) % 2 === 1))
        .filter((truths) => texts.every((text, i) => isTrue(text, file, culprit, truths) === truths[i]))
        .map((truths) => ({ culprit, truths })));
      let culprits = [...new Set(cases.map(({ culprit }) => file.people[culprit]))];
      assert.deepEqual(file.results[w].culprits, culprits);
      if (culprits.length === 1) {
        assert.deepEqual([cases.length, w, culprits[0], cases[0].truths], [1, file.answer.word, file.answer.culprit, file.answer.truths]);
      }
      return Math.min(culprits.length, 2);
    });
    assert.equal(statuses.filter((n) => n === 1).length, 1);
    assert.ok(statuses.includes(2), "il faut un mot qui laisse hésiter");
    assert.equal(file.witnesses.filter(({ text }) => text.includes(ERASED)).length, 1);
    assert.equal(new Set(file.words).size, file.words.length);
  }
});

test("trois dossiers différents, du plus facile au plus dur", () => {
  for (const { files } of riddles) {
    assert.equal(files.length, 3);
    assert.equal(new Set(files.map(({ slot }) => slot)).size, 3);
    assert.equal(new Set(files.map(({ answer }) => answer.culprit)).size, 3);
    assert.ok(files[0].difficulty <= files[1].difficulty && files[1].difficulty <= files[2].difficulty);
  }
  assert.deepEqual([...new Set(files.map(({ slot }) => slot))].sort(), ["number", "suspect", "trait", "witness"]);
});

test("les réponses : une erreur se compte, changer d'avis l'efface, trois bonnes gagnent", () => {
  let riddle = riddles[0], toGrid = (cells) => cells.map((row) => row.map(({ value }) => value));
  let cells = emptyFiles(riddle);
  assert.deepEqual(checkAnswers(riddle, toGrid(cells)), [null, null, null]);
  cells = setCell(setCell(cells, 0, STATE, "wrong"), 1, STATE, "ok");
  assert.deepEqual(checkAnswers(riddle, toGrid(cells)), [false, true, null]);
  assert.deepEqual(checkAnswers(riddle, toGrid(setCell(cells, 0, NOTES, "many"))), [false, true, null]);
  assert.deepEqual(checkAnswers(riddle, toGrid(setCell(cells, 0, WORD, "1"))), [null, true, null]);
  let { grid } = riddle.solution;
  assert.ok(areAllSolved(riddle, grid));
  assert.equal(grid[0].length, emptyFiles(riddle)[0].length);
  assert.ok(!areAllSolved(riddle, grid.with(1, grid[1].with(CULPRIT, riddle.files[0].answer.culprit))));
});
