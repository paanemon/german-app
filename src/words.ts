// Rules for choosing and finding words. No screen code here, so it is easy to test.

import type { Word } from './content'

export const FILTERS = ['All', 'der', 'die', 'das', 'Verbs', 'Other'] as const
export type Filter = (typeof FILTERS)[number]

/** The line under a word: its plural, or the past forms of a verb. */
export function wordDetail(word: Word): string | null {
  if (word.pluralOnly) return 'Always plural'
  if (word.plural) return `Plural: die ${word.plural}`
  return word.forms ? `Past: ${word.forms}` : null
}

export function withArticle(word: Word): string {
  return word.article ? `${word.article} ${word.lemma}` : word.lemma
}

/** A fixed shuffle: every device gets the same order, and topics are mixed. */
function shuffleKey(id: string): number {
  let hash = 2166136261
  for (const char of id) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619)
  return hash >>> 0
}

/** The words for one day. Moves through the whole list before repeating. */
export function wordsForDay(words: Word[], date: Date, count = 5): Word[] {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  const order = [...words].sort((a, b) => shuffleKey(a.id) - shuffleKey(b.id))
  const size = Math.min(count, order.length)
  return Array.from({ length: size }, (_, i) => order[(day * count + i) % order.length]!)
}

/** Lets "Kuche" find "Küche" and "strasse" find "Straße". */
function simplify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

export function findWords(words: Word[], search: string, filter: Filter): Word[] {
  const wanted = simplify(search.trim())
  return words.filter((word) => {
    const inFilter =
      filter === 'All' ||
      word.article === filter ||
      (filter === 'Verbs' && word.pos === 'verb') ||
      (filter === 'Other' && word.pos === 'other')
    return (
      inFilter &&
      [withArticle(word), word.plural ?? '', word.forms ?? '', word.meaning].some((text) =>
        simplify(text).includes(wanted),
      )
    )
  })
}
