// Les témoins de « L'enquête » : fiables ou mythomanes, au joueur de le noter.
import { checkSaying, markWitness } from './witnesses.js'

const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const Mark = ({value, mark, name, disabled, onMark}) => (
  <button type="button" className="accuse" aria-pressed={mark === value} disabled={disabled}
    aria-label={`${upper(name)} : ${value ? "fiable" : "mythomane"}`}
    onClick={() => onMark(mark === value ? null : value)}>
    {value ? "✓" : "✗"}
  </button>
)

export const Witnesses = ({game}) => {
  let { witnesses } = game.riddle;
  // À la fin, on montre qui était mythomane.
  let marks = game.done ? witnesses.truths : game.marks;
  return (
    <section className="panel">
      <h2>Témoins</h2>
      <p className="hint">
        Chacun dit toujours vrai ✓, ou c&apos;est un mythomane et il ment toujours ✗. Combien mentent&nbsp;? Mystère.
        Note ici qui tu crois.
      </p>
      {witnesses.twins && (
        <p className="hint">
          <strong>{witnesses.twins.map((i) => witnesses.people[i].name).join(" et ")}</strong> sont
          jumeaux&nbsp;: l&apos;un dit toujours vrai, l&apos;autre ment toujours. Mais lequel&nbsp;?
        </p>
      )}
      <ul className="clues">
        {witnesses.people.map(({ icon, name, text }, i) => {
          let valid = checkSaying(witnesses, i, marks, game.grid);
          return (
            <li key={name} className={`testimony witness ${valid === null ? "" : valid ? "ok" : "wrong"}`}>
              <span className="face" aria-hidden="true">{icon}</span>
              <span className="words"><strong>{upper(name)} :</strong> « {text} »</span>
              <span className="marks">
                {[true, false].map((value) => (
                  <Mark key={String(value)} value={value} mark={marks[i]} name={name} disabled={game.done}
                    onMark={(mark) => game.setMarks(markWitness(witnesses, marks, i, mark))}/>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
