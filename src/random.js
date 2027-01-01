import random from 'random';

export const randomFloat = () => random.float();

export function randomShuffle(unshuffled) {
  let shuffled = unshuffled
      .map((value) => ({ value, sort: random.float() }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ value }) => value);
  return shuffled;
}

export function randomInt(min, max) {
  return Math.floor(random.float() * (max - min + 1)) + min;
}

export function randomChoice(unshuffled) {
  return unshuffled[randomInt(0, unshuffled.length - 1)];
}

// Un générateur sfc32, dont la graine est un texte. Celui de la bibliothèque « random » se répète
// tous les 4 600 tirages environ : une énigme difficile à tirer pouvait boucler sans fin.
function generator(seed) {
  // Quatre nombres tirés du texte (hachage FNV-1a, avec quatre départs différents).
  let [a, b, c, d] = [0x811c9dc5, 0x9e3779b9, 0x243f6a88, 0xb7e15162].map((hash) => (
    [...seed].reduce((h, char) => Math.imul(h ^ char.codePointAt(0), 0x01000193), hash)
  ));
  let next = () => {
    let t = (a + b + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = ((c << 21) | (c >>> 11)) + t | 0;
    return (t >>> 0) / 2 ** 32;
  };
  for (let i = 0; i < 20; ++i) {
    next(); // les premiers tirages se ressemblent encore d'une graine à l'autre
  }
  return next;
}

// Tire avec ce générateur, puis reprend celui d'avant : un tirage peut en contenir un autre.
function using(source, draw) {
  let before = random.rng;
  random.use(source);
  try {
    return draw();
  } finally {
    random.use(before);
  }
}

// Même graine, mêmes tirages : c'est ce qui donne à tous la même énigme du jour.
export const withSeed = (seed, draw) => using(generator(seed), draw);

// L'ancien générateur, seulement pour ce qui a déjà été montré aux joueurs.
export const withOldSeed = (seed, draw) => using(seed, draw);

// Les énigmes parues avant NEW_SEEDS_FROM gardent l'ancien générateur, donc le même tirage.
// Les modes ajoutés depuis n'ont rien à préserver.
const NEW_SEEDS_FROM = "2027-01-02";
const OLD_MODES = ["classic", "evening", "flair"];

export const withDay = (day, mode, draw) => (
  (day < NEW_SEEDS_FROM && OLD_MODES.includes(mode) ? withOldSeed : withSeed)(`${day}:${mode}`, draw)
);
