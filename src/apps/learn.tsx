import { useEffect, useState } from 'react'
import { ArrowRight, BookA, Check, ChevronRight, GraduationCap, RotateCcw, X } from 'lucide-react'
import { tr, type Lang } from '../data'
import { recordOpening } from '../exposure'
import type { Occurrence } from '../lexicon'
import { readingLines } from '../linePractice'
import { choices, lessons, plan, review, size, type Step } from './lessons'
import { Details, Empty, mount, open, Stone, tap, useList, type AppProps } from './shared'
import './learn.css'

const again = 'tekrar'
const parts = readingLines.map((line) => ({
  line, lessons: lessons.flatMap((words, i) => words[0].line === line ? [i] : []),
})).filter((part) => part.lessons.length)
const total = lessons.length * size

function Home({ lang, done, missed }: { lang: Lang; done: string[]; missed: string[] }) {
  const t = tr(lang)
  const next = lessons.findIndex((_, i) => !done.includes(String(i)))
  const current = Math.max(0, next)
  const known = done.length * size
  return <main className="app learn home">
    <h1>{t('Taştaki sözcükleri öğren', 'Learn the words on the stone')}</h1>
    <section className="now">
      <Stone line={lessons[current][0].line} index={lessons[current][0].index} ratio={2.4} zoom={.42} />
      <div>
        <small>{next < 0 ? t('Bütün dersleri bitirdin', 'You have finished every lesson') : t(`${current + 1}. ders`, `Lesson ${current + 1}`)}</small>
        <h2 lang="otk-Latn">{lessons[current].map((w) => w.form).join(', ')}</h2>
        <button className="main-button" onClick={() => open(current)}>
          {next < 0 ? t('Baştan tekrar et', 'Go through again') : t('Derse başla', 'Start the lesson')}<ArrowRight aria-hidden /></button>
        <p><span>{t('Öğrendiğin sözcükler', 'Words you know')}</span><b>{known} / {total}</b></p>
        <div className="bar"><i style={{ width: (100 * known) / total + '%' }} /></div>
      </div>
    </section>
    {missed.length > 0 && <section className="card"><button className="row" onClick={() => open(again)}>
      <i><RotateCcw aria-hidden /></i>
      <span>{t('Zorlandıklarını tekrar et', 'Review what you missed')}<small>{t(`${missed.length} sözcük`, `${missed.length} words`)}</small></span>
      <ChevronRight aria-hidden /></button></section>}
    {parts.map(({ line, lessons: list }) => <section className="card part" key={line.id}>
      <div className="heading"><h2>{line.title[lang].split(' · ').at(-1)}</h2>
        <span>{list.filter((i) => done.includes(String(i))).length} / {list.length}</span></div>
      <ol>{list.map((i) => <li key={i}><button className="row" aria-current={i === next} onClick={() => open(i)}>
        <i data-done={done.includes(String(i))}>{done.includes(String(i)) ? <Check aria-label={t('Bitti', 'Done')} /> : i + 1}</i>
        <span lang="otk-Latn">{lessons[i].map((w) => w.form).join(', ')}</span>
      </button></li>)}</ol>
    </section>)}
  </main>
}

function Words({ lang, done, missed }: { lang: Lang; done: string[]; missed: string[] }) {
  const t = tr(lang)
  const words = lessons.flatMap((lesson, i) => done.includes(String(i)) ? lesson : [])
  return <main className="app learn">
    <h1>{t('Sözcüklerim', 'My words')}</h1>
    {!words.length ? <Empty icon={BookA} title={t('Henüz sözcük yok', 'No words yet')}
      text={t('Bitirdiğin her ders buraya dört sözcük ekler.', 'Each lesson you finish adds four words here.')}
      action={t('İlk derse başla', 'Start the first lesson')} go={() => open(0)} />
      : <ul className="words">{words.map((hit) => <li className="card" key={hit.id}>
        <Stone line={hit.line} index={hit.index} ratio={3} zoom={.5} />
        <div><b lang="otk-Latn">{hit.form}</b><bdi className="glyph" dir="rtl" lang="otk">{hit.word.r.glyph}</bdi></div>
        <p>{hit.word.r.gloss[lang]}{missed.includes(hit.id) && <em>{t('Tekrar et', 'Review')}</em>}</p>
        <Details hit={hit} lang={lang} />
      </li>)}</ul>}
  </main>
}

function Session({ title, plan, answer, finish, next, lang }: {
  lang: Lang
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
  const [wrong, addWrong] = useState<Step[]>([])
  const [picked, pick] = useState<Occurrence>()
  const [checked, check] = useState(false)
  const step = steps[index]
  const word = step?.word
  const right = picked === word
  useEffect(() => { if (word) recordOpening(word.line, word.index) }, [word])
  function press() {
    if (step.ask && !checked) {
      answer(word, right)
      tap(right ? 12 : [30, 60, 30])
      if (!right) addWrong([...wrong, step])
      return check(true)
    }
    // A missed word comes back once more at the end.
    if (step.ask && !right) setSteps([...steps, step])
    if (index + 1 === steps.length && (!step.ask || right)) finish?.()
    move(index + 1)
    pick(undefined)
    check(false)
  }
  if (!step) {
    const asked = first.filter((s) => s.ask).length
    return <main className="app learn finish">
      <i><Check aria-hidden /></i>
      <h1>{t('Bitti, eline sağlık', 'Done, well read')}</h1>
      <p>{t(`${asked} sorunun ${asked - new Set(wrong).size} tanesini ilk denemede bildin`,
        `You got ${asked - new Set(wrong).size} of ${asked} right the first time`)}</p>
      <ul className="card">{[...new Set(first.map((s) => s.word))].map((w) =>
        <li key={w.id}><b lang="otk-Latn">{w.form}</b>{w.word.r.gloss[lang]}</li>)}</ul>
      {next && <button className="main-button" onClick={next}>{t('Sonraki ders', 'Next lesson')}<ArrowRight aria-hidden /></button>}
      <button className={next ? 'second-button' : 'main-button'} onClick={() => open()}>{t('Derslere dön', 'Back to lessons')}</button>
    </main>
  }
  return <main className="app learn session">
    <header>
      <button className="icon" onClick={() => open()} aria-label={t('Dersten çık', 'Leave the lesson')}><X /></button>
      <div className="bar" role="progressbar" aria-label={t('Ders ilerlemesi', 'Lesson progress')}
        aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index}>
        <i style={{ width: (100 * index) / steps.length + '%' }} /></div>
    </header>
    <section className="rise" key={index}>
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
        {step.ask && <p role="status" data-right={checked ? right : undefined}>{checked && (right ? t('Doğru! ', 'Correct! ') : t('Doğrusu: ', 'Answer: '))}
          {checked && <><span lang="otk-Latn">{word.form}</span>, {word.word.r.gloss[lang]}</>}</p>}
        <button className="main-button" disabled={step.ask && !picked} onClick={press}>
          {step.ask && !checked ? t('Kontrol et', 'Check') : t('Devam et', 'Continue')}</button>
      </div>
    </section>
  </main>
}

function Learn({ lang, path }: AppProps) {
  const t = tr(lang)
  const [done, finish] = useList('ogren.done')
  const [missed, miss] = useList('ogren.missed')
  const at = path ? Number(path) : -1
  if (path === again) return <Session lang={lang} title={t('Tekrar', 'Review')} plan={review(missed)}
    answer={(word, right) => miss(word.id, !right)} />
  if (path === 'sozcukler') return <Words lang={lang} done={done} missed={missed} />
  if (!lessons[at]) return <Home lang={lang} done={done} missed={missed} />
  return <Session key={path} lang={lang} title={t(`${at + 1}. ders`, `Lesson ${at + 1}`)} plan={plan(lessons[at])}
    answer={(word, right) => { if (!right) miss(word.id, true) }} finish={() => finish(path, true)}
    next={lessons[at + 1] && (() => open(at + 1))} />
}
mount(Learn, {
  id: 'ogren', name: 'Yazı Öğren',
  about: { tr: 'Kül Tigin Yazıtı’ndan 120 sözcük, 30 kısa ders. Okuma ve çeviri Talat Tekin’in yayımına dayanır.',
    en: '120 words from the Kül Tigin inscription in 30 short lessons. The reading follows Talat Tekin’s edition.' },
  tabs: [{ path: '', icon: GraduationCap, label: { tr: 'Dersler', en: 'Lessons' } },
    { path: 'sozcukler', icon: BookA, label: { tr: 'Sözcüklerim', en: 'My words' } }],
  images: [...new Set(readingLines.map((line) => line.o.pages[0].image + '.webp'))],
})
