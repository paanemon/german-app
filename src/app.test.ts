import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LEVELS, parsePack, type Exercise } from './content'
import { buildPractice, checkAnswer, sentenceWords } from './practice'
import { currentModule, nextPart, parseProgress, PARTS, withPartDone, type Progress } from './progress'
import { parseRoute } from './route'
import { findWords, wordDetail, wordsForDay } from './words'

const packs = LEVELS.map((level) =>
  parsePack(JSON.parse(readFileSync(`public/content/${level.toLowerCase()}.json`, 'utf8'))),
)
const modules = packs.flatMap((pack) => pack.modules)
const words = modules.flatMap((module) => module.words)
const empty: Progress = { version: 1, done: {}, drafts: {} }

describe('lessons', () => {
  it('has eight modules on each level, with unique words', () => {
    expect(packs.map((pack) => pack.modules.length)).toEqual([8, 8, 8])
    expect(new Set(words.map((word) => word.id)).size).toBe(words.length)
  })

  it('accepts its own answer to every question', () => {
    for (const module of modules) {
      const levelWords = modules.filter((m) => m.level === module.level).flatMap((m) => m.words)
      const items = buildPractice(module, levelWords)
      expect(items).toHaveLength(module.exercises.length + 6)
      for (const item of items) {
        expect(checkAnswer(item, item.answer), item.prompt).toBe('right')
        if (item.type === 'choose') {
          expect(new Set(item.options).size, item.prompt).toBe(3)
          expect(item.options).toContain(item.answer)
        }
      }
    }
  })

  it('rejects a damaged lesson pack', () => {
    expect(() => parsePack(null)).toThrow('damaged')
    expect(() => parsePack({ ...packs[0], modules: [{ id: 'a1-1' }] })).toThrow('damaged')
  })
})

describe('checking answers', () => {
  const gap = { type: 'gap', prompt: '', hint: '', answer: 'fängt', why: '' } satisfies Exercise

  it('accepts ae for ä, but not a missing umlaut', () => {
    expect(checkAnswer(gap, ' fängt ')).toBe('right')
    expect(checkAnswer(gap, 'faengt')).toBe('close')
    expect(checkAnswer(gap, 'Fängt')).toBe('close')
    expect(checkAnswer(gap, 'fangt')).toBe('wrong')
  })

  it('checks word order and accepts the listed alternatives', () => {
    const order = modules[0]!.exercises.find((item) => item.type === 'order' && item.accept.length > 1)!
    if (order.type !== 'order') throw new Error('expected an order exercise')
    for (const answer of order.accept) {
      expect(checkAnswer(order, sentenceWords(answer).join(' '))).toBe('right')
    }
    expect(checkAnswer(order, sentenceWords(order.answer).reverse().join(' '))).toBe('wrong')
  })
})

describe('progress', () => {
  it('moves to the next module when all five parts are done', () => {
    const done = PARTS.reduce((progress, part) => withPartDone(progress, 'a1-1', part), empty)
    expect(nextPart(empty, 'a1-1')).toBe('grammar')
    expect(nextPart(done, 'a1-1')).toBeUndefined()
    expect(currentModule(empty, modules).id).toBe('a1-1')
    expect(currentModule(done, modules).id).toBe('a1-2')
  })

  it('keeps the best score', () => {
    const first = withPartDone(empty, 'a1-1', 'practice', { right: 12, total: 14 })
    const second = withPartDone(first, 'a1-1', 'practice', { right: 5, total: 14 })
    expect(second.done['a1-1/practice']).toEqual({ right: 12, total: 14 })
  })

  it('restores a real backup and refuses anything else', () => {
    const saved = withPartDone(empty, 'b1-8', 'writing')
    expect(parseProgress(JSON.stringify(saved))).toEqual(saved)
    expect(() => parseProgress('{"version":1,"done":{"x":"yes"},"drafts":{}}')).toThrow('backup')
    expect(() => parseProgress('[]')).toThrow('backup')
  })
})

describe('words', () => {
  const lemmas = (search: string) => findWords(words, search, 'All').map((word) => word.lemma)

  it('finds words without umlauts, by plural, by past form and by meaning', () => {
    expect(lemmas('kuche')).toContain('Küche')
    expect(lemmas('Häuser')).toContain('Haus')
    expect(lemmas('ist geblieben')).toEqual(['bleiben'])
    expect(lemmas('train station')).toEqual(['Bahnhof'])
  })

  it('shows every word once before repeating', () => {
    const list = words.slice(0, 100)
    const seen = Array.from({ length: 20 }, (_, i) => wordsForDay(list, new Date(2027, 0, 4 + i))).flat()
    expect(new Set(seen).size).toBe(100)
  })

  it('describes plurals and past forms', () => {
    const detail = (lemma: string) => wordDetail(words.find((word) => word.lemma === lemma)!)
    expect(detail('Tisch')).toBe('Plural: die Tische')
    expect(detail('Leute')).toBe('Always plural')
    expect(detail('Milch')).toBeNull()
    expect(detail('bleiben')).toBe('Past: ist geblieben')
  })
})

it('reads the address', () => {
  expect(parseRoute('#a2-3/reading')).toEqual({ tab: 'learn', moduleId: 'a2-3', part: 'reading' })
  expect(parseRoute('#a2-3/nonsense').part).toBeUndefined()
  expect(parseRoute('#words')).toEqual({ tab: 'words' })
  expect(parseRoute('')).toEqual({ tab: 'today' })
})
