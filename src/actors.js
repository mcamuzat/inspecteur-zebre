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
    }, 
    people:{
    "red": {
        sex: 'man',
        tatoo: true,        
        hat: true,
        size: 180        
    }, 
    "grey": {
        sex: 'man',
        tatoo: false,
        hat: true,        
        size: 160
    }, 
    "oliver": {
        sex: 'man',
        tatoo: false,
        size: 163
    },
    "pink": {
        sex: 'man',
        tatoo: true,
        size: 155

    }, 
    "brown": {
        sex: 'woman',
        tatoo: true,
        size: 170


    },
    "black":{
        sex: 'woman',
        tatoo: false,
        size: 150

    } , 
    "canary": {
        sex: 'woman',
        tatoo: false,
        size: 180
    }},
    room:{
      kitchen: {
        inside: true
      },
      saloon: {
        inside: true
      },
      balcony:{
        inside: false
      },
      chamber: {
        inside: true
      },
      pool: {
        inside: false
      },
      "home-cinema": {
        inside: true
      },
      "billard room": {
        inside: true
      },
      "train": {
        inside: false

      }, 
      "garage": {
        inside: true
      }
    }
}
