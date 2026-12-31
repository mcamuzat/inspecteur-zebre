// Une partie, dans l'un ou l'autre mode : l'énigme du jour (sauvegardée) ou une partie libre.
import { useEffect, useState } from 'react'
import { dayKey, load, save } from './daily.js'
import { withSeed } from './random.js'

const toGrid = (cells) => cells.map((row) => row.map((cell) => cell.value));

// past : les { cells, accused } d'avant chaque coup, pour annuler (pas sauvegardés)
// drawn : les cartes déjà prises (mode « Le flair » seulement)
// status : "playing", "won", "lost" (mauvaise accusation) ou "revealed" (solution affichée)
const start = (rules, riddle) => (
  { riddle, cells: rules.emptyCells(riddle), accused: null, elapsed: 0, mistakes: 0, status: "playing", past: [], drawn: [] }
);

function loadDaily(rules, day) {
  let riddle = withSeed(`${day}:${rules.id}`, () => rules.create(day));
  let game = { ...start(rules, riddle), day };
  let saved = load(rules.id);
  // Les indices sont comparés aussi : une mise à jour du générateur change l'énigme.
  if (saved?.day !== day || JSON.stringify(saved.clues) !== JSON.stringify(rules.clueTexts(riddle))) {
    return game;
  }
  let { cells, accused, elapsed, mistakes, status, drawn = [] } = saved;
  return { ...game, cells, accused, elapsed, mistakes, status, drawn };
}

function saveDaily(rules, { riddle, day, cells, accused, elapsed, mistakes, status, drawn }) {
  save(rules.id, { day, cells, accused, elapsed, mistakes, status, drawn, clues: rules.clueTexts(riddle) });
}

// rules : { id, create, emptyCells, isWon, checkClues, clueTexts }, une constante par mode
export function useGame(rules, { mode, onWin }) {
  const [today, setToday] = useState(() => dayKey());
  const [games, setGames] = useState(() => ({ daily: loadDaily(rules, today), free: null }));
  const [kind, setKind] = useState("daily");
  const { daily } = games;
  const game = games[kind];
  const playing = game.status === "playing";
  const active = mode === rules.id;

  const update = (change) => setGames((old) => ({ ...old, [kind]: { ...old[kind], ...change } }));

  useEffect(() => saveDaily(rules, daily), [rules, daily]);

  // Le chrono ne tourne que si l'énigme est à l'écran.
  useEffect(() => {
    const timer = setInterval(() => {
      setToday(dayKey());
      if (active && playing && !document.hidden) {
        setGames((old) => ({ ...old, [kind]: { ...old[kind], elapsed: old[kind].elapsed + 1 } }));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [active, playing, kind]);

  const play = (cells, accused) => {
    if (!playing) {
      return;
    }
    let grid = toGrid(cells);
    let before = rules.checkClues(game.riddle, toGrid(game.cells));
    let after = rules.checkClues(game.riddle, grid);
    // Une fausse piste : un indice qui vient de passer au rouge.
    let mistakes = game.mistakes + after.filter((valid, i) => valid === false && before[i] !== false).length;
    let won = rules.isWon(game.riddle, accused, grid);
    let past = [...game.past, { cells: game.cells, accused: game.accused }];
    update({ cells, accused, mistakes, past, status: won ? "won" : "playing" });
    if (won && kind === "daily") {
      onWin(game.day);
    }
  };

  // Annuler ne retire pas les fausses pistes déjà comptées.
  const undo = () => {
    if (playing && game.past.length > 0) {
      update({ ...game.past.at(-1), past: game.past.slice(0, -1) });
    }
  };

  // Ctrl+Z (ou Cmd+Z), dans le mode affiché seulement.
  useEffect(() => {
    if (!active) {
      return;
    }
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const empty = rules.emptyCells(game.riddle);
  const canReset = game.accused !== null || JSON.stringify(game.cells) !== JSON.stringify(empty);

  const showSolution = (status) => {
    let { grid, accused } = game.riddle.solution;
    update({ cells: grid.map((row) => row.map((value) => ({ value, out: [] }))), accused, status });
  };

  const reveal = () => {
    let warning = kind === "daily" ? " Cette énigme ne comptera pas pour ta série." : "";
    if (window.confirm(`Afficher la solution ?${warning}`)) {
      showSolution("revealed");
    }
  };

  // Prendre une carte ne s'annule pas : on a vu ce qu'elle dit.
  const draw = (card) => {
    if (playing && !game.drawn.includes(card)) {
      update({ drawn: [...game.drawn, card] });
    }
  };

  // L'accusation finale : un seul essai.
  const conclude = (right) => {
    if (!playing) {
      return;
    }
    if (!right) {
      showSolution("lost");
      return;
    }
    update({ status: "won" });
    if (kind === "daily") {
      onWin(game.day);
    }
  };

  const restart = () => setGames((old) => ({ ...old, free: start(rules, rules.create()) }));

  return {
    ...game,
    grid: toGrid(game.cells),
    done: !playing,
    won: game.status === "won",
    isDaily: kind === "daily",
    dailyDay: daily.day,
    newDayReady: daily.day !== today,
    setCells: (cells) => play(cells, game.accused),
    accuse: (accused) => play(game.cells, accused),
    undo,
    canUndo: game.past.length > 0,
    reset: () => play(empty, null), // un coup comme un autre : il s'annule aussi
    canReset,
    draw,
    conclude,
    reveal,
    restart,
    playDaily: () => setKind("daily"),
    playFree: () => {
      if (games.free === null) {
        restart();
      }
      setKind("free");
    },
    startNewDay: () => {
      setGames((old) => ({ ...old, daily: loadDaily(rules, today) }));
      setKind("daily");
    },
  };
}
