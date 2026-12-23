// Loads the lesson packs and checks them before the app uses them.

export const LEVELS = ['A1', 'A2', 'B1'] as const
export type Level = (typeof LEVELS)[number]

export type Article = 'der' | 'die' | 'das'

export interface Word {
  id: string
  lemma: string
  pos: 'noun' | 'verb' | 'other'
  article: Article | null
  plural: string | null
  pluralOnly: boolean
  /** Past forms of a verb, for example "ist gegangen". */
  forms: string | null
  meaning: string
  level: Level
}

export type Pair = [german: string, english: string]

export interface Question {
  prompt: string
  options: string[]
  answer: string
}

export type Exercise =
  // "review" is the line shown in the list of missed questions, if the answer alone is unclear.
  | { type: 'choose'; prompt: string; options: string[]; answer: string; why: string; review?: string }
  | { type: 'gap'; prompt: string; hint: string; answer: string; why: string }
  | { type: 'order'; prompt: string; answer: string; accept: string[]; why: string }

export interface Module {
  id: string
  level: Level
  number: number
  title: string
  goal: string
  grammar: { heading: string; text: string; table: string[][]; examples: Pair[] }[]
  words: Word[]
  exercises: Exercise[]
  reading: { title: string; text: string[]; help: Pair[]; questions: Question[] }
  writing: { task: string; check: string[]; model: string }
}

export interface Source {
  id: string
  name: string
  url: string
  licence: string
  usedFor: string
}

export interface LessonPack {
  level: Level
  version: string
  sources: Source[]
  modules: Module[]
}

function isWord(value: Word | null): boolean {
  return (
    typeof value?.id === 'string' &&
    typeof value.lemma === 'string' &&
    typeof value.meaning === 'string' &&
    ['noun', 'verb', 'other'].includes(value.pos) &&
    (value.pos === 'noun') === ['der', 'die', 'das'].includes(value.article ?? '')
  )
}

function isModule(value: Module | null): boolean {
  return (
    typeof value?.id === 'string' &&
    typeof value.title === 'string' &&
    Array.isArray(value.grammar) &&
    Array.isArray(value.words) &&
    value.words.every(isWord) &&
    Array.isArray(value.exercises) &&
    value.exercises.every((item) => ['choose', 'gap', 'order'].includes(item?.type)) &&
    Array.isArray(value.reading?.questions) &&
    typeof value.writing?.model === 'string'
  )
}

export function parsePack(value: unknown): LessonPack {
  const pack = value as LessonPack | null
  const valid =
    LEVELS.includes(pack?.level as Level) &&
    typeof pack!.version === 'string' &&
    Array.isArray(pack!.sources) &&
    Array.isArray(pack!.modules) &&
    pack!.modules.length > 0 &&
    pack!.modules.every(isModule)
  if (!valid) throw new Error('A lesson file is damaged.')
  return pack!
}

export async function loadPacks(): Promise<LessonPack[]> {
  return Promise.all(
    LEVELS.map(async (level) => {
      const response = await fetch(`./content/${level.toLowerCase()}.json`)
      if (!response.ok) throw new Error(`The ${level} lessons could not be loaded (${response.status}).`)
      return parsePack(await response.json())
    }),
  )
}
