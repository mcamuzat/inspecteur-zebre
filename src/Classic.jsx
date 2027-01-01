// Mode « L'enquête » : le lieu, l'arme et le mobile de chaque suspect.
import { useState } from 'react'
import { Actor } from './actors.js'
import {
  checkClues, checkTestimony, chosenKinds, emptyCells, isWon, newRiddle, verdict,
} from './classic.js'
import { Dna, Fingerprint } from './Forensics.jsx'
import NoteCell from './NoteCell.jsx'
import { icon, kindLabel, label } from './phrases.js'
import { CodedClue, Decoder } from './Secret.jsx'
import { Actions, Clue, Description, Header, NotesHelp, Testimonies, Verdict } from './ui.jsx'
import { useGame } from './useGame.js'
import { Witnesses } from './Witnesses.jsx'
import { agree } from './witnesses.js'

export const Suspect = ({name, options, cells, grid, index, onChange}) => (
  <section className="suspect">
    <div>
      <h2>{label("Name", name)}</h2>
      <Description name={name}/>
      <div className="forensics">
        <Fingerprint name={name} title={`Empreinte de ${label("Name", name)}`}/>
        <Dna name={name} title={`ADN de ${label("Name", name)}`}/>
      </div>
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
export const Legend = ({options}) => (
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

// Une trace à comparer avec les fiches des suspects
export const Trace = ({text, kind, person}) => {
  let Drawing = kind === "Weapon" ? Fingerprint : Dna;
  return <span className="trace">{text} : <Drawing name={person} title={text}/></span>;
}

const Clues = ({game}) => {
  const [decoderOpen, setDecoderOpen] = useState(false);
  let { grid, accused, riddle, decoded, done, helps } = game;
  let { relations, secret, options, witnesses } = riddle;
  let outside = options[chosenKinds.indexOf("Room")].filter((x) => !Actor.room[x].inside);
  let readable = decoded || done;
  let isCoded = (i) => secret?.index === i && !readable;
  let states = checkClues(riddle, grid, readable);
  // La grille est pleine, mais ce n'est pas gagné : on rappelle l'indice sans dire s'il est respecté.
  let isFull = !done && accused !== null && grid.every((row) => !row.includes(""));
  let isCodeLeft = isFull && secret && !readable;
  let isOdd = isFull && witnesses && !agree(witnesses, grid);
  return (
    <section className="panel">
      <h2>Indices</h2>
      {outside.length > 0 && (
        <p className="hint">À l&apos;extérieur : {outside.map((x) => label("Room", x)).join(", ")}.</p>
      )}
      <ul className="clues">
        {relations.map((relation, i) => isCoded(i) ? (
          <CodedClue key={i} secret={secret} helps={helps} onHelp={game.help} onDecoded={game.decode}
            decoderOpen={decoderOpen} onToggleDecoder={() => setDecoderOpen(!decoderOpen)}/>
        ) : (
          <Clue key={i} valid={states[i]}>
            {relation[4] ? <Trace text={relation[3]} {...relation[4]}/> : relation[3]}
          </Clue>
        ))}
      </ul>
      {relations.some(({ 3: text }, i) => !isCoded(i) && text.includes("connaît")) && (
        <p className="hint">Personne ne se « connaît » soi-même : ce sont toujours deux suspects différents.</p>
      )}
      <p role="status" className="hint">{[
        isCodeLeft && "Il te reste un indice à décoder.",
        isOdd && "Ce que disent les témoins ne colle pas avec ta grille.",
      ].filter(Boolean).join(" ")}</p>
      {decoderOpen && secret?.cipher && !done && (
        <Decoder secret={secret} decoded={decoded} onDecoded={game.decode} onClose={() => setDecoderOpen(false)}/>
      )}
    </section>
  );
}

const RULES = {
  id: "classic",
  create: newRiddle,
  emptyCells,
  isWon: (riddle, accused, grid) => isWon(riddle, grid, accused),
  checkClues,
  clueTexts: ({ relations, secret, witnesses }) => (
    [...relations.map((relation) => relation[3]), ...(witnesses?.people.map(({ text }) => text) ?? []), ...(secret ? [`${secret.code} ${secret.index}`] : [])]
  ),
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
          <div className="column">
            <Testimonies title="Témoignages" accused={accused} onAccuse={game.accuse}
              lines={riddle.testimonies.map((t) => ({ ...t, valid: checkTestimony(t, accused, grid) }))}/>
            {riddle.witnesses && <Witnesses game={game}/>}
          </div>
          {/* Une autre énigme : le décodeur repart de zéro. */}
          <Clues key={RULES.clueTexts(riddle).join()} game={game}/>
        </div>
        <Actions game={game}/>
      </main>
    </>
  )
}
