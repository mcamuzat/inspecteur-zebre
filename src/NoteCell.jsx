// Une case où l'on prend des notes : tous les choix possibles, en petits dessins.
//   clic        barre un dessin, ou le remet
//   clic droit  choisit ce dessin (aussi : appui long, ou Maj + clic)
// Le dernier dessin qui reste est choisi tout seul. Un clic sur le choix rouvre les notes.
import { icon, label } from './phrases.js'

// cell : { value: le choix ou "", out: les valeurs barrées }
// taken : les valeurs déjà choisies dans une autre case, donc impossibles ici
export default function NoteCell({ kind, options, cell, onChange, title, taken = [], bad = false }) {
  const { value, out } = cell;
  const className = bad ? "notes bad" : "notes";

  if (value !== "") {
    return (
      <div className={className} role="group" aria-label={title} onContextMenu={(e) => e.preventDefault()}>
        <button type="button" className="placed" value={value} title="Revenir aux notes"
          onClick={() => onChange({ value: "", out })}>
          <span className="icon" aria-hidden="true">{icon(kind, value)}</span>
          {label(kind, value)}
        </button>
      </div>
    );
  }

  const free = options.filter((x) => !out.includes(x) && !taken.includes(x));

  const choose = (x) => {
    if (!taken.includes(x)) {
      onChange({ value: x, out: out.filter((y) => y !== x) });
    }
  };

  const toggle = (x) => {
    if (taken.includes(x)) {
      return;
    }
    if (out.includes(x)) {
      onChange({ value: "", out: out.filter((y) => y !== x) });
    } else if (free.length === 1) {
      choose(x);
    } else {
      let left = free.filter((y) => y !== x);
      onChange({ value: left.length === 1 ? left[0] : "", out: [...out, x] });
    }
  };

  return (
    <div className={className} role="group" aria-label={title} onContextMenu={(e) => e.preventDefault()}>
      {options.map((x) => {
        let isTaken = taken.includes(x);
        let state = isTaken ? ", déjà pris" : out.includes(x) ? ", barré" : "";
        return (
          <button key={x} type="button" value={x} className={free.includes(x) ? "note-option" : "note-option out"}
            title={label(kind, x) + state} aria-label={label(kind, x) + state} aria-disabled={isTaken}
            onClick={(e) => (e.shiftKey ? choose(x) : toggle(x))} onContextMenu={() => choose(x)}>
            {icon(kind, x)}
          </button>
        );
      })}
    </div>
  );
}
