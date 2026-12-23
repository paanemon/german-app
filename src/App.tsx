import { useEffect, useRef, useState } from 'react'
import { loadPacks, type LessonPack } from './content'
import { parseRoute, TABS } from './route'
import { Learn } from './screens/Learn'
import { ModuleScreen } from './screens/ModuleScreen'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'
import { Words } from './screens/Words'

export function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  const [packs, setPacks] = useState<LessonPack[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    const update = () => {
      setRoute(parseRoute(window.location.hash))
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  useEffect(() => {
    loadPacks().then(setPacks, (reason: Error) => setError(reason.message))
  }, [])

  const modules = packs?.flatMap((pack) => pack.modules) ?? []
  const module = modules.find((item) => item.id === route.moduleId)

  return (
    <>
      <main ref={main} tabIndex={-1}>
        {error && (
          <div role="alert">
            <h1>Lessons did not load</h1>
            <p>{error} Check your connection, then reload the page.</p>
            <button className="primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        )}
        {!packs && !error && <p role="status">Loading the lessons</p>}
        {packs && route.tab === 'today' && <Today modules={modules} />}
        {packs && route.tab === 'learn' && !module && <Learn modules={modules} />}
        {module && (
          <ModuleScreen
            key={window.location.hash}
            module={module}
            part={route.part}
            modules={modules}
          />
        )}
        {packs && route.tab === 'words' && <Words modules={modules} />}
        {packs && route.tab === 'settings' && <Settings packs={packs} />}
      </main>
      <nav aria-label="Main">
        {Object.entries(TABS).map(([name, label]) => (
          <a key={name} href={`#${name}`} aria-current={route.tab === name ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
    </>
  )
}
