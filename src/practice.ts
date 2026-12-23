// Builds the practice questions and checks answers.

import type { Exercise, Module, Word } from './content'
import { wordDetail, withArticle } from './words'

const GENDER = { der: 'masculine', die: 'feminine', das: 'neuter' } as const

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

function articleQuestion(word: Word): Exercise {
  const detail = wordDetail(word)
  return {
    type: 'choose',
    prompt: `___ ${word.lemma} (${word.meaning})`,
    options: ['der', 'die', 'das'],
    answer: word.article!,
    why: `${word.lemma} is ${GENDER[word.article!]}.${detail ? ` ${detail}.` : ''}`,
  }
}

function meaningQuestion(word: Word, others: Word[], random: () => number): Exercise {
  const wrong = shuffle(
    others.filter((other) => other.pos === word.pos && other.meaning !== word.meaning),
    random,
  )
  return {
    type: 'choose',
    prompt: `What does “${withArticle(word)}” mean?`,
    options: shuffle([word.meaning, wrong[0]!.meaning, wrong[1]!.meaning], random),
    answer: word.meaning,
    why: wordDetail(word) ?? `${withArticle(word)}: ${word.meaning}`,
    review: `${withArticle(word)}: ${word.meaning}`,
  }
}

/** Three article questions, three word questions, then the module's own exercises. */
export function buildPractice(module: Module, levelWords: Word[], random = Math.random): Exercise[] {
  const nouns = shuffle(module.words.filter((word) => word.article && !word.pluralOnly), random)
  const articles = nouns.slice(0, 3)
  const rest = shuffle(module.words.filter((word) => !articles.includes(word)), random).slice(0, 3)
  return [
    ...articles.map(articleQuestion),
    ...rest.map((word) => meaningQuestion(word, levelWords, random)),
    ...module.exercises.map((item) =>
      item.type === 'choose' ? { ...item, options: shuffle(item.options, random) } : item,
    ),
  ]
}

/** The words of a sentence without punctuation, for comparing word order. */
export function sentenceWords(sentence: string): string[] {
  return sentence.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean)
}

/** Allows ae for ä and ss for ß, as on keyboards without German letters. */
function spelling(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replace(/[.,!?]+$/, '')
}

/** "close" counts as right, but the app shows the correct spelling. */
export type Verdict = 'right' | 'close' | 'wrong'

export function checkAnswer(item: Exercise, given: string): Verdict {
  if (item.type === 'choose') return given === item.answer ? 'right' : 'wrong'
  if (item.type === 'order') {
    const words = sentenceWords(given).join(' ')
    return item.accept.some((answer) => sentenceWords(answer).join(' ') === words) ? 'right' : 'wrong'
  }
  if (given.trim() === item.answer) return 'right'
  return spelling(given) === spelling(item.answer) ? 'close' : 'wrong'
}
