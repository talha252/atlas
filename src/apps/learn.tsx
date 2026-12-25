import { useEffect, useState } from 'react'
import { Check, RotateCcw, X } from 'lucide-react'
import { tr } from '../data'
import { recordOpening } from '../exposure'
import type { Occurrence } from '../lexicon'
import { readingLines } from '../linePractice'
import { choices, lessons, plan, review, size, type Step } from './lessons'
import { Details, LangButton, mount, open, Stone, useList, usePath, type AppProps } from './shared'
import './learn.css'

const again = 'tekrar'
const parts = readingLines.map((line) => ({
  line, lessons: lessons.flatMap((words, i) => words[0].line === line ? [i] : []),
})).filter((part) => part.lessons.length)

function Home({ lang, toggle, done, missed }: AppProps & { done: string[]; missed: string[] }) {
  const t = tr(lang)
  const current = Math.max(0, lessons.findIndex((_, i) => !done.includes(String(i))))
  const known = done.length * size
  const total = lessons.length * size
  return <main className="app learn home">
    <header><b>Yazı Öğren</b><LangButton lang={lang} toggle={toggle} /></header>
    <h1>{t('Taştaki sözcükleri öğren', 'Learn the words on the stone')}</h1>
    <p>{t(`${total} sözcükten ${known} tanesini öğrendin`, `You know ${known} of ${total} words`)}</p>
    <div className="bar"><i style={{ width: (100 * known) / total + '%' }} /></div>
    <button className="main-button" onClick={() => open(current)}>{t(`${current + 1}. derse başla`, `Start lesson ${current + 1}`)}</button>
    {missed.length > 0 && <button className="second-button" onClick={() => open(again)}>
      <RotateCcw aria-hidden />{t(`Zorlandıklarını tekrar et (${missed.length})`, `Review missed words (${missed.length})`)}</button>}
    {parts.map(({ line, lessons: list }) => <section key={line.id}>
      <h2>{line.title[lang].split(' · ').at(-1)}</h2>
      <ol>{list.map((i) => <li key={i}><button aria-current={i === current} onClick={() => open(i)}>
        <i>{done.includes(String(i)) ? <Check aria-label={t('Bitti', 'Done')} /> : i + 1}</i>
        <span lang="otk-Latn">{lessons[i].map((w) => w.form).join(', ')}</span>
      </button></li>)}</ol>
    </section>)}
  </main>
}

function Session({ title, plan, answer, finish, next, lang, toggle }: AppProps & {
  title: string
  plan: Step[]
  answer: (word: Occurrence, right: boolean) => void
  finish?: () => void
  next?: () => void
}) {
  const t = tr(lang)
  // The plan is fixed when the session opens. A review shortens the missed list as it goes.
  const [first] = useState(plan)
  const [steps, setSteps] = useState(first)
  const [index, move] = useState(0)
  const [picked, pick] = useState<Occurrence>()
  const [checked, check] = useState(false)
  const step = steps[index]
  const word = step?.word
  const right = picked === word
  useEffect(() => { if (word) recordOpening(word.line, word.index) }, [word])
  function press() {
    if (step.ask && !checked) {
      answer(word, right)
      return check(true)
    }
    // A missed word comes back once more at the end.
    if (step.ask && !right) setSteps([...steps, step])
    if (index + 1 === steps.length && (!step.ask || right)) finish?.()
    move(index + 1)
    pick(undefined)
    check(false)
  }
  return <main className="app learn">
    <header>
      <button className="icon" onClick={() => open()} aria-label={t('Dersten çık', 'Leave the lesson')}><X /></button>
      <div className="bar" role="progressbar" aria-label={t('Ders ilerlemesi', 'Lesson progress')}
        aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index}>
        <i style={{ width: (100 * index) / steps.length + '%' }} /></div>
      <LangButton lang={lang} toggle={toggle} />
    </header>
    {!step ? <section className="done rise">
      <h1>{t('Bitti, eline sağlık', 'Done, well read')}</h1>
      <p>{t('Bu sözcükleri taştan okudun:', 'You read these words from the stone:')}</p>
      <ul>{[...new Set(first.map((s) => s.word))].map((w) => <li key={w.id}><b lang="otk-Latn">{w.form}</b>{w.word.r.gloss[lang]}</li>)}</ul>
      {next && <button className="main-button" onClick={next}>{t('Sonraki ders', 'Next lesson')}</button>}
      <button className={next ? 'second-button' : 'main-button'} onClick={() => open()}>{t('Derslere dön', 'Back to lessons')}</button>
    </section> : <section className="rise" key={index}>
      <small>{title} · {step.ask ? t('Soru', 'Question') : t('Yeni sözcük', 'New word')}</small>
      <h1>{!step.ask ? word.form : step.ask === 'meaning' ? t('Bu sözcük ne demek?', 'What does this word mean?')
        : step.ask === 'reading' ? t('Taşta ne yazıyor?', 'What does the stone say?')
          : t(`“${word.form}” hangisi?`, `Which one is “${word.form}”?`)}</h1>
      {step.ask === 'stone'
        ? <p className="hint">{word.word.r.gloss[lang]} · <bdi className="glyph" dir="rtl" lang="otk">{word.word.r.glyph}</bdi></p>
        : <Stone line={word.line} index={word.index} ratio={step.ask ? 2.1 : 1.85} zoom={.52}
          label={t('Taştaki sözcük', 'The word on the stone')} />}
      {step.ask ? <div className="choices" data-ask={step.ask}>{choices(word).map((choice, i) =>
        <button key={choice.id} disabled={checked} aria-pressed={choice === picked}
          data-result={!checked ? undefined : choice === word ? 'right' : choice === picked ? 'wrong' : undefined}
          onClick={() => pick(choice)}>
          {step.ask === 'meaning' ? choice.word.r.gloss[lang] : step.ask === 'reading' ? choice.form
            : <Stone line={choice.line} index={choice.index} ratio={3.2} zoom={.62} label={t(`${i + 1}. görüntü`, `Picture ${i + 1}`)} />}
        </button>)}</div>
        : <>
          <p className="meaning">{word.word.r.gloss[lang]}</p>
          <p className="hint"><bdi className="glyph" dir="rtl" lang="otk">{word.word.r.glyph}</bdi></p>
          <Details hit={word} lang={lang} />
        </>}
      <div className="foot">
        {step.ask && <p role="status">{checked && (right ? t('Doğru! ', 'Correct! ') : t('Doğrusu: ', 'Answer: '))}
          {checked && <><span lang="otk-Latn">{word.form}</span>, {word.word.r.gloss[lang]}</>}</p>}
        <button className="main-button" disabled={step.ask && !picked} onClick={press}>
          {step.ask && !checked ? t('Kontrol et', 'Check') : t('Devam et', 'Continue')}</button>
      </div>
    </section>}
  </main>
}

function Learn(props: AppProps) {
  const t = tr(props.lang)
  const path = usePath()
  const [done, finish] = useList('ogren.done')
  const [missed, miss] = useList('ogren.missed')
  const at = path ? Number(path) : -1
  if (path === again) return <Session {...props} title={t('Tekrar', 'Review')} plan={review(missed)}
    answer={(word, right) => miss(word.id, !right)} />
  if (!lessons[at]) return <Home {...props} done={done} missed={missed} />
  return <Session key={path} {...props} title={t(`${at + 1}. ders`, `Lesson ${at + 1}`)} plan={plan(lessons[at])}
    answer={(word, right) => { if (!right) miss(word.id, true) }} finish={() => finish(path, true)}
    next={lessons[at + 1] && (() => open(at + 1))} />
}
mount(Learn)
