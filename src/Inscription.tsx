import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Scan,
  ScanLine,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  LocateFixed,
} from 'lucide-react'
import { type Lang, tr } from './data'
import { media } from './media'
import { readingUrl } from './facsimiles'
import { lines, lineUrl, type Line } from './linePractice'
import { remember } from './readingPlace'
import { CopySign, useScriptFont } from './SignReader'
import {
  parallels,
  plateStrip,
  resumeStrip,
  stripUrl,
  stripViewport,
  transcription,
  type StripPlace,
} from './inscription'
import './inscription.css'

type Strip = ReturnType<typeof plateStrip>
type Select = (index: number, sign?: number, layer?: number) => void

function Panorama({
  strip,
  index,
  sign,
  marks,
  choose,
  lang,
  label,
  close,
}: {
  strip: Strip
  index: number
  sign: number
  marks: boolean
  choose: Select
  lang: Lang
  label: string
  close: boolean
}) {
  const t = tr(lang),
    rail = useRef<HTMLDivElement>(null)
  const [failed, fail] = useState(false)
  const { page, x, y, width, height, boxes } = strip
  const [away, setAway] = useState<'' | 'left' | 'right'>('')
  const [reset, centre] = useState(0)
  useLayoutEffect(() => {
    const el = rail.current
    if (!el) return
    const inner = el.firstElementChild as HTMLElement
    let anchor = 0
    const moved = () => {
      const at = anchor - el.scrollLeft
      setAway(at < 0 ? 'left' : at > el.clientWidth ? 'right' : '')
    }
    const fit = () => {
      if (!el.clientWidth) return
      const v = stripViewport(strip, index, sign, el.clientWidth, close)
      anchor = v.anchor
      inner.style.width = v.width + 'px'
      el.style.height = v.height + 'px'
      el.scrollTop = v.top
      el.scrollLeft = v.left
      moved()
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    el.addEventListener('scroll', moved, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', moved)
    }
  }, [strip, index, sign, close, reset, failed])
  if (failed)
    return (
      <p role="alert">
        {t(
          'Levha yüklenemedi. Aşağıdaki metinden sözcük seçebilirsin.',
          'The plate could not load. Select words in the text below.',
        )}
      </p>
    )
  return (
    <div className="strip-stage">
      <div ref={rail} className="strip-rail" dir="ltr" role="group" aria-label={label}>
        <div
          className="strip-image"
          style={{ aspectRatio: width + '/' + height }}
          data-marks={marks}
        >
          <svg viewBox={[x, y, width, height].join(' ')} aria-hidden="true">
            <image
              href={media('/' + page.image + '.webp')}
              width={page.width}
              height={page.height}
              onError={() => fail(true)}
            />
          </svg>
          {boxes.map((b, i) => (
            <button
              className="strip-target"
              key={b.word.id}
              aria-label={i + 1 + ' · ' + (b.word.editorial ?? b.word.r.latin)}
              aria-pressed={i === index}
              style={b.style}
              data-worn={b.worn}
              onClick={(e) => {
                const position = (e.target as HTMLElement).dataset.position
                choose(i, position === undefined ? -1 : Number(position))
              }}
            >
              {i === index &&
                marks &&
                b.signs.map(
                  (s) =>
                    s.bounds && (
                      <span
                        key={s.index}
                        data-position={s.index}
                        style={s.bounds}
                        className={s.index === sign ? 'strip-selected' : ''}
                      />
                    ),
                )}
            </button>
          ))}
        </div>
      </div>
      {away && (
        <button
          className={'strip-return ' + away}
          onClick={() => centre((n) => n + 1)}
          aria-label={t('Seçime dön', 'Return to selection')}
        >
          <LocateFixed size={19} />
          {boxes[index].word.editorial ?? boxes[index].word.r.latin}
        </button>
      )}
    </div>
  )
}

function shortName(line: Line, lang: Lang) {
  return line.reference.split(' · ')[lang === 'tr' ? 0 : 1].replace(/^KT /, '')
}

export default function Inscription({
  place,
  lang,
  onSelect,
}: {
  place: StripPlace
  lang: Lang
  onSelect: (path: string) => void
}) {
  const t = tr(lang)
  const [marks, setMarks] = useState(true)
  const [close, zoom] = useState(false)
  const controls = useRef<HTMLDivElement>(null)
  const { line, index, layer, sign, href } = place
  const strip = useMemo(() => plateStrip(line, layer), [line, layer])
  const box = strip.boxes[index],
    { word, signs } = box
  const selected = signs[sign]
  const plate = line.plates[layer]
  const missing = useScriptFont(signs[0].glyph)
  const peers = parallels(word)
  const label = line.title[lang] + ' · ' + plate.label
  const choose: Select = (next, position = -1, surface = layer) => {
    const target = line.words[next]
    if (!target) return
    onSelect(stripUrl(line, target.r, surface, position))
  }
  useLayoutEffect(() => {
    remember('strip.' + line.id, href)
    remember('strip.last', href)
    try {
      localStorage.setItem('ya.lastView', href)
    } catch {}
    document.title = line.title[lang] + ' · Yazı Atlası'
  }, [href, line, lang])
  useLayoutEffect(() => {
    // A selection made lower in the transcript may put the plate above the viewport.
    const el = controls.current
    if (!el || !window.matchMedia('(max-width: 850px)').matches) return
    const nav = document.querySelector('.mobile-nav')?.getBoundingClientRect()
    const bottom = nav?.height ? Math.min(nav.top, window.innerHeight) : window.innerHeight
    const rect = el.getBoundingClientRect()
    if (rect.top < 0) window.scrollBy(0, rect.top - 6)
    else if (selected && rect.bottom > bottom)
      window.scrollBy(0, Math.max(0, Math.min(rect.top - 6, rect.bottom - bottom + 8)))
  }, [href, selected, close, lang])
  const text = word.editorial ?? word.r.latin
  return (
    <article className="inscription">
      <header className="folio-head">
        <div>
          <span className="folio-meta">
            {line.o.unit[lang]} · {t('Sağdan sola', 'Right to left')}
          </span>
          <h1>{line.title[lang]}</h1>
        </div>
        <div className="strip-tabs" role="navigation" aria-label={t('Metin seç', 'Choose passage')}>
          {lines.map((l) => (
            <a
              key={l.id}
              href={l === line ? href : resumeStrip(l)}
              aria-label={l.o.unit[lang]}
              aria-current={l === line ? 'page' : undefined}
            >
              {shortName(l, lang)}
            </a>
          ))}
        </div>
      </header>
      <div className="strip-tools">
        <div className="strip-plates" role="group" aria-label={t('Levha', 'Plate')}>
          {line.plates.length > 1 ? (
            line.plates.map((p, i) => (
              <button
                key={p.label}
                aria-pressed={layer === i}
                onClick={() => choose(index, sign, i)}
              >
                {p.label}
              </button>
            ))
          ) : (
            <b>{plate.label}</b>
          )}
          <span>{plate.caption[lang]}</span>
        </div>
        <div className="strip-utilities">
          <button
            className="strip-zoom"
            onClick={() => zoom(!close)}
            aria-pressed={close}
            title={close ? t('Sözcüğe sığdır', 'Fit word') : t('Yakınlaştır', 'Zoom in')}
            aria-label={close ? t('Sözcüğe sığdır', 'Fit word') : t('Yakınlaştır', 'Zoom in')}
          >
            {close ? <ZoomOut size={21} /> : <ZoomIn size={21} />}
          </button>
          <button
            className="strip-marks"
            aria-pressed={marks}
            onClick={() => setMarks(!marks)}
            title={t('Çerçeveler', 'Frames')}
            aria-label={t('Çerçeveler', 'Frames')}
          >
            {marks ? <ScanLine size={20} /> : <EyeOff size={20} />}
          </button>
        </div>
      </div>
      <div className="strip-workbench" ref={controls}>
        <Panorama
          close={close}
          key={strip.page.image}
          strip={strip}
          index={index}
          sign={sign}
          marks={marks}
          choose={choose}
          lang={lang}
          label={label}
        />
        <div className="strip-nav">
          <button
            className="strip-next"
            onClick={() => choose(index + 1)}
            disabled={index === line.words.length - 1}
            aria-label={t('Sonraki sözcük', 'Next word')}
            title={t('Sonraki sözcük', 'Next word')}
          >
            <ChevronLeft size={24} />
            <span>{t('Sonraki', 'Next')}</span>
          </button>
          <div className="strip-meaning" aria-live="polite">
            <h2>{text}</h2>
            <span>
              {index + 1} / {line.words.length}
            </span>
            <p>{word.r.gloss[lang]}</p>
          </div>
          <button
            className="strip-prev"
            onClick={() => choose(index - 1)}
            disabled={index === 0}
            aria-label={t('Önceki sözcük', 'Previous word')}
            title={t('Önceki sözcük', 'Previous word')}
          >
            <span>{t('Önceki', 'Previous')}</span>
            <ChevronRight size={24} />
          </button>
        </div>
        <div
          dir="rtl"
          className="strip-signs"
          role="group"
          aria-label={t('İşaretler · sağdan sola', 'Signs · right to left')}
        >
          {signs.map((s) => (
            <button
              key={s.index}
              aria-pressed={s.index === sign}
              aria-label={[s.index + 1, s.reading, s.code].join(' · ')}
              onClick={() => choose(index, s.index === sign ? -1 : s.index)}
              onKeyDown={(ev) => {
                if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return
                const delta = ev.key === 'ArrowLeft' ? 1 : ev.key === 'ArrowRight' ? -1 : 0
                const next = s.index + delta
                if (!delta || !signs[next]) return
                ev.preventDefault()
                const target = ev.currentTarget.parentElement?.children[next]
                if (target instanceof HTMLButtonElement) target.focus({ preventScroll: true })
                choose(index, next)
              }}
            >
              {missing ? (
                <span className="strip-fallback">{s.code}</span>
              ) : (
                <bdi lang="otk">{s.glyph}</bdi>
              )}
              <bdi dir="ltr">{s.reading}</bdi>
            </button>
          ))}
        </div>
        {selected && (
          <div className="strip-inspect" aria-live="polite">
            <div>
              <strong>{selected.reading}</strong>
              <span>
                {t('İşaret değeri', 'Sign value')} <b>{selected.value}</b> · {selected.code}
              </span>
              <small>{selected.name}</small>
              {!selected.bounds && (
                <small className="strip-note">
                  {t(
                    'Bu levhada yalnızca sözcüğün yeri biliniyor.',
                    'Only the word is located on this plate.',
                  )}
                </small>
              )}
            </div>
            <CopySign key={href} glyph={selected.glyph} lang={lang} />
          </div>
        )}
      </div>
      <section className="strip-reading">
        <div
          className="strip-text"
          lang="otk-Latn"
          role="group"
          aria-label={t('Çevriyazı', 'Transcription')}
        >
          {transcription(line).map(({ word: w, text, mark }, i) => (
            <button key={w.id} aria-pressed={i === index} onClick={() => choose(i)}>
              {text}
              {mark}
            </button>
          ))}
        </div>
        <p className="strip-translation">{line.translation[lang]}</p>
        {word.editorial ? (
          <p className="strip-note">{word.r.explain[lang]}</p>
        ) : word.caution ? (
          <p className="strip-note">{word.caution[lang]}</p>
        ) : box.worn ? (
          <p className="strip-note">
            {t(
              'Aşınmış bölüm. Çerçeve yaklaşık konumu gösterir.',
              'Worn area. The frame marks an approximate location.',
            )}
          </p>
        ) : null}
      </section>
      {peers.length > 0 && (
        <div className="strip-peers">
          <span>{t('Aynı sözcük', 'Same word')}</span>
          {peers.map((peer) => (
            <a key={peer.line.id + peer.word.id} href={stripUrl(peer.line, peer.word.r, 0, sign)}>
              {shortName(peer.line, lang)} ·{' '}
              {t(peer.index + 1 + '. sözcük', 'Word ' + (peer.index + 1))}
            </a>
          ))}
        </div>
      )}
      <div className="strip-links">
        <a href={readingUrl(line.o, word.r, layer, sign)}>
          <Scan size={18} />
          {t('Tam görünüm', 'Full viewer')}
        </a>
        <a href={lineUrl(line)}>
          <BookOpen size={18} />
          {t('Alıştırma', 'Practice')}
        </a>
      </div>
      <details className="folio-source" key={word.id}>
        <summary>{t('Okuma notu ve kaynaklar', 'Reading note and sources')}</summary>
        {!word.editorial && <p>{word.r.explain[lang]}</p>}
        {line.guidance && <p>{line.guidance[lang]}</p>}
        <p>{line.o.warning[lang]}</p>
        <small>
          {t(
            'Yazıt sağdan sola okunur. Çerçeveler yaklaşık konumu gösterir. Parantez içindeki ünlüler ayrıca yazılmaz.',
            'Read the inscription from right to left. Frames are approximate. Vowels in parentheses have no separate written sign.',
          )}
        </small>
        <div>
          {[line.o.links[0], line.source, line.other].map((link) => (
            <a key={link.url} target="_blank" rel="noreferrer" href={link.url}>
              {link.label}
            </a>
          ))}
        </div>
      </details>
    </article>
  )
}
