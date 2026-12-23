// Saves progress and writing drafts in this browser. Nothing is sent anywhere.

import { useSyncExternalStore } from 'react'
import type { Module } from './content'

export const PARTS = ['grammar', 'words', 'practice', 'reading', 'writing'] as const
export type Part = (typeof PARTS)[number]

export const PART_NAMES: Record<Part, string> = {
  grammar: 'Grammar',
  words: 'Words',
  practice: 'Practice',
  reading: 'Reading',
  writing: 'Writing',
}

export interface Score {
  right: number
  total: number
}

export interface Progress {
  version: 1
  /** Finished parts by "module/part". The score is the best one, where there is one. */
  done: Record<string, Score | true>
  drafts: Record<string, string>
}

const KEY = 'wortschild-progress'
const EMPTY: Progress = { version: 1, done: {}, drafts: {} }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isScore = (value: unknown) =>
  value === true ||
  (isRecord(value) && Number.isInteger(value.right) && Number.isInteger(value.total))

export function parseProgress(text: string): Progress {
  const value: unknown = JSON.parse(text)
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !isRecord(value.done) ||
    !Object.values(value.done).every(isScore) ||
    !isRecord(value.drafts) ||
    !Object.values(value.drafts).every((draft) => typeof draft === 'string')
  ) {
    throw new Error('This file is not a Wortschild backup.')
  }
  return value as unknown as Progress
}

function read(): Progress {
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? parseProgress(saved) : EMPTY
  } catch {
    return EMPTY
  }
}

let current = read()
const listeners = new Set<() => void>()

/** Returns false if the browser refused to save, for example in private mode. */
export function saveProgress(next: Progress): boolean {
  current = next
  listeners.forEach((listener) => listener())
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
  )
}

/** Marks a part as finished and keeps the best score. */
export function withPartDone(progress: Progress, id: string, part: Part, score?: Score): Progress {
  const key = `${id}/${part}`
  const before = progress.done[key]
  const best =
    score && typeof before === 'object' && before.right / before.total > score.right / score.total
      ? before
      : (score ?? before ?? true)
  return { ...progress, done: { ...progress.done, [key]: best } }
}

export function finishPart(id: string, part: Part, score?: Score) {
  saveProgress(withPartDone(current, id, part, score))
}

export function saveDraft(id: string, text: string): boolean {
  return saveProgress({ ...current, drafts: { ...current.drafts, [id]: text } })
}

export const partsDone = (progress: Progress, id: string): Part[] =>
  PARTS.filter((part) => progress.done[`${id}/${part}`])

export const nextPart = (progress: Progress, id: string): Part | undefined =>
  PARTS.find((part) => !progress.done[`${id}/${part}`])

/** The first module with something left to do, or the last one when all are finished. */
export function currentModule(progress: Progress, modules: Module[]): Module {
  return modules.find((module) => nextPart(progress, module.id)) ?? modules[modules.length - 1]!
}
