# 🦓 Inspecteur Zèbre

Un jeu de déduction inspiré du *Zebra Puzzle*, avec un menteur en plus.
On y joue ici : https://mcamuzat.github.io/inspecteur-zebre/

- **L'enquête** : retrouver le lieu, l'arme et le mobile de chaque suspect.
  Une empreinte sur une arme ou un ADN dans un lieu se compare avec les fiches.
  Un des indices est codé, avec un code différent chaque jour et un décodeur pour le lire.
  Un jour sur deux, trois témoins s'en mêlent : fiables ou mythomanes, à toi de voir.
  Parfois, deux d'entre eux sont jumeaux : l'un dit vrai, l'autre ment.
- **Soirée mortelle** : retrouver où était chacun, heure par heure.
- **Le flair** : acheter ses indices un par un, et accuser dès qu'on en sait assez.
  Un seul essai ; moins on dépense, meilleur est le score.
- **L'affaire classée** : trois vieux dossiers où un mot est effacé. L'inspecteur a su conclure :
  avec quel mot pouvait-il en être certain ?

Chaque mode a son énigme du jour, la même pour tout le monde. En résoudre au
moins une par jour prolonge la série ; afficher la solution ne compte pas. Les
parties libres sont illimitées.

## Développement

```sh
npm install
npm run dev
npm test
```

L'énigme du jour est tirée avec la date pour graine (`src/useGame.js`), sans
serveur. Modifier le générateur, les suspects ou les mots change donc aussi les
énigmes du jour, y compris celle en cours.

Chaque poussée sur `master` publie le site (`.github/workflows/pages.yml`).
