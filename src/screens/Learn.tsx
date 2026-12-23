import { useState } from 'react'
import { LEVELS, type Module } from '../content'
import { currentModule, PARTS, partsDone, useProgress } from '../progress'

const LEVEL_NAMES = { A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate' }

export function Learn({ modules }: { modules: Module[] }) {
  const progress = useProgress()
  const current = currentModule(progress, modules)
  const [level, setLevel] = useState(current.level)
  const next = LEVELS[LEVELS.indexOf(level) + 1]

  return (
    <>
      <h1>
        <span className="kicker">{LEVEL_NAMES[level]}</span> Line {level}
      </h1>
      <div className="choices" role="group" aria-label="Level">
        {LEVELS.map((name) => (
          <button key={name} aria-pressed={level === name} onClick={() => setLevel(name)}>
            {name}
          </button>
        ))}
      </div>
      <ol className="route">
        {modules
          .filter((module) => module.level === level)
          .map((module) => {
            const done = partsDone(progress, module.id).length
            const state = done === PARTS.length ? 'done' : module === current ? 'now' : ''
            return (
              <li key={module.id} className={state}>
                <a href={`#${module.id}`}>
                  <strong>{module.title}</strong>
                  <span>
                    {module.grammar.map((section) => section.heading).join('. ')}
                  </span>
                  {done === PARTS.length && <em>Finished</em>}
                  {done < PARTS.length && done > 0 && (
                    <em>
                      {done} of {PARTS.length} parts done
                    </em>
                  )}
                  {done === 0 && module === current && <em>You are here</em>}
                </a>
              </li>
            )
          })}
        <li className="end">
          {next ? (
            <button
              className="link"
              onClick={() => {
                setLevel(next)
                window.scrollTo(0, 0)
              }}
            >
              <strong>Change here for {next}</strong>
            </button>
          ) : (
            <strong>End of the line</strong>
          )}
        </li>
      </ol>
    </>
  )
}
