import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  ScanSearch,
  BookOpenText,
  ScanLine,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Scan,
} from 'lucide-react'
import { type Lang, tr } from './data'
import { media } from './media'
import { readingUrl } from './facsimiles'
import { defaultLine, lineUrl, type Line } from './linePractice'
import Dictionary, { EditorialSupply } from './Dictionary'
import { inOpening, recordOpening, useOpeningVisibility } from './exposure'
import ReadingAids, { useReadingAids } from './ReadingAids'
import type { Aids } from './readingAids'
import Connections from './Connections'
import FirstReading from './FirstReading'
import SentenceStudy from './SentenceStudy'
import { useVisit } from './useLearning'
import { lookup } from './lexicon'
import { markDocument, remember } from './readingPlace'
import { atSign, closeups } from './focusWords'
import { CopySign, useScriptFont } from './SignReader'
import {
  documentPosition,
  passageLayer,
  parallels,
  plateStrip,
  resumeTab,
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
  latin,
}: {
  strip: Strip
  index: number
  sign: number
  marks: boolean
  choose: Select
  lang: Lang
  label: string
  close: boolean
  latin: boolean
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
    let follow: ((offset: number) => number) | undefined
    const moved = () => {
      if (follow) el.scrollTop = follow(el.scrollLeft)
      const at = anchor - el.scrollLeft
      setAway(at < 0 ? 'left' : at > el.clientWidth ? 'right' : '')
    }
    const fit = () => {
      if (!el.clientWidth) return
      const v = stripViewport(strip, index, sign, el.clientWidth, close)
      anchor = v.anchor
      follow = v.topAt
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
              aria-label={latin ? lookup(b.word).number + ' · ' + (b.word.editorial ?? b.word.r.latin) : String(lookup(b.word).number)}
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
          {latin ? boxes[index].word.editorial ?? boxes[index].word.r.latin : lookup(boxes[index].word).number}
        </button>
      )}
    </div>
  )
}

function shortName(line: Line, lang: Lang) {
  return line.reference.split(' · ')[lang === 'tr' ? 0 : 1].replace(/^KT /, '')
}

function Transcript({
  place,
  parts,
  aids,
  lang,
  onSelect,
}: {
  place: StripPlace
  parts: Line[]
  aids: Aids
  lang: Lang
  onSelect: (path: string) => void
}) {
  const t = tr(lang)
  const [expanded, showAll] = useState(false)
  const { latin, script, translation } = aids
  const active = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLDivElement>(null)
  const transcript = useRef<HTMLElement>(null)
  useOpeningVisibility(transcript, [expanded, latin, script, translation].join('/'))
  const { line, index } = place
  useLayoutEffect(() => {
    const word = active.current
    if (!word || !window.matchMedia('(min-width: 961px)').matches) return
    // Keep enough neighbours visible to read a clause after a long jump.
    // Leave the page still when moving between words already in view.
    const { top, bottom } = word.getBoundingClientRect()
    if (top < 48 || bottom > window.innerHeight - 80)
      word.scrollIntoView({ block: 'center', inline: 'nearest' })
  }, [line, index, lang, latin, script, translation])
  function selectWord(path: string) {
    showAll(false)
    onSelect(path)
    if (window.matchMedia('(max-width: 960px)').matches)
      document.querySelector<HTMLElement>('.strip-tools')?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <section className="transcript" ref={transcript} data-expanded={expanded}>
      <div className="transcript-head" ref={heading}>
        <h2>{t('Doğu yüzü', 'East face')}</h2>
        <button
          className="all-parts"
          aria-expanded={expanded}
          onClick={() => {
            showAll(!expanded)
            if (!expanded) heading.current?.scrollIntoView({ block: 'start' })
          }}
        >
          <BookOpenText size={18} />
          {expanded ? t('Seçili satır', 'Current line') : t('Tüm satırlar', 'All lines')}
        </button>
      </div>
      {parts.map((part) => {
        const here = part === line
        return (
          <section
            key={part.id}
            className="strip-reading"
            data-current={here}
            data-same-line={part.reference === line.reference}
            aria-label={part.o.unit[lang]}
          >
            <h3>
              <span>{shortName(part, lang)}</span>
              {translation && part.title[lang].split(' · ').at(-1)}
            </h3>
            <div
              className="strip-text"
              lang={latin ? 'otk-Latn' : script ? 'otk' : lang}
              dir={!latin && script ? 'rtl' : 'ltr'}
              data-numbers={!latin && !script}
              role="group"
              aria-label={latin ? t('Çevriyazı', 'Transcription') : script ? t('Özgün yazı', 'Original script') : t('Sözcük numaraları', 'Word numbers')}
            >
              {transcription(part).map(({ word, text, mark, supply }, i) => (
                <Fragment key={word.id}>
                  <button
                    data-opening={(latin || script) && inOpening(part, i)}
                    ref={here && i === index ? active : undefined}
                    aria-pressed={here && i === index}
                    onClick={() => selectWord(stripUrl(part, word.r, passageLayer(part, place)))}
                  >
                    {latin ? text + mark : script ? <bdi dir="rtl">{word.r.glyph}</bdi> : lookup(word).number}
                  </button>
                  {supply && latin && (
                    <EditorialSupply aids={aids} supply={supply} lang={lang} source={part.source.url} onSelect={selectWord} />
                  )}
                </Fragment>
              ))}
            </div>
            {translation && <p className="strip-translation" data-opening={inOpening(part, 0) ?? inOpening(part, 1)}>{part.translation[lang]}</p>}
          </section>
        )
      })}
    </section>
  )
}

function PlateLocator({ place, lang }: { place: StripPlace; lang: Lang }) {
  const t = tr(lang)
  const { line, index, layer, sign } = place
  const r = line.words[index].r
  const page = line.o.pages[layer]
  const [x, y, width, height] = r.boxes[layer]
  return (
    <a className="plate-locator" href={readingUrl(line.o, r, layer, sign)}>
      <svg viewBox={`0 0 ${page.width} ${page.height}`} aria-hidden="true">
        <image
          href={media('/' + page.image + '.webp')}
          width={page.width}
          height={page.height}
        />
        <rect
          x={x * page.width}
          y={y * page.height}
          width={width * page.width}
          height={height * page.height}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span>
        <b>{t('Levhanın tamamı', 'Full plate')} · {line.plates[layer].label}</b>
        <small>{r.loc[lang]}</small>
      </span>
    </a>
  )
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
  const [aids, toggle] = useReadingAids()
  const [marks, setMarks] = useState(true)
  const [close, zoom] = useState(false)
  const [dictionary, expand] = useState(false)
  const controls = useRef<HTMLDivElement>(null)
  const { line, index, layer, sign, href } = place
  const { parts, number, total, previous, next } = documentPosition(place)
  const strip = useMemo(() => plateStrip(line, layer), [line, layer])
  const box = strip.boxes[index],
    { word, signs } = box
  useVisit(line.id + '/' + word.id, layer, sign, aids)
  const selected = signs[sign]
  const plate = line.plates[layer]
  const missing = useScriptFont(signs[0].glyph)
  const peers = parallels(word)
  const closeUp = closeups.find((w) => w.o === line.o && w.r === word.r)
  const nextLabel = next?.crossing
    ? t('Devamı', 'Continue') + ' · ' + shortName(next.line, lang)
    : t('Sonraki sözcük', 'Next word')
  const previousLabel = previous?.crossing
    ? t('Geri', 'Back') + ' · ' + shortName(previous.line, lang)
    : t('Önceki sözcük', 'Previous word')
  const label = (aids.translation ? line.title : line.o.unit)[lang] + ' · ' + plate.label
  const choose: Select = (next, position = -1, surface = layer) => {
    const target = line.words[next]
    if (!target) return
    onSelect(stripUrl(line, target.r, surface, position))
  }
  useLayoutEffect(() => {
    recordOpening(line, index)
    remember('strip.' + line.id, href)
    remember('strip.tab.' + line.reference, href)
    remember('strip.last', href)
    markDocument(href)
    document.title = (aids.translation ? line.title : line.o.title)[lang] + ' · Yazı Atlası'
  }, [href, line, index, lang, aids.translation])
  useLayoutEffect(() => {
    // A selection made lower in the transcript may put the plate above the viewport.
    const el = controls.current
    if (!el || !window.matchMedia('(max-width: 960px)').matches) return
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
            {line.o.place[lang]} · {line.o.period[lang]} · {t('Sağdan sola', 'Right to left')}
          </span>
          <h1>{line.o.title[lang]}</h1>
        </div>
        <div className="strip-tabs" role="navigation" aria-label={t('Metin seç', 'Choose passage')}>
          {parts.filter((l, i) => !i || l.reference !== parts[i - 1].reference).map((l) => (
            <a
              key={l.id}
              href={l === line ? href : resumeTab(l)}
              aria-label={l.o.unit[lang]}
              aria-current={l.reference === line.reference ? 'page' : undefined}
            >
              {shortName(l, lang)}
            </a>
          ))}
        </div>
      </header>
      <div className="document-layout">
        <div className="document-source">
          <div className="document-plate">
            <ReadingAids aids={aids} toggle={toggle} lang={lang} />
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
                <a className="research-plate" href="#/research/orkhon" aria-label={t('Araştır · XVIII. levhanın tamamı', 'Research · Complete plate XVIII')}
                  title={t('Araştır · Levhanın tamamı', 'Research · Complete plate')}>
                  <Scan size={20} />
                </a>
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
                latin={aids.latin}
                key={strip.page.image}
                strip={strip}
                index={index}
                sign={sign}
                marks={marks}
                choose={(i, pos) => {
                  if (pos === -1) expand(true)
                  choose(i, pos)
                }}
                lang={lang}
                label={label}
              />
              <div className="strip-nav">
                <button
                  className="strip-next"
                  onClick={() => next && onSelect(next.href)}
                  disabled={!next}
                  aria-label={nextLabel}
                  title={nextLabel}
                >
                  <ChevronLeft size={24} />
                  {next?.crossing && <span>{shortName(next.line, lang)}</span>}
                </button>
                <div className="strip-meaning" aria-live="polite">
                  {aids.latin && <h2>{text}</h2>}
                  <span>
                    {number} / {total}
                  </span>
                  {aids.translation && <p>{word.r.gloss[lang]}</p>}
                </div>
                <button
                  className="strip-prev"
                  onClick={() => previous && onSelect(previous.href)}
                  disabled={!previous}
                  aria-label={previousLabel}
                  title={previousLabel}
                >
                  {previous?.crossing && <span>{shortName(previous.line, lang)}</span>}
                  <ChevronRight size={24} />
                </button>
              </div>
              {(aids.script || aids.latin) && <div
                dir="rtl"
                className="strip-signs"
                role="group"
                aria-label={t('İşaretler · sağdan sola', 'Signs · right to left')}
              >
                {signs.map((s) => (
                  <button
                    key={s.index}
                    aria-pressed={s.index === sign}
                    data-restored={word.restored?.includes(s.index)}
                    aria-label={[s.index + 1, aids.latin && s.reading, aids.script && s.code,
                      word.restored?.includes(s.index) && t('Tamamlama', 'Restored'),
                    ].filter(Boolean).join(' · ')}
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
                    {!aids.script ? null : missing ? (
                      <span className="strip-fallback">{s.code}</span>
                    ) : (
                      <bdi lang="otk">{s.glyph}</bdi>
                    )}
                    {aids.latin && <bdi dir="ltr">{word.restored?.includes(s.index) ? '[' + s.reading + ']' : s.reading}</bdi>}
                  </button>
                ))}
              </div>}
              {selected && (aids.script || aids.latin) && (
                <div className="strip-inspect" aria-live="polite">
                  <div>
                    {aids.latin && <>
                      <strong>{selected.reading}</strong>
                      <span>{t('İşaret değeri', 'Sign value')} <b>{selected.value}</b></span>
                    </>}
                    {aids.script && <span>{aids.latin && ' · '}{selected.code}</span>}
                    {aids.script && aids.latin && <small>{selected.name}</small>}
                    {!selected.bounds && (
                      <small className="strip-note">
                        {t(
                          'Bu levhada yalnızca sözcüğün yeri biliniyor.',
                          'Only the word is located on this plate.',
                        )}
                      </small>
                    )}
                  </div>
                  {aids.script && <CopySign key={href} glyph={selected.glyph} lang={lang} />}
                </div>
              )}
            </div>
            <Dictionary aids={aids} place={place} lang={lang} select={onSelect} open={dictionary} expand={expand} />
            {(line.id === 'orkhon-e7' || (line.id === 'orkhon-e6' && next?.crossing)) &&
              <SentenceStudy lang={lang} aids={aids} fromSeven={line.id === 'orkhon-e7'}
                onRead={(path) => { expand(true); onSelect(path) }} />}
            {line.id === 'orkhon-e6' && <p className="strip-note">
              {t('D6’yı burada okuduğun için sonraki yedi günlük denemende “önceden görüldü” notu yer alır. Önceki yanıtların korunur.',
                'Your next seven-day reading will be marked as previously seen. Earlier submissions stay unchanged.')}
            </p>}
            {line.id === 'orkhon-e8' && <FirstReading lang={lang} />}
            <Connections o={line.o} r={word.r} href={href} lang={lang} aids={aids} />
            {next?.crossing && (
              <p className="strip-boundary" role="status">
                {next.line.reference === line.reference
                    ? t('Satırın devamı', 'Line continued')
                    : line.trailing === '…'
                      ? t('Cümlenin devamı', 'Sentence continues')
                      : t('Sonraki satır', 'Next line')} · {shortName(next.line, lang)}
                {aids.translation && ' · ' + next.line.title[lang].split(' · ').at(-1)}
              </p>
            )}
            {!next && <p className="strip-boundary" role="status">{line.id === 'orkhon-e8'
              ? t('Seçkinin sonu · Cümle D9’da sürer.', 'End of selection · The sentence continues on E9.')
              : t('Seçkinin sonu', 'End of selection')}</p>}
            {aids.grammar && aids.script && aids.latin && aids.translation && (
              <details className="strip-note folio-source" key={href + '/evidence'}>
                <summary>{t('Metin ve yorum', 'Text and interpretation')}</summary>
                <p><strong>{t('Metinde var', 'In the text')}</strong> · {word.r.loc[lang]} · <bdi dir="rtl" lang="otk">{word.r.glyph}</bdi> · {t('Edisyondaki işaret dizisi; çerçeve yaklaşık.', 'Signs as represented in the edition; the frame is approximate.')}</p>
                <p><strong>{t('Yorum / öneri', 'Interpretation / hypothesis')}</strong> · {text}. {word.caution?.[lang] ?? word.r.explain[lang]}</p>
                {box.worn && <p>{t('Aşınmış bölüm; görüntü kesin bir okuma sağlamaz.', 'Worn area; the image does not establish a certain reading.')}</p>}
                <a href={line.source.url} target="_blank" rel="noreferrer">{line.source.label}</a>
              </details>
            )}
            {word.editorial && aids.grammar && aids.latin && aids.translation && aids.script ? (
              <p className="strip-note">{word.r.explain[lang]}</p>
            ) : word.caution && aids.latin && aids.script ? (
              <p className="strip-note">{word.caution[lang]}</p>
            ) : box.worn ? (
              <p className="strip-note">
                {t(
                  'Aşınmış bölüm. Çerçeve yaklaşık konumu gösterir.',
                  'Worn area. The frame marks an approximate location.',
                )}
              </p>
            ) : null}
          </div>
          <div className="document-notes">
            {peers.length > 0 && (
              <div className="strip-peers">
                <span>{t('Aynı sözcük', 'Same word')}</span>
                {peers.map((peer) => (
                  <a key={peer.line.id + peer.word.id} href={stripUrl(peer.line, peer.word.r, 0, sign)}>
                    {peer.word.r.loc[lang]}
                  </a>
                ))}
              </div>
            )}
            <div className="strip-links">
              <a href="#/research/orkhon"><Scan size={18}/>{t('Araştır · XVIII. levhanın tamamı', 'Research · Complete plate XVIII')}</a>
              <PlateLocator place={place} lang={lang} />
              {closeUp && (
                <a className="strip-detail" href={atSign(closeUp, sign).href}>
                  <ScanSearch size={18} />
                  {t('İşareti incele', 'Inspect sign')}
                </a>
              )}
              {line.id === 'orkhon-e7' || line.id === 'orkhon-e8' ? (
                <a href={stripUrl(line)} onClick={(event) => {
                  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
                  event.preventDefault()
                  onSelect(stripUrl(line))
                }}><BookOpen size={18}/>{t(shortName(line, lang) + ' · Baştan oku', 'Read ' + shortName(line, lang) + ' from the start')}</a>
              ) : <a href={line.id === 'orkhon-e6' ? '#/independent/resume' : line.id === 'orkhon-e2' ? '#/independent' : lineUrl(line.id === 'orkhon-e1b' ? defaultLine : line)}>
                <BookOpen size={18} />
                {line.id === 'orkhon-e2' ? t('D2 giriş alıştırması', 'Practice the E2 opening')
                  : line.id === 'orkhon-e6' ? t('D6 · Yedi günlük okuma', 'E6 · Seven-day reading')
                  : line.id === 'orkhon-e1b' ? t('D1 giriş alıştırması', 'Practice the E1 opening')
                    : line.id === 'orkhon-e3' ? t('D3 alıştırması · 8–13', 'E3 practice · 8–13')
                    : line.id === 'orkhon-e4' ? t('D4 alıştırması · 1–4', 'E4 practice · 1–4')
                    : line.id === 'orkhon-e5' ? t('D5 alıştırması · 3–6', 'E5 practice · 3–6')
                      : t('Alıştırma', 'Practice')}
              </a>}
            </div>
            <details className="folio-source">
              <summary>{t('Okuma notu ve kaynaklar', 'Reading note and sources')}</summary>
              {aids.grammar && aids.script && aids.translation && aids.latin && !word.editorial && <p>{word.r.explain[lang]}</p>}
              {aids.translation && aids.latin && <p>{line.o.overview[lang]}</p>}
              {aids.grammar && aids.latin && aids.translation && aids.script && line.guidance && <p>{line.guidance[lang]}</p>}
              {aids.latin && aids.translation && <p>{line.o.warning[lang]}</p>}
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
          </div>
        </div>
        <Transcript aids={aids} place={place} parts={parts} lang={lang} onSelect={(path) => {
          expand(true)
          onSelect(path)
        }} />
      </div>
    </article>
  )
}
