import assert from 'node:assert/strict'
import test from 'node:test'
import { ENCODERS, OPERATIONS, letters, normalize, runSteps } from '../src/codes.js'
import { withSeed } from '../src/random.js'
import { newSafe, solveSafe } from '../src/safe.js'
import { GRID_SIZE, countWord, newWordGrid } from '../src/wordgrid.js'
import { spellWith } from '../src/wordlist.js'

const MESSAGE = normalize("Ruby était à l'intérieur, avec l'épée.");
const decode = (id, text, param) => runSteps(text, [{ id, param }])[0];

test("un message se normalise", () => {
  assert.equal(MESSAGE, "RUBY ETAIT A L INTERIEUR AVEC L EPEE");
  assert.equal(letters("la clé anglaise"), "LACLEANGLAISE");
});

test("chaque code se relit avec l'opération du même nom", () => {
  assert.equal(ENCODERS.reverse("RUBY AVAIT LE COUTEAU"), "UAETUOC EL TIAVA YBUR");
  assert.equal(ENCODERS.words("RUBY AVAIT LE COUTEAU"), "YBUR TIAVA EL UAETUOC");
  assert.equal(ENCODERS.caesar("XYZ A", 3), "ABC D");
  assert.equal(ENCODERS.vigenere("ATTAQUE", "RUBY"), "RNUYHOF");
  assert.equal(ENCODERS.nato("AB C"), "Alpha Bravo / Charlie");
  let params = { caesar: 7, vigenere: "Ruby" };
  for (const id of ["reverse", "words", "caesar", "base64", "vigenere", "nato"]) {
    let cipher = ENCODERS[id](MESSAGE, params[id]);
    assert.notEqual(cipher, MESSAGE);
    assert.equal(decode(id, cipher, String(params[id])).text, MESSAGE, id);
  }
});

test("lettres mélangées : les bouts restent, le milieu change", () => {
  let mixed = withSeed("x", () => ENCODERS.scramble(MESSAGE)).split(" ");
  MESSAGE.split(" ").forEach((word, i) => {
    assert.equal(mixed[i][0] + mixed[i].at(-1), word[0] + word.at(-1));
    assert.equal([...mixed[i]].sort().join(), [...word].sort().join());
    assert.equal(mixed[i] === word, new Set(word.slice(1, -1)).size < 2);
  });
});

test("décodeur : codes courants, étapes enchaînées, erreurs lisibles", () => {
  assert.equal(decode("hex", "52 75 62 79").text, "Ruby");
  assert.equal(decode("binary", "01010010 01110101").text, "Ru");
  assert.equal(decode("morse", "... --- ... / -").text, "SOS T");
  assert.equal(decode("url", "l%27%C3%A9p%C3%A9e").text, "l'épée");
  assert.equal(decode("first", "école, ami").text, "ÉA");
  assert.equal(decode("last", "loup bateau").text, "PU");
  assert.deepEqual(runSteps("VUFFVFVPQyBFTCBUSUFWQSBZQlVS", [{ id: "base64" }, { id: "reverse" }]).map((r) => r.text),
    ["UAETUOC EL TIAVA YBUR", "RUBY AVAIT LE COUTEAU"]);
  for (const { id } of OPERATIONS) {
    assert.ok(decode(id, "  ", "").error, `${id} : texte vide`);
  }
  for (const id of ["base64", "hex", "binary", "morse", "nato"]) {
    assert.ok(decode(id, "é?!", "").error, id);
  }
  assert.ok(decode("url", "%E0%A4%A").error);
  assert.ok(decode("vigenere", "ABC", " ").error);
  assert.equal(decode("caesar", "ABC", "").text, "ABC");
  assert.equal(runSteps("?", [{ id: "base64" }, { id: "reverse" }]).length, 1); // on s'arrête à l'erreur
});

test("coffre : une seule solution, celle annoncée", () => {
  for (let i = 0; i < 20; ++i) {
    let safe = withSeed(`coffre ${i}`, newSafe);
    assert.deepEqual(solveSafe(safe), [safe.code]);
  }
});

test("minigrille : le mot une fois, la phrase, et aucune autre réponse", () => {
  for (let i = 0; i < 50; ++i) {
    let rows = withSeed(`grille ${i}`, () => newWordGrid("COUTEAU", ["ARC", "HACHE", "EPEE", "CORDE"]));
    assert.ok(rows.length === GRID_SIZE && rows.every((row) => /^[A-Z]{10}$/.test(row)));
    assert.equal(countWord(rows, "COUTEAU"), 1);
    ["LE", "CODE", "SECRET", "EST"].forEach((word) => assert.ok(countWord(rows, word) >= 1));
    ["ARC", "HACHE", "EPEE", "CORDE"].forEach((word) => assert.equal(countWord(rows, word), 0));
  }
});

test("liste de mots : la première ou la dernière lettre redonne le mot", () => {
  let used = new Set();
  for (let i = 0; i < 60; ++i) {
    for (const word of ["COUTEAU", "JARDIN", "BIBLIOTHEQUE", "SALLEDEBILLARD"]) {
      let list = withSeed(`${word} ${i}`, () => spellWith(word));
      assert.equal(new Set(list).size, word.length);
      let text = list.join(", ");
      let way = ["first", "last"].filter((id) => letters(decode(id, text).text) === word);
      assert.ok(way.length >= 1);
      way.forEach((id) => used.add(`${word} ${id}`));
    }
  }
  assert.ok(used.has("COUTEAU first") && used.has("COUTEAU last") && !used.has("JARDIN last"));
});
