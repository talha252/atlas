import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Scan, ScanLine, EyeOff } from 'lucide-react'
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
}: {
  strip: Strip
  index: number
  sign: number
  marks: boolean
  choose: Select
  lang: Lang
  label: string
}) {
  const t = tr(lang),
    rail = useRef<HTMLDivElement>(null)
  const [failed, fail] = useState(false)
  const { page, x, y, width, height, boxes } = strip
  const active = boxes[index]
  // Scale the entire plate uniformly. Even the widest word must fit on a phone.
  useLayoutEffect(() => {
    const el = rail.current
    if (!el) return
    const inner = el.firstElementChild as HTMLElement
    const widest = Math.max(...boxes.map((b) => b.width))
    function centre() {
      if (!el || !el.clientWidth) return
      const available = el.clientWidth
      const scale = Math.max(
        available / width,
        Math.min((available - 26) / widest, (150 + available * 0.085) / height),
      )
      inner.style.width = width * scale + 'px'
      el.scrollLeft = (active.x - x + active.width / 2) * scale - available / 2
    }
    centre()
    const observer = new ResizeObserver(centre)
    observer.observe(el)
    return () => observer.disconnect()
  }, [strip, active, sign, boxes, width, x, height, failed])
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
    <div ref={rail} className="strip-rail" dir="ltr" role="group" aria-label={label}>
      <div className="strip-image" style={{ aspectRatio: width + '/' + height }} data-marks={marks}>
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
  const text = word.editorial ?? word.r.latin
  return (
    <article className="inscription">
      <header className="folio-head">
        <div>
          <span className="folio-meta">{line.o.unit[lang]}</span>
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
      <Panorama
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
        <button onClick={() => choose(index + 1)} disabled={index === line.words.length - 1}>
          {t('Sonraki', 'Next')}
        </button>
        <span>
          {t('Sağdan sola', 'Right to left')} · {index + 1} / {line.words.length}
        </span>
        <button onClick={() => choose(index - 1)} disabled={index === 0}>
          {t('Önceki', 'Previous')}
        </button>
      </div>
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
      <section className="strip-detail">
        <div className="strip-meaning" aria-live="polite">
          <h2>{text}</h2>
          <p>{word.r.gloss[lang]}</p>
        </div>
        <div className="strip-study">
          <div dir="rtl" className="strip-signs" role="group" aria-label={t('İşaretler', 'Signs')}>
            {signs.map((s) => (
              <button
                key={s.index}
                aria-pressed={s.index === sign}
                aria-label={[s.index + 1, s.reading, s.code].join(' · ')}
                onClick={() => choose(index, s.index === sign ? -1 : s.index)}
              >
                {missing ? <span>{s.code}</span> : <bdi lang="otk">{s.glyph}</bdi>}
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
              </div>
              <CopySign key={href} glyph={selected.glyph} lang={lang} />
            </div>
          )}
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
          {selected && !selected.bounds && (
            <p className="strip-note">
              {t(
                'Bu levhada yalnızca sözcüğün yeri işaretli.',
                'Only the word is located on this plate.',
              )}
            </p>
          )}
        </div>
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
            'Çerçeveler yaklaşık konumu gösterir. Parantez içindeki ünlüler ayrıca yazılmaz.',
            'Frames are approximate. Vowels in parentheses have no separate written sign.',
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
