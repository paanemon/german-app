import { useEffect, useState, type ChangeEvent } from 'react'
import type { LessonPack } from '../content'
import { parseProgress, saveProgress, useProgress } from '../progress'

const OFFLINE = {
  waiting: 'Saving the app for offline use. Keep this page open for a moment.',
  ready: 'Ready. You can open the app without a connection.',
  unsupported: 'This browser cannot save the app, so it needs a connection.',
}

export function Settings({ packs }: { packs: LessonPack[] }) {
  const progress = useProgress()
  const [message, setMessage] = useState('')
  const [offline, setOffline] = useState<keyof typeof OFFLINE>(
    'serviceWorker' in navigator ? 'waiting' : 'unsupported',
  )

  useEffect(() => {
    navigator.serviceWorker?.ready.then(() => setOffline('ready'))
  }, [])

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    const now = new Date()
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    link.download = `wortschild-${date.map((part) => String(part).padStart(2, '0')).join('-')}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const backup = parseProgress(await file.text())
      if (!window.confirm('Replace the progress in this browser with the backup?')) return
      setMessage(
        saveProgress(backup)
          ? 'Backup restored.'
          : 'Restored for now, but this browser is not saving. Turn off private mode.',
      )
    } catch {
      setMessage('This file is not a Wortschild backup. Choose the file that you downloaded here.')
    }
  }

  return (
    <>
      <h1>Settings</h1>
      <h2>Your progress</h2>
      <p>
        {Object.keys(progress.done).length} lesson parts finished. Progress stays in this browser. If
        you clear the browser’s data, it is gone, so download a backup now and then.
      </p>
      <button className="primary" onClick={download}>
        Download backup
      </button>
      <label className="secondary file">
        Restore backup
        <input type="file" accept="application/json,.json" onChange={restore} />
      </label>
      <p role="status">{message}</p>
      <h2>Offline use</h2>
      <p role="status">{OFFLINE[offline]}</p>
      <h2>Lessons</h2>
      <ul className="plain">
        {packs.map((pack) => (
          <li key={pack.level}>
            {pack.level}: {pack.modules.length} modules, version {pack.version}
          </li>
        ))}
      </ul>
      <p>
        The lessons were written with AI and have not been checked by a German teacher. If something
        looks wrong, check it in a grammar book.
      </p>
      <h2>Data credits</h2>
      <ul className="plain">
        {packs[0]!.sources.map((source) => (
          <li key={source.id}>
            {source.usedFor}: <a href={source.url}>{source.name}</a>, {source.licence}. Selected and
            reformatted for this app.
          </li>
        ))}
      </ul>
    </>
  )
}
