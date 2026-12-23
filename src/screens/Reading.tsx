import { useState } from 'react'
import type { Module } from '../content'
import { shuffle } from '../practice'
import { finishPart } from '../progress'
import type { Next } from './ModuleScreen'
import { Options } from './Practice'

export function Reading({ module, next }: { module: Module; next: Next }) {
  const { text, help } = module.reading
  const [questions] = useState(() =>
    module.reading.questions.map((question) => ({ ...question, options: shuffle(question.options) })),
  )
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const right = questions.filter((question, i) => answers[i] === question.answer).length
  const finished = Object.keys(answers).length === questions.length

  function choose(index: number, option: string) {
    const all = { ...answers, [index]: option }
    setAnswers(all)
    if (Object.keys(all).length === questions.length) {
      finishPart(module.id, 'reading', {
        right: questions.filter((question, i) => all[i] === question.answer).length,
        total: questions.length,
      })
    }
  }

  return (
    <>
      <div className="panel">
        <div className="text" lang="de">
          {text.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <details>
          <summary>Help with {help.length} words</summary>
          <dl>
            {help.map(([german, english]) => (
              <div key={german}>
                <dt lang="de">{german}</dt>
                <dd>{english}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
      {questions.map((question, i) => (
        <section className="panel" key={question.prompt}>
          <h2>{question.prompt}</h2>
          <Options
            options={question.options}
            answer={question.answer}
            chosen={answers[i] ?? null}
            onChoose={(option) => choose(i, option)}
          />
        </section>
      ))}
      <p role="status">
        {finished
          ? `${right} of ${questions.length} right`
          : `${Object.keys(answers).length} of ${questions.length} questions answered`}
      </p>
      <a className={finished ? 'primary' : 'secondary'} href={next.href}>
        {next.label}
      </a>
    </>
  )
}
