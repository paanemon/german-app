// The address decides which screen is open: #learn, #a1-3 or #a1-3/reading.

import { PARTS, type Part } from './progress'

export const TABS = { today: 'Today', learn: 'Learn', words: 'Words', settings: 'Settings' } as const
export type Tab = keyof typeof TABS

export type Route = { tab: Tab; moduleId?: string; part?: Part }

export function parseRoute(hash: string): Route {
  const [name = '', part] = hash.replace(/^#/, '').split('/')
  if (name in TABS) return { tab: name as Tab }
  if (/^(a1|a2|b1)-\d+$/.test(name)) {
    return { tab: 'learn', moduleId: name, part: PARTS.find((known) => known === part) }
  }
  return { tab: 'today' }
}
