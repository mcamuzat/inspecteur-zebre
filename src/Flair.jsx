// Mode « Le flair » : acheter des indices, puis accuser dès qu'on en sait assez.
import { Actor } from './actors.js'
import { checkRelation, checkTestimony, chosenKinds, emptyCells, verdict } from './classic.js'
import { Legend, Suspect, Trace } from './Classic.jsx'
import { CARD_TYPES, accusation, backOf, costOf, isRight, newFlair, starsFor } from './flair.js'
import { kindLabel, label } from './phrases.js'
import { Actions, Clue, Header, Testimonies, Verdict } from './ui.jsx'
import { useGame } from './useGame.js'

const RULES = {
  id: "flair",
  create: newFlair,
  emptyCells,
  isWon: () => false, // ici, c'est le joueur qui décide d'accuser
  checkClues: () => [],
  clueTexts: ({ cards }) => cards.map(({ relation }) => relation[3]),
};

const points = (n) => `${n} point${n > 1 ? "s" : ""}`;

// Les cartes qui restent : on voit leur type, leur prix et les catégories dont elles parlent.
const Deck = ({game}) => (
  <div className="deck">
    {CARD_TYPES.map(({ type, title, cost }) => {
      let left = game.riddle.cards.flatMap((card, i) => (card.type === type && !game.drawn.includes(i) ? [[card, i]] : []));
      return left.length > 0 && (
        <div key={type}>
          <h3>{title} · {points(cost)}</h3>
          <div className="cards">
            {left.map(([card, i]) => (
              <button key={i} type="button" className="card" disabled={game.done} onClick={() => game.draw(i)}
                aria-label={`${title} : ${backOf(card).map(kindLabel).join(" et ")}, ${points(cost)}`}>
                {backOf(card).map(kindLabel).join(" + ")}
              </button>
            ))}
          </div>
        </div>
      );
    })}
  </div>
)

const Conclude = ({game, spent}) => {
  let { accused, grid, riddle } = game;
  let values = accusation(accused, grid);
  const conclude = () => {
    let facts = values.map((value, y) => label(chosenKinds[y], value)).join(", ");
    if (window.confirm(`Tu accuses : ${facts}. Tu n'as qu'un seul essai. C'est ton dernier mot ?`)) {
      game.conclude(isRight(riddle, accused, grid));
    }
  };
  return (
    <section className="panel">
      <div className="conclude">
        <span className="spent">Dépensé : {points(spent)}</span>
        {!game.done && <button type="button" onClick={conclude} disabled={values === null}>J&apos;en sais assez, j&apos;accuse !</button>}
      </div>
      {!game.done && (
        <p className="hint">
          {accused === null
            ? "Pour accuser, désigne le menteur dans les témoignages, puis choisis son lieu, son arme et son mobile sur sa fiche."
            : values === null
              ? `Il te reste à choisir le lieu, l'arme et le mobile de ${label("Name", accused)} sur sa fiche.`
              : "Un seul essai : les autres suspects n'ont pas besoin d'être complets."}
        </p>
      )}
    </section>
  );
}

const Bought = ({game}) => {
  let { riddle, drawn, grid } = game;
  let outside = riddle.options[chosenKinds.indexOf("Room")].filter((x) => !Actor.room[x].inside);
  return (
    <section className="panel">
      <h2>Tes indices</h2>
      {outside.length > 0 && (
        <p className="hint">À l&apos;extérieur : {outside.map((x) => label("Room", x)).join(", ")}.</p>
      )}
      {drawn.length === 0 && <p className="hint">Aucun pour l&apos;instant : achète une carte.</p>}
      <ul className="clues">
        {drawn.map((i) => {
          let { relation } = riddle.cards[i];
          return (
            <Clue key={i} valid={checkRelation(relation, grid)}>
              {relation[4] ? <Trace text={relation[3]} {...relation[4]}/> : relation[3]}
            </Clue>
          );
        })}
      </ul>
      {drawn.some((i) => riddle.cards[i].type === "knows") && (
        <p className="hint">Personne ne se « connaît » soi-même : ce sont toujours deux suspects différents.</p>
      )}
    </section>
  );
}

export default function Flair(props) {
  const game = useGame(RULES, props);
  const { riddle, cells, grid, accused, drawn } = game;
  const spent = costOf(drawn.map((i) => riddle.cards[i]));
  const { best, average } = riddle.par;
  const stars = "⭐".repeat(starsFor(spent, riddle.par));

  const onChange = (cell, x, y) => {
    game.setCells(cells.map((row, i) => (i === y ? row.map((old, j) => (j === x ? cell : old)) : row)));
  };

  return (
    <>
      <Header {...props} game={game}/>
      <main>
        <Verdict mode="flair" game={game} streak={props.streak}
          text={game.done ? verdict(accused, grid) : null}
          summary={`${points(spent)} ${stars} En piochant au hasard, on en dépense environ ${average} ; avec les cartes idéales, ${best}.`}
          result={`🔎 ${points(spent)} ${stars}`}/>
        <div className="suspects">
          {grid[chosenKinds.indexOf("Name")].map((name, i) => (
            <Suspect key={name} name={name} options={riddle.options} cells={cells} grid={grid}
              index={i} onChange={onChange}/>
          ))}
        </div>
        <Legend options={riddle.options}/>
        <div className="panels">
          <div className="column">
            <Testimonies title="Témoignages" accused={accused} onAccuse={game.accuse}
              lines={riddle.testimonies.map((t) => ({ ...t, valid: checkTestimony(t, accused, grid) }))}/>
            <Bought game={game}/>
          </div>
          <div className="column">
            <Conclude game={game} spent={spent}/>
            <section className="panel">
              <h2>Indices à acheter</h2>
              <p className="hint">Tu vois de quoi parle une carte, pas ce qu&apos;elle dit. Dépense le moins possible.</p>
              <Deck game={game}/>
            </section>
          </div>
        </div>
        <Actions game={game}/>
      </main>
    </>
  )
}
