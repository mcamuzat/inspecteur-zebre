// Met les indices en phrases.
// Chaque valeur ("Knife", "kitchen"...) a plusieurs formes :
//   who  : désigne la personne       -> "la personne qui avait le couteau"
//   is   : ce qu'on dit d'elle       -> "avait le couteau"
//   isNot: la même chose à la forme négative
// Les lieux et les armes ont aussi seen, pour les témoignages : "avec le couteau".
// Pour ajouter une valeur : une ligne dans WORDS suffit.

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const room = (label, place) => ({
  label, who: `la personne vue ${place}`, is: `était ${place}`, isNot: `n'était pas ${place}`,
  seen: place,
});
const weapon = (label, withArticle) => ({
  label, who: `la personne qui avait ${withArticle}`, is: `avait ${withArticle}`, isNot: `n'avait pas ${withArticle}`,
  seen: `avec ${withArticle}`,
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
    "library": room("bibliothèque", "dans la bibliothèque"),
    "cellar": room("cave", "dans la cave"),
    "attic": room("grenier", "dans le grenier"),
    "bathroom": room("salle de bains", "dans la salle de bains"),
    "garden": room("jardin", "dans le jardin"),
    "terrace": room("terrasse", "sur la terrasse"),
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
    "Hammer": weapon("marteau", "le marteau"),
    "Bow": weapon("arc", "l'arc"),
    "Bomb": weapon("bombe", "la bombe"),
    "Candlestick": weapon("chandelier", "le chandelier"),
    "Wrench": weapon("clé anglaise", "la clé anglaise"),
    "Syringe": weapon("seringue", "la seringue"),
  },
  Motivation: {
    "robbing": motive("vol", "pour commettre un vol"),
    "money": motive("argent", "pour l'argent"),
    "love": motive("amour", "par amour"),
    "hate": motive("haine", "par haine"),
    "blackmail": motive("chantage", "à cause d'un chantage"),
  },
};

// Le dessin de chaque valeur, pour les cases à notes.
const ICONS = {
  Room: {
    "kitchen": "🍳", "saloon": "🛋️", "balcony": "🪴", "chamber": "🛏️", "home-cinema": "🎬",
    "pool": "🏊", "billard room": "🎱", "train": "🚂", "garage": "🚗",
    "library": "📚", "cellar": "🍷", "attic": "🕸️", "bathroom": "🛁", "garden": "🌳", "terrace": "⛱️",
  },
  Weapon: {
    "Gun": "🔫", "Axe": "🪓", "Sword": "⚔️", "Snake": "🐍", "Knife": "🔪",
    "Blowgun": "🎯", "Poison": "☠️", "String": "🪢",
    "Hammer": "🔨", "Bow": "🏹", "Bomb": "💣", "Candlestick": "🕯️", "Wrench": "🔧", "Syringe": "💉",
  },
  Motivation: { "robbing": "💎", "money": "💰", "love": "❤️", "hate": "😡", "blackmail": "✉️" },
};

export const icon = (kind, value) => ICONS[kind]?.[value] ?? label(kind, value);

const KIND_LABELS = { Name: "Nom", Room: "Lieu", Weapon: "Arme", Motivation: "Mobile" };

export const kindLabel = (kind) => KIND_LABELS[kind] ?? kind;

function word({ kind, value }) {
  const known = WORDS[kind]?.[value];
  if (known) return known;
  const name = capitalize(value);
  // Les prénoms, et toute valeur pas encore décrite dans WORDS.
  return { label: name, who: name, is: `est ${name}`, isNot: `n'est pas ${name}` };
}

export const label = (kind, value) => capitalize(word({ kind, value }).label);

const who = (x) => word(x).who;
const is = (x) => word(x).is;
const isNot = (x) => word(x).isNot;

// "Red avait le couteau" plutôt que "la personne qui avait le couteau est Red".
const nameFirst = (a, b) => (b.kind === "Name" ? [b, a] : [a, b]);

// Une fonction par type d'indice ; a, b, c sont des { kind, value }.
const SENTENCES = {
  same: (a, b) => { const [s, p] = nameFirst(a, b); return `${who(s)} ${is(p)}`; },
  different: (a, b) => { const [s, p] = nameFirst(a, b); return `${who(s)} ${isNot(p)}`; },

  // Personne ne « connaît » soi-même : une autre façon de dire different.
  knows: (a, b) => { const [s, p] = nameFirst(a, b); return `${who(s)} connaît ${who(p)}`; },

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
  isBrown: (a) => `${who(a)} a les cheveux bruns`,
  isBlond: (a) => `${who(a)} a les cheveux blonds`,
  isRedhead: (a) => `${who(a)} a les cheveux roux`,
  isGrey: (a) => `${who(a)} a les cheveux gris`,
  isOlder: (a) => `${who(a)} a 40 ans ou plus`,
  isYounger: (a) => `${who(a)} a moins de 40 ans`,
  isInside: (a) => `${who(a)} était à l'intérieur`,
};

export const sentence = (type, items) => `${capitalize(SENTENCES[type](...items))}.`;

// « Empreinte relevée sur la hache », « ADN retrouvé dans la cuisine » ; l'image suit.
export const traceText = ({ kind, value }) => (kind === "Weapon"
  ? `Empreinte relevée sur ${weaponWords(value).the}`
  : `ADN retrouvé ${word({ kind, value }).seen}`);

// « J'ai vu la personne avec la hache dans le home cinéma. »
export function testimony(person, seen) {
  const someone = person.kind === "Weapon" ? `la personne ${word(person).seen}` : who(person);
  return `J'ai vu ${someone} ${word(seen).seen}.`;
}

// Pour le mode « Soirée mortelle » : « dans la cuisine » et « la cuisine », « la hache ».
export function roomWords(value) {
  const place = WORDS.Room[value].seen;
  return { place, the: place.replace(/^(dans|sur|à) /, "") };
}

export const weaponWords = (value) => ({ the: WORDS.Weapon[value].seen.replace(/^avec /, "") });

// La partie d'une phrase qui nomme la valeur : « dans la cuisine », « la hache », « par amour ».
export const complement = (item) => (item.kind === "Motivation"
  ? word(item).is.replace(/^a agi /, "")
  : word(item).seen.replace(/^avec /, ""));

// Le mot de la fin : items décrit le coupable, son nom d'abord.
export function confession([name, ...rest]) {
  const facts = rest.map(is);
  return `${who(name)} a menti : ${who(name)} ${facts.slice(0, -1).join(", ")} et ${facts.at(-1)}.`;
}
