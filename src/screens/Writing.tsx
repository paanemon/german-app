import { useState } from 'react'
import type { Module } from '../content'
import { finishPart, saveDraft, useProgress } from '../progress'
import type { Next } from './ModuleScreen'

export function Writing({ module, next }: { module: Module; next: Next }) {
  const { task, check, model } = module.writing
  const draft = useProgress().drafts[module.id] ?? ''
  const [saved, setSaved] = useState(true)
  const [open, setOpen] = useState(false)
  const words = draft.split(/\s+/).filter(Boolean).length

  return (
    <>
      <div className="panel">
        <p>{task}</p>
        <label>
          Your text
          <textarea
            rows={8}
            lang="de"
            value={draft}
            onChange={(event) => setSaved(saveDraft(module.id, event.target.value))}
          />
        </label>
        <p className="quiet">
          {words === 1 ? '1 word' : `${words} words`}.{' '}
          {saved
            ? 'Saved in this browser as you type.'
            : 'This browser is not saving. Copy your text before you leave.'}
        </p>
        <h2>Check your text</h2>
        <ul className="checks">
          {check.map((question) => (
            <li key={question}>
              <label>
                <input type="checkbox" /> {question}
              </label>
            </li>
          ))}
        </ul>
      </div>
      {open ? (
        <>
          <div className="panel">
            <h2>Model answer</h2>
            <p lang="de">{model}</p>
            <p className="quiet">
              Yours can be quite different and still be right. Compare the verb positions and endings.
            </p>
          </div>
          <a className="primary" href={next.href}>
            {next.label}
          </a>
        </>
      ) : (
        <>
          <button
            className="primary"
            disabled={words < 5}
            onClick={() => {
              setOpen(true)
              finishPart(module.id, 'writing')
            }}
          >
            Compare with a model answer
          </button>
          {words < 5 && <p>Write at least five words first.</p>}
        </>
      )}
    </>
  )
}
