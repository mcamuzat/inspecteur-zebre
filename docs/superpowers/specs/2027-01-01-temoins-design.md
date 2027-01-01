# Des témoins fiables ou mythomanes dans « L'enquête »

**Intention.** Varier les parties avec des raisonnements de chevaliers et menteurs.

**Décidé avec l'auteur.** Trois témoins extérieurs à l'affaire ; chacun dit toujours vrai ou
ment toujours, et on ne sait pas combien mentent. Un jour sur deux dans « L'enquête » ;
l'indice codé reste quotidien. Noter qui l'on croit est un pense-bête, pas une condition
pour gagner. Les cinq suspects et leur unique menteur ne changent pas.

**Approches.** Un jour sur deux dans « L'enquête » : retenue. Tous les jours : trop chargé.
Un mode à part : une partie complète à inventer autour des témoins.

**Hors périmètre.** Les suspects qui parlent les uns des autres, le complice.

## Ce que dit un témoin

- un fait : « La personne qui avait le couteau était dans la cuisine. » ;
- sur un autre : « Pas du tout ! » (juste après un fait), « Le facteur ment. », « … dit la vérité. » ;
- sur les deux autres : ils sont pareils ; « Si la voisine dit vrai, le majordome aussi. » ;
- un fait sous condition : « Si la voisine ment, alors Ruby avait la hache. » ;
- sur les trois : « Exactement un de nous trois ment. », « Nous mentons tous les trois. »…

« Si P, alors Q » n'est faux que si P est vrai et Q faux.

## Garanties

- Une seule grille et une seule façon de classer les témoins, trouvées sans deviner : chaque
  autre hypothèse (coupable × témoins) mène à une contradiction.
- Chaque témoin est nécessaire : sans sa phrase, l'énigme ne se résout plus.
- Les phrases seules laissent deux à quatre classements possibles : il faut aussi les indices.
- Gagner exige une grille compatible avec les témoins ; un message le dit si elle ne l'est pas.
- `WITNESSES_FROM` : les énigmes d'avant, et les jours sans témoins, restent identiques.

## À l'écran

Un panneau « Témoins » sous les témoignages, avec ✓ et ✗ par témoin. Une phrase incompatible
avec les notes et la grille passe au rouge, sans compter de fausse piste. Les notes sont
sauvées, et « Annuler » et « Tout effacer » s'y appliquent. À la fin, on voit qui était mythomane.

## Les jumeaux (ajout)

Un jour à témoins sur deux, à partir du 2027-01-05, deux des trois témoins sont jumeaux, Castor et
Pollux : l'un dit toujours vrai, l'autre ment toujours, et rien ne les distingue. Noter l'un
✓ note l'autre ✗. Les mêmes garanties s'appliquent ; les autres jours ne changent pas.

## Trouvé en chemin : le générateur aléatoire

Avec une graine, la bibliothèque `random` répète ses tirages tous les 4 600 environ : une énigme
difficile à tirer bouclait sans fin. À partir du 2027-01-02, les énigmes du jour utilisent un
générateur sfc32 (`src/random.js`). Celles d'avant gardent l'ancien (`withDay`).
