// Écrire un mot avec la première, ou la dernière, lettre de chaque mot d'une liste.
import { normalize } from './codes.js'
import { randomShuffle } from './random.js'

const WORDS = `
abeille absent accord agneau agenda album alcool ami ananas ancien animal anorak août arbre artiste avion avril
bague balai ballon banane barbe bateau bazar blanc bijou bleu bocal bol bonbon bouton bravo brebis brique bus
cactus café camp canard carnet casque cerf chat chef cheval chien cinéma cinq citron clou club colis coq
dragon drap début dentiste désert dessin dimanche disque docteur domino dos douche drapeau
écharpe échec école écran écureuil éléphant enfant escargot étang étoile examen
facteur fantôme farine fenêtre ferme fil flamme fleur forêt fourmi fromage fruit fusil
galop gant garçon gâteau girafe gomme gorille grand grenouille guitare
hamac haricot herbe hérisson héron hibou hiver homard hôtel huile
idée igloo île image immeuble insecte iris ivoire
jaguar jambon janvier jaune jeudi jouet jupe jus
kayak képi kilo kimono kiwi koala
lac lampe lapin lavabo légume lettre lion livre long loup lundi lune
maïs maison manteau marché match matin melon micro miel mouton museau musique
navet neige nez nid noix nombre novembre nuage numéro
oiseau olive ombre oncle ongle opéra orage orange oreille ours
palmier panda papier parc parfum parking patin pilote plomb pomme poney pont poulet punch
quai quart quatre quiche quille quotidien
radeau radis rang raisin renard requin riz robe robot roman rouge ruban
sabot sac salade samedi sandwich sang sapin savon singe soleil souris stylo sucre
tabac table talon tambour tapis tasse taxi tigre tomate tracteur triangle trou
univers urgent usage usine utile
vache valise vélo vent verger vigne village violon volcan
wagon week-end
yaourt yeux
zone zoo
`.trim().split(/\s+/).filter((word) => !word.includes("-"));

// Des mots différents, ou null s'il en manque pour une des lettres.
function spell(target, position) {
  let left = randomShuffle(WORDS);
  let list = [];
  for (const letter of target) {
    let i = left.findIndex((word) => normalize(word).at(position) === letter);
    if (i === -1) {
      return null;
    }
    list.push(...left.splice(i, 1));
  }
  return list;
}

// target en majuscules, sans espaces. On essaie les deux façons, dans un ordre au hasard.
export function spellWith(target) {
  let [one, other] = randomShuffle([0, -1]);
  return spell(target, one) ?? spell(target, other);
}
