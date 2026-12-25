import { useEffect, useRef, useState } from 'react'
import { Bookmark, Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { tr, type Lang } from '../data'
import { recordOpening } from '../exposure'
import { transcription } from '../inscription'
import { headwords, lookup, occurrences, type Occurrence } from '../lexicon'
import { readingLines as lines, type Line } from '../linePractice'
import { Details, LangButton, mount, open, read, Stone, useList, usePath, useSaved, write, type AppProps } from './shared'
import './read.css'

const name = (line: Line, lang: Lang) => line.title[lang].split(' · ').at(-1)
const address = (hit: Occurrence) => lines.indexOf(hit.line) + '/' + hit.index
type List = ReturnType<typeof useList>

function Home({ lang, toggle, at, done, saved }: AppProps & { at: number; done: string[]; saved: string[] }) {
  const t = tr(lang)
  const words = occurrences.filter((hit) => saved.includes(hit.id))
  return <main className="app read home">
    <header><b>Yazı Oku</b><LangButton lang={lang} toggle={toggle} /></header>
    <h1>{lines[0].o.title[lang]}</h1>
    <p>{lines[0].o.period[lang]} · {lines[0].o.place[lang]}</p>
    <Stone line={lines[at]} index={0} ratio={2.2} zoom={.4} label={t('Yazıtın görüntüsü', 'Image of the inscription')} />
    <button className="main-button" onClick={() => open(at)}>
      {at || done.length ? t('Devam et', 'Continue') : t('Okumaya başla', 'Start reading')}</button>
    {words.length > 0 && <>
      <h2>{t('Kaydettiğin sözcükler', 'Your saved words')}</h2>
      <div className="saved">{words.map((hit) => <button key={hit.id} onClick={() => open(address(hit))}>
        <b lang="otk-Latn">{hit.form}</b> {hit.word.r.gloss[lang]}</button>)}</div>
    </>}
    <h2>{t('Bölümler', 'Parts')}</h2>
    <ol>{lines.map((line, i) => <li key={line.id}>
      <button aria-current={i === at} onClick={() => open(i)}>
        <i>{done.includes(line.id) ? <Check aria-label={t('Okundu', 'Read')} /> : i + 1}</i>
        <span>{name(line, lang)}<small>{line.words.length} {t('sözcük', 'words')}</small></span>
        <ChevronRight aria-hidden />
      </button></li>)}</ol>
  </main>
}

function Part({ lang, toggle, at, start, finish, saved: [saved, save] }:
  AppProps & { at: number; start?: number; finish: () => void; saved: List }) {
  const t = tr(lang)
  const [chosen, choose] = useState(start)
  const text = useRef<HTMLParagraphElement>(null)
  const line = lines[at]
  const hit = chosen === undefined ? undefined : lookup(line.words[chosen])
  const last = at + 1 === lines.length
  useEffect(() => {
    // The whole line is on screen, so the atlas exercises should know it has been seen.
    line.words.forEach((_, i) => recordOpening(line, i))
  }, [line])
  useEffect(() => {
    if (chosen !== undefined) text.current!.querySelectorAll('button')[chosen].scrollIntoView({ block: 'nearest' })
  }, [chosen])
  const others = hit ? headwords.get(hit.entry.lemma)!.filter((h) => h !== hit) : []
  return <main className="app read" data-sheet={!!hit}>
    <header>
      <button className="icon" onClick={() => open()} aria-label={t('Bölümler', 'Parts')}><ChevronLeft /></button>
      <h1>{name(line, lang)}</h1>
      <span>{at + 1} / {lines.length}</span>
      <LangButton lang={lang} toggle={toggle} />
    </header>
    <div className="plate">
      <Stone line={line} index={chosen ?? 0} ratio={3.1} zoom={.5} pick={choose}
        label={t('Yazıtın görüntüsü', 'Image of the inscription')} />
    </div>
    <p className="text" lang="otk-Latn" ref={text}>
      {transcription(line).map(({ word, text, mark, supply }, i) => <span key={word.id}>
        <button aria-pressed={i === chosen} onClick={() => choose(i === chosen ? undefined : i)}>{text}</button>
        {mark}{supply && ' ' + supply.form}{' '}
      </span>)}
    </p>
    <details className="details translation" open={read('oku.plain') !== '1'}
      onToggle={(e) => write('oku.plain', e.currentTarget.open ? '' : '1')}>
      <summary>{t('Bugünkü Türkçesi', 'In English')}</summary>
      <p>{line.translation[lang]}</p>
    </details>
    <details className="details about">
      <summary>{t('Bu bölüm hakkında', 'About this part')}</summary>
      <p>{line.o.overview[lang]}</p>
    </details>
    <button className="main-button" onClick={() => { finish(); open(last ? '' : at + 1) }}>
      {last ? t('Bitir', 'Finish') : t('Sonraki: ', 'Next: ') + name(lines[at + 1], lang)}
    </button>
    {hit && <section className="sheet rise" aria-label={t('Sözcük', 'Word')}>
      <div className="word" aria-live="polite">
        <h2 lang="otk-Latn">{hit.form}</h2>
        <bdi className="glyph" dir="rtl" lang="otk">{hit.word.r.glyph}</bdi>
        <p>{hit.word.r.gloss[lang]}</p>
      </div>
      <Details key={hit.id} hit={hit} lang={lang}>
        {others.length > 0 && <>
          <b>{t('Geçtiği başka yerler', 'Also found in')}</b>
          <div className="saved">{others.map((h) => <button key={h.id}
            onClick={() => h.line === line ? choose(h.index) : open(address(h))}>
            <b lang="otk-Latn">{h.form}</b> {name(h.line, lang)}</button>)}</div>
        </>}
      </Details>
      <div className="tools">
        <button className="icon" disabled={!hit.index} onClick={() => choose(hit.index - 1)}
          aria-label={t('Önceki sözcük', 'Previous word')}><ChevronLeft /></button>
        <button className="icon" disabled={hit.index + 1 === line.words.length} onClick={() => choose(hit.index + 1)}
          aria-label={t('Sonraki sözcük', 'Next word')}><ChevronRight /></button>
        <button className="icon" aria-pressed={saved.includes(hit.id)} onClick={() => save(hit.id, !saved.includes(hit.id))}
          aria-label={t('Sözcüğü kaydet', 'Save this word')}><Bookmark /></button>
        <button className="icon" onClick={() => choose(undefined)} aria-label={t('Kapat', 'Close')}><X /></button>
      </div>
    </section>}
  </main>
}

function Read(props: AppProps) {
  const path = usePath()
  const [at, go] = useSaved('oku.line', lines.length)
  const [done, finish] = useList('oku.done')
  const saved = useList('oku.saved')
  const [part, word] = path.split('/').map(Number)
  const line = path ? lines[part] : undefined
  useEffect(() => { if (line) go(part) }, [line])
  return line
    ? <Part key={path} {...props} at={part} start={line.words[word] && word} saved={saved} finish={() => finish(line.id, true)} />
    : <Home {...props} at={at} done={done} saved={saved[0]} />
}
mount(Read)
