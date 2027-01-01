import { useState } from 'react'
import './App.css'
import Classic from './Classic.jsx'
import Cold from './Cold.jsx'
import { NO_STREAK, addWin, currentStreak, dayKey, load, save } from './daily.js'
import Evening from './Evening.jsx'
import Flair from './Flair.jsx'

const SCREENS = { classic: Classic, evening: Evening, flair: Flair, cold: Cold };

// Un mode déjà ouvert reste monté : on peut passer de l'un à l'autre sans perdre sa partie.
// Les autres attendent, car tirer une énigme prend du temps.
export default function App() {
  const [mode, setMode] = useState("classic");
  const [opened, setOpened] = useState(["classic"]);
  const [streak, setStreak] = useState(() => load("streak") ?? NO_STREAK);

  const onWin = (day) => {
    let next = addWin(streak, day);
    setStreak(next);
    save("streak", next);
  };

  const onMode = (next) => {
    setMode(next);
    setOpened((old) => (old.includes(next) ? old : [...old, next]));
  };

  const props = { mode, onMode, streak: currentStreak(streak, dayKey()), onWin };
  return (
    <>
      {opened.map((id) => {
        let Screen = SCREENS[id];
        return <div key={id} hidden={mode !== id}><Screen {...props}/></div>;
      })}
    </>
  )
}
