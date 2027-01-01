// L'indice codé de « L'enquête », et son décodeur.
import { useEffect, useRef, useState } from 'react'
import { OPERATIONS, runSteps } from './codes.js'
import { CODE_NAMES, isDecoded, isGuess } from './secret.js'

const WordGrid = ({rows}) => (
  <>
    <p className="hint">Une phrase de cinq mots est cachée ici.</p>
    <div className="wordgrid" role="img" aria-label={`Grille de lettres : ${rows.join(", ")}`}>
      {rows.flatMap((row, y) => [...row].map((char, x) => <span key={`${x},${y}`}>{char}</span>))}
    </div>
  </>
)

const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

const Safe = ({tries, conditions}) => (
  <>
    <p className="hint">Le coffre s&apos;ouvre avec trois chiffres différents : A, B et C.</p>
    <ul className="safe">
      {tries.map(({ digits, right, misplaced }) => (
        <li key={digits.join("")}>
          <strong>{digits.join(" ")}</strong>
          <span>🟢 {plural(right, "bien placé", "bien placés")}</span>
          <span>🟡 {plural(misplaced, "mal placé", "mal placés")}</span>
        </li>
      ))}
      {conditions.map((text) => <li key={text}>{text}</li>)}
    </ul>
  </>
)

const QUESTIONS = { Room: "Quel lieu est cité ?", Weapon: "Quelle arme est citée ?", Motivation: "Quel mobile est cité ?" };

// Pour les codes qu'on résout à l'œil : on tape ce qu'on a trouvé.
const Guess = ({secret, onDecoded}) => {
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (isGuess(secret, text)) {
      onDecoded();
    } else {
      setWrong(true);
    }
  };
  return (
    <form className="guess" onSubmit={submit}>
      <label>
        {secret.safe ? "Quel est le code ?" : QUESTIONS[secret.item.kind]}{" "}
        <input value={text} autoComplete="off" spellCheck="false" inputMode={secret.safe ? "numeric" : "text"}
          onChange={(e) => { setText(e.target.value); setWrong(false); }}/>
      </label>
      <button type="submit" className="quiet" disabled={text.trim() === ""}>Vérifier</button>
      <span role="status" className="error">{wrong && "Ce n'est pas ça."}</span>
    </form>
  );
}

// Ce qu'on voit à la place de l'indice tant qu'il est codé.
export const CodedClue = ({secret, helps, onHelp, onDecoded, decoderOpen, onToggleDecoder}) => {
  let { cipher, masked, note, grid, safe, item, code } = secret;
  return (
    <li className="coded">
      {masked && <p>{masked}</p>}
      {cipher && <p className="cipher" lang="zxx">{cipher}</p>}
      {note && <p className="hint">{note}</p>}
      {grid && <WordGrid rows={grid}/>}
      {safe && <Safe {...safe}/>}
      {(safe || (item && code !== "list")) && <Guess secret={secret} onDecoded={onDecoded}/>}
      {helps > 0 && <p className="hint">Aide : {CODE_NAMES[code]}.</p>}
      <div className="tools">
        {cipher && (
          <button type="button" className="quiet" aria-expanded={decoderOpen} onClick={onToggleDecoder}>Décodeur</button>
        )}
        <button type="button" className="quiet" onClick={onHelp}>{helps === 0 ? "Aide" : "Lire le message"}</button>
      </div>
    </li>
  );
}

const operation = (id) => OPERATIONS.find((tool) => tool.id === id);
const newStep = (id) => ({ id, param: operation(id).param?.initial });

const Options = () => OPERATIONS.map(({ id, label }) => <option key={id} value={id}>{label}</option>);

const Step = ({step, result, onChange, onRemove}) => {
  let { param } = operation(step.id);
  return (
    <li>
      <div className="step">
        <select aria-label="Décoder comme" value={step.id} onChange={(e) => onChange(newStep(e.target.value))}>
          <Options/>
        </select>
        {param && (
          <label>
            {param.label}{" "}
            <input type={param.type} value={step.param} autoComplete="off" spellCheck="false"
              onChange={(e) => onChange({ ...step, param: e.target.value })}/>
          </label>
        )}
        <button type="button" className="quiet" onClick={onRemove} aria-label="Retirer cette étape">✕</button>
      </div>
      {result?.error && <p className="error">{result.error}</p>}
      {result?.text !== undefined && <output className="cipher">{result.text}</output>}
    </li>
  );
}

// Chaque étape décode le résultat de la précédente.
export const Decoder = ({secret, decoded, onDecoded, onClose}) => {
  const [input, setInput] = useState(secret.cipher);
  const [steps, setSteps] = useState([]);
  const results = runSteps(input, steps);
  const panel = useRef(null);

  // Sur un téléphone, il s'ouvre plus bas que l'écran.
  useEffect(() => panel.current.scrollIntoView({ block: "nearest" }), []);

  const change = (nextInput, nextSteps) => {
    setInput(nextInput);
    setSteps(nextSteps);
    if (!decoded && runSteps(nextInput, nextSteps).some(({ text }) => text !== undefined && isDecoded(secret, text))) {
      onDecoded();
    }
  };

  return (
    <div className="decoder" ref={panel}>
      <div className="step">
        <h3>Décodeur</h3>
        <button type="button" className="quiet" onClick={onClose}>Fermer</button>
      </div>
      <textarea aria-label="Texte à décoder" rows="3" spellCheck="false" value={input}
        onChange={(e) => change(e.target.value, steps)}/>
      <ol>
        {steps.map((step, i) => (
          <Step key={i} step={step} result={results[i]}
            onChange={(next) => change(input, steps.with(i, next))}
            onRemove={() => change(input, steps.toSpliced(i, 1))}/>
        ))}
      </ol>
      <select aria-label="Ajouter une étape" value="" onChange={(e) => change(input, [...steps, newStep(e.target.value)])}>
        <option value="" disabled>{steps.length === 0 ? "Décoder comme…" : "Puis décoder comme…"}</option>
        <Options/>
      </select>
      <p role="status" className="hint">{decoded && "Message décodé : l'indice est en clair."}</p>
    </div>
  );
}
