import { useState } from 'react'
import type { Module } from '../content'
import { FILTERS, findWords, type Filter } from '../words'
import { WordTable } from './ModuleScreen'

export function Words({ modules }: { modules: Module[] }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const groups = modules
    .map((module) => ({ module, words: findWords(module.words, search, filter) }))
    .filter((group) => group.words.length > 0)
  const count = groups.reduce((sum, group) => sum + group.words.length, 0)

  return (
    <>
      <h1>Words</h1>
      <label>
        Search in German or English
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <div className="choices" role="group" aria-label="Show">
        {FILTERS.map((name) => (
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>
      <p role="status">{count === 1 ? '1 word' : `${count} words`}</p>
      {count === 0 && <p>No match. Try a shorter search, or choose All.</p>}
      {groups.map(({ module, words }) => (
        <section key={module.id}>
          <h2>
            {module.level}: {module.title}
          </h2>
          <WordTable words={words} />
        </section>
      ))}
    </>
  )
}
