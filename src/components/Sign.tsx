import type { Word } from '../content'
import { pluralText } from '../words'

/** One word on a German town sign. The meaning appears on the lower panel. */
export function Sign({ word, open }: { word: Word; open: boolean }) {
  const plural = pluralText(word)
  return (
    <div className="sign" aria-live="polite">
      <div className="sign-main" lang="de">
        {word.article && <span className={`sign-article ${word.article}`}>{word.article}</span>}
        <span className="sign-word">{word.lemma}</span>
      </div>
      <div className="sign-lower">
        {open ? (
          <>
            <span className="sign-meaning">{word.meaning}</span>
            {plural && <span>{plural}</span>}
          </>
        ) : (
          <span className="sign-hint">What does it mean?</span>
        )}
      </div>
    </div>
  )
}
