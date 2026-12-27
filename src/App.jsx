import { useState } from 'react'
import './App.css'
import Classic from './Classic.jsx'
import Evening from './Evening.jsx'

// Les deux modes restent montés : on peut passer de l'un à l'autre sans perdre sa partie.
export default function App() {
  const [mode, setMode] = useState("classic");
  return (
    <>
      <div hidden={mode !== "classic"}><Classic mode={mode} onMode={setMode}/></div>
      <div hidden={mode !== "evening"}><Evening mode={mode} onMode={setMode}/></div>
    </>
  )
}
