import { useState, useEffect, useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Bookmark,
  FileText,
  Search,
  Library,
  BookOpen,
} from 'lucide-react'
import { type Lang, tr } from './data'
import { decodeTerm } from './library'
import { markDocument, preference, remember } from './readingPlace'
import { readCompressed } from './discovery'
import {
  heading,
  fold,
  filterBooks,
  pageNumber,
  recordUrl,
  shelfPath,
  validCatalogue,
  volumeTitle,
  volumeUrl,
  type Book,
  type Volume,
} from './books'
import books from '../content/books.json' with { type: 'json' }
import { inventory } from './leafPhotos'
import './books.css'

const present = (path: string) => Object.hasOwn(inventory, 'press/' + path)
const full = present('catalog.json.gz')
const featured = books.focus
const preview = (id: number) => present(id + '.png')
const num = (value: number, lang: Lang) => value.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')
const lastKey = 'press.position.1'

function Source({ id }: { id: number }) {
  return (
    <a className="xp-source" target="_blank" rel="noreferrer" href={recordUrl(id)}>
      Project Gutenberg · {id} <ExternalLink size={15} />
    </a>
  )
}
function Rights({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <div className="press-rights">
      <a href="https://www.gutenberg.org/policy/license.html" target="_blank" rel="noreferrer">
        {t('Kullanım koşulları', 'Terms of use')} · Project Gutenberg <ExternalLink size={14} />
      </a>
      <p lang="en">
        This eBook is for the use of anyone anywhere in the United States and most other parts of
        the world at no cost and with almost no restrictions whatsoever. You may copy it, give it
        away or re-use it under the terms of the{' '}
        <a href="https://www.gutenberg.org/policy/license.html" target="_blank" rel="noreferrer">
          Project Gutenberg License
        </a>{' '}
        included with this eBook or online at www.gutenberg.org. If you are not located in the
        United States, you’ll have to check the laws of the country where you are located before
        using this ebook.
      </p>
    </div>
  )
}
function Heading({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const [index, set] = useState(() => {
    const saved = Number(preference('heading.57943'))
    return Number.isInteger(saved) && heading[saved] ? saved : 0
  })
  useEffect(() => {
    markDocument(volumeUrl(57943))
    remember('heading.57943', String(index))
  }, [index])
  const [test, quiz] = useState(false)
  const [input, type] = useState('')
  const [result, check] = useState('')
  const [x, right, old, meaning, trMeaning] = heading[index]
  const shown = !test || !!result
  const go = (i: number) => {
    set(i)
    type('')
    check('')
  }
  const framed = present('headline.png')
  useEffect(() => {
    const strip = document.querySelector<HTMLElement>('.blackletter')
    if (strip) strip.scrollLeft = ((x + right) * strip.scrollWidth) / 1600 - strip.clientWidth / 2
  }, [x, right])
  return (
    <section className="early-study">
      <a className="xp-source" href={shelfPath}>
        <ChevronLeft size={16} />
        {t('Kitaplara dön', 'Back to books')}
      </a>
      <div className="xp-caption">
        <span>
          Westminster · 1496　/　{t('Londra, 1880 tıpkıbasımı', 'London, 1880 facsimile')}
        </span>
        <button
          className="xp-button"
          disabled={!framed}
          aria-pressed={test}
          onClick={() => {
            quiz(!test)
            go(index)
          }}
        >
          {test ? t('Rehberli okuma', 'Read with hints') : t('Kendini dene', 'Test yourself')}
        </button>
      </div>
      <h2>{t('Gotik yazıyla bir başlık', 'A heading in blackletter')}</h2>
      {framed ? (
        <div className="blackletter" tabIndex={0}>
          <svg
            viewBox="0 0 800 45"
            role="group"
            aria-label={t('Tıpkıbasım başlığı', 'Facsimile heading')}
          >
            <image href="/press/headline.png" width="800" height="45" />
            {heading.map(([a, b], i) => (
              <rect
                key={i}
                x={a}
                width={b - a}
                height={45}
                role="button"
                tabIndex={0}
                aria-pressed={i === index}
                aria-label={t('Sözcük ', 'Word ') + (i + 1)}
                onClick={() => go(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    go(i)
                  }
                }}
              />
            ))}
          </svg>
        </div>
      ) : (
        <p>
          {t(
            'Gutenberg sayfasından çevrimiçi baskıyı aç. 1. sayfadaki başlığı aşağıdaki sözcüklerle karşılaştır.',
            'Open the online edition on Gutenberg and compare the heading on page 1 with these words.',
          )}{' '}
          <Source id={57943} />
        </p>
      )}
      <div className="xp-grid">
        <section className="xp-panel">
          <div className="xp-step">
            <span>
              {t('Sözcük', 'Word')} {index + 1} / {heading.length}
            </span>
            <div>
              <button
                onClick={() => go((index + heading.length - 1) % heading.length)}
                aria-label={t('Önceki', 'Previous')}
              >
                <ChevronLeft />
              </button>
              <button
                onClick={() => go((index + 1) % heading.length)}
                aria-label={t('Sonraki', 'Next')}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          {framed && (
            <svg
              className="word-lens"
              viewBox={[x - 4, -5, right - x + 8, 55].join(' ')}
              role="img"
              aria-label={t('Seçili sözcük', 'Selected word')}
            >
              <defs>
                <clipPath id="cut-word">
                  <rect x={x} y="0" width={right - x} height="45" />
                </clipPath>
              </defs>
              <image clipPath="url(#cut-word)" href="/press/headline.png" width="800" height="45" />
            </svg>
          )}
          {test && !shown && (
            <form
              className="read-type"
              onSubmit={(e) => {
                e.preventDefault()
                const word = input
                  .trim()
                  .replace(/^¶\\s*/, '')
                  .replace(/\\.$/, '')
                  .toLowerCase()
                if (word) check(word === old.replace('¶ ', '').toLowerCase() ? 'ok' : 'miss')
              }}
            >
              <label htmlFor="old-spelling">
                {t(
                  'Gördüğün yazımı gir. Noktalamayı atla.',
                  'Type the printed spelling. Skip punctuation.',
                )}
              </label>
              <input
                id="old-spelling"
                value={input}
                onChange={(e) => type(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
              <button className="btn primary" disabled={!input.trim()}>
                {t('Kontrol et', 'Check')}
              </button>
              <button type="button" className="btn ghost" onClick={() => check('reveal')}>
                {t('Yanıtı göster', 'Reveal')}
              </button>
            </form>
          )}
          <div role="status">
            {shown && (
              <>
                {result === 'ok' && <p>{t('Doğru', 'Correct')}</p>}
                {result === 'miss' && (
                  <p>
                    {t('Senin yazımın', 'Your spelling')} · {input}
                  </p>
                )}
                <h2>
                  {old} → {meaning}
                </h2>
                {lang === 'tr' && <strong>{trMeaning}</strong>}
                <p>
                  {t(
                    'Aynı başlıkta y harfinin geçtiği yerleri izle. Son sözcükteki Angle burada olta anlamında.',
                    'Notice where y appears in this heading. The last word, Angle, refers to fishing tackle here.',
                  )}
                </p>
                <button className="btn primary" onClick={() => go((index + 1) % heading.length)}>
                  {index === heading.length - 1
                    ? t('Başa dön', 'Start over')
                    : t('Sıradaki sözcük', 'Next word')}
                </button>
              </>
            )}
          </div>
        </section>
        <div className="print-side">
          {framed && (
            <img
              src="/press/angler.png"
              alt={t('Oltasıyla balık tutan adam', 'Woodcut of an angler')}
            />
          )}
          {(!test || (index === heading.length - 1 && shown)) && (
            <>
              <b>¶ Here begynnyth the treatyse of fysshynge wyth an Angle.</b>
              <p>
                {t(
                  'Burada oltayla balık tutma üzerine inceleme başlar.',
                  'Here begins the treatise on fishing with a rod.',
                )}
              </p>
            </>
          )}
          <small>
            Wynkyn de Worde · 1496 <br />
            Elliot Stock · 1880 · {t('s. 1', 'p. 1')}
          </small>
          <Source id={57943} />
        </div>
      </div>
      <Rights lang={lang} />
    </section>
  )
}

function VolumeReader({ lang, vol, position }: { lang: Lang; vol: Volume; position?: string }) {
  const t = tr(lang)
  const id = vol.id
  const page = pageNumber(position, vol)
  const available = present(id + '.pdf')
  const url = '/press/' + id + '.pdf#page=' + page
  const [pages, load] = useState<string[]>([])
  const [error, fail] = useState(false)
  const [retry, again] = useState(0)
  const [q, type] = useState('')
  const [mark, save] = useState(() => preference('book.' + id))
  const hits = useMemo(() => {
    const query = fold(q.trim())
    return !query
      ? []
      : pages.flatMap((text, i) => {
          const offset = fold(text).indexOf(query)
          return offset < 0
            ? []
            : [
                {
                  n: i + 1,
                  snippet:
                    (offset > 55 ? '…' : '') +
                    text.slice(Math.max(0, offset - 55), offset + query.length + 70) +
                    '…',
                },
              ]
        })
  }, [q, pages])
  useEffect(() => {
    if (!available) return
    const controller = new AbortController()
    fail(false)
    readCompressed('/press/' + id + '.json.gz', controller.signal)
      .then((rows) => {
        if (
          !Array.isArray(rows) ||
          rows.length !== vol.pages ||
          !rows.every((v) => typeof v === 'string')
        )
          throw Error()
        if (!controller.signal.aborted) load(rows)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [id, available, retry, vol.pages])
  useEffect(() => {
    if (available) {
      remember(lastKey, id + '/' + page)
      markDocument(volumeUrl(id, page))
    }
  }, [id, page, available])
  return (
    <section className="volume">
      <a href={shelfPath} className="xp-source">
        <ChevronLeft size={16} />
        {t('Kitaplara dön', 'Back to books')}
      </a>
      <h2>{volumeTitle(id)}</h2>
      <p>
        {vol.year} · {vol[lang]} · {vol.pages} {t('sayfa', 'pages')}
      </p>
      <div className="volume-actions">
        {available && (
          <a href={url} target="_blank" className="btn primary" rel="noreferrer">
            <FileText size={17} />
            {t('PDF aç', 'Open PDF')} · {page} · {(vol.bytes / 1e6).toFixed(1)} MB
          </a>
        )}
        <Source id={id} />
      </div>
      {available ? (
        <div className="xp-grid">
          <div className="xp-panel">
            <div className="xp-step">
              <form
                key={page}
                onSubmit={(e) => {
                  e.preventDefault()
                  location.hash = volumeUrl(id, Number(new FormData(e.currentTarget).get('page')))
                }}
              >
                <input
                  aria-label={t('Sayfa', 'Page')}
                  type="number"
                  min="1"
                  max={vol.pages}
                  name="page"
                  required
                  defaultValue={page}
                />{' '}
                / {vol.pages} <button>{t('Git', 'Go')}</button>
              </form>
              <div>
                <button
                  title={t('Yer imi', 'Bookmark')}
                  aria-label={t('Yer imi', 'Bookmark')}
                  aria-pressed={mark === String(page)}
                  onClick={() => {
                    const next = mark === String(page) ? '' : String(page)
                    save(next)
                    remember('book.' + id, next)
                  }}
                >
                  <Bookmark />
                </button>
                <button
                  aria-label={t('Önceki', 'Previous')}
                  disabled={page === 1}
                  onClick={() => (location.hash = volumeUrl(id, page - 1))}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label={t('Sonraki', 'Next')}
                  disabled={page === vol.pages}
                  onClick={() => (location.hash = volumeUrl(id, page + 1))}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            {mark && (
              <a className="xp-source" href={volumeUrl(id, pageNumber(mark, vol))}>
                {t('Yer imi', 'Bookmark')} · {pageNumber(mark, vol)}
              </a>
            )}
            {vol.page !== page && (
              <a className="xp-source" href={volumeUrl(id, vol.page)}>
                {t('Seçili bölüm', 'Featured page')} · {vol.page}
              </a>
            )}
            {vol.page === page && preview(id) && (
              <a href={url} target="_blank" rel="noreferrer">
                <img className="sheet" src={'/press/' + id + '.png'} alt={vol[lang]} />
              </a>
            )}
            <div
              key={page}
              className="page-text"
              tabIndex={0}
              lang={books.sample.find((b) => b.id === id)?.lang}
            >
              {pages.length
                ? pages[page - 1] ||
                  t(
                    'Bu sayfanın metin katmanı boş. Görsel için PDF’yi aç.',
                    'This page has no text layer. Open the PDF to view it.',
                  )
                : error
                  ? ''
                  : t('Yükleniyor…', 'Loading…')}
            </div>
            <small>
              {t(
                'PDF sayfa sırası. Arama metni otomatik çıkarıldı. Harfleri, çizimleri ve satırları PDF’den doğrula.',
                'PDF page order. Search text was extracted automatically. Check lettering, diagrams and line breaks in the PDF.',
              )}
            </small>
          </div>
          <div className="xp-panel read-type">
            <label htmlFor="within">{t('Kitapta ara', 'Search within this book')}</label>
            <input
              type="search"
              id="within"
              value={q}
              onChange={(e) => type(e.target.value)}
              disabled={!pages.length}
            />
            {error && (
              <button className="btn ghost" onClick={() => again(retry + 1)}>
                {t('Metni tekrar yükle', 'Retry text')}
              </button>
            )}
            {!q.trim() ? (
              <p>
                {t(
                  'Bir sözcük yaz. Geçtiği sayfalardan birini açarak bağlamı incele.',
                  'Enter a word and open a matching page to see its context.',
                )}
              </p>
            ) : (
              <>
                <small role="status">
                  {hits.length} {t('sayfa', 'pages')}
                </small>
                <div className="page-results">
                  {hits.map((h) => (
                    <a
                      key={h.n}
                      href={volumeUrl(id, h.n)}
                      aria-current={h.n === page ? 'page' : undefined}
                    >
                      <b>{h.n}</b> {h.snippet}
                    </a>
                  ))}
                </div>
              </>
            )}
            <p>
              {t(
                'Bu tarihî baskılarda eski terimler ve bugün değişmiş yorumlar bulunabilir.',
                'Historical editions may use older terminology and interpretations that have since changed.',
              )}
            </p>
          </div>
        </div>
      ) : (
        <p>
          {t(
            'Gutenberg kaydında diğer biçimlerden PDF’yi seçip şu sayfayı aç',
            'Choose PDF in other formats on the Gutenberg record, then go to page',
          )}{' '}
          {vol.page}.
        </p>
      )}
      {available && <Rights lang={lang} />}
    </section>
  )
}

function Catalogue({
  lang,
  initial = '',
  expanded = false,
}: {
  lang: Lang
  initial?: string
  expanded?: boolean
}) {
  const t = tr(lang)
  const [mode, pick] = useState(expanded ? 'all' : 'featured')
  const [all, set] = useState<Book[]>([])
  const [query, type] = useState(initial)
  const [applied, search] = useState(initial)
  const [language, select] = useState('')
  const [count, more] = useState(12)
  const [error, fail] = useState(false)
  const [retry, again] = useState(0)
  const expand = mode !== 'featured' && full && !all.length
  useEffect(() => {
    if (!expand) return
    const controller = new AbortController()
    fail(false)
    readCompressed('/press/catalog.json.gz', controller.signal)
      .then((data) => {
        if (!validCatalogue(data)) throw Error()
        if (!controller.signal.aborted) set(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [expand, retry])
  const source = mode === 'featured' ? books.sample : full ? all : books.sample
  const shown = useMemo(
    () => filterBooks(source, applied, mode, language),
    [source, mode, language, applied],
  )
  const codes = useMemo(
    () =>
      Array.from(new Set(source.flatMap((b) => b.lang.split('; '))))
        .filter(Boolean)
        .sort(),
    [source],
  )
  const locale = new Intl.DisplayNames([lang], { type: 'language' })
  const label = (s: string) => {
    try {
      return locale.of(s) || s
    } catch {
      return s
    }
  }
  return (
    <section className="archive press-archive" id="press-catalogue">
      <h2>{t('Kitap kataloğu', 'Book catalogue')}</h2>
      <div className="study-switch">
        {[
          ['featured', t('Seçki', 'Curated')],
          ['all', t('Tümü', 'All') + ' · ' + num(full ? books.total : books.sample.length, lang)],
          [
            'pdf',
            'PDF · ' + num(full ? books.pdf : books.sample.filter((b) => b.pdf).length, lang),
          ],
          ['early', t('1800’e dek eserler', 'Early works to 1800')],
        ].map(([id, title]) => (
          <button
            className="xp-button"
            key={id}
            aria-pressed={id === mode}
            onClick={() => {
              pick(id)
              more(12)
              search(query)
              if (id === 'featured') select('')
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          more(12)
          search(query)
          if (query.trim() && mode === 'featured') pick('all')
        }}
      >
        <select
          aria-label={t('Dil', 'Language')}
          value={language}
          onChange={(e) => {
            select(e.target.value)
            more(12)
          }}
        >
          <option value="">{t('Tüm diller', 'All languages')}</option>
          {codes.map((c) => (
            <option key={c} value={c}>
              {label(c)} · {c}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label={t('Kitap ara', 'Search books')}
          placeholder={t('Eser, yazar veya numara', 'Title, author or number')}
          onChange={(e) => {
            type(e.target.value)
            if (!e.target.value) search('')
          }}
          value={query}
        />
        <button className="btn primary">
          <Search size={16} />
          {t('Ara', 'Search')}
        </button>
      </form>
      <small>
        {t(
          'PDF etiketi katalogda bir PDF dosyası bulunduğunu gösterir. 1800 filtresi eserin konu etiketine dayanır. Baskı daha geç olabilir.',
          'PDF means the catalogue lists a PDF file. The 1800 filter uses a subject heading. The edition may be later.',
        )}{' '}
        {full
          ? t('İlk tam arama yaklaşık 3,4 MB indirir.', 'The first full search uses about 3.4 MB.')
          : t('Bu sürüm seçkiyi içerir.', 'This edition includes the curated selection.')}
      </small>
      {expand ? (
        error ? (
          <button className="btn ghost" onClick={() => again(retry + 1)}>
            {t('Kataloğu tekrar yükle', 'Retry catalogue')}
          </button>
        ) : (
          <p role="status">{t('Katalog açılıyor…', 'Opening catalogue…')}</p>
        )
      ) : (
        <>
          <p role="status">
            {num(shown.length, lang)} {t('kayıt', 'entries')}
            {applied ? ' · ' + applied : ''}
          </p>
          <div className="archive-grid">
            {shown.slice(0, count).map((b) => {
              const v = featured.find((f) => f.id === b.id)
              return (
                <article key={b.id} className="archive-entry">
                  <div className="archive-label">
                    {b.lang} · #{b.id}
                    {b.pdf ? ' · PDF' : ''}
                  </div>
                  <h3 dir="auto">{b.title}</h3>
                  <small>{b.author}</small>
                  {v && full && (
                    <a className="xp-source" href={volumeUrl(b.id)}>
                      <BookOpen size={15} />
                      {t('Atlas’ta oku', 'Read in Atlas')}
                    </a>
                  )}
                  {b.id === 57943 && (
                    <a className="xp-source" href={volumeUrl(b.id)}>
                      {t('Başlığı oku', 'Read heading')}
                    </a>
                  )}
                  <Source id={b.id} />
                </article>
              )
            })}
          </div>
          {count < shown.length && (
            <button className="btn ghost" onClick={() => more(count + 12)}>
              {t('Daha fazla', 'Show more')}
            </button>
          )}
        </>
      )}
      <small>
        <a
          href="https://www.gutenberg.org/ebooks/offline_catalogs"
          target="_blank"
          rel="noreferrer"
        >
          Project Gutenberg · CSV / RDF
        </a>{' '}
        ·{' '}
        {t(
          'Kitap kayıtları metin arşivinden ayrı tutulur.',
          'Book metadata is separate from the text archive.',
        )}
      </small>
    </section>
  )
}

export default function Books({
  lang,
  focus,
  position,
}: {
  lang: Lang
  focus: string
  position?: string
}) {
  const t = tr(lang)
  const selected = featured.find((f) => String(f.id) === focus)
  const headingOpen = focus === '57943'
  const requested = focus === 'search' ? decodeTerm(position) : ''
  const expanded = focus === 'catalogue' || !!requested
  const [previous, last] = preference(lastKey).split('/')
  const resume = featured.find((b) => String(b.id) === previous)
  const [seen, visit] = useState(!selected && !headingOpen)
  useEffect(() => {
    if (!selected && !headingOpen) visit(true)
  }, [focus])
  return (
    <>
      {headingOpen && <Heading lang={lang} />}
      {selected && (
        <VolumeReader key={selected.id} lang={lang} vol={selected} position={position} />
      )}
      {seen && (
        <div hidden={!!selected || headingOpen}>
          {expanded && (
            <a className="xp-source" href={shelfPath}>
              <BookOpen size={16} />
              {t('Seçkiye dön', 'Back to featured books')}
            </a>
          )}
          {!expanded && (
            <>
              <div className="press-lead">
                <div>
                  <div className="archive-label">WESTMINSTER　·　1496</div>
                  <h2>{t('Bir satır gotik yazı', 'One line of blackletter')}</h2>
                  <p>
                    {t(
                      'Bir balıkçılık kitabının ilk satırını çöz. Harfleri büyüt, eski yazımı oku ve bugünkü İngilizceyle karşılaştır.',
                      'Decipher the opening line of an angling book. Enlarge each word and compare it with modern English.',
                    )}
                  </p>
                  <a className="btn primary" href={volumeUrl(57943)}>
                    <BookOpen size={18} />
                    {t('Başlığı oku', 'Read the heading')}
                  </a>
                </div>
                {present('angler.png') && <img src="/press/angler.png" alt="" />}
              </div>
              <div className="xp-caption">
                <span>
                  {featured.length} PDF ·{' '}
                  {num(
                    featured.reduce((s, b) => s + b.pages, 0),
                    lang,
                  )}{' '}
                  {t('sayfa', 'pages')}
                </span>
                <a
                  className="xp-source"
                  href="#press-catalogue"
                  onClick={(e) => {
                    e.preventDefault()
                    document.querySelector('.press-archive')?.scrollIntoView({ block: 'start' })
                  }}
                >
                  <Library size={16} />
                  {t('Katalogda ara', 'Search catalogue')}
                </a>
              </div>
              {resume && full && (
                <a
                  className="xp-source press-resume"
                  href={volumeUrl(resume.id, pageNumber(last, resume))}
                >
                  {t('Devam et', 'Resume')} · {volumeTitle(resume.id)} · {pageNumber(last, resume)}
                </a>
              )}
              <small>
                {t(
                  'Yıllar kaynak baskılara aittir. PDF’ler dijital dizgidir. Çizim ve tıpkıbasım ayrıca belirtilir.',
                  'Dates identify source editions. The PDFs are digital typesettings. Hand copies and facsimiles are labelled separately.',
                )}
              </small>
              <div className="print-grid">
                {featured.map((b) => (
                  <a className="print-card" key={b.id} href={volumeUrl(b.id)}>
                    {preview(b.id) ? (
                      <img loading="lazy" src={'/press/' + b.id + '.png'} alt="" />
                    ) : (
                      <FileText size={26} />
                    )}
                    <div>
                      <small>
                        {b.year}　·　{b.pages} {t('sayfa', 'pages')}
                      </small>
                      <h3>{b.id === 28282 ? 'Egyptian Literature' : volumeTitle(b.id)}</h3>
                      <p>{b[lang]}</p>
                    </div>
                  </a>
                ))}
              </div>
            </>
          )}
          <Catalogue
            key={expanded ? 'query-' + requested : 'featured'}
            lang={lang}
            initial={requested}
            expanded={expanded}
          />
        </div>
      )}
    </>
  )
}
