import { useRef, useState, type FormEvent } from 'react'
import type { Exercise, Module } from '../content'
import { buildPractice, checkAnswer, sentenceWords, shuffle, type Verdict } from '../practice'
import { finishPart } from '../progress'
import type { Next } from './ModuleScreen'

interface Props {
  module: Module
  modules: Module[]
  next: Next
}

export function Practice({ module, modules, next }: Props) {
  const levelWords = modules.filter((m) => m.level === module.level).flatMap((m) => m.words)
  const [items, setItems] = useState(() => buildPractice(module, levelWords))
  const [round, setRound] = useState(1)
  const [position, setPosition] = useState(0)
  const [missed, setMissed] = useState<Exercise[]>([])
  const [verdict, setVerdict] = useState<Verdict | null>(null)

  const item = items[position]
  const right = items.length - missed.length

  function answer(given: string) {
    if (!item || verdict) return
    const result = checkAnswer(item, given)
    const nowMissed = result === 'wrong' ? [...missed, item] : missed
    setVerdict(result)
    setMissed(nowMissed)
    // Only the first round counts for the score. Later rounds repeat the missed questions.
    if (round === 1 && position === items.length - 1) {
      finishPart(module.id, 'practice', { right: items.length - nowMissed.length, total: items.length })
    }
  }

  function start(list: Exercise[], nextRound: number) {
    setItems(list)
    setRound(nextRound)
    setPosition(0)
    setMissed([])
    setVerdict(null)
  }

  if (!item) {
    return (
      <>
        <p className="result">
          {right} of {items.length} right
        </p>
        {missed.length > 0 ? (
          <>
            <div className="panel">
              <h2>Look at these again</h2>
              <ul className="examples">
                {missed.map((wrong) => (
                  <li key={wrong.prompt}>
                    <strong>{solution(wrong)}</strong>
                    <span className="quiet">{wrong.why}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button className="primary" onClick={() => start(shuffle(missed), round + 1)}>
              Repeat the {missed.length === 1 ? 'missed one' : `${missed.length} missed ones`}
            </button>
            <a className="secondary" href={next.href}>
              {next.label}
            </a>
          </>
        ) : (
          <>
            <a className="primary" href={next.href}>
              {next.label}
            </a>
            <button className="secondary" onClick={() => start(buildPractice(module, levelWords), 1)}>
              Practise again
            </button>
          </>
        )}
      </>
    )
  }

  return (
    <>
      <p className="count">
        Question {position + 1} of {items.length}
      </p>
      <progress value={position + (verdict ? 1 : 0)} max={items.length} aria-label="Questions done" />
      <div className="panel">
        <Question key={`${round}-${position}`} item={item} verdict={verdict} onAnswer={answer} />
        <div aria-live="polite">
          {verdict && (
            <div className={verdict === 'wrong' ? 'feedback wrong' : 'feedback right'}>
              <strong>
                {verdict === 'right' && 'Right.'}
                {verdict === 'close' && `Right. Check the spelling: ${item.answer}`}
                {verdict === 'wrong' && `Not quite. The answer is: ${item.answer}`}
              </strong>
              <p>{item.why}</p>
            </div>
          )}
        </div>
      </div>
      {verdict && (
        <button
          className="primary"
          autoFocus
          onClick={() => {
            setPosition(position + 1)
            setVerdict(null)
          }}
        >
          {position === items.length - 1 ? 'See the result' : 'Next question'}
        </button>
      )}
    </>
  )
}

function solution(item: Exercise): string {
  if (item.type === 'choose' && item.review) return item.review
  return item.type !== 'order' && item.prompt.includes('___')
    ? item.prompt.replace('___', item.answer)
    : item.answer
}

interface QuestionProps<T extends Exercise> {
  item: T
  verdict: Verdict | null
  onAnswer: (given: string) => void
}

function Question({ item, verdict, onAnswer }: QuestionProps<Exercise>) {
  if (item.type === 'choose') return <Choose {...{ item, verdict, onAnswer }} />
  if (item.type === 'gap') return <Gap {...{ item, verdict, onAnswer }} />
  return <Order {...{ item, verdict, onAnswer }} />
}

function Choose({ item, verdict, onAnswer }: QuestionProps<Extract<Exercise, { type: 'choose' }>>) {
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <>
      <h2>{item.prompt}</h2>
      <Options
        options={item.options}
        answer={item.answer}
        chosen={verdict ? chosen : null}
        onChoose={(option) => {
          setChosen(option)
          onAnswer(option)
        }}
      />
    </>
  )
}

interface OptionsProps {
  options: string[]
  answer: string
  chosen: string | null
  onChoose: (option: string) => void
}

export function Options({ options, answer, chosen, onChoose }: OptionsProps) {
  return (
    <ul className="options">
      {options.map((option) => {
        const mark = !chosen ? '' : option === answer ? 'right' : option === chosen ? 'wrong' : ''
        return (
          <li key={option}>
            <button className={mark} disabled={chosen !== null} onClick={() => onChoose(option)}>
              {option}
              {mark && <span>{mark === 'right' ? 'Right answer' : 'Your answer'}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const LETTERS = ['ä', 'ö', 'ü', 'ß']

function Gap({ item, verdict, onAnswer }: QuestionProps<Extract<Exercise, { type: 'gap' }>>) {
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (text.trim()) onAnswer(text)
  }

  return (
    <form onSubmit={submit}>
      <h2 lang="de">{item.prompt}</h2>
      <label>
        Fill the gap: {item.hint}
        <input
          ref={input}
          value={text}
          onChange={(event) => setText(event.target.value)}
          readOnly={verdict !== null}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          lang="de"
        />
      </label>
      {!verdict && (
        <>
          <div className="letters" role="group" aria-label="German letters">
            {LETTERS.map((letter) => (
              <button
                type="button"
                key={letter}
                onClick={() => {
                  setText(text + letter)
                  input.current?.focus()
                }}
              >
                {letter}
              </button>
            ))}
          </div>
          <button className="dark" disabled={!text.trim()}>
            Check
          </button>
        </>
      )}
    </form>
  )
}

function Order({ item, verdict, onAnswer }: QuestionProps<Extract<Exercise, { type: 'order' }>>) {
  const [tiles] = useState(() => shuffle(sentenceWords(item.answer).map((word, id) => ({ word, id }))))
  const [picked, setPicked] = useState<typeof tiles>([])
  const left = tiles.filter((tile) => !picked.includes(tile))

  return (
    <>
      <h2>{item.prompt}</h2>
      <p>Tap the words in the right order.</p>
      <div className="tiles answer" role="group" aria-label="Your sentence" lang="de">
        {picked.map((tile) => (
          <button
            key={tile.id}
            disabled={verdict !== null}
            onClick={() => setPicked(picked.filter((other) => other !== tile))}
          >
            {tile.word}
          </button>
        ))}
      </div>
      {!verdict && (
        <>
          <div className="tiles" role="group" aria-label="Words to use" lang="de">
            {left.map((tile) => (
              <button key={tile.id} onClick={() => setPicked([...picked, tile])}>
                {tile.word}
              </button>
            ))}
          </div>
          <button
            className="dark"
            disabled={left.length > 0}
            onClick={() => onAnswer(picked.map((tile) => tile.word).join(' '))}
          >
            Check
          </button>
        </>
      )}
    </>
  )
}
