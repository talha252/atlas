import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Crosshair, Focus, Fullscreen, Maximize2, Minimize2, Minus, Plus, ScanLine } from 'lucide-react'
import { tr, type Lang } from './data'
import { centerOn, hitArea, magnify, maxScale, origin, viewport, type Point, type Rect, type Size } from './plateGeometry'
import { media } from './media'

export type Sheet = Size & { src: string; preview?: string }
export type Mark = { box: Rect; label?: string; color?: string }
type Props = {
  lang: Lang; sheet: Sheet; marks: Mark[]; active: number; title: string
  overview?: { box: Rect; label: string }; target?: Rect; minimum?: number; maximum?: number; onPick: (index: number) => void
}
function distance(a: Point, b: Point) { return Math.hypot(a.x - b.x, a.y - b.y) }
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

export default function PlateViewer({ lang, sheet, marks, active, title, onPick, overview, target, minimum, maximum }: Props) {
  const t = tr(lang)
  const holder = useRef<HTMLDivElement>(null)
  const stage = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ width: 640, height: 540 })
  const [lens, setLens] = useState(origin)
  const [frames, mark] = useState(true)
  const [large, expand] = useState(false)
  const [loaded, setLoaded] = useState('')
  const [error, setError] = useState('')
  const [wanted, request] = useState('')
  const fingers = useRef(new Map<number, Point>())
  const tap = useRef<Point | null>(null)
  const v = viewport(size, sheet, lens)
  const centre = { x: size.width / 2, y: size.height / 2 }
  const focusBox = target ?? marks[active]?.box
  const selection = [sheet.src, target?.join(','), minimum, maximum].join('/')
  const previous = useRef('')
  useLayoutEffect(() => {
    const el = holder.current!
    const resize = () => {
      if (el.clientWidth && el.clientHeight) setSize({ width: el.clientWidth, height: el.clientHeight })
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (selection === previous.current) return
    previous.current = selection
    const el = holder.current!
    if (target && !large && el.getBoundingClientRect().top < -30) {
      el.closest('.plate-shell')?.scrollIntoView({ block: 'start' })
    }
    setLens(target ? centerOn({ width: el.clientWidth || size.width, height: el.clientHeight || size.height }, sheet, target, minimum, maximum) : origin)
    fingers.current.clear()
    tap.current = null
  }, [selection])
  useEffect(() => {
    if (!large) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') expand(false) }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    stage.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', onKey)
    }
  }, [large])
  useEffect(() => {
    if (v.z > 1.08 && sheet.preview) request(sheet.src)
  }, [sheet.src, v.z])
  useEffect(() => {
    const el = stage.current!
    function wheel(e: WheelEvent) {
      if (document.activeElement !== el && !e.ctrlKey && !large) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const anchor = { x: e.clientX - r.left, y: e.clientY - r.top }
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
      const scale = Math.exp(-Math.max(-180, Math.min(180, dy)) * .003)
      setLens((l) => magnify(size, sheet, l, anchor, anchor, scale))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [size, sheet.src, large])

  function local(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const zoom = (factor: number) => setLens((l) => magnify(size, sheet, l, centre, centre, factor))
  function move(e: PointerEvent<SVGSVGElement>) {
    const pts = fingers.current
    const a = pts.get(e.pointerId)
    if (!a) return
    const b = local(e)
    const second = [...pts].find(([id]) => id !== e.pointerId)?.[1]
    if (tap.current && !second && distance(b, tap.current) < 5) return
    tap.current = null
    pts.set(e.pointerId, b)
    const from = second ? middle(a, second) : a
    const to = second ? middle(b, second) : b
    const factor = second ? Math.max(1, distance(b, second)) / Math.max(1, distance(a, second)) : 1
    setLens((l) => magnify(size, sheet, l, from, to, factor))
  }
  function pick(e: PointerEvent<SVGSVGElement>) {
    if (!fingers.current.delete(e.pointerId) || !tap.current) return
    const p = local(e)
    tap.current = null
    const x = v.left + p.x / v.ratio
    const y = v.top + p.y / v.ratio
    if (x < 0 || x > sheet.width || y < 0 || y > sheet.height) return
    const idx = frames ? hitArea(marks.map((m) => m.box), x, y) : -1
    if (idx >= 0 && (idx !== active || !target)) onPick(idx)
    else setLens(magnify(size, sheet, lens, p, centre, v.z < 2 ? 3 : 1.5))
  }
  const [mx, my, mw, mh] = v.mini
  const band = overview && v.z < 2.5 ? overview : null
  const useDetail = !sheet.preview || wanted === sheet.src
  const imageProps = { width: sheet.width, height: sheet.height, preserveAspectRatio: 'none' }
  return (
    <div className={'plate-shell' + (large ? ' expanded' : '')} role="group" aria-label={title}>
      <div className="plate-tools">
        <button title={t('Tümünü göster', 'Fit whole image')} aria-label={t('Tümünü göster', 'Fit whole image')} onClick={() => setLens(origin)}><Fullscreen /></button>
        <button title={t('Seçime odaklan', 'Focus selection')} aria-label={t('Seçime odaklan', 'Focus selection')}
          disabled={!focusBox} onClick={() => focusBox && setLens(centerOn(size, sheet, focusBox, minimum, maximum))}><Crosshair /></button>
        <button title={t('Çerçeveler', 'Frames')} aria-label={t('Çerçeveler', 'Frames')}
          aria-pressed={frames} onClick={() => mark(!frames)}><ScanLine /></button>
        <span className="plate-divider" />
        <button aria-label={t('Uzaklaştır', 'Zoom out')} disabled={v.z <= 1} onClick={() => zoom(1 / 1.6)}><Minus /></button>
        <output>{Number(v.z.toFixed(1))}×</output>
        <button aria-label={t('Yakınlaştır', 'Zoom in')} disabled={v.z >= maxScale} onClick={() => zoom(1.6)}><Plus /></button>
        <button title={t('Tam ekran', 'Full screen')} aria-label={large ? t('Tam ekrandan çık', 'Exit full screen') : t('Tam ekran', 'Full screen')}
          aria-pressed={large} onClick={() => expand(!large)}>{large ? <Minimize2 /> : <Maximize2 />}</button>
      </div>
      <div ref={holder} className="plate-space">
        <svg ref={stage} className="plate-work" tabIndex={0} role="img" aria-label={title} viewBox={v.box}
          onKeyDown={(e) => {
            const jumps: Record<string, Point> = { ArrowUp: { x: 0, y: 60 }, ArrowDown: { x: 0, y: -60 },
              ArrowLeft: { x: 60, y: 0 }, ArrowRight: { x: -60, y: 0 } }
            if (jumps[e.key]) setLens(magnify(size, sheet, lens, { x: 0, y: 0 }, jumps[e.key], 1))
            else if (e.key === '+' || e.key === '=') zoom(1.6)
            else if (e.key === '-') zoom(1 / 1.6)
            else if (e.key === '0' || e.key === 'Home') setLens(origin)
            else return
            e.preventDefault()
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || fingers.current.size === 2) return
            e.currentTarget.focus({ preventScroll: true })
            e.currentTarget.setPointerCapture(e.pointerId)
            const p = local(e)
            tap.current = fingers.current.size ? null : p
            fingers.current.set(e.pointerId, p)
          }} onPointerUp={pick} onPointerMove={move}
          onLostPointerCapture={(e) => { fingers.current.delete(e.pointerId); tap.current = null }}
          onPointerCancel={(e) => { fingers.current.delete(e.pointerId); tap.current = null }}>
          {sheet.preview && (!useDetail || loaded !== sheet.src) && <image {...imageProps} href={media(sheet.preview)}
            onError={() => request(sheet.src)} />}
          {useDetail && <image key={sheet.src} {...imageProps} href={media(sheet.src)}
            onLoad={() => setLoaded(sheet.src)} onError={() => setError(sheet.src)} />}
          {frames && band && <g transform={'translate(' + band.box[0] + ' ' + band.box[1] + ')'}>
            <rect width={band.box[2]} height={band.box[3]} fill="#ffb36b" fillOpacity=".18" stroke="#ffb36b"
              strokeWidth="1.6" vectorEffect="non-scaling-stroke"/>
            <g transform={'scale(' + (1 / v.ratio) + ')'}>
              <rect y="-21" width="64" height="21" rx="3" fill="#ffb36b"/>
              <text x="32" y="-6" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0b111a">{band.label}</text>
            </g>
          </g>}
          {frames && !band && marks.map(({ box: [x,y,width,height], color = '#ffc184', label }, i) => {
            const selected = i === active
            const u = 1 / v.ratio
            return <g key={i} opacity={selected || active < 0 ? 1 : .65}>
              <rect {...{ x,y,width,height }} fill={color} fillOpacity={selected ? .14 : .018} stroke={color}
                strokeOpacity={selected || label ? 1 : .55} strokeWidth={selected ? 2.4 : label ? 1.5 : .9}
                strokeDasharray={selected || label ? undefined : '4 3'} vectorEffect="non-scaling-stroke" />
              {label && width > 45*u && height > 22*u && <g transform={'translate('+(x+4*u)+' '+(y+4*u)+') scale('+u+')'}>
                <rect width="26" height="21" rx="4" fill={color} />
                <text x="13" y="15" textAnchor="middle" fill="#0b111a" fontSize="13" fontWeight="700">{label}</text>
              </g>}
            </g>
          })}
        </svg>
        {v.z > 1.12 && <svg className="plate-overview" aria-hidden="true" viewBox={['0 0', sheet.width, sheet.height].join(' ')}
          style={{ aspectRatio: sheet.width + ' / ' + sheet.height }}>
          <image {...imageProps} href={media(sheet.preview ?? sheet.src)} />
          <rect x={mx} y={my} width={mw} height={mh} fill="#efac6833" stroke="#ffb86b" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>}
        {error === sheet.src && <span role="alert">{t('Ayrıntı yüklenemedi', 'Detail unavailable')}</span>}
      </div>
      <div className="plate-caption">
        <Focus size={16}/><span>{title}</span>
        <span>{useDetail && loaded !== sheet.src && !error ? t('Yükleniyor…', 'Loading…') : t('Sürükle · Yakınlaştır', 'Drag · Zoom')}</span>
      </div>
    </div>
  )
}
