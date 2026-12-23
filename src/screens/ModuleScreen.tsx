import type { Module } from '../content'
import { finishPart, nextPart, PART_NAMES, PARTS, useProgress, type Part } from '../progress'
import { wordDetail } from '../words'
import { Practice } from './Practice'
import { Reading } from './Reading'
import { Writing } from './Writing'

interface Props {
  module: Module
  part?: Part
  modules: Module[]
}

export function ModuleScreen({ module, part, modules }: Props) {
  if (!part) return <Overview module={module} />

  const following = PARTS[PARTS.indexOf(part) + 1]
  const nextModule = modules[modules.indexOf(module) + 1]
  const next = following
    ? { href: `#${module.id}/${following}`, label: `Next: ${PART_NAMES[following].toLowerCase()}` }
    : nextModule
      ? { href: `#${nextModule.id}`, label: `Next stop: ${nextModule.title}` }
      : { href: '#learn', label: 'Back to the line' }

  return (
    <>
      <p className="back">
        <a href={`#${module.id}`}>
          {module.level}, stop {module.number}: {module.title}
        </a>
      </p>
      <h1>{part === 'reading' ? <span lang="de">{module.reading.title}</span> : PART_NAMES[part]}</h1>
      {part === 'grammar' && <Grammar module={module} next={next} />}
      {part === 'words' && <WordList module={module} next={next} />}
      {part === 'practice' && <Practice module={module} modules={modules} next={next} />}
      {part === 'reading' && <Reading module={module} next={next} />}
      {part === 'writing' && <Writing module={module} next={next} />}
    </>
  )
}

export interface Next {
  href: string
  label: string
}

function Overview({ module }: { module: Module }) {
  const progress = useProgress()
  const next = nextPart(progress, module.id)
  const about: Record<Part, string> = {
    grammar: module.grammar.map((section) => section.heading).join('. '),
    words: `${module.words.length} words`,
    practice: `${module.exercises.length + 6} questions`,
    reading: module.reading.title,
    writing: module.writing.task.split('. ')[0]!.replace(/[.?]$/, ''),
  }
  return (
    <>
      <p className="back">
        <a href="#learn">All stops</a>
      </p>
      <h1>
        <span className="kicker">
          {module.level}, stop {module.number}
        </span>{' '}
        {module.title}
      </h1>
      <p>{module.goal}</p>
      <ol className="route">
        {PARTS.map((part) => {
          const done = progress.done[`${module.id}/${part}`]
          return (
            <li key={part} className={done ? 'done' : part === next ? 'now' : ''}>
              <a href={`#${module.id}/${part}`}>
                <strong>{PART_NAMES[part]}</strong>
                <span lang={part === 'reading' ? 'de' : undefined}>{about[part]}</span>
                {done && (
                  <em>{done === true ? 'Done' : `Best: ${done.right} of ${done.total}`}</em>
                )}
              </a>
            </li>
          )
        })}
      </ol>
      {next && (
        <a className="primary" href={`#${module.id}/${next}`}>
          {next === 'grammar' ? 'Start with' : 'Continue with'} {PART_NAMES[next].toLowerCase()}
        </a>
      )}
    </>
  )
}

function Grammar({ module, next }: { module: Module; next: Next }) {
  return (
    <>
      {module.grammar.map((section) => (
        <section className="panel" key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.text}</p>
          {section.table.length > 0 && (
            <div className="table" role="region" aria-label={section.heading} tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {section.table[0]!.map((cell, i) => (
                      <th key={i} scope="col">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.table.slice(1).map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, i) => (i ? <td key={i}>{cell}</td> : <th key={i} scope="row">{cell}</th>))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <ul className="examples">
            {section.examples.map(([german, english]) => (
              <li key={german}>
                <strong lang="de">{german}</strong>
                <span className="quiet">{english}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <a className="primary" href={next.href} onClick={() => finishPart(module.id, 'grammar')}>
        {next.label}
      </a>
    </>
  )
}

function WordList({ module, next }: { module: Module; next: Next }) {
  return (
    <>
      <p>Cover the right side with your hand and test yourself. The next part asks you about them.</p>
      <WordTable words={module.words} />
      <a className="primary" href={next.href} onClick={() => finishPart(module.id, 'words')}>
        {next.label}
      </a>
    </>
  )
}

export function WordTable({ words }: { words: Module['words'] }) {
  return (
    <ul className="panel words">
      {words.map((word) => (
        <li key={word.id}>
          <strong lang="de">
            {word.article && <span className={word.article}>{word.article} </span>}
            {word.lemma}
          </strong>
          <span>{word.meaning}</span>
          {wordDetail(word) && <span className="quiet detail">{wordDetail(word)}</span>}
        </li>
      ))}
    </ul>
  )
}
