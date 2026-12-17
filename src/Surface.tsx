import { useLayoutEffect, useState, useRef, type PointerEvent as Pointer, type ReactNode } from 'react'
import {
  Eye,
  EyeOff,
  Contrast,
  Maximize,
  Minimize,
  Minus,
  Plus,
  Scan,
  ScanSearch,
  RotateCcw,
  Layers2,
} from 'lucide-react'
import {
  bounds,
  dimensions,
  excerptWord,
  collectionId,
  fitArea,
  firstView,
  readingUrl,
  signBounds,
  type Camera,
  type Artifact,
  type Region,
} from './facsimiles'
import { media } from './media'
import { packView, preference, remember, unpackView } from './readingPlace'
import { tr, type Lang } from './data'
type Props = {
  o: Artifact
  r: Region
  lang: Lang
  choose: (r: Region) => void
  testing: boolean
  answer: string
  hint: boolean
  sign: number
  layer: number
  changeLayer: (layer: number) => void
  masked: boolean
  clearSign: () => void
}
type Point = { x: number; y: number }
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const dist = (a: Point, b: Point) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
const initial = { x: 0, y: 0, z: 1 }
export default function Surface({
  o,
  r,
  lang,
  choose,
  testing,
  answer,
  hint,
  sign,
  layer,
  changeLayer,
  masked,
  clearSign,
}: Props) {
  const t = tr(lang),
    area = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const [high, setHigh] = useState(false),
    [marks, setMarks] = useState(true)
  const [full, setFull] = useState(false),
    [camera, setCamera] = useState<Camera>(initial),
    [failed, setFailed] = useState(false)
  const [detail, setDetail] = useState(false)
  const page = o.pages[layer],
    base = dimensions(size, page)
  const viewKey = 'view.' + o.id + '.' + page.image
  const address = readingUrl(o, r, layer, sign)
  const changed = useRef(false)
  const pending = useRef<(() => void) | null>(null)
  const forgetView = () => {
    pending.current = null
    changed.current = false
    if (!testing) remember(viewKey, '')
  }
  const pointers = useRef(new Map<number, Point>()),
    held = useRef(false),
    travel = useRef(0)
  const starting = () => firstView(size, base, o, layer, r, testing)
  const closeUp = () => fitArea(size, base, [r.boxes[layer]], 16, sign >= 0 ? 0.78 : 0.57)
  const fitted = () => {
    forgetView()
    clearSign()
    setCamera(initial)
    setDetail(false)
    if (!testing) remember(viewKey, packView(readingUrl(o, r, layer), base, initial))
  }
  const focused = signBounds(page.image, r, sign)
  const put = (p: Camera) => setCamera(bounds(size, base, p))
  useLayoutEffect(() => {
    const box = area.current!
    const sync = () => setSize({ width: box.clientWidth || 1, height: box.clientHeight || 1 })
    const obs = new ResizeObserver(sync)
    obs.observe(box)
    sync()
    return () => obs.disconnect()
  }, [])
  useLayoutEffect(() => {
    setCamera((detail && !testing) || (testing && (answer || hint)) ? closeUp() : starting())
    pointers.current.clear()
    setFailed(false)
  }, [size.width, size.height, layer, o.id, testing])
  useLayoutEffect(() => {
    if (testing) {
      setCamera(starting())
      setMarks(true)
      setDetail(false)
      return
    }
    const [x, y, w, h] = r.boxes[layer]
    const cx = size.width / 2 + camera.x + (x + w / 2 - 0.5) * base.width * camera.z
    const cy = size.height / 2 + camera.y + (y + h / 2 - 0.5) * base.height * camera.z
    if (detail) setCamera(closeUp())
    else if (
      cx < 10 + (w * base.width * camera.z) / 2 ||
      cx > size.width - 10 - (w * base.width * camera.z) / 2 ||
      cy < 10 + (h * base.height * camera.z) / 2 ||
      cy > size.height - 10 - (h * base.height * camera.z) / 2
    )
      put({
        x: (0.5 - x - w / 2) * base.width * camera.z,
        y: (0.5 - y - h / 2) * base.height * camera.z,
        z: camera.z,
      })
  }, [r.id, testing])
  useLayoutEffect(() => {
    if (sign >= 0 && !testing) {
      setMarks(true)
      setDetail(true)
      setCamera(closeUp())
    }
  }, [sign, r.id, testing])
  useLayoutEffect(() => {
    if (testing && (answer || hint)) setCamera(closeUp())
  }, [answer, hint])
  useLayoutEffect(() => {
    if (testing || size.width <= 1 || size.height <= 1) return
    const saved = unpackView(preference(viewKey), address, size, base)
    if (saved) setCamera(saved)
    const flush = () => {
      pending.current?.()
      pending.current = null
    }
    window.addEventListener('pagehide', flush)
    return () => {
      flush()
      window.removeEventListener('pagehide', flush)
    }
  }, [address, testing, viewKey, size.width, size.height])
  // Persist only deliberate pan and zoom gestures. Auto-framing and quiz
  // hints must never replace a reading view. Coalesce rapid pointer events.
  useLayoutEffect(() => {
    if (!changed.current) return
    changed.current = false
    if (testing || size.width <= 1 || size.height <= 1) return
    const raw = packView(address, base, camera)
    const save = () => remember(viewKey, raw)
    pending.current = save
    const timer = window.setTimeout(() => {
      if (pending.current === save) {
        save()
        pending.current = null
      }
    }, 130)
    return () => window.clearTimeout(timer)
  }, [camera])
  useLayoutEffect(() => {
    if (!full) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = overflow
    }
  }, [full])
  function zoom(mult: number, ax = 0, ay = 0, dx = 0, dy = 0) {
    changed.current = !testing
    setCamera((p) => {
      const z = Math.max(1, Math.min(18, p.z * mult))
      return bounds(size, base, {
        z,
        x: ax + ((p.x - ax) * z) / p.z + dx,
        y: ay + ((p.y - ay) * z) / p.z + dy,
      })
    })
  }
  useLayoutEffect(() => {
    const el = area.current!
    function wheel(e: WheelEvent) {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      zoom(
        Math.exp(-e.deltaY * 0.008),
        e.clientX - rect.left - size.width / 2,
        e.clientY - rect.top - size.height / 2,
      )
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [size, layer, testing])
  function down(e: Pointer<HTMLDivElement>) {
    if (e.button !== 0) return
    if (!pointers.current.size) {
      held.current = false
      travel.current = 0
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size > 1) held.current = true
  }
  function move(e: Pointer<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const p = { x: e.clientX, y: e.clientY },
      dx = p.x - prev.x,
      dy = p.y - prev.y
    const other = Array.from(pointers.current).find(([k]) => k !== e.pointerId)?.[1]
    travel.current += Math.abs(dx) + Math.abs(dy)
    if (travel.current > 5 && !held.current) {
      held.current = true
      if (e.currentTarget.hasPointerCapture(e.pointerId) === false && e.buttons)
        e.currentTarget.setPointerCapture(e.pointerId)
    }
    pointers.current.set(e.pointerId, p)
    if (!held.current) return
    if (other) {
      const rect = e.currentTarget.getBoundingClientRect(),
        m = mid(prev, other)
      zoom(
        dist(p, other) / dist(prev, other),
        m.x - rect.left - size.width / 2,
        m.y - rect.top - size.height / 2,
        dx / 2,
        dy / 2,
      )
    } else zoom(1, 0, 0, dx, dy)
  }
  function release(e: Pointer<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
  }
  const toolbar = (
    label: string,
    fn: () => void,
    icon: ReactNode,
    active?: boolean,
    disabled = false,
  ) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={fn}
      aria-pressed={active}
      disabled={disabled}
    >
      {icon}
    </button>
  )
  const width = base.width * camera.z,
    height = base.height * camera.z
  const show = testing || marks
  return (
    <section
      className={'surface' + (full ? ' expanded' : '')}
      aria-label={t('Belge görüntüleyici', 'Document viewer')}
    >
      <div className="surface-menu">
        <div className="surfTools">
          {toolbar(
            t('Uzaklaştır', 'Zoom out'),
            () => zoom(1 / 1.35),
            <Minus />,
            undefined,
            camera.z <= 1.001,
          )}
          <button className="pct" title={t('Sayfaya sığdır', 'Fit page')} onClick={fitted}>
            {Math.round(camera.z * 100)}%
          </button>
          {toolbar(t('Yakınlaştır', 'Zoom in'), () => zoom(1.35), <Plus />, undefined, camera.z >= 18)}
          {toolbar(t('Tüm görüntü', 'Fit whole image'), fitted, <Scan />)}
          {!testing &&
            toolbar(
              t('Seçimi büyüt', 'Magnify selection'),
              () => {
                forgetView()
                if (detail) clearSign()
                setCamera(detail ? starting() : closeUp())
                setDetail(!detail)
                setMarks(true)
              },
              <ScanSearch />,
              detail,
            )}
        </div>
        <div className="surfTools">
          {toolbar(
            t('Başlangıç görünümü', 'Reset view'),
            () => {
              forgetView()
              clearSign()
              setCamera(starting())
              setDetail(false)
              setMarks(true)
              setHigh(false)
            },
            <RotateCcw />,
          )}
          {!testing &&
            toolbar(
              t('İşaretleri göster', 'Show annotations'),
              () => setMarks(!marks),
              marks ? <Eye /> : <EyeOff />,
              marks,
            )}
          {toolbar(t('Kontrastı artır', 'Boost contrast'), () => setHigh(!high), <Contrast />, high)}
          {toolbar(
            full ? t('Küçült', 'Exit expanded view') : t('Tam ekran', 'Expand viewer'),
            () => setFull(!full),
            full ? <Minimize /> : <Maximize />,
          )}
        </div>
      </div>
      <div
        className="glass"
        ref={area}
        tabIndex={0}
        role="group"
        aria-label={t(
          'Görüntüyü sürükle veya ok tuşlarını kullan. Yakınlaştırmak için + ve −.',
          'Drag or use the arrow keys to pan. Use + and − to zoom.',
        )}
        onKeyDown={(e) => {
          const actions: Record<string, () => void> = {
            '+': () => zoom(1.4),
            '=': () => zoom(1.4),
            '-': () => zoom(0.71),
            '0': fitted,
            ArrowLeft: () => zoom(1, 0, 0, 52),
            ArrowRight: () => zoom(1, 0, 0, -52),
            ArrowUp: () => zoom(1, 0, 0, 0, 52),
            ArrowDown: () => zoom(1, 0, 0, 0, -52),
          }
          if (Object.hasOwn(actions, e.key)) {
            e.preventDefault()
            actions[e.key]()
          }
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) release(e)
        }}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          const a = e.currentTarget.getBoundingClientRect()
          zoom(
            camera.z > 9 ? 0.45 : 1.8,
            e.clientX - a.left - size.width / 2,
            e.clientY - a.top - size.height / 2,
          )
        }}
      >
        <div
          className="sheet"
          style={{
            width,
            height,
            left: (size.width - width) / 2 + camera.x,
            top: (size.height - height) / 2 + camera.y,
          }}
        >
          <img
            key={page.image}
            onError={() => setFailed(true)}
            style={{ filter: high ? 'contrast(1.5) grayscale(1)' : 'none' }}
            draggable={false}
            src={media('/' + page.image + '.webp')}
            alt={o.title[lang] + ' · ' + o.ref}
          />
          {show &&
            o.regions.map((item, i) => {
              const [x, y, w, h] = item.boxes[layer]
              const chosen = item.id === r.id && (!testing || !!answer || hint),
                wrong = testing && answer === item.id && !chosen
              const extra = excerptWord(item)
              const action =
                testing || masked ? t('Bölge ', 'Area ') + (i + 1) : (extra?.editorial ?? item.latin) + ' · ' + item.loc[lang]
              return (
                <button
                  type="button"
                  aria-label={action}
                  title={action}
                  key={item.id}
                  className={
                    'ms-box' +
                    (chosen ? ' selected' : '') +
                    (wrong ? ' wrong' : '') +
                    (testing ? ' finding' : '')
                  }
                  style={{
                    borderStyle: extra?.caution ? 'dashed' : undefined,
                    left: x * 100 + '%',
                    top: y * 100 + '%',
                    width: w * 100 + '%',
                    height: h * 100 + '%',
                  }}
                  onClick={(e) => {
                    if (e.detail && held.current) return
                    choose(item)
                    if (full && testing) setFull(false)
                  }}
                  aria-pressed={chosen}
                >
                  {testing && <span>{i + 1}</span>}
                  {chosen && focused && <i className="sign-location" style={focused} />}
                </button>
              )
            })}
        </div>
        {failed && (
          <p role="alert">
            {t(
              'Görsel açılamadı. Kaynaklar sekmesindeki bağlantıyı kullan.',
              'The image could not load. Use the link in Sources.',
            )}
          </p>
        )}
      </div>
      <div className="surface-footer">
        {o.pages.length > 1 ? (
          <div className="film-mode">
            <Layers2 size={16} />
            {(collectionId(o) === 'orkhon'
              ? ['XVIII', 'XVII']
              : [t('Fotoğraf', 'Photo'), t('Çizim', 'Drawing')]
            ).map((l, i) => (
              <button aria-pressed={layer === i} key={l} onClick={() => changeLayer(i)}>
                {l}
              </button>
            ))}
          </div>
        ) : page.image === 'irk-sm' ? (
          <a className="link" target="_blank" rel="noopener noreferrer" href={o.links.at(-1)!.url}>
            {t('Önizleme · Aslını aç ↗', 'Preview · Open original ↗')}
          </a>
        ) : (
          <span>{o.ref}</span>
        )}
        <span>{full && !testing && !masked ? (excerptWord(r)?.editorial ?? r.latin) : o.unit[lang]}</span>
      </div>
    </section>
  )
}
