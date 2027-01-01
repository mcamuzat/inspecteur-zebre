# Un indice codé dans « L'enquête »

## Intention

Varier les parties : le jeu ne doit pas devenir répétitif. Chaque énigme de « L'enquête »
contient un indice chiffré, avec un code différent chaque jour. Un petit décodeur, sur le
modèle de l'onglet Decoder de Burp Suite, aide à le lire.

Joueurs actuels : l'auteur et son compagnon.

## Décidé avec l'auteur

- L'indice codé va dans « L'enquête », pas dans « Le flair » ni dans un mode à part.
- Un seul indice codé par énigme, utile à la solution, avec un bouton « Aide ».
- Un décodeur où l'on choisit une opération et où l'on peut enchaîner les opérations.
- Les dix codes ci-dessous. Pour le code 10, c'est soit la première lettre de chaque mot,
  soit la dernière ; au joueur de trouver.

## Objectifs

- Reconnaître le code fait partie du jeu : rien ne le nomme avant la première aide.
- On n'est jamais bloqué : la deuxième aide donne le message.
- Les dix codes passent tous par tranche de dix jours, et un même code ne revient jamais
  avant cinq jours.

## Hors périmètre

- Détection automatique du code par le décodeur.
- Deux codes empilés (il n'y a pas de niveau de difficulté dans le jeu).
- Codes dans « Le flair » et « Soirée mortelle ».

## À éviter absolument

- Changer les énigmes du jour déjà parues.
- Trahir l'indice avant qu'il soit décodé (couleur, fausse piste comptée, genre du mot).

## Approches envisagées

1. **Un seul indice codé, indispensable, avec aide : retenue.** Le code compte vraiment et
   personne n'est bloqué.
2. Un indice codé en bonus : sans risque, mais beaucoup de joueurs l'ignoreraient.
3. Plusieurs indices codés : le décodage prendrait le pas sur la déduction.

## Les codes

Texte chiffré : majuscules sans accents, ponctuation et apostrophes remplacées par une
espace. « Phrase » : tout l'indice est caché. « Mot » : seule une valeur l'est.

| # | Code | Cache | Se résout avec |
|---|------|-------|----------------|
| 1 | Phrase entière à l'envers | phrase | décodeur |
| 2 | Chaque mot à l'envers, ordre des mots gardé | phrase | décodeur |
| 3 | Lettres mélangées, sauf la première et la dernière de chaque mot | phrase | l'œil |
| 4 | César, décalage de 1 à 25 | phrase | décodeur |
| 5 | Base64 | phrase | décodeur |
| 6 | Vigenère | phrase | décodeur et clé |
| 7 | Minigrille de mots cachés | mot | l'œil |
| 8 | Alphabet international (Alpha, Bravo...) | phrase | décodeur |
| 9 | Coffre à trois chiffres | mot | déduction |
| 10 | Liste de mots : première ou dernière lettre de chacun | mot | décodeur |

- **Vigenère** : sous le message, « La clé est le prénom du suspect le plus âgé » (ou « le
  plus jeune »). Les âges de `actors.js` sont tous différents, il n'y a donc pas d'égalité.
- **Alphabet international** : prendre l'indice éligible le plus court, et séparer les mots
  par « / ».
- **Minigrille** : 10 × 10, où sont cachés LE, CODE, SECRET, EST et la valeur, à l'endroit
  (horizontal, vertical, diagonale). Consigne affichée : « Une phrase de cinq mots est
  cachée ici. » Aucune autre valeur de la même catégorie ne doit s'y lire. Seulement des
  valeurs de 10 lettres au plus.
- **Coffre** : essais et conditions repris de `posts-instagram/src/code/puzzle.js`, branchés
  sur `src/random.js`. Le bon nombre ouvre le coffre et met l'indice en clair.
- **Liste de mots** : mots français courants, autant que de lettres dans la valeur. Les
  valeurs dont une lettre finale n'a pas de mot (J, par exemple) passent par les premières
  lettres.

Pour les codes de type « mot », la phrase reste lisible et le complément entier est
remplacé, article compris : « La personne vue au salon avait 🔐 ». « avait la 🔐 »
trahirait le genre.

## Choix de l'indice

- L'indice est pris parmi les `relations` finales de `newRiddle`, hors empreintes et ADN.
  `removeUselessRelations` n'y laisse que des indices nécessaires à la déduction du jeu.
  Dans environ 1 % des cas, un raisonnement plus poussé peut s'en passer : c'est accepté,
  sans vérification en plus. Pour un code « mot », la phrase à trou peut suffire à un très
  bon joueur ; c'est accepté.
- Codes « phrase » : pas d'indice contenant des chiffres (« 40 ans », « 1,70 m »).
- Codes « mot » : l'indice doit citer un lieu, une arme ou un mobile.
- Si aucun indice ne convient, on tire une autre énigme.
- Tous les tirages du code se font après ceux de l'énigme.

## Rotation et dates

- Une constante `CODES_FROM`, comme `TRACES_FROM` : le lendemain de la mise en ligne. Avant
  cette date, `newRiddle(day)` rend exactement le même objet qu'aujourd'hui (pas de champ en
  plus) ; le test d'empreintes SHA existant doit passer sans être modifié.
- Par blocs de dix jours : les dix codes, mélangés avec le numéro du bloc pour graine. On
  remélange tant qu'un code revient moins de cinq jours après sa dernière parution dans le
  bloc précédent. (Un ordre fixe éviterait ce cas, mais deviendrait prévisible.)
- Attention : `withSeed` remet `Math.random` en sortant. L'appeler pendant le tirage d'une
  énigme rendrait la suite non reproductible ; l'ordre des codes se calcule avant ou après.
- Partie libre : un code au hasard.

## Jouer

```
Indices
 • Grey connaît la personne qui avait la hache.
 • 🔐 UAETUOC EL TIAVA YBUR         [Décodeur] [Aide]
 • La personne vue dans le salon a agi par amour.
```

**Décodeur.** Le bouton ouvre un panneau sous les indices, le message déjà collé dans une
zone de texte modifiable. « Décoder comme » ajoute une étape dont le résultat s'affiche
dessous ; chaque étape part du résultat de la précédente, peut être changée ou retirée.

- Opérations utiles : à l'envers, mots à l'envers, César (décalage), Base64, Vigenère (clé),
  alphabet international, premières lettres, dernières lettres.
- Codes courants en plus, pour brouiller les pistes : hexadécimal, binaire, Morse, URL.
- Une entrée impossible à décoder affiche « Ce n'est pas du Base64 », sans planter.

**Validation.** Dès que le résultat d'une étape est le message (comparé sur ses seules
lettres), l'indice passe en clair. Sinon :

- lettres mélangées : un champ « Quelle arme (ou quel lieu, quel mobile) est citée ? » ; si
  l'indice n'en cite pas, il ne convient pas à ce code ;
- minigrille : on tape le mot trouvé ; coffre : les trois chiffres.

Majuscules et accents n'importent pas. Une mauvaise réponse est signalée, sans pénalité.

**Aide.** Premier clic : le nom du code. Deuxième : le message en clair. Chaque clic demande
confirmation et ajoute 1 à `mistakes`, donc un 🟥 au partage. L'écran de victoire dit
« Fausses pistes et aides ».

**Tant que l'indice est codé**, `checkRelation` n'est ni affiché ni compté pour lui : pas de
couleur, pas de fausse piste. Une fois en clair, c'est un indice comme les autres. Gagner
sans l'avoir décodé est permis. Si la grille est pleine et un suspect accusé, sans victoire,
un message neutre rappelle : « Il te reste un indice à décoder. » Si l'indice est déjà
contredit au moment où on le décode, il passe au rouge sans compter de fausse piste. En fin de partie, il s'affiche en clair.

**Sauvegarde.** L'état décodé et le nombre d'aides sont sauvés avec l'énigme du jour ; les
étapes du décodeur ne le sont pas. Annuler et « Tout effacer » ne recodent pas l'indice.
Une sauvegarde sans ces champs reste lisible.

## Tests

- Chaque code : chiffrer puis appliquer l'opération du décodeur redonne le message.
- Sur 200 énigmes libres : un seul indice codé, vrai, convenant à son code ; la minigrille ne
  contient qu'une valeur de la catégorie ; le coffre n'a qu'une solution.
- Rotation : dix codes différents par bloc, au moins cinq jours entre deux parutions du même.
- Même jour, même énigme et même code ; les anciennes énigmes ne bougent pas.
- Une fausse piste n'est pas comptée pour l'indice encore codé, ni au moment du décodage.

## Laissé au constructeur

Découpage en fichiers, style visuel, liste de mots, textes exacts des aides et des erreurs,
affichage sur téléphone (la grille et le décodeur doivent y tenir en largeur).
