import { useEffect, useState } from 'react'
import { tr } from '../data'
import { recordOpening } from '../exposure'
import type { Occurrence } from '../lexicon'
import { choices, lessons } from './lessons'
import { LangButton, mount, Stone, useSaved, type AppProps } from './shared'
import './learn.css'

type Step = { word: Occurrence; ask: boolean }
// Meet two words, answer them, meet two more, then answer all four.
function plan(lesson: number): Step[] {
  const [a, b, c, d] = lessons[lesson]
  const meet = (word: Occurrence) => ({ word, ask: false })
  const ask = (word: Occurrence) => ({ word, ask: true })
  return [meet(a), meet(b), ask(b), ask(a), meet(c), meet(d), ask(c), ask(d), ask(a), ask(b)]
}

function Lesson({ at, next, lang, toggle }: AppProps & { at: number; next: () => void }) {
  const t = tr(lang)
  const [steps, setSteps] = useState(() => plan(at))
  const [index, move] = useState(0)
  const [picked, pick] = useState<Occurrence>()
  const [checked, check] = useState(false)
  const step = steps[index]
  const word = step?.word
  useEffect(() => { if (word) recordOpening(word.line, word.index) }, [word])
  function advance() {
    // A missed word comes back once more at the end of the lesson.
    if (step.ask && picked !== word) setSteps([...steps, step])
    move(index + 1)
    pick(undefined)
    check(false)
  }
  const right = picked === word
  return <main className="app learn">
    <header>
      <div className="bar" role="progressbar" aria-label={t('Ders ilerlemesi', 'Lesson progress')}
        aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index}>
        <i style={{ width: (100 * index) / steps.length + '%' }} /></div>
      <LangButton lang={lang} toggle={toggle} />
    </header>
    {!step ? <section className="done rise">
      <h1>{t('Ders bitti', 'Lesson done')}</h1>
      <p>{t('Bu sözcükleri taştan okudun:', 'You read these words from the stone:')}</p>
      <ul>{lessons[at].map((w) => <li key={w.id}><b lang="otk-Latn">{w.form}</b>{w.word.r.gloss[lang]}</li>)}</ul>
      <button className="main-button" onClick={next}>
        {at + 1 < lessons.length ? t('Sonraki ders', 'Next lesson') : t('Baştan başla', 'Start again')}</button>
    </section> : <section className="rise" key={index}>
      <small>{t(`${at + 1}. ders`, `Lesson ${at + 1}`)} · {step.ask ? t('Soru', 'Question') : t('Yeni sözcük', 'New word')}</small>
      <h1>{step.ask ? t('Bu sözcük ne demek?', 'What does this word mean?') : word.form}</h1>
      <Stone line={word.line} index={word.index} ratio={1.85} zoom={.52}
        label={t('Taştaki sözcük', 'The word on the stone')} />
      {step.ask ? <div className="choices">{choices(word).map((choice) =>
        <button key={choice.id} disabled={checked} aria-pressed={choice === picked}
          data-result={!checked ? undefined : choice === word ? 'right' : choice === picked ? 'wrong' : undefined}
          onClick={() => pick(choice)}>{choice.word.r.gloss[lang]}</button>)}</div>
        : <p className="meaning">{word.word.r.gloss[lang]}</p>}
      <div className="foot">
        <p role="status">{checked && (right ? t('Doğru!', 'Correct!') : t(`Doğrusu: ${word.word.r.gloss.tr}`, `It means: ${word.word.r.gloss.en}`))}</p>
        <button className="main-button" disabled={step.ask && !picked}
          onClick={() => step.ask && !checked ? check(true) : advance()}>
          {step.ask && !checked ? t('Kontrol et', 'Check') : t('Devam et', 'Continue')}</button>
      </div>
    </section>}
  </main>
}
function Learn(props: AppProps) {
  const [at, go] = useSaved('ogren.lesson', lessons.length)
  const [round, again] = useState(0)
  return <Lesson key={at + '.' + round} {...props} at={at} next={() => {
    go((at + 1) % lessons.length)
    again(round + 1)
  }} />
}
mount(Learn)
