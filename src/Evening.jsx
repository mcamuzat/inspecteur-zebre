import { useState } from 'react'
import {
  HOURS, PLAN, ROOMS, checkAlibi, checkClue, crimeFacts, eveningConfession, isBadMove, isEveningWon, newEvening,
} from './evening.js'
import { label } from './phrases.js'
import { Clue, Description, Header, Testimonies, Victory } from './ui.jsx'

const emptyGrid = ({ names }) => names.map(() => HOURS.map(() => ""));

const Plan = ({crime}) => (
  <section className="panel">
    <h2>Plan</h2>
    <div className="plan">
      {PLAN.flat().map((room) => (
        <div key={room} className={room === crime.room ? "room crime" : "room"}>
          {label("Room", room)}
          {room === crime.room && <span>crime, {HOURS[crime.hour]} h</span>}
          {room === crime.store && <span>{label("Weapon", crime.weapon)}</span>}
        </div>
      ))}
    </div>
    <p className="hint">On passe d&apos;une pièce à l&apos;autre par les côtés, pas en diagonale.</p>
  </section>
)

const Timetable = ({names, crime, grid, onChange}) => (
  <section className="panel timetable">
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
                <select value={grid[s][h]} onChange={(e) => onChange(s, h, e.target.value)}
                  aria-label={`${label("Name", name)}, ${hour} h`} aria-invalid={isBadMove(grid[s], h)}>
                  <option value="">?</option>
                  {ROOMS.map((room) => <option key={room} value={room}>{label("Room", room)}</option>)}
                </select>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </section>
)

export default function Evening({mode, onMode}) {
  const [riddle, setRiddle] = useState(newEvening);
  const [grid, setGrid] = useState(() => emptyGrid(riddle));
  const [accused, setAccused] = useState(null);

  const onChange = (s, h, room) => {
    setGrid(grid.map((path, i) => (i === s ? path.map((old, j) => (j === h ? room : old)) : path)));
  };

  const restart = () => {
    let next = newEvening();
    setRiddle(next);
    setGrid(emptyGrid(next));
    setAccused(null);
  };

  return (
    <>
      <Header mode={mode} onMode={onMode} onRestart={restart}/>
      <main>
        <Victory text={isEveningWon(riddle, accused, grid) ? eveningConfession(riddle, accused) : null}/>
        <div className="panels first">
          <section className="panel">
            <h2>L&apos;affaire</h2>
            <ul className="clues">
              {crimeFacts(riddle, accused, grid).map(({ text, valid }) => <Clue key={text} valid={valid}>{text}</Clue>)}
            </ul>
          </section>
          <Plan crime={riddle.crime}/>
        </div>
        <Timetable names={riddle.names} crime={riddle.crime} grid={grid} onChange={onChange}/>
        <div className="panels">
          <Testimonies title="Alibis" accused={accused} onAccuse={setAccused}
            lines={riddle.alibis.map((alibi) => ({ ...alibi, valid: checkAlibi(riddle, alibi, accused, grid) }))}/>
          <section className="panel">
            <h2>Indices</h2>
            <ul className="clues">
              {riddle.clues.map((clue) => <Clue key={clue.text} valid={checkClue(clue, grid)}>{clue.text}</Clue>)}
            </ul>
          </section>
        </div>
      </main>
    </>
  )
}
