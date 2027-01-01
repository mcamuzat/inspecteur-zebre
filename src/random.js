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

// Même graine, mêmes tirages : c'est ce qui donne à tous la même énigme du jour.
// On reprend ensuite le tirage d'avant : un withSeed peut en contenir un autre.
export function withSeed(seed, draw) {
  let before = random.rng;
  random.use(seed);
  try {
    return draw();
  } finally {
    random.use(before);
  }
}
