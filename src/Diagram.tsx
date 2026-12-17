import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, MapPin, ScrollText } from 'lucide-react'
import { type Lang, tr } from './data'
import {
  type Edge,
  type View,
  type Word,
  links,
  lookup,
  label,
  ordering,
  word,
  trace,
  canDisplay,
  type Scope,
} from './roots'

export function relationName(e: Edge, lang: Lang) {
  return [
    word(e.from).latin,
    e.type === 'comparison' ? ' · ' : ' → ',
    word(e.to).latin,
    ' · ',
    label[e.type][lang],
  ].join('')
}

export function Glyph({ w }: { w: Word }) {
  const code = w.lang === 'he' || w.lang === 'arc' ? w.lang : w.lang === 'ota' ? 'ota' : 'ar'
  return (
    <bdi dir="rtl" lang={code} className="native">
      {w.glyph}
    </bdi>
  )
}

type Props = {
  lang: Lang
  view: View
  target: string
  select: (id: string) => void
  suffix: boolean
  scope: Scope
  list: boolean
}
type Segment = { link: Edge; d: string; x: number; y: number }
export default function Diagram({ lang, view, target, select, suffix, scope, list }: Props) {
  const board = useRef<HTMLDivElement>(null)
  const t = tr(lang)
  const [paths, setPaths] = useState<Segment[]>([])
  const rows = ordering[view]
  const network = links.filter((e) => e.view === view && canDisplay(e.id, scope))
  const chain = trace(target)
  const edge = lookup(target)
  const live = canDisplay(target, scope)
  const highlighted = (e: Edge) =>
    live &&
    (edge
      ? edge.id === e.id
      : chain.length === 1
        ? e.from === target
        : chain.includes(e.from) && chain.includes(e.to))
  const key = network.map((e) => e.id).join(':')
  useLayoutEffect(() => {
    const root = board.current
    if (!root || list) return
    const nodes = new Map(
      Array.from(root.querySelectorAll<HTMLButtonElement>('[data-word]'), (n) => [n.dataset.word, n]),
    )
    function measure() {
      const left = root!.getBoundingClientRect().left,
        top = root!.getBoundingClientRect().top
      const curves: Segment[] = []
      for (const link of network) {
        const a = nodes.get(link.from)?.getBoundingClientRect(),
          b = nodes.get(link.to)?.getBoundingClientRect()
        if (!a || !b) continue
        const x1 = a.right - left,
          x2 = b.left - left,
          y1 = a.top + a.height / 2 - top,
          y2 = b.top + b.height / 2 - top
        // The last stretch stays horizontal, leaving a large tap target beside each form.
        const dx = x2 - x1
        const inset = Math.abs(y1 - y2) < 1 ? dx / 2 : Math.min(dx * 0.48, Math.max(17, dx * 0.24))
        const end = x2 - inset,
          m = (x1 + end) / 2
        const d =
          'M ' +
          x1 +
          ' ' +
          y1 +
          ' C ' +
          m +
          ' ' +
          y1 +
          ' ' +
          m +
          ' ' +
          y2 +
          ' ' +
          end +
          ' ' +
          y2 +
          ' L ' +
          x2 +
          ' ' +
          y2
        curves.push({ link, d, x: end, y: y2 })
      }
      setPaths(curves)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    nodes.forEach((el) => observer.observe(el))
    measure()
    return () => observer.disconnect()
  }, [view, key, list, lang, suffix])

  if (list)
    return (
      <div className="relation-list">
        {network.map((e) => (
          <div className="relation-row" key={e.id}>
            <button aria-pressed={target === e.from} onClick={() => select(e.from)}>
              <bdi>{word(e.from).latin}</bdi>
            </button>
            <button
              className={'type-' + e.type}
              aria-label={relationName(e, lang)}
              aria-pressed={target === e.id}
              onClick={() => select(e.id)}
            >
              {label[e.type][lang]}
              {e.type !== 'comparison' && <ArrowRight size={15} />}
            </button>
            <button aria-pressed={target === e.to} onClick={() => select(e.to)}>
              <bdi>{(suffix && word(e.to).suffix) || word(e.to).latin}</bdi>
            </button>
          </div>
        ))}
      </div>
    )
  const focus = live ? (edge ? [edge.from, edge.to] : chain) : []
  const showRoot = view !== 'records'
  return (
    <div ref={board} className={'root-board board-' + view}>
      <svg className="branches" aria-hidden="true">
        {paths
          .filter((p) => network.some((e) => e.id === p.link.id))
          .map(({ link, d }) => (
            <g key={link.id} className={'type-' + link.type + (highlighted(link) ? ' lit' : '')}>
              <path d={d} className="branch-stroke" />
              <path d={d} className="branch-hit" onClick={() => select(link.id)} />
            </g>
          ))}
      </svg>
      {rows.map((row, i) =>
        row.map((id, j) => {
          if (showRoot && j === 0 && i > 0) return null
          if (!canDisplay(id, scope))
            return j === 0 ? (
              <div key="hidden" className="cut-message">
                {t(
                  'İstanbul satırı yayım filtresiyle gizlendi.',
                  'Publication filter hides the İstanbul row.',
                )}
              </div>
            ) : null
          const w = word(id),
            isRoot = showRoot && j === 0,
            lit = focus.includes(id)
          const sub = w.suffix && suffix ? w.suffix : w.latin
          const labelText = w.lang === 'city' ? label.city[lang] : w.gloss[lang]
          return (
            <button
              key={id}
              data-word={id}
              aria-pressed={target === id}
              aria-label={sub + ' · ' + label[w.lang][lang]}
              className={
                'word-tile lang-' +
                w.lang +
                (isRoot ? ' center-word' : '') +
                (lit ? ' lit' : '') +
                (edge && edge.to === id ? ' end' : '')
              }
              style={{ gridColumn: j + 1, gridRow: isRoot ? '1 / -1' : i + 1 }}
              onClick={() => select(id)}
            >
              {isRoot ? (
                <>
                  <b>K–T–B</b>
                  {w.glyph ? <Glyph w={w} /> : <small>{t('Ortak harfler', 'Shared letters')}</small>}
                </>
              ) : (
                <>
                  {view === 'compare' && <small>{label[w.lang][lang]}</small>}
                  {w.glyph ? (
                    <Glyph w={w} />
                  ) : w.lang === 'verse' ? (
                    <ScrollText />
                  ) : w.lang === 'city' ? (
                    <MapPin />
                  ) : w.lang === 'book' ? (
                    <BookOpen />
                  ) : null}
                  <bdi className="latin">
                    {suffix && w.suffix ? (
                      <>
                        {w.latin.slice(0, -1)}
                        <em>{w.suffix.slice(w.latin.length - 1)}</em>
                      </>
                    ) : (
                      w.latin
                    )}
                  </bdi>
                  {!w.glyph && (
                    <small>{w.lang === 'tr' ? (suffix ? w.latin : labelText) : labelText}</small>
                  )}
                </>
              )}
            </button>
          )
        }),
      )}
      {paths
        .filter((p) => network.some((e) => e.id === p.link.id))
        .map(({ link, x, y }) => (
          <button
            className={'edge-button type-' + link.type + (highlighted(link) ? ' lit' : '')}
            aria-label={relationName(link, lang)}
            aria-pressed={target === link.id}
            key={link.id}
            style={{ left: x, top: y }}
            onClick={() => select(link.id)}
            title={relationName(link, lang)}
          >
            {link.type === 'comparison' ? <span className="compare-mark" /> : <ArrowRight size={14} />}
          </button>
        ))}
    </div>
  )
}
