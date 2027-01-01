// Mode « L'affaire classée » : retrouver le mot effacé d'un vieux dossier, et le coupable.
import {
  CULPRIT, ERASED, NOTES, STATE, WORD, areAllSolved, checkAnswers, emptyFiles, isRightAnswer, newColdCases, setCell,
} from './cold.js'
import { formatTime } from './daily.js'
import { label } from './phrases.js'
import { Actions, Description, Header, Verdict } from './ui.jsx'
import { useGame } from './useGame.js'

const RULES = {
  id: "cold",
  create: newColdCases,
  emptyCells: emptyFiles,
  isWon: (riddle, accused, grid) => areAllSolved(riddle, grid),
  checkClues: checkAnswers,
  clueTexts: ({ files }) => files.flatMap(({ witnesses, words }) => [...witnesses.map(({ text }) => text), ...words]),
};

const LEVELS = ["Facile", "Moyen", "Difficile"];
const STATUSES = [["none", "impossible"], ["many", "on hésite"], ["one", "on sait !"]];
const nameOf = (name) => label("Name", name);
const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ou ${names.at(-1)}`);

// La phrase abîmée, avec le mot choisi à la place du trou.
const Damaged = ({text, word}) => {
  let [before, after] = text.split(ERASED);
  let shown = word ?? ERASED;
  return <>{before}<mark>{before === "" ? upper(shown) : shown}</mark>{after}</>;
}

const Choice = ({title, options, value, disabled, onChoose}) => (
  <div className="choice" role="group" aria-label={title}>
    <span>{title}</span>
    {options.map(([id, text]) => (
      <button key={id} type="button" className="accuse" aria-pressed={value === id} disabled={disabled}
        onClick={() => onChoose(value === id ? "" : id)}>{text}</button>
    ))}
  </div>
)

// Une fois le dossier résolu : ce que donnait chaque mot.
const Explanation = ({file}) => (
  <ul className="explanation">
    {file.words.map((word, w) => {
      let { status, culprits } = file.results[w];
      return (
        <li key={word}>
          <strong>{upper(word)}</strong> : {status === "none" ? "impossible, ces trois phrases ne peuvent pas aller ensemble."
            : status === "many" ? `on hésite entre ${list(culprits.map(nameOf)).replace(/ ou ([^ ]+)$/, " et $1")}.`
              : `un seul coupable possible, ${nameOf(culprits[0])}. C'est donc ce mot-là.`}
        </li>
      );
    })}
  </ul>
)

const File = ({file, index, row, game}) => {
  let { title, year, people, witnesses, erased, words, answer } = file;
  let isSolved = row[STATE] === "ok";
  let locked = isSolved || game.done;
  const set = (column, value) => game.setCells(setCell(game.cells, index, column, value));
  return (
    <section className={`panel file ${isSolved ? "solved" : ""}`}>
      <h2>{title}, {year} <span className="tag">{LEVELS[index]}</span></h2>
      <div className="people">
        {people.map((name) => <div key={name}><strong>{nameOf(name)}</strong><Description name={name}/></div>)}
      </div>
      <ul className="clues">
        {witnesses.map(({ icon, name, text }, i) => (
          <li key={name} className="testimony witness">
            <span className="face" aria-hidden="true">{icon}</span>
            <span className="words">
              <strong>{upper(name)} :</strong> « {i === erased ? <Damaged text={text} word={words[row[WORD]]}/> : text} »
              {locked && <span className="hint"> ({answer.truths[i] ? "disait vrai" : "mentait"})</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="note">🗄️ Note de l&apos;inspecteur : « Avec ces trois phrases, j&apos;ai su qui c&apos;était. »</p>
      {locked ? <Explanation file={file}/> : (
        <>
          <p className="hint">Et si le mot effacé était… Essaie chaque mot, et note ce que l&apos;inspecteur aurait pu en déduire.</p>
          {words.map((word, w) => (
            <Choice key={word} title={upper(word)} options={STATUSES} value={row[NOTES + w]}
              onChoose={(value) => set(NOTES + w, value)}/>
          ))}
          <h3>Ta réponse</h3>
          <Choice title="Le mot effacé" options={words.map((word, w) => [String(w), word])} value={row[WORD]}
            onChoose={(value) => set(WORD, value)}/>
          <Choice title="Le coupable" options={people.map((name) => [name, nameOf(name)])} value={row[CULPRIT]}
            onChoose={(value) => set(CULPRIT, value)}/>
          <button type="button" disabled={row[WORD] === "" || row[CULPRIT] === "" || row[STATE] === "wrong"}
            onClick={() => set(STATE, isRightAnswer(file, row) ? "ok" : "wrong")}>Classer l&apos;affaire</button>
        </>
      )}
      <p role="status" className={isSolved ? "solved-by" : "error"}>
        {row[STATE] === "wrong" && "Ce n'est pas ça : le mot, le coupable, ou les deux."}
        {locked && `Coupable : ${nameOf(answer.culprit)}.`}
      </p>
    </section>
  );
}

export default function Cold(props) {
  const game = useGame(RULES, props);
  const { riddle, grid } = game;
  const culprits = riddle.files.map(({ answer }) => nameOf(answer.culprit));
  return (
    <>
      <Header {...props} game={game}/>
      <main>
        <Verdict mode="cold" game={game} streak={props.streak}
          text={game.done ? `Les coupables étaient ${culprits[0]}, ${culprits[1]} et ${culprits[2]}.` : null}
          summary={`Temps : ${formatTime(game.elapsed)}. Erreurs : ${game.mistakes}.`}/>
        <section className="panel">
          <p className="intro">
            Trois vieux dossiers, et dans chacun <strong>un mot effacé</strong>. Chaque témoin dit vrai ou ment, mais une
            chose est sûre : à l&apos;époque, <strong>l&apos;inspecteur a trouvé le coupable</strong> avec ces trois phrases.
            Avec quel mot pouvait-il en être certain&nbsp;?
          </p>
        </section>
        <div className="files">
          {riddle.files.map((file, i) => <File key={RULES.clueTexts({ files: [file] }).join()} file={file} index={i} row={grid[i]} game={game}/>)}
        </div>
        <Actions game={game}/>
      </main>
    </>
  )
}
