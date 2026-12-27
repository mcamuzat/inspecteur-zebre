// Met les indices en phrases.
// Chaque valeur ("Knife", "kitchen"...) a trois formes :
//   who  : désigne la personne       -> "la personne qui avait le couteau"
//   is   : ce qu'on dit d'elle       -> "avait le couteau"
//   isNot: la même chose à la forme négative
// Pour ajouter une valeur : une ligne dans WORDS suffit.

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const room = (label, place) => ({
  label, who: `la personne vue ${place}`, is: `était ${place}`, isNot: `n'était pas ${place}`,
});
const weapon = (label, withArticle) => ({
  label, who: `la personne qui avait ${withArticle}`, is: `avait ${withArticle}`, isNot: `n'avait pas ${withArticle}`,
});
const motive = (label, why) => ({
  label, who: `la personne qui a agi ${why}`, is: `a agi ${why}`, isNot: `n'a pas agi ${why}`,
});

const WORDS = {
  Room: {
    "kitchen": room("cuisine", "dans la cuisine"),
    "saloon": room("salon", "dans le salon"),
    "balcony": room("balcon", "sur le balcon"),
    "chamber": room("chambre", "dans la chambre"),
    "home-cinema": room("home cinéma", "dans le home cinéma"),
    "pool": room("piscine", "à la piscine"),
    "billard room": room("salle de billard", "dans la salle de billard"),
    "train": room("train", "dans le train"),
    "garage": room("garage", "dans le garage"),
  },
  Weapon: {
    "Gun": weapon("pistolet", "le pistolet"),
    "Axe": weapon("hache", "la hache"),
    "Sword": weapon("épée", "l'épée"),
    "Snake": weapon("serpent", "le serpent"),
    "Knife": weapon("couteau", "le couteau"),
    "Blowgun": weapon("sarbacane", "la sarbacane"),
    "Poison": weapon("poison", "le poison"),
    "String": weapon("corde", "la corde"),
  },
  Motivation: {
    "robbing": motive("vol", "pour commettre un vol"),
    "money": motive("argent", "pour l'argent"),
    "love": motive("amour", "par amour"),
    "hate": motive("haine", "par haine"),
    "blackmail": motive("chantage", "à cause d'un chantage"),
  },
};

const KIND_LABELS = { Name: "Nom", Room: "Lieu", Weapon: "Arme", Motivation: "Mobile" };

export const kindLabel = (kind) => KIND_LABELS[kind] ?? kind;

function word({ kind, value }) {
  const known = WORDS[kind]?.[value];
  if (known) return known;
  const name = capitalize(value);
  // Les prénoms, et toute valeur pas encore décrite dans WORDS.
  return { label: name, who: name, is: `est ${name}`, isNot: `n'est pas ${name}` };
}

export const label = (kind, value) => word({ kind, value }).label;

const who = (x) => word(x).who;
const is = (x) => word(x).is;
const isNot = (x) => word(x).isNot;

// "Red avait le couteau" plutôt que "la personne qui avait le couteau est Red".
const nameFirst = (a, b) => (b.kind === "Name" ? [b, a] : [a, b]);

// Une fonction par type d'indice ; a, b, c sont des { kind, value }.
const SENTENCES = {
  same: (a, b) => { const [s, p] = nameFirst(a, b); return `${who(s)} ${is(p)}`; },
  different: (a, b) => { const [s, p] = nameFirst(a, b); return `${who(s)} ${isNot(p)}`; },

  justLeft: (a, b) => `${who(a)} est juste à gauche de ${who(b)}`,
  justRight: (a, b) => `${who(a)} est juste à droite de ${who(b)}`,
  nextTo: (a, b) => `${who(a)} est juste à côté de ${who(b)}`,
  left: (a, b) => `${who(a)} est quelque part à gauche de ${who(b)}`,
  right: (a, b) => `${who(a)} est quelque part à droite de ${who(b)}`,
  notLeft: (a, b) => `${who(a)} n'est pas à gauche de ${who(b)}${maybeSame(a, b)}`,
  notRight: (a, b) => `${who(a)} n'est pas à droite de ${who(b)}${maybeSame(a, b)}`,
  justBetween: (a, b, c) => `${who(a)} est juste entre ${who(b)} et ${who(c)}`,
  between: (a, b, c) => `${who(a)} est quelque part entre ${who(b)} et ${who(c)}`,

  farLeft: (a) => `${who(a)} est tout à gauche`,
  farRight: (a) => `${who(a)} est tout à droite`,
  middle: (a) => `${who(a)} est au milieu`,
  farEnd: (a) => `${who(a)} est à l'une des deux extrémités`,
  odd: (a) => `${who(a)} est à une position impaire`,
  even: (a) => `${who(a)} est à une position paire`,
  otherParity: (a, b) => `entre ${who(a)} et ${who(b)}, l'une des positions est paire et l'autre impaire`,
  sameParity: (a, b) =>
    `les positions de ${who(a)} et de ${who(b)} sont toutes les deux paires ou toutes les deux impaires${maybeSame(a, b)}`,

  // a est le sujet commun
  oneOf: (a, b, c) => `soit ${who(a)} ${is(b)}, soit ${who(a)} ${is(c)}, mais pas les deux`,
  anyOf: (a, b, c) => `${who(a)} ${is(b)} ou ${is(c)}, ou les deux`,
  notBoth: (a, b, c) => `${who(a)} ${isNot(b)} ou ${isNot(c)}, ou les deux`,

  isMan: (a) => `${who(a)} est un homme`,
  isWoman: (a) => `${who(a)} est une femme`,
  haveTatoo: (a) => `${who(a)} a un tatouage`,
  haveHat: (a) => `${who(a)} porte un chapeau`,
  haveSize: (a) => `${who(a)} mesure au moins 1,70 m`,
  isSmall: (a) => `${who(a)} mesure moins de 1,70 m`,
  isInside: (a) => `${who(a)} était à l'intérieur`,
};

// Deux valeurs de catégories différentes peuvent appartenir à la même personne.
function maybeSame(a, b) {
  return a.kind === b.kind ? "" : " (c'est peut-être la même personne)";
}

export const sentence = (type, items) => `${capitalize(SENTENCES[type](...items))}.`;
