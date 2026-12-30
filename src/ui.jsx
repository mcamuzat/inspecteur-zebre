// Ce que les deux modes de jeu affichent de la même façon.
import { Actor } from './actors.js'
import { label } from './phrases.js'

const MODES = { classic: "L'enquête", evening: "La soirée" };

export const Header = ({mode, onMode, onRestart}) => (
  <header>
    <h1>Zebra</h1>
    <nav aria-label="Mode de jeu">
      {Object.entries(MODES).map(([id, name]) => (
        <button key={id} type="button" className="mode" aria-pressed={id === mode} onClick={() => onMode(id)}>
          {name}
        </button>
      ))}
    </nav>
    <button type="button" className="restart" onClick={onRestart}>Nouvelle énigme</button>
  </header>
)

export const Description = ({name}) => {
  let { sex, size, tatoo, hat } = Actor.people[name];
  return (
    <p className="traits">
      <span>{sex === "man" ? "homme" : "femme"}, {(size / 100).toFixed(2).replace(".", ",")} m</span>
      {tatoo && <span className="tag">tatouage</span>}
      {hat && <span className="tag">chapeau</span>}
    </p>
  );
}

export const NotesHelp = () => (
  <p className="hint">
    Clique sur un dessin pour le barrer, encore une fois pour le remettre.
    Clic droit (ou appui long) pour le choisir ; le dernier qui reste est choisi tout seul.
  </p>
)

const clueClass = (valid) => (valid === null ? "" : valid ? "ok" : "wrong");

// valid : true (respecté), false (contredit) ou null (pas encore vérifiable)
export const Clue = ({valid, children}) => (
  <li className={clueClass(valid)}><span className="words">{children}</span></li>
)

// lines : [{ name, text, valid }]
export const Testimonies = ({title, lines, accused, onAccuse}) => (
  <section className="panel">
    <h2>{title}</h2>
    <p className="hint">Le coupable ment, les autres disent la vérité. Qui accuses-tu&nbsp;?</p>
    <ul className="clues">
      {lines.map(({ name, text, valid }) => (
        <li key={name} className={"testimony " + clueClass(valid)}>
          <span className="words"><strong>{label("Name", name)} :</strong> « {text} »</span>
          <button type="button" className="accuse" aria-pressed={accused === name}
            aria-label={"Accuser " + label("Name", name)}
            onClick={() => onAccuse(accused === name ? null : name)}>
            {accused === name ? "Coupable" : "Accuser"}
          </button>
        </li>
      ))}
    </ul>
  </section>
)

// text : la phrase de fin, ou null tant que l'affaire n'est pas résolue
export const Victory = ({text}) => (
  <div role="status" className="status">
    {text && (
      <section className="victory">
        <h2>Affaire résolue&nbsp;!</h2>
        <p>{text}</p>
      </section>
    )}
  </div>
)
