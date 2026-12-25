import { useEffect, useLayoutEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { tr } from '../data'
import { recordOpening } from '../exposure'
import { transcription } from '../inscription'
import { readingLines as lines } from '../linePractice'
import { LangButton, mount, Stone, useSaved, type AppProps } from './shared'
import './read.css'

function Read({ lang, toggle }: AppProps) {
  const t = tr(lang)
  const [at, go] = useSaved('oku.line', lines.length)
  const [chosen, choose] = useState<number>()
  const line = lines[at]
  const word = chosen === undefined ? undefined : line.words[chosen]
  useEffect(() => {
    // The whole line is on screen, so the atlas exercises should know it has been seen.
    line.words.forEach((_, i) => recordOpening(line, i))
  }, [line])
  // Braces matter: Chrome returns a promise from scrollTo and React would call it as a cleanup.
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [line])
  function turn(to: number) {
    choose(undefined)
    go(to)
  }
  return <main className="app read" data-sheet={!!word}>
    <header>
      <h1>{line.o.title[lang]}</h1>
      <span>{at + 1} / {lines.length}</span>
      <LangButton lang={lang} toggle={toggle} />
    </header>
    <div className="plate">
      <Stone line={line} index={chosen ?? 0} ratio={3.1} zoom={.5} pick={choose}
        label={t('Yazıtın görüntüsü', 'Image of the inscription')} />
    </div>
    <p className="text" lang="otk-Latn">
      {transcription(line).map(({ word, text, mark, supply }, i) => <span key={word.id}>
        <button aria-pressed={i === chosen} onClick={() => choose(i === chosen ? undefined : i)}>{text}</button>
        {mark}{supply && ' ' + supply.form}{' '}
      </span>)}
    </p>
    <p className="translation">{line.translation[lang]}</p>
    <nav>
      {at > 0 && <button className="back" onClick={() => turn(at - 1)} aria-label={t('Önceki bölüm', 'Previous part')}>
        <ChevronLeft /></button>}
      <button className="main-button" onClick={() => turn(at + 1 < lines.length ? at + 1 : 0)}>
        {at + 1 < lines.length ? t('Devam et', 'Continue') : t('Başa dön', 'Back to the start')}
      </button>
    </nav>
    {word && <section className="sheet rise" key={word.id} aria-live="polite">
      <div>
        <h2 lang="otk-Latn">{word.editorial ?? word.r.latin}</h2>
        <bdi className="glyph" dir="rtl" lang="otk">{word.r.glyph}</bdi>
      </div>
      <p>{word.r.gloss[lang]}</p>
      <button className="main-button" onClick={() => choose(undefined)}>{t('Okumaya devam et', 'Keep reading')}</button>
    </section>}
  </main>
}
mount(Read)
