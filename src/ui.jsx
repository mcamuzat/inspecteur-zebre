// Ce que les deux modes de jeu affichent de la même façon.
import { useState } from 'react'
import { Actor } from './actors.js'
import { MODES, dayNumber, formatTime, shareText } from './daily.js'
import { label } from './phrases.js'

const Toggle = ({pressed, onClick, children}) => (
  <button type="button" className="mode" aria-pressed={pressed} onClick={onClick}>{children}</button>
)

export const Header = ({mode, onMode, streak, game}) => (
  <header>
    <h1><img className="logo" src={`${import.meta.env.BASE_URL}icon.svg`} alt="" /> Inspecteur Zèbre</h1>
    <nav aria-label="Mode de jeu">
      {Object.entries(MODES).map(([id, name]) => (
        <Toggle key={id} pressed={id === mode} onClick={() => onMode(id)}>{name}</Toggle>
      ))}
    </nav>
    <p className="streak" title="Jours de suite avec au moins une énigme du jour résolue">
      <span aria-hidden="true">🔥</span> Série : {streak}
    </p>
    <div className="toolbar">
      <Toggle pressed={game.isDaily} onClick={game.playDaily}>Énigme du jour n°{dayNumber(game.dailyDay)}</Toggle>
      <Toggle pressed={!game.isDaily} onClick={game.playFree}>Partie libre</Toggle>
      {game.newDayReady && (
        <button type="button" onClick={game.startNewDay}>Passer à l&apos;énigme d&apos;aujourd&apos;hui</button>
      )}
      <span className="timer"><span aria-hidden="true">⏱️</span> {formatTime(game.elapsed)}</span>
      {!game.done && <button type="button" className="quiet" onClick={game.reveal}>Solution</button>}
      {!game.isDaily && <button type="button" onClick={game.restart}>Nouvelle énigme</button>}
    </div>
  </header>
)

const HAIR = { brun: "cheveux bruns", blond: "cheveux blonds", roux: "cheveux roux", gris: "cheveux gris" };

export const Description = ({name}) => {
  let { sex, size, age, hair, tatoo, hat } = Actor.people[name];
  return (
    <p className="traits">
      <span>{sex === "man" ? "homme" : "femme"}, {(size / 100).toFixed(2).replace(".", ",")} m, {age}&nbsp;ans</span>
      <span className="tag">{HAIR[hair]}</span>
      {tatoo && <span className="tag">tatouage</span>}
      {hat && <span className="tag">chapeau</span>}
    </p>
  );
}

// Reste visible en bas de l'écran pendant qu'on fait défiler.
export const Actions = ({game}) => !game.done && (game.canUndo || game.canReset) && (
  <div className="actions">
    <button type="button" className="quiet" onClick={game.undo} disabled={!game.canUndo}>↶ Annuler</button>
    <button type="button" className="quiet" onClick={game.reset} disabled={!game.canReset}>Tout effacer</button>
  </div>
)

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

// Partage le résultat : menu du téléphone, sinon copie dans le presse-papiers.
const Share = ({text}) => {
  const [state, setState] = useState("idle");
  const share = async () => {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        setState("copied");
      }
    } catch (error) {
      // AbortError : le joueur a refermé le menu de partage.
      if (error.name !== "AbortError") {
        setState("failed");
      }
    }
  };
  return (
    <>
      <button type="button" className="share" onClick={share}>{state === "copied" ? "Copié !" : "Partager"}</button>
      {state === "failed" && <pre>{text}</pre>}
    </>
  );
}

// text : la phrase de fin, ou null tant que la partie est en cours
// summary, result : le score du mode, à l'écran et dans le partage (par défaut, le temps)
export const Verdict = ({mode, game, streak, text, summary, result}) => (
  <div role="status" className="status">
    {text && (
      <section className={game.won ? "victory" : "victory revealed"}>
        <h2>{game.won ? "Affaire résolue\u00a0!" : game.status === "lost" ? "Mauvaise accusation" : "La solution"}</h2>
        <p>{text}</p>
        {game.won && <p>{summary ?? `Temps : ${formatTime(game.elapsed)}. ${game.riddle.secret ? "Fausses pistes et aides" : "Fausses pistes"} : ${game.mistakes}.`}</p>}
        {game.won && game.isDaily && <Share key={game.dailyDay} text={shareText({ ...game, day: game.dailyDay, mode, streak, result })}/>}
      </section>
    )}
  </div>
)
