import { useEffect, useState } from 'react'
import type { LessonPack } from '../content'

const OFFLINE = {
  waiting: 'Saving the app for offline use. Keep this page open for a moment.',
  ready: 'Ready. You can open the app without a connection.',
  unsupported: 'This browser cannot save the app, so it needs a connection.',
}

export function Settings({ pack }: { pack: LessonPack }) {
  const [offline, setOffline] = useState<keyof typeof OFFLINE>(
    'serviceWorker' in navigator ? 'waiting' : 'unsupported',
  )

  useEffect(() => {
    navigator.serviceWorker?.ready.then(() => setOffline('ready'))
  }, [])

  return (
    <>
      <h1>Settings</h1>
      <h2>Offline use</h2>
      <p role="status">{OFFLINE[offline]}</p>
      <h2>Lessons</h2>
      <p>
        {pack.level}, {pack.words.length} words, version {pack.version}
      </p>
      <h2>Data credits</h2>
      <ul className="credits">
        {pack.sources.map((source) => (
          <li key={source.id}>
            {source.usedFor}: <a href={source.url}>{source.name}</a>, {source.licence}. Selected and
            reformatted for this app.
          </li>
        ))}
        <li>Word list and English meanings: written for this app.</li>
      </ul>
    </>
  )
}
