// Mode « L'enquête » : le lieu, l'arme et le mobile de chaque suspect.
import { Actor } from './actors.js'
import {
  checkRelation, checkTestimony, chosenKinds, emptyCells, isWon, newRiddle, verdict,
} from './classic.js'
import NoteCell from './NoteCell.jsx'
import { icon, kindLabel, label } from './phrases.js'
import { Actions, Clue, Description, Header, NotesHelp, Testimonies, Verdict } from './ui.jsx'
import { useGame } from './useGame.js'

const Suspect = ({name, options, cells, grid, index, onChange}) => (
  <section className="suspect">
    <div>
      <h2>{label("Name", name)}</h2>
      <Description name={name}/>
    </div>
    {chosenKinds.map((kind, y) => kind !== "Name" && (
      <div key={kind}>
        <span className="kind">{kindLabel(kind)}</span>
        <NoteCell kind={kind} options={options[y]} cell={cells[y][index]}
          taken={grid[y].filter((x, j) => x !== "" && j !== index)}
          title={`${kindLabel(kind)}, ${label("Name", name)}`}
          onChange={(cell) => onChange(cell, index, y)}/>
      </div>
    ))}
  </section>
)

// Ce que veut dire chaque dessin
const Legend = ({options}) => (
  <section className="panel legend">
    <NotesHelp/>
    <dl>
      {chosenKinds.map((kind, y) => kind !== "Name" && (
        <div key={kind}>
          <dt>{kindLabel(kind)}</dt>
          {options[y].map((x) => <dd key={x}><span aria-hidden="true">{icon(kind, x)}</span> {label(kind, x)}</dd>)}
        </div>
      ))}
    </dl>
  </section>
)

const Clues = ({grid, relations, rooms}) => {
  let outside = rooms.filter((x) => !Actor.room[x].inside);
  return (
    <section className="panel">
      <h2>Indices</h2>
      {outside.length > 0 && (
        <p className="hint">À l&apos;extérieur : {outside.map((x) => label("Room", x)).join(", ")}.</p>
      )}
      <ul className="clues">
        {relations.map((relation, i) => (
          <Clue key={i} valid={checkRelation(relation, grid)}>{relation[3]}</Clue>
        ))}
      </ul>
    </section>
  );
}

const RULES = {
  id: "classic",
  create: newRiddle,
  emptyCells,
  isWon: (riddle, accused, grid) => isWon(riddle, grid, accused),
  checkClues: ({ relations }, grid) => relations.map((relation) => checkRelation(relation, grid)),
  clueTexts: ({ relations }) => relations.map((relation) => relation[3]),
};

export default function Classic(props) {
  const game = useGame(RULES, props);
  const { riddle, cells, grid, accused } = game;

  const onChange = (cell, x, y) => {
    game.setCells(cells.map((row, i) => (i === y ? row.map((old, j) => (j === x ? cell : old)) : row)));
  };

  return (
    <>
      <Header {...props} game={game}/>
      <main>
        <Verdict mode="classic" game={game} streak={props.streak}
          text={game.done ? verdict(accused, grid) : null}/>
        <div className="suspects">
          {grid[chosenKinds.indexOf("Name")].map((name, i) => (
            <Suspect key={name} name={name} options={riddle.options} cells={cells} grid={grid}
              index={i} onChange={onChange}/>
          ))}
        </div>
        <Legend options={riddle.options}/>
        <div className="panels">
          <Testimonies title="Témoignages" accused={accused} onAccuse={game.accuse}
            lines={riddle.testimonies.map((t) => ({ ...t, valid: checkTestimony(t, accused, grid) }))}/>
          <Clues grid={grid} relations={riddle.relations} rooms={riddle.options[chosenKinds.indexOf("Room")]}/>
        </div>
        <Actions game={game}/>
      </main>
    </>
  )
}
