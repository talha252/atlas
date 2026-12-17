import { useState, useEffect, lazy, Suspense } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, ScanSearch, ZoomIn, ZoomOut } from 'lucide-react'
import { tr, type Lang } from './data'
import { media } from './media'
import { decodeTerm } from './library'
import { preference, remember } from './readingPlace'
import { alternatives, safeIndex, targets } from './discovery'
import { compareLatin } from './linePractice'
import { inventory } from './leafPhotos'

const Archive = lazy(() => import('./Archive'))
const Books = lazy(() => import('./Books'))
import { clay, clayUrl, sourceTerms } from './clay'
type Props = { lang: Lang }

function Clay({ lang, focus, position }: Props & { focus: string; position?: string }) {
  const cone = clay.find((c) => c.id === focus) ?? clay[0]
  const [draw, setDraw] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem('ya.lastView', clayUrl(cone))
    } catch {}
  }, [cone])
  const isDraw = draw || cone.id === 'mixed'
  const layer = draw && cone.drawing ? cone.drawing : cone
  const file =
    cone.id === 'gudea'
      ? 'gudea.webp'
      : 'press/' + cone.objectID + (isDraw ? '-drawing' : '') + '.jpg'
  const localPhoto = Object.hasOwn(inventory, file)
  const coneNames = cone.names
  const t = tr(lang)
  const [index, setIndex] = useState(() =>
    safeIndex(position ? String(Number(position) - 1) : preference(cone.id), cone.words.length),
  )
  const [wide, zoom] = useState(false)
  const [load, enable] = useState(localPhoto)
  const [failed, fail] = useState(false)
  const [find, challenge] = useState(false)
  const [guess, pick] = useState(-1)
  const target = cone.words[index]
  const show = !find || guess === index
  function go(i: number) {
    setIndex(i)
    remember(cone.id, String(i))
    pick(-1)
  }
  const ready = load && !failed
  return (
    <>
      <nav className="clay-nav" aria-label={t('Eser seç', 'Choose an object')}>
        {clay.map((o) => (
          <a key={o.id} href={clayUrl(o)} aria-current={o.id === cone.id ? 'page' : undefined}>
            <span>{o.title[lang]}</span>
            <small>{o.pid}</small>
          </a>
        ))}
      </nav>
      <div className="xp-caption">
        <span>
          {t('Sümerce · yaklaşık MÖ ' + cone.year, 'Sumerian · c. ' + cone.year + ' BCE')}
        </span>
        {cone.drawing && load && (
          <button
            className="xp-button layer-swap"
            aria-pressed={draw}
            onClick={() => {
              setDraw(!draw)
              fail(false)
            }}
          >
            {draw
              ? t('Fotoğrafı göster', 'Show photograph')
              : t('Çizimle karşılaştır', 'Compare drawing')}
          </button>
        )}
        {ready && (
          <button
            className="xp-button"
            aria-pressed={find}
            onClick={() => {
              challenge(!find)
              pick(-1)
            }}
          >
            <ScanSearch size={17} />
            {find ? t('Okumaya dön', 'Back to reading') : t('Görselde bul', 'Find on the image')}
          </button>
        )}
      </div>
      <div className="xp-grid">
        <div className="xp-image">
          {ready ? (
            <>
              <svg
                role="group"
                aria-label={cone.title[lang]}
                className="cone-plate"
                viewBox={wide ? '0 0 ' + layer.width + ' ' + layer.height : layer.view}
              >
                <image
                  key={file}
                  href={localPhoto ? media('/' + file) : layer.photo}
                  width={layer.width}
                  height={layer.height}
                  onError={() => {
                    fail(true)
                    challenge(false)
                  }}
                />
                {cone.words.map((word, i) => {
                  const [x, y, w, h] = draw && cone.drawing ? cone.drawing.boxes[i] : word.box
                  const chosen = i === index && show
                  const choose = () => {
                    if (find) {
                      if (!show) pick(i)
                    } else go(i)
                  }
                  return (
                    <rect
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-pressed={chosen}
                      aria-label={t('Bölge ', 'Region ') + (i + 1)}
                      onClick={choose}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          choose()
                        }
                      }}
                      className={chosen ? 'marked' : guess === i ? 'try-again' : ''}
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx={10}
                      vectorEffect="non-scaling-stroke"
                    />
                  )
                })}
              </svg>
              <div className="xp-rail">
                <span>
                  {(isDraw ? t('Çizim', 'Drawing') : t('Fotoğraf', 'Photograph')) +
                    ' · ' +
                    (cone.lines === 2 ? t('1–2. satırlar', 'Lines 1–2') : t('1. satır', 'Line 1'))}
                </span>
                <button onClick={() => zoom(!wide)}>
                  {wide ? <ZoomIn size={17} /> : <ZoomOut size={17} />}
                  {wide ? t('Ayrıntı', 'Detail') : t('Tüm eser', 'Full view')}
                </button>
              </div>
            </>
          ) : (
            <div className="xp-offline">
              <p>
                {failed
                  ? t('Görsel açılamadı.', 'Image unavailable.')
                  : t(
                      'Fotoğraf The Met koleksiyonundan açılır.',
                      'Load the photograph from The Met.',
                    )}
              </p>
              <button
                className="btn ghost"
                onClick={() => {
                  fail(false)
                  enable(true)
                }}
              >
                {t('Fotoğrafı yükle', 'Load photograph')}
              </button>
              <a href={cone.catalog} target="_blank" rel="noreferrer">
                The Met · {cone.accession}
              </a>
            </div>
          )}
          <div
            className="xp-gridwords"
            style={
              cone.words.length <= 4
                ? { gridTemplateColumns: 'repeat(' + cone.words.length + ',minmax(0,1fr))' }
                : undefined
            }
          >
            {cone.words.map((w, i) => (
              <button
                key={i}
                disabled={find && !show}
                aria-pressed={show && index === i}
                onClick={() => go(i)}
              >
                <bdi className="f-nippur">{w.glyph}</bdi>
                <span>{show ? w.latin : '·'}</span>
              </button>
            ))}
          </div>
        </div>
        <section className="xp-panel">
          <div className="xp-step">
            <span>
              {t('Okuma', 'Reading')} {index + 1} / {cone.words.length}
            </span>
            <div>
              <button
                onClick={() => go((index + cone.words.length - 1) % cone.words.length)}
                aria-label={t('Önceki', 'Previous')}
              >
                <ChevronLeft />
              </button>
              <button
                onClick={() => go((index + 1) % cone.words.length)}
                aria-label={t('Sonraki', 'Next')}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <h2>
            <bdi className="f-nippur">{target.glyph}</bdi> {target.latin}
          </h2>
          {!show ? (
            <p role="status">
              {guess < 0
                ? t('Bu işaretin yerini görselde seç.', 'Select the matching region in the image.')
                : t('Başka bir bölge dene.', 'Try another region.')}
            </p>
          ) : (
            <>
              <strong role="status">
                {find ? t('Buldun · ', 'You found it · ') : ''}
                {target[lang]}
              </strong>
              <p>{target.explain[lang]}</p>
              {Array.from(target.glyph).map((c) => (
                <small key={c}>
                  {'U+' + c.codePointAt(0)!.toString(16).toUpperCase()} · {coneNames[c]}
                </small>
              ))}
              <button className="btn primary" onClick={() => go((index + 1) % cone.words.length)}>
                {index + 1 === cone.words.length
                  ? t('Başa dön', 'Start again')
                  : t('Sıradaki bölge', 'Next region')}
              </button>
            </>
          )}
          {find && !show && (
            <button
              className="btn ghost"
              onClick={() => {
                challenge(false)
                pick(-1)
              }}
            >
              {t('Yerini göster', 'Reveal position')}
            </button>
          )}
        </section>
      </div>
      {show && (
        <div className="xp-translation">
          <b>{cone.reading}</b>
          <p>{cone.meaning[lang]}</p>
          <a className="xp-source" href={'#/discover/archive/' + cone.pid}>
            {t('Tüm metin', 'Full text')} · {cone.pid}
          </a>
          {sourceTerms[target.latin] && (
            <a
              className="xp-source"
              href={'#/discover/archive/' + encodeURIComponent(sourceTerms[target.latin])}
            >
              {t('Diğer metinlerde ara', 'Search other texts')} · {sourceTerms[target.latin]}
            </a>
          )}
          {clay
            .filter((c) => c !== cone && c.words.some((w) => w.glyph === target.glyph))
            .map((c) => (
              <a
                className="xp-source"
                key={c.id}
                href={clayUrl(c) + '/' + (1 + c.words.findIndex((w) => w.glyph === target.glyph))}
              >
                {t('Aynı işaret', 'Same sign')} · {c.title[lang]}
              </a>
            ))}
        </div>
      )}
      <details className="xp-notes">
        <summary>
          {t('Görsel, çevriyazı ve kaynaklar', 'Image, transliteration and sources')}
        </summary>
        <p>{cone.attribution}</p>
        <p>
          {t('Çerçeveler yaklaşık konumları gösterir. ', 'Frames show approximate locations. ')}
          {cone.note[lang]}
        </p>
        {[
          [cone.catalog, 'The Met · ' + cone.accession],
          [cone.source, 'CDLI · ' + cone.pid],
          [cone.edition, 'Sigrist · CTMMA I, ' + cone.textNo],
          [layer.photo, 'The Met · ' + layer.photo.split('/').at(-1)!],
        ].map(([url, label]) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {label}
            <ExternalLink size={15} />
          </a>
        ))}
      </details>
    </>
  )
}

function Modern({ word, lang }: { word: string; lang: Lang }) {
  const t = tr(lang)
  const modern: Record<string, [string, string]> = {
    teŋri: [
      'tanrı',
      t(
        'Burada gök anlamını düşün. Bugünkü tanrı sözcüğü aynı tarihî biçimle bağlantılıdır.',
        'Here the context points to the sky. Modern Turkish tanrı means a deity.',
      ),
    ],
    kök: [
      'gök',
      t(
        'Gök sözcüğünün başındaki g ile eski biçimdeki k sesini karşılaştır.',
        'Compare the initial k with the g in modern gök.',
      ),
    ],
    kişi: [
      'kişi',
      t(
        'İnsan anlamı sürüyor. Bugün de bir kişi deriz.',
        'The sense of a person survives in modern Turkish bir kişi.',
      ),
    ],
    yer: [
      'yer',
      t(
        'Bu satırda yer, göğün karşısındaki yeryüzüdür.',
        'Here the earth stands in contrast to the sky.',
      ),
    ],
    oğlı: [
      'oğul',
      t(
        'Kişi oğlı öbeğini bugünkü insanoğlu ile karşılaştır.',
        'Compare kişi oğlı with modern insanoğlu, humankind.',
      ),
    ],
  }
  const entry = modern[word]
  return entry ? (
    <p>
      <b>
        {word} → {entry[0]}
      </b>{' '}
      · {entry[1]}{' '}
      <a
        className="xp-source"
        target="_blank"
        rel="noreferrer"
        href={'https://www.nisanyansozluk.com/kelime/' + encodeURIComponent(entry[0])}
      >
        Nişanyan Sözlük <ExternalLink size={14} />
      </a>
    </p>
  ) : null
}
function FindSign({ lang }: Props) {
  const t = tr(lang)
  const [index, setIndex] = useState(() => safeIndex(preference('find-sign.1'), targets.length))
  const [mode, setMode] = useState<'sign' | 'word'>('sign')
  const [typed, write] = useState('')
  const [outcome, check] = useState('')
  const [answer, choose] = useState('')
  const [revealed, reveal] = useState(false)
  const item = targets[index]
  const whole = mode === 'word'
  const done = (whole ? !!outcome : answer === item.glyph) || revealed
  const same = targets.filter((o) => o.glyph === item.glyph)
  const words = targets
    .map((o, i) => ({ o, i }))
    .filter(({ o }, i) => !i || targets[i - 1].wordId !== o.wordId || targets[i - 1].ref !== o.ref)
  const number = words.findIndex((w) => w.o.ref === item.ref && w.o.wordId === item.wordId)
  const move = (delta: number) =>
    go(
      whole
        ? words[(number + delta + words.length) % words.length].i
        : (index + targets.length + delta) % targets.length,
    )
  function go(n: number) {
    setIndex(n)
    choose('')
    write('')
    check('')
    reveal(false)
    remember('find-sign.1', String(n))
  }
  const [x, y, w, h] = item.box
  return (
    <>
      <div className="xp-caption">
        <div className="study-switch">
          <button
            className="xp-button"
            aria-pressed={!whole}
            onClick={() => {
              setMode('sign')
              go(index)
            }}
          >
            {t('İşareti seç', 'Match a sign')}
          </button>
          <button
            className="xp-button"
            aria-pressed={whole}
            onClick={() => {
              setMode('word')
              go(index)
            }}
          >
            {t('Çerçevesiz oku', 'Read unframed')}
          </button>
        </div>
        <span>
          {item.ref} · {t('Sağdan sola', 'Right to left')}
        </span>
        <button
          className="xp-button"
          onClick={() =>
            move(1 + Math.floor(Math.random() * ((whole ? words.length : targets.length) - 1)))
          }
        >
          {t('Karıştır', 'Shuffle')}
        </button>
      </div>
      <div className="xp-grid">
        <div className="xp-image">
          <svg
            viewBox={whole ? item.wordBox : item.viewBox}
            role="img"
            className="xp-sign"
            aria-label={
              whole
                ? t('Sözcük kesiti', 'Word detail')
                : t('İşaretin yaklaşık sınırları', 'Approximate sign boundaries')
            }
          >
            <image
              href={media('/' + item.page.image + '.webp')}
              width={item.page.width}
              height={item.page.height}
            />
            {(!whole || done) && (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill="#ffc079"
                fillOpacity=".16"
                stroke="#ffbd80"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          <div className="xp-rail">
            <span>Radloff · 1892 · XVIII</span>
            <span>
              {whole
                ? t('Sözcüğün tümü', 'Whole word')
                : t('Yaklaşık konum', 'Approximate position')}
            </span>
          </div>
        </div>
        <section className="xp-panel">
          <div className="xp-step">
            <span>
              {whole ? t('Sözcük', 'Word') : t('İşaret', 'Sign')} {whole ? number + 1 : index + 1} /{' '}
              {whole ? words.length : targets.length}
            </span>
            <div>
              <button aria-label={t('Önceki', 'Previous')} onClick={() => move(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label={t('Sonraki', 'Next')} onClick={() => move(1)}>
                <ChevronRight />
              </button>
            </div>
          </div>
          {whole ? (
            <form
              className="read-type"
              onSubmit={(e) => {
                e.preventDefault()
                if (!done && typed.trim()) check(compareLatin(typed, item.word))
              }}
            >
              <h2>
                <label htmlFor="whole-reading">
                  {t('Bu sözcük nasıl okunur?', 'How do you read this word?')}
                </label>
              </h2>
              <input
                id="whole-reading"
                value={typed}
                onChange={(e) => write(e.target.value)}
                disabled={done}
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="off"
              />
              {!done && (
                <button disabled={!typed.trim()} className="btn primary">
                  {t('Kontrol et', 'Check')}
                </button>
              )}
            </form>
          ) : (
            <>
              <h2>{t('Çerçevedeki işaret hangisi?', 'Which sign is in the frame?')}</h2>
              <div className="xp-options">
                {alternatives(index).map((ch) => (
                  <button
                    key={ch}
                    className="f-orkhon"
                    disabled={done}
                    aria-pressed={done ? item.glyph === ch : answer === ch}
                    onClick={() => choose(ch)}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </>
          )}
          <div role="status">
            {done ? (
              <>
                {whole && (
                  <p>
                    {revealed
                      ? t('Okuma gösterildi', 'Reading revealed')
                      : outcome === 'keyboard'
                        ? t(
                            'Klavye yazımı kabul edildi. Çevriyazıyı karşılaştır.',
                            'Keyboard spelling accepted. Compare the transcription.',
                          )
                        : outcome === 'exact'
                          ? t('Doğru', 'Correct')
                          : t(
                              'Yazdığın biçimi aşağıdaki okumayla karşılaştır.',
                              'Compare your answer with the reading below.',
                            )}
                  </p>
                )}
                <strong>
                  {item.word} · {item.gloss[lang]}
                </strong>
                <small>
                  {item.glyph} · {item.code} · {item.name}
                </small>
                <a className="xp-source" href={item.id}>
                  {t('Satırda incele', 'Inspect in context')}
                </a>
              </>
            ) : whole ? (
              <p>
                {t(
                  'Sözcüğü sağdan sola oku. ŋ için ng yazabilirsin.',
                  'Read right to left. You can type ng for ŋ.',
                )}
              </p>
            ) : (
              <p>
                {answer
                  ? t(
                      'Çizgilerin yönüne bakıp tekrar dene.',
                      'Check the direction of the strokes and try again.',
                    )
                  : t(
                      'Yazıtın belirginleştirilmiş kopyasındaki biçimi seç.',
                      'Match the shape on the enhanced reproduction of the inscription.',
                    )}
              </p>
            )}
          </div>
          {done ? (
            <button className="btn primary" onClick={() => move(1)}>
              {whole ? t('Sıradaki sözcük', 'Next word') : t('Sıradaki işaret', 'Next sign')}
            </button>
          ) : (
            <button className="btn ghost" onClick={() => reveal(true)}>
              {t('Yanıtı göster', 'Reveal')}
            </button>
          )}
        </section>
      </div>
      {done && (
        <div className="sign-study">
          <strong>
            {t('Aynı işaret', 'Same sign')} · <bdi className="f-orkhon">{item.glyph}</bdi> ·{' '}
            {same.length}
          </strong>
          <p>
            {t(
              'Aynı levhadaki biçimleri karşılaştır. Bir kesite dokunarak sözcüğü satırda aç.',
              'Compare the shapes on this plate. Open any crop to see the word in context.',
            )}
          </p>
          <div className="occurrences">
            {same.map((o) => (
              <a key={o.id} href={o.id} aria-current={o.id === item.id ? 'true' : undefined}>
                <svg aria-hidden="true" viewBox={o.box.join(' ')}>
                  <image
                    href={media('/' + o.page.image + '.webp')}
                    width={o.page.width}
                    height={o.page.height}
                  />
                </svg>
                <span>{o.word}</span>
                <small>{o.ref.split(' ·')[0]}</small>
              </a>
            ))}
          </div>
          <Modern word={item.word} lang={lang} />
        </div>
      )}
      <div className="xp-jump">
        {linesForDrill.map((l) => (
          <button key={l.ref} onClick={() => go(l.i)} aria-pressed={l.ref === item.ref}>
            {l.ref}
          </button>
        ))}
      </div>
    </>
  )
}

const linesForDrill = Array.from(new Set(targets.map((o) => o.ref)), (ref) => ({
  ref,
  i: targets.findIndex((o) => o.ref === ref),
}))

export default function Explore({
  lang,
  section,
  focus,
  position,
}: {
  lang: Lang
  section: string
  focus: string
  position?: string
}) {
  const t = tr(lang)
  const parts = [
    ['', t('Kil üzerine yazı', 'Writing on clay')],
    ['signs', t('İşareti tanı', 'Recognize signs')],
    ['books', t('Kitaplar', 'Books')],
    ['archive', t('Metin arşivi', 'Text archive')],
  ] as const
  const [visited, visit] = useState(section === 'archive')
  useEffect(() => {
    if (section === 'archive') visit(true)
  }, [section])
  const active = parts.find((p) => p[0] === section) ?? parts[0]
  useEffect(() => {
    document.title = active[1] + ' · Yazı Atlası'
  }, [active[1]])
  return (
    <article className="explore">
      <div className="xp-top">
        <a className="xp-source" href={section === 'signs' ? '#/read' : '#/collection'}>
          {section === 'signs' ? t('Alıştırmalar', 'Practice') : t('Koleksiyon', 'Collection')}
        </a>
        {section === 'books' && !focus && (
          <a className="xp-source" href="#/discover/books/catalogue">
            <ScanSearch size={16} />
            {t('Katalogda ara', 'Search catalogue')}
          </a>
        )}
      </div>
      <h1>{active[1]}</h1>
      {(visited || section === 'archive') && (
        <div hidden={section !== 'archive'}>
          <Suspense fallback={<p>…</p>}>
            <Archive
              lang={lang}
              visible={section === 'archive'}
              seed={section === 'archive' ? focus : ''}
              query={section === 'archive' && focus === 'search' ? decodeTerm(position) : ''}
            />
          </Suspense>
        </div>
      )}
      {section === 'archive' ? null : section === 'books' ? (
        <Suspense fallback={<p>…</p>}>
          <Books lang={lang} focus={focus} position={position} />
        </Suspense>
      ) : section === 'signs' ? (
        <FindSign lang={lang} />
      ) : (
        <Clay key={focus + ':' + position} lang={lang} focus={focus} position={position} />
      )}
    </article>
  )
}
