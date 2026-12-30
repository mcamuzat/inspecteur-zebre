// Les suspects, les lieux et les questions qu'on peut poser sur eux.
export const Actor = {
    question: {
        isMan: {
            line: "Name", 
            lambda: (x,data) => (data['people'][x]['sex'] === "man") 
        },
        isWoman: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['sex'] !== "man") 
        },
        haveTatoo: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['tatoo'] === true) 
        },
        haveHat: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['hat'] === true) 
        },
        haveSize: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['size'] >= 170) 
        },
        isSmall: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['size'] < 170) 
        },
        isInside: {
            line: "Room",
            lambda: (x,data) => (data['room'][x]['inside'] === true)
        },
        isBrown: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['hair'] === "brun")
        },
        isBlond: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['hair'] === "blond")
        },
        isRedhead: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['hair'] === "roux")
        },
        isGrey: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['hair'] === "gris")
        },
        isOlder: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['age'] >= 40)
        },
        isYounger: {
            line: "Name",
            lambda: (x,data) => (data['people'][x]['age'] < 40)
        },
    },
    people: {
      red: { sex: "man", size: 180, age: 45, hair: "roux", tatoo: true, hat: true },
      grey: { sex: "man", size: 160, age: 67, hair: "gris", tatoo: false, hat: true },
      oliver: { sex: "man", size: 163, age: 28, hair: "brun", tatoo: false, hat: false },
      pink: { sex: "man", size: 155, age: 34, hair: "blond", tatoo: true, hat: false },
      white: { sex: "man", size: 185, age: 58, hair: "gris", tatoo: false, hat: false },
      indigo: { sex: "man", size: 174, age: 23, hair: "brun", tatoo: true, hat: true },
      brown: { sex: "woman", size: 170, age: 41, hair: "brun", tatoo: true, hat: false },
      black: { sex: "woman", size: 150, age: 31, hair: "brun", tatoo: false, hat: false },
      canary: { sex: "woman", size: 180, age: 26, hair: "blond", tatoo: false, hat: false },
      jade: { sex: "woman", size: 166, age: 37, hair: "roux", tatoo: false, hat: true },
      ruby: { sex: "woman", size: 172, age: 52, hair: "roux", tatoo: true, hat: false },
      hazel: { sex: "woman", size: 158, age: 63, hair: "gris", tatoo: false, hat: true },
    },
    room: {
      "kitchen": { inside: true },
      "saloon": { inside: true },
      "balcony": { inside: false },
      "chamber": { inside: true },
      "pool": { inside: false },
      "home-cinema": { inside: true },
      "billard room": { inside: true },
      "train": { inside: false },
      "garage": { inside: true },
      "library": { inside: true },
      "cellar": { inside: true },
      "attic": { inside: true },
      "bathroom": { inside: true },
      "garden": { inside: false },
      "terrace": { inside: false },
    },
}

export const WEAPONS = [
  "Gun", "Axe", "Sword", "Snake", "Knife", "Blowgun", "Poison", "String",
  "Hammer", "Bow", "Bomb", "Candlestick", "Wrench", "Syringe",
];
