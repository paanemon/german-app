import { useState } from 'react'
import { LEVELS, type Module } from '../content'
import { currentModule, nextPart, PART_NAMES, partsDone, useProgress } from '../progress'
import { wordDetail, wordsForDay } from '../words'

export function Today({ modules }: { modules: Module[] }) {
  const progress = useProgress()
  const module = currentModule(progress, modules)
  const part = nextPart(progress, module.id)
  const started = partsDone(progress, module.id).length > 0

  return (
    <>
      {part ? (
        <>
          <h1>
            <span className="kicker">Next stop, {module.level}</span> {module.title}
          </h1>
          <p>{module.goal}</p>
          <a className="primary" href={`#${module.id}/${part}`}>
            {started ? 'Continue with' : 'Start with'} {PART_NAMES[part].toLowerCase()}
          </a>
        </>
      ) : (
        <>
          <h1>You have reached the end of B1</h1>
          <p>Every module is finished. Repeat any of them from the Learn tab.</p>
        </>
      )}
      <DailyWords modules={modules} level={module.level} />
    </>
  )
}

/** Five words from the current level and the levels below it. */
function DailyWords({ modules, level }: { modules: Module[]; level: Module['level'] }) {
  const [words] = useState(() => {
    const reached = LEVELS.slice(0, LEVELS.indexOf(level) + 1)
    const known = modules.filter((module) => reached.includes(module.level))
    return wordsForDay(known.flatMap((module) => module.words), new Date())
  })
  const [position, setPosition] = useState(0)
  const [open, setOpen] = useState(false)
  const word = words[position]!
  const last = position === words.length - 1
  const detail = wordDetail(word)

  // One button does each step, so it stays under your thumb.
  function step() {
    setOpen(!open)
    if (open) setPosition(last ? 0 : position + 1)
  }

  return (
    <section aria-label="Five words for today">
      <h2>Five words for today</h2>
      <div className="panel card" aria-live="polite">
        <p className="card-word" lang="de">
          {word.article && <span className={word.article}>{word.article} </span>}
          {word.lemma}
        </p>
        <p className="card-meaning">{open ? word.meaning : 'What does it mean?'}</p>
        <p className="quiet">{(open && detail) || `Word ${position + 1} of ${words.length}`}</p>
      </div>
      <button className="secondary" onClick={step}>
        {!open ? 'Show meaning' : last ? 'Start again' : 'Next word'}
      </button>
    </section>
  )
}
