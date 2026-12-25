import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Hand, X } from 'lucide-react'
import { tr, type Lang } from '../data'
import { recordOpening } from '../exposure'
import { transcription } from '../inscription'
import { headwords, lookup, occurrences, type Occurrence } from '../lexicon'
import { readingLines as lines, type Line } from '../linePractice'
import { Details, Empty, mount, open, read, Stone, tap, useList, useSaved, write, type AppProps } from './shared'
import './read.css'

const finished = 'bitti'
const name = (line: Line, lang: Lang) => line.title[lang].split(' · ').at(-1)
const address = (hit: Occurrence) => lines.indexOf(hit.line) + '/' + hit.index
type List = ReturnType<typeof useList>

function Home({ lang, at, done }: { lang: Lang; at: number; done: string[] }) {
  const t = tr(lang)
  const count = lines.filter((line) => done.includes(line.id)).length
  const { title, period, place } = lines[0].o
  return <main className="app read home">
    <header className="hero">
      <Stone line={lines[0]} index={5} ratio={1.35} zoom={.13} />
      <div>
        <h1>{title[lang]}</h1>
        <p>{period[lang]} · {place[lang]}</p>
      </div>
    </header>
    <section className="card now">
      <small>{!done.length && !at ? t('Buradan başla', 'Start here') : count === lines.length ? t('Hepsini okudun', 'You have read it all') : t('Kaldığın yer', 'Where you left off')}</small>
      <h2>{name(lines[at], lang)}</h2>
      <p>{lines[at].translation[lang]}</p>
      <button className="main-button" onClick={() => open(at)}>
        {at || done.length ? t('Devam et', 'Continue') : t('Okumaya başla', 'Start reading')}<ArrowRight aria-hidden /></button>
    </section>
    <section className="card">
      <div className="heading"><h2>{t('Bölümler', 'Parts')}</h2><span>{count} / {lines.length}</span></div>
      <div className="bar"><i style={{ width: (100 * count) / lines.length + '%' }} /></div>
      <ol>{lines.map((line, i) => <li key={line.id}>
        <button className="row" aria-current={i === at} onClick={() => open(i)}>
          <i data-done={done.includes(line.id)}>{done.includes(line.id) ? <Check aria-label={t('Okundu', 'Read')} /> : i + 1}</i>
          <span>{name(line, lang)}<small>{line.words.length} {t('sözcük', 'words')}</small></span>
          <ChevronRight aria-hidden />
        </button></li>)}</ol>
    </section>
  </main>
}

function Saved({ lang, saved }: { lang: Lang; saved: string[] }) {
  const t = tr(lang)
  const words = occurrences.filter((hit) => saved.includes(hit.id))
  return <main className="app read">
    <h1>{t('Sözcüklerim', 'My words')}</h1>
    {!words.length ? <Empty icon={Bookmark} title={t('Henüz sözcük yok', 'No words yet')}
      text={t('Okurken bir sözcüğe dokun, sonra yer imine bas. Burada birikir.', 'Tap a word while reading, then the bookmark. It is kept here.')}
      action={t('Okumaya git', 'Go to the text')} go={() => open()} />
      : <ul className="card">{words.map((hit) => <li key={hit.id}><button className="row word-row" onClick={() => open(address(hit))}>
        <span><b lang="otk-Latn">{hit.form}</b><small>{hit.word.r.gloss[lang]} · {name(hit.line, lang)}</small></span>
        <bdi className="glyph" dir="rtl" lang="otk">{hit.word.r.glyph}</bdi></button></li>)}</ul>}
  </main>
}

function Finished({ lang, saved }: { lang: Lang; saved: number }) {
  const t = tr(lang)
  return <main className="app read finish">
    <i><Check aria-hidden /></i>
    <h1>{t('Yazıtı sonuna kadar okudun', 'You read it to the end')}</h1>
    <p>{t('Doğu yüzünün ilk sekiz satırı bitti.', 'That was the first eight lines of the east face.')}</p>
    <div className="stats">
      <div className="card"><b>{occurrences.length}</b><span>{t('sözcük okudun', 'words read')}</span></div>
      <div className="card"><b>{saved}</b><span>{t('sözcük kaydettin', 'words saved')}</span></div>
    </div>
    <button className="main-button" onClick={() => open()}>{t('Bölümlere dön', 'Back to the parts')}</button>
  </main>
}

function Part({ lang, at, start, finish, saved: [saved, save] }:
  { lang: Lang; at: number; start?: number; finish: () => void; saved: List }) {
  const t = tr(lang)
  const [chosen, setChosen] = useState(start)
  const [hint, setHint] = useState(read('oku.hint') !== '1')
  const text = useRef<HTMLParagraphElement>(null)
  const line = lines[at]
  const hit = chosen === undefined ? undefined : lookup(line.words[chosen])
  const last = at + 1 === lines.length
  function choose(i?: number) {
    setChosen(i)
    if (i !== undefined && hint) { write('oku.hint', '1'); setHint(false) }
  }
  useEffect(() => {
    // The whole line is on screen, so the atlas exercises should know it has been seen.
    line.words.forEach((_, i) => recordOpening(line, i))
  }, [line])
  useEffect(() => {
    if (chosen !== undefined) text.current!.querySelectorAll('button')[chosen].scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [chosen])
  const others = hit ? headwords.get(hit.entry.lemma)!.filter((h) => h !== hit) : []
  return <main className="app read part" data-sheet={!!hit}>
    <header>
      <button className="icon" onClick={() => open()} aria-label={t('Bölümler', 'Parts')}><ChevronLeft /></button>
      <h1>{name(line, lang)}</h1>
      <span>{at + 1} / {lines.length}</span>
    </header>
    <div className="plate">
      <Stone line={line} index={chosen ?? 0} ratio={3.1} zoom={.5} pick={choose}
        label={t('Yazıtın görüntüsü', 'Image of the inscription')} />
    </div>
    {hint && <p className="hint"><Hand aria-hidden />{t('Anlamı için bir sözcüğe dokun', 'Tap a word for its meaning')}</p>}
    <p className="text" lang="otk-Latn" ref={text}>
      {transcription(line).map(({ word, text, mark, supply }, i) => <span key={word.id}>
        <button aria-pressed={i === chosen} data-saved={saved.includes(lookup(word).id)}
          onClick={() => choose(i === chosen ? undefined : i)}>{text}</button>
        {mark}{supply && ' ' + supply.form}{' '}
      </span>)}
    </p>
    <section className="card">
      <details className="details translation" open={read('oku.plain') !== '1'}
        onToggle={(e) => write('oku.plain', e.currentTarget.open ? '' : '1')}>
        <summary>{t('Bugünkü Türkçesi', 'In English')}</summary>
        <p>{line.translation[lang]}</p>
      </details>
      <details className="details about-part">
        <summary>{t('Bu bölüm hakkında', 'About this part')}</summary>
        <p>{line.o.overview[lang]}</p>
      </details>
    </section>
    <button className="main-button next" onClick={() => { finish(); open(last ? finished : at + 1) }}>
      <span>{last ? t('Bitir', 'Finish') : t('Sonraki: ', 'Next: ') + name(lines[at + 1], lang)}</span><ArrowRight aria-hidden />
    </button>
    {hit && <section className="sheet" aria-label={t('Sözcük', 'Word')}>
      <div className="word" aria-live="polite">
        <h2 lang="otk-Latn">{hit.form}</h2>
        <bdi className="glyph" dir="rtl" lang="otk">{hit.word.r.glyph}</bdi>
        <p>{hit.word.r.gloss[lang]}</p>
      </div>
      <Details key={hit.id} hit={hit} lang={lang}>
        {others.length > 0 && <>
          <b>{t('Geçtiği başka yerler', 'Also found in')}</b>
          <div className="chips">{others.map((h) => <button key={h.id}
            onClick={() => h.line === line ? choose(h.index) : open(address(h))}>
            <b lang="otk-Latn">{h.form}</b> {name(h.line, lang)}</button>)}</div>
        </>}
      </Details>
      <div className="tools">
        <button className="icon" disabled={!hit.index} onClick={() => choose(hit.index - 1)}
          aria-label={t('Önceki sözcük', 'Previous word')}><ChevronLeft /></button>
        <button className="icon" disabled={hit.index + 1 === line.words.length} onClick={() => choose(hit.index + 1)}
          aria-label={t('Sonraki sözcük', 'Next word')}><ChevronRight /></button>
        <button className="icon" aria-pressed={saved.includes(hit.id)} onClick={() => { tap(); save(hit.id, !saved.includes(hit.id)) }}
          aria-label={t('Sözcüğü kaydet', 'Save this word')}><Bookmark /></button>
        <button className="icon" onClick={() => choose()} aria-label={t('Kapat', 'Close')}><X /></button>
      </div>
    </section>}
  </main>
}

function Read({ lang, path }: AppProps) {
  const [at, go] = useSaved('oku.line', lines.length)
  const [done, finish] = useList('oku.done')
  const saved = useList('oku.saved')
  const [part, word] = path.split('/').map(Number)
  const line = path ? lines[part] : undefined
  useEffect(() => { if (line) go(part) }, [line])
  if (line) return <Part key={path} lang={lang} at={part} start={line.words[word] && word} saved={saved} finish={() => finish(line.id, true)} />
  if (path === finished) return <Finished lang={lang} saved={saved[0].length} />
  if (path === 'sozcukler') return <Saved lang={lang} saved={saved[0]} />
  return <Home lang={lang} at={at} done={done} />
}
mount(Read, {
  id: 'oku', name: 'Yazı Oku',
  about: { tr: 'Kül Tigin Yazıtı’nın doğu yüzünden ilk sekiz satır. Okuma ve çeviri Talat Tekin’in yayımına dayanır.',
    en: 'The first eight lines of the east face of the Kül Tigin inscription. The reading follows Talat Tekin’s edition.' },
  tabs: [{ path: '', icon: BookOpen, label: { tr: 'Oku', en: 'Read' } },
    { path: 'sozcukler', icon: Bookmark, label: { tr: 'Sözcüklerim', en: 'My words' } }],
  images: [...new Set(lines.map((line) => line.o.pages[0].image + '.webp'))],
})
