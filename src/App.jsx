import { useState } from 'react'
import './App.css'
import Classic from './Classic.jsx'
import { NO_STREAK, addWin, currentStreak, dayKey, load, save } from './daily.js'
import Evening from './Evening.jsx'

// Les deux modes restent montés : on peut passer de l'un à l'autre sans perdre sa partie.
export default function App() {
  const [mode, setMode] = useState("classic");
  const [streak, setStreak] = useState(() => load("streak") ?? NO_STREAK);

  const onWin = (day) => {
    let next = addWin(streak, day);
    setStreak(next);
    save("streak", next);
  };

  const props = { mode, onMode: setMode, streak: currentStreak(streak, dayKey()), onWin };
  return (
    <>
      <div hidden={mode !== "classic"}><Classic {...props}/></div>
      <div hidden={mode !== "evening"}><Evening {...props}/></div>
    </>
  )
}
