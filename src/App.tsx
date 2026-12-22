import { useEffect, useState } from 'react'
import { loadPack, type LessonPack } from './content'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'
import { Words } from './screens/Words'

const SCREENS = { today: 'Today', words: 'Words', settings: 'Settings' } as const
type Screen = keyof typeof SCREENS

function screenFromAddress(): Screen {
  const name = window.location.hash.slice(1)
  return name in SCREENS ? (name as Screen) : 'today'
}

export function App() {
  const [screen, setScreen] = useState(screenFromAddress)
  const [pack, setPack] = useState<LessonPack | null>(null)
  const [error, setError] = useState<string | null>(null)

  // The screen name lives in the address (#words), so the back button works.
  useEffect(() => {
    const update = () => {
      setScreen(screenFromAddress())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  useEffect(() => {
    loadPack('A1').then(setPack, (reason: Error) => setError(reason.message))
  }, [])

  return (
    <>
      <main>
        {error && (
          <div role="alert">
            <h1>Lessons did not load</h1>
            <p>{error} Check your connection, then reload the page.</p>
            <button className="button" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        )}
        {pack && screen === 'today' && <Today words={pack.words} />}
        {pack && screen === 'words' && <Words pack={pack} />}
        {pack && screen === 'settings' && <Settings pack={pack} />}
      </main>
      <nav aria-label="Main">
        {Object.entries(SCREENS).map(([name, label]) => (
          <a key={name} href={`#${name}`} aria-current={screen === name ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
    </>
  )
}
