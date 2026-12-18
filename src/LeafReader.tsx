import { useState, useEffect } from 'react'
import {
  BookOpen,
  PanelsTopLeft,
  Scan,
  ScanSearch,
  ZoomIn,
  ZoomOut,
  Check,
  RotateCcw,
} from 'lucide-react'
import { tr, type Lang } from './data'
import ReadingAids, { useReadingAids } from './ReadingAids'
import { localPhoto } from './leafPhotos'
import { media } from './media'
import { markDocument, remember, preference } from './readingPlace'
import { leafUrl, parallel, wordIndex, passageAt, rosettaRows, type Leaf } from './leaves'

export default function LeafReader({
  d: leaf,
  lang,
  position,
}: {
  d: Leaf
  lang: Lang
  position: string
}) {
  const initial = wordIndex(leaf, position || preference('leaf.' + leaf.id))
  const { page: d, offset, row } = passageAt(leaf, initial)
  const t = tr(lang),
    parts = d.id === 'tugra',
    rtl = ['dinar', 'ottoman'].includes(d.id)
  const [aids, toggle] = useReadingAids()
  // Greek and Arabic lines are typeset in their own scripts. The remaining
  // continuous readings are normalized Latin text or transcriptions.
  const showLine = ['greek', 'rosetta', 'dinar'].includes(d.id) ? aids.script : aids.latin
  const [revealed, reveal] = useState(false)
  const [index, setIndex] = useState(() => initial - offset)
  const [quiz, setQuiz] = useState(false),
    [guess, setGuess] = useState(-1)
  const [zoom, setZoom] = useState(false),
    [load, setLoad] = useState(false),
    [failed, setFailed] = useState(false)
  const local = localPhoto(d),
    src = local ? media(local) : load ? d.photo : ''
  const current = d.words[index],
    pair = parallel(d, index),
    correct = guess === index
  const [x, y, w, h] = current.box
  const width = Math.min(d.width, Math.max(w * 1.35, h * 3.1))
  const height = Math.min(d.height, Math.max(h * 1.4, width / 3))
  const view =
    zoom && !quiz
      ? [
          Math.max(0, Math.min(x + w / 2 - width / 2, d.width - width)),
          Math.max(0, Math.min(y + h / 2 - height / 2, d.height - height)),
          width,
          height,
        ].join(' ')
      : d.view
  const [, , viewWidth, viewHeight] = view.split(' ').map(Number)
  const locations =
    lang === 'tr' ? ['Alt orta', 'Sol', 'Üst', 'Sağ'] : ['Lower centre', 'Left', 'Top', 'Right']
  const end = index === d.words.length - 1
  const area = parts
    ? t('Bölüm', 'Part')
    : d.id === 'dinar'
      ? t('Satır', 'Line')
      : t('Sözcük', 'Word')
  function label(i: number) {
    const word = d.words[i]
    if (quiz) return parts ? locations[i] : word.glyph || word.latin
    if (aids.script && word.glyph) return word.glyph
    if (aids.latin) return word.latin
    return parts ? locations[i] : String(i + 1)
  }
  const rememberWord = (i: number) => {
    reveal(false)
    setIndex(i)
    setGuess(-1)
    history.replaceState(history.state, '', leafUrl(leaf, offset + i))
  }
  function choose(i: number) {
    if (!quiz) rememberWord(i)
    else if (!correct) setGuess(i)
  }
  function mode(find: boolean, showAnswer = false) {
    reveal(showAnswer)
    setQuiz(find)
    setGuess(-1)
    setZoom(false)
    if (find) rememberWord(0)
  }
  useEffect(() => {
    remember('leaf.' + d.id, String(offset + index + 1))
    markDocument('#/leaf/' + d.id)
  }, [index, d.id])
  return (
    <article className={'folio-view leaf-' + d.id}>
      <div className="folio-head">
        <div>
          <span className="folio-meta">
            {d.language[lang]} · {d.date[lang]}
          </span>
          <h1>{d.title[lang]}</h1>
        </div>
        <div className="folio-modes">
          <button aria-pressed={!quiz} onClick={() => mode(false)}>
            <BookOpen size={17} />
            {t('İncele', 'Study')}
          </button>
          <a href={'#/research/' + d.id} className="research-link">
            <Scan size={17} />{t('Araştır', 'Research')}
          </a>
          <button aria-pressed={quiz} onClick={() => mode(true)}>
            <ScanSearch size={17} />
            {t('Bul', 'Find')}
          </button>
        </div>
      </div>
      {!quiz && (
        <ReadingAids
          aids={aids}
          unavailable={parts ? ['script', 'grammar'] : ['grammar']}
          toggle={(key) => {
            reveal(false)
            toggle(key)
          }}
          lang={lang}
        />
      )}
      {row && !quiz && (
        <div className="greek-lines" role="navigation" aria-label={t('Yunanca satırlar', 'Greek lines')}>
          {rosettaRows.map((r) => <a key={r.line} href={leafUrl(leaf, r.start)}
            onClick={(event) => {
              if (r === row && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                event.preventDefault()
                rememberWord(0)
              }
            }}
            aria-current={r === row ? 'page' : undefined}>G{r.line}</a>)}
        </div>
      )}
      <div className="folio-paper">
        {src && !failed ? (
          <svg
            aria-label={d.title[lang]}
            viewBox={view}
            style={{ maxWidth: 'calc(clamp(250px, 44vh, 455px) * ' + viewWidth / viewHeight + ')' }}
          >
            <image
              href={src}
              width={d.width}
              height={d.height}
              preserveAspectRatio="none"
              onError={() => setFailed(true)}
            />
            {d.words.map(({ box: [left, top, bw, bh] }, i) => (
              <rect
                key={i}
                x={left}
                y={top}
                width={bw}
                height={bh}
                vectorEffect="non-scaling-stroke"
                className={
                  (!quiz && i === index) || (correct && index === i)
                    ? 'selected'
                    : quiz && guess === i
                      ? 'miss'
                      : ''
                }
                onClick={() => choose(i)}
              />
            ))}
          </svg>
        ) : (
          <div className="folio-placeholder">
            {(quiz || aids.script) && !parts && <bdi>{d.words.map((w) => w.glyph).join(' ')}</bdi>}
            {!failed ? (
              <button onClick={() => setLoad(true)}>
                {t('Görseli Wikimedia’dan yükle', 'Load image from Wikimedia')}
              </button>
            ) : (
              <a href={d.catalog} target="_blank" rel="noreferrer">
                {t('Görseli kaynağında aç', 'Open original image')}
              </a>
            )}
          </div>
        )}
        {!quiz && src && !failed && (
          <button
            className="folio-zoom"
            aria-pressed={zoom}
            aria-label={zoom ? t('Uzaklaştır', 'Zoom out') : t('Yakınlaştır', 'Zoom in')}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
          </button>
        )}
      </div>
      <div className="folio-tokens" dir={rtl ? 'rtl' : 'ltr'}>
        {d.words.map((_, i) => {
          const text = label(i)
          return (
            <button
              key={i}
              aria-label={area + ' ' + (i + 1) + (text === String(i + 1) ? '' : ' · ' + text)}
              aria-pressed={quiz ? guess === i : i === index}
              onClick={() => choose(i)}
            >
              {text}
            </button>
          )
        })}
      </div>
      <section className="folio-answer">
        <div aria-live="polite" aria-atomic="true">
          <span className="folio-meta">
            {row && 'G' + row.line + ' · '}{area} {index + 1} / {d.words.length}
          </span>
          {quiz && !correct ? (
            <>
              <h2>
                {t('Hangisi', 'Find')} “{d.id === 'latin' ? current[lang] : current.latin}”
                {lang === 'tr' ? '?' : ''}
              </h2>
              <p>
                {guess < 0
                  ? parts
                    ? t('Tuğranın üzerinde bul.', 'Find it on the tughra.')
                    : t(
                        'Görselden veya altındaki seçeneklerden bul.',
                        'Choose on the image or from the options.',
                      )
                  : t('Bir daha dene. İpucu', 'Try again. Hint') +
                    ' · ' +
                    (d.id === 'latin' ? current.latin : current[lang])}
              </p>
            </>
          ) : (
            <>
              {(quiz || revealed || aids.latin) && (
                <h2>
                  {correct && <Check aria-label={t('Doğru', 'Correct')} />}
                  {current.latin}
                </h2>
              )}
              {(quiz || revealed || aids.translation) && <p>{current[lang]}</p>}
            </>
          )}
        </div>
        {quiz && !correct ? (
          <button className="link" onClick={() => mode(false, true)}>
            {t('Yanıtı gör', 'Reveal')}
          </button>
        ) : end && quiz ? (
          <button className="folio-next" onClick={() => mode(true)}>
            <RotateCcw size={17} />
            {t('Tekrar', 'Retry')}
          </button>
        ) : end ? (
          <button className="folio-next" onClick={() => mode(true)}>
            {t('Kendini dene', 'Try it')}
          </button>
        ) : (
          <button className="folio-next" onClick={() => rememberWord(index + 1)}>
            {t('Sonraki', 'Next')}
          </button>
        )}
      </section>
      {!quiz && (
        <>
          <div className="folio-translation">
            {showLine && <bdi>{d.reading}</bdi>}
            {aids.translation && <p>{d.meaning[lang]}</p>}
            {pair && (
              <a href={pair}>
                <PanelsTopLeft size={17} />
                {d.id === 'latin'
                  ? t('Yunanca karşılaştır', 'Compare Greek')
                  : t('Latince karşılaştır', 'Compare Latin')}
              </a>
            )}
          </div>
          {row && <a className="folio-jump" href="#/research/rosetta">
            <Scan size={18} />{t('Taşın tamamını incele', 'Inspect the whole stone')}
          </a>}
          {parts && (
            <a
              className="folio-jump"
              href={'#/item/tugra/' + ['base', 'loops', 'poles', 'arm'][index]}
            >
              {t('Ayrıntılı görünüm ve notlar', 'Full viewer and notes')}
            </a>
          )}
        </>
      )}
      <details className="folio-source">
        <summary>{t('Okuma notu ve kaynaklar', 'Reading note and sources')}</summary>
        {(quiz || (aids.latin && (parts || aids.script) && aids.translation)) && <p>{d.note[lang]}</p>}
        <small>
          {d.location[lang]} · {d.attribution}
        </small>
        <div>
          <a href={d.catalog} target="_blank" rel="noreferrer">
            {t('Eser kaydı', 'Object record')}
          </a>
          <a href={d.source} target="_blank" rel="noreferrer">
            {d.id === 'dinar'
              ? t('Benzer sikke', 'Parallel coin')
              : t('Başvuru kaynağı', 'Reference')}
          </a>
          {!parts && (
            <a href={d.photo} target="_blank" rel="noreferrer">
              {row ? t('Yunanca ayrıntı fotoğrafı', 'Greek detail photograph') : t('Tam görsel', 'Full image')}
            </a>
          )}
        </div>
      </details>
    </article>
  )
}
