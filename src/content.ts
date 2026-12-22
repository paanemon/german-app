// Loads a lesson pack and checks it before the app uses it.

export type Article = 'der' | 'die' | 'das'

export interface Word {
  id: string
  lemma: string
  pos: 'noun' | 'verb' | 'other'
  article: Article | null
  plural: string | null
  pluralOnly: boolean
  meaning: string
  topic: string
  level: string
}

export interface Source {
  id: string
  name: string
  url: string
  licence: string
  usedFor: string
}

export interface LessonPack {
  level: string
  version: string
  sources: Source[]
  words: Word[]
}

function isWord(value: unknown): value is Word {
  const word = value as Word | null
  return (
    typeof word?.id === 'string' &&
    typeof word.lemma === 'string' &&
    typeof word.meaning === 'string' &&
    typeof word.topic === 'string' &&
    ['noun', 'verb', 'other'].includes(word.pos) &&
    (word.pos === 'noun') === ['der', 'die', 'das'].includes(word.article ?? '')
  )
}

export function parsePack(value: unknown): LessonPack {
  const pack = value as LessonPack | null
  const valid =
    typeof pack?.level === 'string' &&
    typeof pack.version === 'string' &&
    Array.isArray(pack.sources) &&
    Array.isArray(pack.words) &&
    pack.words.length > 0 &&
    pack.words.every(isWord)
  if (!valid) throw new Error('The lesson file is damaged.')
  return pack
}

export async function loadPack(level: string): Promise<LessonPack> {
  const response = await fetch(`./content/${level.toLowerCase()}.json`)
  if (!response.ok) throw new Error(`The lesson file could not be loaded (${response.status}).`)
  return parsePack(await response.json())
}
