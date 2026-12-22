import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parsePack } from './content'
import { findWords, groupByTopic, pluralText, wordsForDay } from './words'

const pack = parsePack(JSON.parse(readFileSync('public/content/a1.json', 'utf8')))
const lemmas = (search: string, filter: Parameters<typeof findWords>[2] = 'All') =>
  findWords(pack.words, search, filter).map((word) => word.lemma)

describe('wordsForDay', () => {
  it('gives the same five words all day', () => {
    const morning = wordsForDay(pack.words, new Date(2027, 0, 4, 6))
    const night = wordsForDay(pack.words, new Date(2027, 0, 4, 23, 59))
    expect(morning).toHaveLength(5)
    expect(night).toEqual(morning)
  })

  it('shows every word once before repeating', () => {
    const days = pack.words.length / 5
    const seen = Array.from({ length: days }, (_, i) =>
      wordsForDay(pack.words, new Date(2027, 0, 4 + i)),
    ).flat()
    expect(new Set(seen.map((word) => word.id)).size).toBe(pack.words.length)
  })
})

describe('findWords', () => {
  it('finds words typed without umlauts or ß', () => {
    expect(lemmas('kuche')).toContain('Küche')
    expect(lemmas('strasse')).toEqual(['Straße'])
  })

  it('finds words by plural, by article and by English meaning', () => {
    expect(lemmas('Häuser')).toEqual(['Haus'])
    expect(lemmas('der tisch')).toEqual(['Tisch'])
    expect(lemmas('train station')).toEqual(['Bahnhof'])
  })

  it('filters by article and word type', () => {
    expect(findWords(pack.words, '', 'das').every((word) => word.article === 'das')).toBe(true)
    expect(lemmas('sein', 'Verbs')).toEqual(['sein'])
    expect(lemmas('sein', 'der')).toEqual([])
  })
})

it('keeps every word when grouping by topic', () => {
  expect(groupByTopic(pack.words).flatMap(([, words]) => words)).toHaveLength(pack.words.length)
})

it('describes plurals', () => {
  const plural = (lemma: string) => pluralText(pack.words.find((word) => word.lemma === lemma)!)
  expect(plural('Tisch')).toBe('Plural: die Tische')
  expect(plural('Leute')).toBe('Always plural')
  expect(plural('Milch')).toBeNull()
})

it('rejects a damaged lesson pack', () => {
  const [first] = pack.words
  expect(() => parsePack(null)).toThrow('damaged')
  expect(() => parsePack({ ...pack, words: [{ ...first, article: 'den' }] })).toThrow('damaged')
})
