import { useState } from 'react'
import {
  HOURS, PLAN, ROOMS, checkAlibi, checkClue, crimeFacts, eveningConfession, isBadMove, isEveningWon, newEvening,
} from './evening.js'
import NoteCell from './NoteCell.jsx'
import { icon, label } from './phrases.js'
import { Actions, Clue, Description, Header, NotesHelp, Testimonies, Verdict } from './ui.jsx'
import { useGame } from './useGame.js'

// cells[suspect][heure] = { value, out } : la pièce choisie ("" si le joueur hésite encore)
// et celles qu'il a barrées.
const emptyCells = ({ names }) => names.map(() => HOURS.map(() => ({ value: "", out: [] })));

// Le plan, avec les suspects là où le joueur les a placés à l'heure du curseur.
const Plan = ({names, crime, grid}) => {
  const [hour, setHour] = useState(0);
  let isIn = (room) => names.filter((_, s) => grid[s][hour] === room);
  let missing = isIn("");
  return (
    <section className="panel">
      <h2>Plan</h2>
      <label className="hour">
        <span>À {HOURS[hour]} h</span>
        <input type="range" min="0" max={HOURS.length - 1} value={hour}
          aria-valuetext={`${HOURS[hour]} h`} onChange={(e) => setHour(Number(e.target.value))}/>
      </label>
      <div className="plan">
        {PLAN.flat().map((room) => (
          <div key={room} className={room === crime.room ? "room crime" : "room"}>
            <span aria-hidden="true">{icon("Room", room)}</span> <span className="name">{label("Room", room)}</span>
            {room === crime.room && <span className="note">crime, {HOURS[crime.hour]} h</span>}
            {room === crime.store && <span className="note">{label("Weapon", crime.weapon)}</span>}
            <div className="people">
              {isIn(room).map((name) => <span key={name} className="person">{label("Name", name)}</span>)}
            </div>
          </div>
        ))}
      </div>
      <p className="hint">
        {missing.length > 0
          ? `Pas encore placés à ${HOURS[hour]} h : ${missing.map((name) => label("Name", name)).join(", ")}.`
          : `Tout le monde est placé à ${HOURS[hour]} h.`}
      </p>
      <p className="hint">On passe d&apos;une pièce à l&apos;autre par les côtés, pas en diagonale.</p>
    </section>
  );
}

const Timetable = ({names, crime, cells, grid, onChange}) => (
  <section className="panel">
    <NotesHelp/>
    <p className="hint">Les pièces sont rangées comme sur le plan.</p>
    <div className="timetable">
      <table>
        <thead>
          <tr>
            <th scope="col">Suspect</th>
            {HOURS.map((hour, h) => (
              <th key={hour} scope="col" className={h === crime.hour ? "crime" : ""}>
                {hour} h{h === crime.hour && " (crime)"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((name, s) => (
            <tr key={name}>
              <th scope="row">{label("Name", name)}<Description name={name}/></th>
              {HOURS.map((hour, h) => (
                <td key={hour}>
                  <NoteCell kind="Room" options={ROOMS} cell={cells[s][h]} bad={isBadMove(grid[s], h)}
                    title={`${label("Name", name)}, ${hour} h`} onChange={(cell) => onChange(s, h, cell)}/>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
)

const RULES = {
  id: "evening",
  create: newEvening,
  emptyCells,
  isWon: isEveningWon,
  checkClues: ({ clues }, grid) => clues.map((clue) => checkClue(clue, grid)),
  clueTexts: ({ clues }) => clues.map((clue) => clue.text),
};

export default function Evening(props) {
  const game = useGame(RULES, props);
  const { riddle, cells, grid, accused } = game;

  const onChange = (s, h, cell) => {
    game.setCells(cells.map((row, i) => (i === s ? row.map((old, j) => (j === h ? cell : old)) : row)));
  };

  return (
    <>
      <Header {...props} game={game}/>
      <main>
        <Verdict mode="evening" game={game} streak={props.streak}
          text={game.done ? eveningConfession(riddle, accused) : null}/>
        <div className="panels first">
          <section className="panel">
            <h2>L&apos;affaire</h2>
            <ul className="clues">
              {crimeFacts(riddle, accused, grid).map(({ text, valid }) => <Clue key={text} valid={valid}>{text}</Clue>)}
            </ul>
          </section>
          <Plan names={riddle.names} crime={riddle.crime} grid={grid}/>
        </div>
        <Timetable names={riddle.names} crime={riddle.crime} cells={cells} grid={grid} onChange={onChange}/>
        <div className="panels">
          <Testimonies title="Alibis" accused={accused} onAccuse={game.accuse}
            lines={riddle.alibis.map((alibi) => ({ ...alibi, valid: checkAlibi(riddle, alibi, accused, grid) }))}/>
          <section className="panel">
            <h2>Indices</h2>
            <ul className="clues">
              {riddle.clues.map((clue) => <Clue key={clue.text} valid={checkClue(clue, grid)}>{clue.text}</Clue>)}
            </ul>
          </section>
        </div>
        <Actions game={game}/>
      </main>
    </>
  )
}
