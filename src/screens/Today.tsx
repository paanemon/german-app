import { useState } from 'react'
import { Sign } from '../components/Sign'
import type { Word } from '../content'
import { wordsForDay } from '../words'

export function Today({ words }: { words: Word[] }) {
  const [today] = useState(() => wordsForDay(words, new Date()))
  const [position, setPosition] = useState(0)
  const [open, setOpen] = useState(false)

  const word = today[position]
  const last = position === today.length - 1

  // One button does each step, so it stays under your thumb.
  function step() {
    if (!open) return setOpen(true)
    setOpen(false)
    setPosition(position + 1)
  }

  if (!word) {
    return (
      <>
        <h1>Done for today</h1>
        <div className="sign sign-end">
          <div className="sign-main" lang="de">
            <span className="sign-word">Heute</span>
          </div>
        </div>
        <button className="button" onClick={() => setPosition(0)}>
          Go through them again
        </button>
        <p className="note">
          <span lang="de">Heute</span> means today. In Germany, a crossed-out town sign tells you
          that you are leaving the town.
        </p>
      </>
    )
  }

  return (
    <>
      <h1>Five words for today</h1>
      <p className="count">
        Word {position + 1} of {today.length}
      </p>
      <Sign word={word} open={open} />
      <button className="button" onClick={step}>
        {!open ? 'Show meaning' : last ? 'Finish' : 'Next word'}
      </button>
    </>
  )
}
