import '@fontsource/noto-naskh-arabic/400.css'
import '@fontsource/noto-sans-cuneiform/400.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, LayoutGrid, X, ZoomIn } from 'lucide-react'
import gallery from '../../content/gallery.json'
import { tr } from '../data'
import { findObject } from '../facsimiles'
import { occurrences } from '../lexicon'
import { greekWords, leafById, rosettaRows } from '../leaves'
import { media } from '../media'
import { LangButton, mount, open, usePath, useSaved, type AppProps } from './shared'
import './explore.css'

type Mark = { box: number[]; gloss: Text; latin: string; glyph: string; explain: Text }
type Text = { tr: string; en: string }
const items = gallery.map(({ id, image, story }) => {
  const o = findObject(id)
  if (o) {
    const { width, height } = o.pages[0]
    return { id, image, story, title: o.title, date: o.period, place: o.place, credit: o.links[0],
      facts: [o.medium, o.language], width, height,
      marks: o.regions.map(({ id: r, boxes, gloss, latin, glyph, explain }): Mark => ({
        box: boxes[0].map((n, i) => n * (i % 2 ? height : width)), gloss, latin, glyph,
        // On the inscription, the dictionary note speaks about the word itself.
        explain: occurrences.find((hit) => hit.id === o.id + '/' + r)?.entry.grammar ?? explain })) }
  }
  const leaf = leafById(id)!
  return { id, image, story, title: leaf.title, date: leaf.date, place: leaf.location,
    credit: { label: leaf.attribution, url: leaf.catalog },
    facts: [leaf.language], width: leaf.width, height: leaf.height,
    // The Greek line that is studied word by word, with what the whole phrase says.
    marks: greekWords.slice(0, rosettaRows[1].start).map(({ box, tr, en, latin, glyph, grammar }): Mark => ({
      box, gloss: { tr, en }, latin, glyph, explain: grammar })) }
})
type Item = (typeof items)[number]

/** One object with its marked details. Nothing chosen shows the whole object. */
function Close({ item, lang, toggle }: AppProps & { item: Item }) {
  const t = tr(lang)
  const [at, look] = useState<number>()
  const { width, height, marks } = item
  const mark = at === undefined ? undefined : marks[at]
  const [x, y, w, h] = mark?.box ?? [0, 0, width, height]
  const zoom = mark ? Math.min(width / (w * 1.7), height / (h * 1.7), 9) : 1
  return <main className="close">
    <header>
      <button className="icon" onClick={() => open()} aria-label={t('Müzeye dön', 'Back to the museum')}><ChevronLeft /></button>
      <h1>{item.title[lang]}</h1>
      <LangButton lang={lang} toggle={toggle} />
    </header>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={item.title[lang]}>
      <g style={{ transform: `translate(${width / 2 - zoom * (x + w / 2)}px, ${height / 2 - zoom * (y + h / 2)}px) scale(${zoom})` }}>
        <image href={media('/' + item.image)} width={width} height={height} />
        {marks.map((m, i) => <rect key={i} x={m.box[0]} y={m.box[1]} width={m.box[2]} height={m.box[3]}
          className={i === at ? 'on' : ''} vectorEffect="non-scaling-stroke" onClick={() => look(i)} />)}
      </g>
    </svg>
    {mark ? <section className="panel" aria-live="polite">
      <h2>{mark.gloss[lang]}</h2>
      <p className="reading"><bdi className="glyph">{mark.glyph}</bdi> <span>{mark.latin}</span></p>
      <p>{mark.explain[lang]}</p>
      <div className="tools">
        <button className="icon" disabled={!at} onClick={() => look(at! - 1)} aria-label={t('Önceki ayrıntı', 'Previous detail')}><ChevronLeft /></button>
        <span>{at! + 1} / {marks.length}</span>
        <button className="icon" disabled={at! + 1 === marks.length} onClick={() => look(at! + 1)} aria-label={t('Sonraki ayrıntı', 'Next detail')}><ChevronRight /></button>
        <button className="icon" onClick={() => look(undefined)} aria-label={t('Bütününü göster', 'Show the whole object')}><X /></button>
      </div>
    </section> : <section className="panel">
      <p>{item.facts.map((fact) => fact[lang]).join(' · ')}</p>
      <h2>{t('Neye bakmak istersin?', 'What would you like to look at?')}</h2>
      <div className="marks">{marks.map((m, i) => <button key={i} onClick={() => look(i)}>{m.gloss[lang]}</button>)}</div>
    </section>}
  </main>
}

function Overview({ lang, toggle, show }: AppProps & { show: (i: number) => void }) {
  const t = tr(lang)
  return <main className="overview"><div>
    <header>
      <button className="icon" onClick={() => open()} aria-label={t('Müzeye dön', 'Back to the museum')}><ChevronLeft /></button>
      <h1>{t('Bütün eserler', 'All objects')}</h1>
      <LangButton lang={lang} toggle={toggle} />
    </header>
    <ol>{items.map((item, i) => <li key={item.id}><button onClick={() => show(i)}>
      <img src={media('/' + item.image)} alt="" />
      <span><small>{item.date[lang]}</small>{item.title[lang]}<small>{item.place[lang]}</small></span>
    </button></li>)}</ol>
  </div></main>
}

function Rail({ lang, toggle, at, go }: AppProps & { at: number; go: (i: number) => void }) {
  const t = tr(lang)
  const [bare, setBare] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const show = (i: number, behavior: ScrollBehavior = 'auto') =>
    rail.current?.scrollTo({ left: i * rail.current.clientWidth, behavior })
  useLayoutEffect(() => { show(at) }, [])
  useEffect(() => {
    const keep = () => show(at)
    const key = (e: KeyboardEvent) => {
      const to = at + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)
      if (to !== at && items[to]) { e.preventDefault(); show(to) }
    }
    window.addEventListener('resize', keep)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('resize', keep)
      window.removeEventListener('keydown', key)
    }
  }, [at])
  return <main className="explore" data-bare={bare}>
    <div className="rail" ref={rail} onScroll={(e) => {
      const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)
      if (i !== at && items[i]) go(i)
    }}>
      {items.map((item, i) => <article key={item.id} aria-hidden={i !== at}>
        <button className="picture" tabIndex={i === at ? 0 : -1} onClick={() => setBare(!bare)}
          aria-label={bare ? t('Hikâyeyi göster', 'Show the story') : t('Görüntünün tamamını göster', 'Show the whole picture')}>
          <img src={media('/' + item.image)} alt={item.title[lang]} loading={Math.abs(i - at) < 2 ? 'eager' : 'lazy'} />
        </button>
        <div className="story">
          <small>{item.place[lang]} · {item.date[lang]}</small>
          <h1>{item.title[lang]}</h1>
          <p>{item.story[lang]}</p>
          <button className="main-button" tabIndex={i === at ? 0 : -1} onClick={() => open(item.id)}>
            <ZoomIn aria-hidden />{t('Yakından bak', 'Look closer')}</button>
          <a href={item.credit.url} target="_blank" rel="noreferrer" tabIndex={i === at ? 0 : -1}>{item.credit.label}</a>
        </div>
      </article>)}
    </div>
    <button className="icon all" onClick={() => open('hepsi')} aria-label={t('Bütün eserler', 'All objects')}><LayoutGrid /></button>
    <LangButton lang={lang} toggle={toggle} />
    <nav aria-label={t('Zaman çizgisi', 'Timeline')}>
      {items.map((item, i) => <button key={item.id} aria-current={i === at} onClick={() => show(i, 'smooth')}
        aria-label={item.title[lang] + ' · ' + item.date[lang]}><i /></button>)}
    </nav>
  </main>
}

function Explore(props: AppProps) {
  const path = usePath()
  const [at, go] = useSaved('muze.item', items.length)
  const item = items.find((i) => i.id === path)
  if (item) return <Close key={path} {...props} item={item} />
  if (path === 'hepsi') return <Overview {...props} show={(i) => { go(i); open() }} />
  return <Rail {...props} at={at} go={go} />
}
mount(Explore)
