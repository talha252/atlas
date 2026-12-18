import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BookOpen, Columns2, MessageCircleQuestion, RotateCcw, X } from 'lucide-react'
import { tr, type Lang } from './data'
import { passageLayer, stripUrl, type StripPlace } from './inscription'
import { recordOpening } from './exposure'
import { useLearning } from './useLearning'
import { makeUid } from './learningEvents'
import { uncertain } from './learning'
import { orderedUses, type Analysis, type Order } from './morphology'
import './morphology.css'

type Props = { item: Analysis; lang: Lang }
type Selection = { id: string; part: number; alternate: boolean }
type Origin = Selection & { href: string; label: string }
type Panel = 'question' | 'compare' | null
const loc = (item: Analysis, lang: Lang) => (lang === 'tr' ? 'D' : 'E') + item.hit.row + ' · ' + item.hit.number

function Phrase({ item, parts, part }: { item: Analysis; parts?: Analysis['segments']; part?: number }) {
  return <span className="morph-phrase" lang="otk-Latn">
    {item.phrase.map(({ word, text, supply }, i) => <Fragment key={word.id}>
      {i > 0 && ' '}
      {word !== item.hit.word ? text : <strong>{parts ? parts.map(({ form }, index) =>
        index === part ? <mark key={index}>{form.replace('+', '')}</mark> : form.replace('+', '')
      ) : text}</strong>}
      {supply && <> <em>{supply}</em></>}
    </Fragment>)}
  </span>
}

function Question({ item, lang }: Props) {
  const [choice, choose] = useState<number>()
  const t = tr(lang)
  const { prompt, choices, answer, why } = item.question
  return <div className="morph-question" role="group" aria-label={prompt[lang]}>
    <small>{t('Puanlanmaz', 'Ungraded')}</small>
    <p>{prompt[lang]}</p>
    {choices.map((option, i) =>
      <button key={i} aria-pressed={choice === i} data-correct={choice !== undefined && i === answer}
        onClick={() => choose(i)}>{option[lang]}</button>)}
    <div role="status">{choice !== undefined && <>
      <b>{choice === answer ? t('Doğru.', 'Correct.') : t('Yanıt', 'Answer') + ' · ' + choices[answer][lang]}</b>
      <p>{why[lang]}</p>
    </>}</div>
  </div>
}

// Only visible comparison rows reveal another reading. Viewing a row is
// display evidence, never a recall, a visit to its frame or a new attempt.
function Compare({ item, lang, order, sort, visit }: Props & {
  order: Order; sort: (o: Order) => void; visit: (example: Analysis) => void
}) {
  const t = tr(lang)
  const list = useRef<HTMLDivElement>(null)
  const journal = useLearning()
  const viewed = useRef(new Set<string>())
  const rows = orderedUses(item, order, lang)
  const log = useRef(journal)
  useLayoutEffect(() => { log.current = journal }, [journal])
  useEffect(() => {
    if (!list.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(entries => {
      if (document.hidden) return
      const shown = []
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < .5) continue
        observer.unobserve(target)
        const hit = rows.find(a => a.hit.id === target.getAttribute('data-use'))?.hit
        if (!hit || hit === item.hit || viewed.current.has(hit.id)) continue
        viewed.current.add(hit.id)
        recordOpening(hit.line, hit.index)
        shown.push({ kind: 'display' as const, uid: makeUid(), at: Date.now(), id: hit.id, layer: 0, sign: -1, mask: 10 })
      }
      if (shown.length) log.current?.learn(...shown)
    }, { threshold: .5 })
    const targets = list.current.querySelectorAll('[data-use]')
    const observe = () => {
      if (document.hidden) observer.disconnect()
      else targets.forEach(node => observer.observe(node))
    }
    observe()
    document.addEventListener('visibilitychange', observe)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', observe) }
  }, [item])
  const filters = { line: t('Satıra göre', 'By line'), ending: t('Eke göre', 'By ending'), role: t('Göreve göre', 'By role') }
  return <div className="morph-compare" ref={list}>
    {rows.length > 2 && <div className="morph-switch" role="group" aria-label={t('Sıralama', 'Sort examples')}>
      {(Object.keys(filters) as Order[]).map(key => <button key={key} aria-pressed={order === key}
        onClick={() => sort(key)}>{filters[key]}</button>)}
    </div>}
    {rows.map(row => <button key={row.hit.id} data-use={row.hit.id} aria-current={row === item}
      onClick={() => visit(row)}>
      <span>{loc(row, lang)}</span>
      <span>{row.ending || t('Eksiz', 'Bare')}{row.alternative && ' / +lığ'} · {row.roleName[lang]}</span>
      <Phrase item={row}/>
    </button>)}
  </div>
}

export default function SuffixStudy({ item, lang, place, select }: Props & {
  place: StripPlace; select: (url: string) => void
}) {
  const t = tr(lang)
  const [selection, set] = useState<Selection>()
  const [origin, save] = useState<Origin>()
  const [panel, show] = useState<Panel>(null)
  const [order, sort] = useState<Order>('line')
  const root = useRef<HTMLDivElement>(null)
  const move = useRef(false)
  const { hit, alternative } = item
  const active = selection?.id === hit.id ? selection : undefined
  const parts = active?.alternate && alternative ? alternative : item.segments
  const segment = active && parts[active.part]
  const disputed = segment?.certainty === 'disputed'
  const source = segment?.source
  const where = loc(item, lang)

  useLayoutEffect(() => {
    if (!active) {
      save(undefined)
      set(undefined)
      show(null)
    } else if (move.current) {
      move.current = false
      root.current?.querySelector<HTMLButtonElement>('.morph-parts [aria-pressed=true]')?.focus({ preventScroll: true })
      if (matchMedia('(max-width: 960px)').matches)
        document.querySelector('.strip-stage')?.scrollIntoView({ block: 'start' })
      else {
        const column = root.current?.closest<HTMLElement>('.document-source')
        if (column) column.scrollTop = 0
      }
    }
  }, [active])
  useLayoutEffect(() => {
    if (!active || !root.current) return
    const el = panel ? root.current.querySelector('.morph-actions') : root.current
    const phone = matchMedia('(max-width: 960px)').matches
    const bottom = window.innerHeight - (phone ? 82 : 16)
    if (el && root.current.getBoundingClientRect().bottom > bottom) {
      if (phone) el.scrollIntoView({ block: 'start' })
      else root.current.scrollIntoView({ block: 'nearest' })
    }
  }, [panel, !!active])

  function visit(target: Analysis) {
    if (!active) return
    show(null)
    move.current = true
    if (target.hit.id === origin?.id) {
      set({ id: origin.id, part: origin.part, alternate: origin.alternate })
      save(undefined)
      select(origin.href)
      return
    }
    if (target !== item && !origin) save({ ...active, href: place.href, label: hit.row + ' · ' + hit.number })
    set(target === item ? { ...active } : { id: target.hit.id, part: target.segments.length - 1, alternate: false })
    if (target !== item) select(stripUrl(target.hit.line, target.hit.word.r, passageLayer(target.hit.line, place)))
  }

  return <div ref={root} className="morph" data-open={!!active}>
    <div className="morph-bar">
      <span>{t('Sözcük yapısı', 'Word structure')}</span>
      <div className="morph-parts" role="group" aria-label={t('Tabanı veya eki seç', 'Select a stem or suffix')}>
        {parts.map(({ form }, i) => <button key={form} lang="otk-Latn" aria-pressed={active?.part === i}
          onClick={() => { set({ id: hit.id, part: i, alternate: !!active?.alternate }); show(null) }}>
          {form}
        </button>)}
      </div>
      {active && <button className="morph-close" aria-label={t('Çözümlemeyi kapat', 'Close analysis')}
        onClick={() => set(undefined)}><X size={18}/></button>}
    </div>
    {active && segment && source && <>
      {origin && <button className="morph-return" onClick={() => {
        const target = orderedUses(item, 'line', lang).find(m => m.hit.id === origin.id)!
        visit(target)
      }}><RotateCcw size={16}/>{t('Başlangıca dön', 'Return to start')} · {t('D','E') + origin.label}</button>}
      {alternative && <div className="morph-switch" role="group" aria-label={t('Tartışmalı bölümleme', 'Disputed segmentation')}>
        {[item.segments, alternative].map((variant, i) => <button key={i} aria-pressed={active.alternate === !!i}
          onClick={() => { set({ id: hit.id, part: variant.length - 1, alternate: !!i }); show(null) }}>
          {i ? 'Yücel' : 'Tekin'} · {variant.slice(1).map(p => p.form).join('')}
        </button>)}
      </div>}
      <div className="morph-body" data-stem={active.part === 0} aria-live="polite" aria-atomic="true">
        <div className="morph-label"><b>{segment.form}</b> {segment.label[lang]}
          {disputed && <span>{t('Tartışmalı', 'Disputed')}</span>}</div>
        <p>{segment.function[lang]}</p>
        <div className="morph-context">
          <small>{where} · {item.roleName[lang]}</small>
          <Phrase item={item} parts={parts} part={active.part}/>
        </div>
        <p>{item.note[lang]}</p>
        <div className="morph-refs">
          <a href={source.url} target="_blank" rel="noreferrer"><BookOpen size={15}/>{source.name}</a>
          {item.source.url !== source.url && <a href={item.source.url} target="_blank" rel="noreferrer">
            {t('Bağlam', 'Context')} · {item.source.name}</a>}
        </div>
        {uncertain(hit, place.layer) && <small className="morph-worn">
          {t('Aşınmış levha · Ustalık puanına katılmaz.', 'Worn plate · Excluded from mastery.')}
        </small>}
      </div>
      <div className="morph-actions">
        <button aria-expanded={panel === 'compare'} onClick={() => show(panel === 'compare' ? null : 'compare')}>
          <Columns2 size={17}/>{t('Karşılaştır', 'Compare')}
        </button>
        <button aria-expanded={panel === 'question'} onClick={() => show(panel === 'question' ? null : 'question')}>
          <MessageCircleQuestion size={17}/>{t('Kendini dene', 'Try a question')}
        </button>
      </div>
      {panel === 'compare' && <Compare item={item} lang={lang} visit={visit} order={order} sort={sort}/>}
      {panel === 'question' && <Question item={item} lang={lang}/>}
    </>}
  </div>
}
