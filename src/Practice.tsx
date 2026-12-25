import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  ExternalLink,
  Eye,
  Lightbulb,
  RotateCcw,
  ScanText,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { tr, type Lang } from './data'
import { readingLines } from './linePractice'
import { useLearning } from './useLearning'
import { lineEvent } from './learningEvents'
import { media } from './media'
import { collectionId, readingUrl, signBounds } from './facsimiles'
import { stripUrl, transcription } from './inscription'
import { resumeUrl } from './readingPlace'
import {
  advance,
  answer,
  begin,
  compareReading,
  defaultLine,
  lineUrl,
  lines,
  needsReview,
  progressKey,
  restoreProgress,
  retry,
  wordById,
  type Line,
  type Progress,
  type Word,
} from './linePractice'
import './practice.css'

type Props = { lang: Lang; line: Line }
function loadProgress(line: Line) {
  try {
    return restoreProgress(localStorage.getItem(progressKey(line)), line)
  } catch {
    return begin(line)
  }
}

export function PassageTabs({
  lang,
  line,
  reader = false,
  strip,
}: Props & { reader?: boolean; strip: string }) {
  const choices = (reader ? readingLines : lines).filter((l) => collectionId(l.o) === collectionId(line.o))
  if (choices.length < 2) return null
  const t = tr(lang)
  return (
    <div role="navigation" className={'passage-tabs' + (reader ? ' compact' : '')} aria-label={t('Metin seç', 'Choose passage')}>
      {choices.map((l) => (
        <a
          key={l.id}
          aria-label={l.o.unit[lang]}
          aria-current={l === line ? 'page' : undefined}
          href={l === line ? undefined : reader ? resumeUrl(l.o) : lineUrl(l)}
        >
          {reader ? l.reference.split(' · ')[lang === 'tr' ? 0 : 1].replace(/^KT /, '') + (l.id === 'orkhon-e1b' ? '+' : '') : l.o.unit[lang]}
        </a>
      ))}
      <a className="passage-read" href={strip}>
        <BookOpen size={17} />
        {t('Satırı oku', 'Read line')}
      </a>
    </div>
  )
}

export function PracticeLink({ lang, line = defaultLine }: { lang: Lang; line?: Line }) {
  const t = tr(lang),
    state = loadProgress(line)
  const done = state.position === state.order.length
  return (
    <a className="line-link" href={lineUrl(line)}>
      <ScanText size={21} />
      <b>{line.title[lang]}</b>
      <span>
        {done
          ? t('Sonuçlar', 'Review')
          : state.position || state.hints || state.attempts.length || state.draft
            ? t('Devam et', 'Resume') + ' · ' + (state.position + 1) + ' / ' + state.order.length
            : t('Yazıttan oku', 'Read from the inscription') +
              ' · ' +
              state.order.length +
              ' ' +
              t('sözcük', 'words')}
      </span>
      <ChevronRight size={19} />
    </a>
  )
}

export function Plate({
  line,
  lang,
  word,
  layer,
  change,
  sign,
  masked,
}: { masked?: boolean; word: Word; layer: number; change: (n: number) => void; sign: number } & Props) {
  const t = tr(lang)
  const [wide, setWide] = useState(false)
  const [failed, setFailed] = useState(false)
  const page = line.o.pages[layer],
    plate = line.plates[layer]
  const [x, y, w, h] = word.r.boxes[layer].map((v, i) => v * (i % 2 ? page.height : page.width))
  const edge = signBounds(page.image, word.r, sign)
  const width = Math.max(w * 1.32, h * 2.7) * (wide ? 2.6 : 1)
  const height = width / 2.12
  const frame = [x + (w - width) / 2, y + (h - height) / 2, width, height].join(' ')
  const worn = plate.worn.includes(word.id)
  return (
    <div className="line-plate">
      <div className="line-options">
        {line.plates.length === 1 ? (
          <strong>{plate.label}</strong>
        ) : (
          <div className="line-switch" aria-label={t('Levha', 'Plate')} role="group">
            {line.plates.map((p, i) => (
              <button
                key={p.label}
                aria-pressed={i === layer}
                onClick={() => {
                  setFailed(false)
                  change(i)
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
        <span>{plate.caption[lang]}</span>
        <button
          className="line-zoom"
          onClick={() => setWide(!wide)}
          aria-pressed={wide}
          aria-label={t('Çevresini göster', 'Show context')}
        >
          {wide ? <ZoomIn size={19} /> : <ZoomOut size={19} />}
        </button>
      </div>
      <svg
        className="line-crop"
        role="img"
        aria-label={t('Okunacak sözcük, sağdan sola', 'Word to read, right to left')}
        viewBox={frame}
        preserveAspectRatio="xMidYMid meet"
      >
        <image
          key={page.image}
          href={media('/' + page.image + '.webp')}
          width={page.width}
          height={page.height}
          onError={() => setFailed(true)}
        />
        <path
          fill="#060b13"
          opacity=".57"
          fillRule="evenodd"
          d={
            'M0 0H' +
            page.width +
            'V' +
            page.height +
            'H0Z M' +
            x +
            ' ' +
            y +
            'h' +
            w +
            'v' +
            h +
            'h-' +
            w +
            'Z'
          }
        />
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          vectorEffect="non-scaling-stroke"
          fill="none"
          stroke="#ffbd80"
          strokeWidth="2"
          strokeDasharray={worn || word.caution ? '6 4' : undefined}
        />
        {edge && (
          <rect
            data-sign={sign}
            x={x + (w * parseFloat(edge.left)) / 100}
            y={y}
            width={(w * parseFloat(edge.width)) / 100}
            height={h}
            stroke="#fff7cc"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            fill="#ffac6a"
            fillOpacity=".25"
          />
        )}
      </svg>
      {failed && (
        <p role="alert">
          {line.plates.length > 1
            ? t('Görüntü yüklenemedi. Diğer levhayı aç.', 'Image unavailable. Try the other plate.')
            : t(
                'Görüntü yüklenemedi. Kaynak bağlantısını aç.',
                'Image unavailable. Open the source link.',
              )}
        </p>
      )}
      <div className="line-caption">
        <span>
          <ArrowLeft size={16} />
          {t('Sağdan sola', 'Right to left')}
        </span>
        <span>Radloff · 1892 · {plate.label}</span>
      </div>
      {!masked && word.caution && <p className="line-worn">{word.caution[lang]}</p>}
      {worn && (
        <p className="line-worn">
          {t(
            'Bu kısım aşınmış. Kesik çizgi yaklaşık konumu gösterir. XVIII ile karşılaştır.',
            'This area is worn. The dashed frame is approximate. Compare with XVIII.',
          )}
        </p>
      )}
      {sign >= 0 && !edge && (
        <p className="line-worn">
          {t(
            'Bu levhada yalnızca sözcüğün tamamı işaretli.',
            'Only the entire word is marked on this plate.',
          )}
        </p>
      )}
    </div>
  )
}

function Result({
  line,
  lang,
  word,
  session,
  sign,
  setSign,
}: { word: Word; session: Progress; sign: number; setSign: (i: number) => void } & Props) {
  const t = tr(lang),
    attempt = session.attempts[session.position],
    r = word.r
  const outcome = compareReading(attempt.input, word)
  const feedback = {
    exact: t('Okuma eşleşti', 'Reading matched'),
    surface: t('Tamamlama olmadan okudun', 'Read without the restoration'),
    keyboard: t('Klavye yazımı kabul edildi', 'Keyboard spelling accepted'),
    variant: t('Başka bir yayındaki okuma', 'Reading in another edition'),
    different: t('Okumaları karşılaştır', 'Compare readings'),
    reveal: t('Okuma gösterildi', 'Reading revealed'),
  }
  return (
    <div className="line-answer">
      <div role="status" className="line-verdict">
        <b>{word.caution ? t('Yayındaki okuma', 'Edition reading') : feedback[outcome]}</b>
        {attempt.hints > 0 && <span>{t('İpucuyla', 'With help')}</span>}
      </div>
      <div className="line-reading">
        {attempt.input && outcome !== 'exact' && (
          <>
            <bdi>{attempt.input}</bdi>
            <ArrowRight size={18} />
          </>
        )}
        <strong>{word.editorial ?? r.latin}</strong>
        <span>{r.gloss[lang]}</span>
      </div>
      {word.variant && (
        <p className="line-alt">
          Tekin · <b>{r.latin}</b>　
          <a href={line.other.url} target="_blank" rel="noreferrer">
            {line.other.label} · <b>{word.variant}</b> <ExternalLink size={13} />
          </a>
        </p>
      )}
      <div
        className="line-signs"
        dir="rtl"
        role="group"
        aria-label={t('Dizilmiş işaretler', 'Typeset signs')}
      >
        {Array.from(r.glyph).map((ch, i) => (
          <button key={i} aria-pressed={sign === i} onClick={() => setSign(i === sign ? -1 : i)}>
            <bdi lang="otk">{ch}</bdi>
            <span dir="ltr">{word.chunks[i]}</span>
          </button>
        ))}
      </div>
      {word.units.includes('(') && (
        <small>
          {t(
            'Parantez içindeki ünlü ayrı bir işaretle yazılmaz.',
            'A vowel in parentheses has no separate sign.',
          )}
        </small>
      )}
      <p>{r.explain[lang]}</p>
      <a className="line-detail" href={readingUrl(line.o, r, session.plate, sign)}>
        <ScanText size={17} />
        {t('Yazıtta incele', 'Inspect in the reader')}
      </a>
    </div>
  )
}

function Summary({
  line,
  lang,
  session,
  update,
}: Props & { session: Progress; update: (s: Progress) => void }) {
  const t = tr(lang)
  const [initial, showInitial] = useState(false)
  const [visible, setVisible] = useState(true)
  const attempts = initial ? session.first : session.attempts
  const retryCount = session.attempts.filter((a) => needsReview(a, line)).length
  return (
    <section className="line-summary">
      <div className="line-eyebrow">
        <Check size={18} />
        {t('Tur tamamlandı', 'Round complete')}
      </div>
      <div className="line-reread">
        <span>
          {t(
            'Sağdan sola oku. Sözcüğe dokunarak levhayı aç.',
            'Read from right to left. Select a word to open its plate.',
          )}
        </span>
        <button type="button" aria-expanded={visible} onClick={() => setVisible(!visible)}>
          <Eye size={17} />
          {visible ? t('Okumayı gizle', 'Hide reading') : t('Okumayı göster', 'Show reading')}
        </button>
      </div>
      <div className="line-script" lang="otk" dir="rtl">
        {line.words.map((w) => (
          <a key={w.id} href={readingUrl(line.o, w.r)}>
            {w.r.glyph}
          </a>
        ))}
      </div>
      {visible && (
        <>
          <h2>
            {transcription(line)
              .map(({ text, mark }) => text + mark)
              .join(' ')}
          </h2>
          <p>{line.translation[lang]}</p>
          {line.guidance && <p className="line-guidance">{line.guidance[lang]}</p>}
        </>
      )}
      <div className="line-actions">
        {retryCount > 0 && (
          <button className="btn primary" onClick={() => update(retry(session, line))}>
            <RotateCcw />
            {t('Yeniden dene', 'Retry')} · {retryCount}
          </button>
        )}
        <button className="btn ghost" onClick={() => update(begin(line))}>
          {t('Baştan oku', 'Read again')}
        </button>
        <a className="btn solo-link" href="#/independent">
          <ScanText size={18} />
          {t('Okuma alıştırması', 'Reading practice')}
        </a>
        {visible && session.first.length > 0 && (
          <button className="line-detail" onClick={() => showInitial(!initial)}>
            {initial ? t('Son tur', 'Last round') : t('İlk tur', 'First round')}
          </button>
        )}
      </div>
      {visible && (
        <h3>
          {initial || !session.first.length
            ? t('İlk okumam', 'My first reading')
            : t('Son tekrar', 'Latest review')}
        </h3>
      )}
      {visible &&
        attempts.map((a) => {
          const w = wordById(line, a.id),
            kind = compareReading(a.input, w)
          return (
            <a key={a.id} className="line-row" href={readingUrl(line.o, w.r, a.plate)}>
              <bdi lang="otk" dir="rtl">
                {w.r.glyph}
              </bdi>
              <span>
                {a.input && kind !== 'exact' && (
                  <>
                    <bdi>{a.input}</bdi> →{' '}
                  </>
                )}
                <b>{w.editorial ?? w.r.latin}</b>
              </span>
              <small>
                {w.caution
                  ? t('Yayın', 'Edition')
                  : kind === 'surface'
                    ? t('İzler', 'Traces')
                    : kind === 'reveal'
                      ? t('Gösterildi', 'Revealed')
                      : kind === 'different'
                        ? t('Karşılaştır', 'Compare')
                        : a.hints
                          ? t('İpucuyla', 'With help')
                          : line.plates[a.plate].worn.includes(a.id)
                            ? t('Aşınmış', 'Worn')
                            : kind === 'variant'
                              ? t('Başka okuma', 'Variant')
                              : kind === 'keyboard'
                                ? t('Klavye', 'Keyboard')
                                : t('Eşleşti', 'Matched')}
              </small>
              <ChevronRight size={16} />
            </a>
          )
        })}
    </section>
  )
}

export default function Practice({ line, lang }: Props) {
  const t = tr(lang)
  const [session, update] = useState(() => loadProgress(line))
  const [saved, setSaved] = useState(true)
  const sign = session.sign
  const setSign = (i: number) => update({ ...session, sign: i })
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { position, order, hints, draft, plate } = session
  const word = wordById(line, order[position])
  const checked = position < session.attempts.length
  useEffect(() => {
    try {
      localStorage.setItem(progressKey(line), JSON.stringify(session))
      localStorage.setItem('ya.lastView', lineUrl(line))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [line, session])
  const journal = useLearning()
  function move(s: Progress) {
    if (s.attempts.length > session.attempts.length)
      journal?.learn(lineEvent(line, s.attempts.at(-1)!, !!session.first.length))
    update(s)
    heading.current?.focus({ preventScroll: true })
    if (s.position < s.attempts.length && window.innerWidth <= 850)
      requestAnimationFrame(() =>
        document.querySelector('.line-body')?.scrollIntoView({ block: 'start' }),
      )
    else window.scrollTo(0, 0)
  }
  const final = position + 1 === order.length
  const inspect = word || line.words[0]
  return (
    <article className="line-practice">
      <div className="line-head">
        <div>
          <div className="line-eyebrow">
            {line.reference} ·{' '}
            {session.first.length
              ? t('Tekrar', 'Review')
              : t('Okuma alıştırması', 'Reading practice')}
          </div>
          <h1 ref={heading} tabIndex={-1}>
            {line.title[lang]}
          </h1>
        </div>
        <a className="line-exit" href={readingUrl(line.o, inspect.r, plate, sign)}>
          <BookOpen size={18} />
          {t('Eseri aç', 'Open reader')}
        </a>
      </div>
      <PassageTabs line={line} lang={lang} strip={stripUrl(line, inspect.r, plate, sign)} />
      {!saved && (
        <p role="alert">
          {t('İlerleme bu tarayıcıda kaydedilemiyor.', 'This browser cannot save your progress.')}
        </p>
      )}
      {!word ? (
        <Summary line={line} lang={lang} session={session} update={move} />
      ) : (
        <>
          <div
            className="line-meter"
            aria-label={t('İlerleme', 'Progress')}
            role="progressbar"
            aria-valuenow={session.attempts.length}
            aria-valuemin={0}
            aria-valuemax={order.length}
          >
            {order.map((id, i) => (
              <span key={id} className={position === i ? 'current' : i < position ? 'past' : ''} />
            ))}
          </div>
          <div className="line-body">
            <Plate
              line={line}
              lang={lang}
              word={word}
              sign={sign}
              layer={plate}
              change={(plate) => update({ ...session, plate })}
            />
            <div className="line-panel">
              <div className="line-step">
                <b>
                  {t('Sözcük', 'Word')} {position + 1} / {order.length}
                </b>
                <span>{t('Puanlanmaz', 'Ungraded')}</span>
              </div>
              {checked ? (
                <>
                  <Result
                    line={line}
                    lang={lang}
                    word={word}
                    session={session}
                    sign={sign}
                    setSign={setSign}
                  />
                  <button className="btn primary line-next" onClick={() => move(advance(session))}>
                    {final ? t('Metni gör', 'See passage') : t('Sonraki sözcük', 'Next word')}
                    <ArrowRight />
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (draft.trim()) move(answer(session))
                  }}
                >
                  <label htmlFor="line-input">
                    {t('Nasıl okursun?', 'How would you read it?')}
                  </label>
                  {hints > 0 && (
                    <div className="line-hint" role="status">
                      <bdi dir="rtl" lang="otk">
                        {word.r.glyph}
                      </bdi>
                      {hints === 2 && <strong>{word.r.gloss[lang]}</strong>}
                    </div>
                  )}
                  <input
                    id="line-input"
                    ref={input}
                    enterKeyHint="done"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={draft}
                    maxLength={48}
                    onChange={(e) => update({ ...session, draft: e.target.value })}
                    placeholder={t('Latin harfleriyle yaz', 'Type in Latin letters')}
                  />
                  <div className="line-keys">
                    {Array.from('ŋıüğöş').map((ch) => (
                      <button
                        type="button"
                        key={ch}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const field = input.current!
                          const start = field.selectionStart ?? draft.length,
                            end = field.selectionEnd ?? start
                          if (draft.length - end + start >= 48) return
                          const value = draft.slice(0, start) + ch + draft.slice(end)
                          update({ ...session, draft: value })
                          field.focus()
                          requestAnimationFrame(() => field.setSelectionRange(start + 1, start + 1))
                        }}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                  <p className="line-tip">
                    {t(
                      'ŋ → ng, ı → i, ğ → g, ş → s yazabilirsin.',
                      'Keyboard shortcuts include ŋ → ng, ı → i, ğ → g and ş → s.',
                    )}
                  </p>
                  <button disabled={!draft.trim()} className="btn primary line-next">
                    {t('Okumamı karşılaştır', 'Check my reading')}
                    <ArrowRight />
                  </button>
                  <div className="line-help">
                    {hints < 2 ? (
                      <button
                        type="button"
                        onClick={() => update({ ...session, hints: hints + 1 })}
                      >
                        <Lightbulb size={17} />
                        {hints ? t('Anlam ipucu', 'Meaning hint') : t('İşaret ipucu', 'Show signs')}
                      </button>
                    ) : (
                      <span>{t('İki ipucu açık', 'Two hints used')}</span>
                    )}
                    <button type="button" onClick={() => move(answer(session, true))}>
                      <Eye size={17} />
                      {t('Yanıtı göster', 'Reveal')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </>
      )}
      <footer className="line-sources">
        <span>
          {saved
            ? t('İlerleme bu tarayıcıda saklanır.', 'Progress stays in this browser.')
            : t('Geçici oturum', 'Temporary session')}
        </span>
        <a href={line.source.url} rel="noreferrer" target="_blank">
          {line.source.label}
          <ExternalLink size={14} />
        </a>
        <a href={line.other.url} rel="noreferrer" target="_blank">
          {line.other.label}
          <ExternalLink size={14} />
        </a>
        <a href={line.o.links[0].url} rel="noreferrer" target="_blank">
          {line.o.links[0].label}
          <ExternalLink size={14} />
        </a>
      </footer>
    </article>
  )
}
