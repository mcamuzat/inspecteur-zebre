// L'empreinte digitale et l'ADN de chaque suspect, dessinés par calcul :
// une même personne a toujours les mêmes, d'une énigme à l'autre.
import { randomFloat, withOldSeed } from './random.js'

// ------------------------------------------------------------- l'empreinte
// Les crêtes suivent un champ de directions. Il tourne autour de deux sortes de points :
// les cœurs (une crête y fait demi-tour) et les deltas (trois familles de crêtes s'y
// rencontrent). Leur nombre et leur place donnent le motif : arc, boucle ou tourbillon.

export const PRINT_WIDTH = 80;
export const PRINT_HEIGHT = 100;

const GAP = 6.4; // écart entre deux crêtes
const STEP = 1;

const PRINTS = {
  // boucles
  red: { cores: [[42, 44]], deltas: [[16, 74]] },
  oliver: { cores: [[38, 44]], deltas: [[64, 74]] },
  black: { cores: [[34, 34]], deltas: [[10, 62]], tilt: 0.25 },
  jade: { cores: [[47, 36]], deltas: [[70, 62]], tilt: -0.3 },
  // arcs
  grey: { cores: [[40, 52]], deltas: [[40, 72]] },
  canary: { cores: [[32, 40]], deltas: [[36, 82]] },
  // tourbillons
  pink: { cores: [[40, 43], [40, 51]], deltas: [[12, 80], [68, 80]] },
  white: { cores: [[32, 40], [48, 40]], deltas: [[10, 76], [70, 76]] },
  brown: { cores: [[40, 30], [40, 62]], deltas: [[10, 84], [70, 84]] },
  // doubles boucles
  indigo: { cores: [[30, 36], [50, 56]], deltas: [[8, 74], [72, 88]] },
  ruby: { cores: [[50, 36], [30, 56]], deltas: [[8, 88], [72, 74]] },
  hazel: { cores: [[26, 50], [54, 50]], deltas: [[14, 84], [66, 84]], tilt: 0.2 },
};

const inFinger = ([x, y]) => ((x - 40) / 38) ** 2 + ((y - 50) / 48) ** 2 < 1;

function direction({ cores, deltas, tilt = 0 }, [x, y]) {
  let turn = (points) => points.reduce((sum, [a, b]) => sum + Math.atan2(y - b, x - a), 0);
  return tilt + (turn(cores) - turn(deltas)) / 2;
}

function drawRidges(finger) {
  let ridges = [];
  let isFree = (p, line, gap) => (
    inFinger(p)
    && ridges.every((ridge) => ridge.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= gap))
    // Une crête en spirale ne doit pas non plus se rejoindre elle-même.
    && line.every((q, i) => line.length - i < 2 * GAP / STEP || Math.hypot(p[0] - q[0], p[1] - q[1]) >= gap)
  );

  // Avance depuis p tant qu'il y a de la place ; sign : dans un sens ou dans l'autre.
  let follow = (p, sign, line) => {
    let angle = direction(finger, p);
    let before = [Math.cos(angle) * sign, Math.sin(angle) * sign];
    for (let i = 0; i < 400; ++i) {
      angle = direction(finger, p);
      let move = [Math.cos(angle), Math.sin(angle)];
      let forward = move[0] * before[0] + move[1] * before[1] < 0 ? -1 : 1;
      before = move.map((v) => v * forward);
      p = [p[0] + before[0] * STEP, p[1] + before[1] * STEP];
      if (!isFree(p, line, GAP * 0.72)) {
        break;
      }
      line.push(p);
    }
    return line;
  };

  // Chaque crête propose, à un écart de part et d'autre, le départ des suivantes.
  let [cx, cy] = finger.cores[0];
  let starts = [[cx, cy + 2]];
  for (let y = 4; y < PRINT_HEIGHT; y += 4) {
    for (let x = 4; x < PRINT_WIDTH; x += 4) {
      starts.push([x, y]);
    }
  }
  let queue = [starts.shift()];
  while (queue.length > 0 || starts.length > 0) {
    let start = queue.shift() ?? starts.shift();
    if (!isFree(start, [], GAP * 0.98)) {
      continue;
    }
    let half = follow(start, 1, [start]).reverse();
    let ridge = follow(start, -1, half);
    if (ridge.length < 6) {
      continue;
    }
    ridges.push(ridge);
    ridge.filter((_, i) => i % 4 === 0).forEach((p) => {
      let angle = direction(finger, p) + Math.PI / 2;
      let side = [Math.cos(angle) * GAP, Math.sin(angle) * GAP];
      queue.push([p[0] + side[0], p[1] + side[1]], [p[0] - side[0], p[1] - side[1]]);
    });
  }
  return ridges;
}

const toPath = (ridges) => ridges.map((ridge) => (
  "M" + ridge.filter((_, i) => i % 2 === 0 || i === ridge.length - 1)
    .map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")
)).join("");

// ------------------------------------------------------------------- l'ADN
// Des bandes sur un gel : à chaque hauteur, rien, une bande fine ou une bande épaisse.

export const DNA_WIDTH = 40;
export const DNA_HEIGHT = 100;
const BANDS = 14;

const drawDna = (name) => withOldSeed(`adn:${name}`, () => (
  Array.from({ length: BANDS }, () => [0, 2, 4.5][Math.floor(randomFloat() * 3)])
));

// Dessinés une seule fois par personne, quand on en a besoin.
function remember(draw) {
  let known = new Map();
  return (name) => {
    if (!known.has(name)) {
      known.set(name, draw(name));
    }
    return known.get(name);
  };
}

// Les crêtes, en un seul tracé SVG
export const fingerprint = remember((name) => toPath(drawRidges(PRINTS[name])));

// L'épaisseur de chaque bande, 0 s'il n'y en a pas
export const dna = remember(drawDna);

export const bandY = (i) => (i + 0.5) * DNA_HEIGHT / BANDS;
