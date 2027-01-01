# Indice codé : plan de réalisation

**But :** un indice chiffré par énigme de « L'enquête », un décodeur et deux aides.
**Spec :** `docs/superpowers/specs/2027-01-01-indice-code-design.md`
**Technique :** React 19, Vite, `node --test`, aucune dépendance de plus.
**Exécution :** directe, sur la branche `indice-code`, puis une relecture de toute la branche.

## Contraintes

- Le test SHA des énigmes du 30/12, 31/12 et 01/01 passe sans être modifié.
- `withSeed` doit pouvoir s'imbriquer : il rend le générateur précédent, pas `Math.random`.
- Rien ne nomme le code ni ne colore l'indice avant qu'il soit en clair.

## À surveiller (un test chacun)

1. Le rappel « personne ne se connaît soi-même » ne doit pas trahir un indice encore codé.
2. Décodeur : texte vide, clé vide, Base64 ou hexadécimal faux : un message, pas de plantage.
3. Réponse tapée avec article, accents ou minuscules (« la clé anglaise ») : acceptée.
4. Une valeur en double ou une autre valeur de la catégorie lisible dans la minigrille.
5. Une ancienne sauvegarde, sans état de décodage, se recharge.

## Tâches

1. **Codes et décodeur** (`src/codes.js`, `tests/codes.test.js`).
   `normalize(text)`, `letters(text)`, `ENCODERS[id](message, param)`,
   `OPERATIONS = [{ id, label, param?, run(text, param) }]` ; `run` lève une `Error` lisible.
2. **Coffre, minigrille, liste de mots** (`src/safe.js`, `src/wordgrid.js`, `src/wordlist.js`).
   `newSafe() -> { digits, clues }`, `newWordGrid(word, others) -> string[]`,
   `spellWith(word) -> string[] | null`.
3. **Choix de l'indice et rotation** (`src/secret.js`, `phrases.js`, `classic.js`, `random.js`).
   `codeOfDay(day) -> id | null`, `makeSecret(code, { relations, options, names }, kinds)`,
   `isAnswer(secret, text)`. `newRiddle` ajoute `secret` à l'énigme.
4. **Partie** (`useGame.js`) : `decoded`, `helps`, `decode()`, `help()`, sauvegarde.
5. **Écran** (`Secret.jsx`, `Classic.jsx`, `ui.jsx`, `App.css`), README, essai dans Chromium.
