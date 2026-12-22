import { useState } from 'react'
import type { LessonPack } from '../content'
import { FILTERS, findWords, groupByTopic, pluralText, type Filter } from '../words'

export function Words({ pack }: { pack: LessonPack }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const found = findWords(pack.words, search, filter)

  return (
    <>
      <h1>{pack.level} words</h1>
      <label className="search">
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
      <div className="filters" role="group" aria-label="Show">
        {FILTERS.map((name) => (
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>
      <p className="count" role="status">
        {found.length === 1 ? '1 word' : `${found.length} words`}
      </p>
      {found.length === 0 && <p>No match. Try a shorter search, or choose All.</p>}
      {groupByTopic(found).map(([topic, words]) => (
        <section key={topic}>
          <h2>{topic}</h2>
          <ul className="words">
            {words.map((word) => (
              <li key={word.id}>
                <span className="german" lang="de">
                  {word.article && <span className={word.article}>{word.article} </span>}
                  {word.lemma}
                </span>
                <span className="meaning">{word.meaning}</span>
                {pluralText(word) && <span className="plural">{pluralText(word)}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
