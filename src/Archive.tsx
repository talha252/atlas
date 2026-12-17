import { clay, clayUrl, sourceTerms } from './clay'
import { useState, useRef, useEffect } from 'react'
import { ExternalLink, Search } from 'lucide-react'
import { type Lang, tr } from './data'
import shelf from '../content/shelf.json' with { type: 'json' }
import {
  includesText,
  normalized,
  loadBlock,
  type Reading,
  type Group,
  type Chunk,
} from './discovery'

const groups: Group[] = shelf.groups
const credits: Record<string, { credit: string; terms: string }> = shelf.credits
const catalog = groups.flatMap((group) => group.sample)
const full = groups.some((g) => g.chunks.length > 0)
const available = (g: Group) => (full ? g.count : g.sample.length)
const total = groups.reduce((n, g) => n + available(g), 0)
const batch = 12
const samples = groups.flatMap((g) => g.sample.slice(0, 1))
const initial = [catalog.find((row) => row.ref === 'P233915')!, ...samples]

function Card({ item, lang }: { item: Reading; lang: Lang }) {
  const t = tr(lang)
  const [open, toggle] = useState(false)
  const plate = clay.find((c) => c.pid === item.ref && item.source === 'CDLI')
  const rtl = ['Hebrew', 'Aramaic', 'Hebrew/Aramaic', 'ar', 'he'].includes(item.lang)
  const label = [item.source, item.ref, item.lang].filter(Boolean).join(' · ')
  return (
    <article className="archive-entry">
      <div className="archive-label">{label}</div>
      {item.title !== item.ref && <h3>{item.title}</h3>}
      <div className="archive-preview" dir={rtl ? 'rtl' : 'auto'}>
        {open
          ? item.reading
          : Array.from(item.reading).slice(0, 150).join('') +
            (item.reading.length > 150 ? '…' : '')}
      </div>
      {open && (
        <div className="archive-record">
          {item.translation && (
            <>
              <strong>{t('Kaynak çevirisi', 'Source translation')}</strong>
              <p dir="auto">{item.translation}</p>
            </>
          )}
          <p>{[item.period, item.place, item.accession].filter(Boolean).join(' · ')}</p>
          <a target="_blank" href={item.url} rel="noreferrer">
            {t('Kaynak kaydı', 'Source record')} <ExternalLink size={15} />
          </a>
          {item.met && (
            <a
              href={'https://www.metmuseum.org/art/collection/search/' + item.met}
              target="_blank"
              rel="noreferrer"
            >
              {t('Olası eşleşme', 'Candidate match')} · The Met {item.met}{' '}
              <ExternalLink size={15} />
            </a>
          )}
          <small>
            {credits[item.source].credit}{' '}
            <a href={credits[item.source].terms} target="_blank" rel="noreferrer">
              {t('Koşullar', 'Terms')}
            </a>
          </small>
        </div>
      )}
      <div className="archive-controls">
        <button aria-expanded={open} onClick={() => toggle(!open)}>
          {open ? t('Kapat', 'Close') : t('Metin ve kaynak', 'Text and source')}
        </button>
        {plate && <a href={clayUrl(plate)}>{t('Görselden oku', 'Read on the image')}</a>}
      </div>
    </article>
  )
}

type Cursor = { group: string; query: string; part: number; offset: number }
export default function Archive({
  lang,
  visible,
  seed,
  query,
}: {
  lang: Lang
  visible: boolean
  seed: string
  query: string
}) {
  const t = tr(lang)
  const numbers = (n: number) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')
  const [group, pick] = useState('all')
  const [q, type] = useState('')
  const [results, show] = useState(initial)
  const [next, setNext] = useState<Cursor | null>(null)
  const [progress, update] = useState('')
  const [tag, describe] = useState<Cursor | null>(null)
  const [error, setError] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (!visible && progress) {
      stop()
      setError(true)
      setNext(tag)
    }
  }, [visible, progress, tag])
  function stop() {
    request.current?.abort()
    update('')
  }
  function reset() {
    stop()
    setError(false)
    setNext(null)
    describe(null)
    type('')
    pick('all')
    show(initial)
  }
  const chosen = groups.filter((g) => group === 'all' || g.key === group)
  const cost = chosen.reduce((n, g) => n + g.chunks.reduce((m, c) => m + c.bytes, 0), 0)
  async function run(cursor: Cursor, append = false) {
    stop()
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    setError(false)
    setNext(null)
    describe(cursor)
    if (!append) show([])
    const q = normalized(cursor.query.trim())
    const blocks = groups
      .filter((g) => cursor.group === 'all' || cursor.group === g.key)
      .flatMap<{
        g: Group
        chunk?: Chunk
      }>((g) =>
        g.chunks.length ? g.chunks.map((chunk) => ({ g, chunk })) : [{ g, chunk: undefined }],
      )
      .filter(
        ({ chunk }) =>
          !chunk ||
          !/^p\d{6}$/.test(q) ||
          (chunk.lo <= q.toUpperCase() && q.toUpperCase() <= chunk.hi),
      )
    const found: Reading[] = []
    let remaining: Cursor | null = null
    try {
      scan: for (let p = cursor.part; p < blocks.length; p++) {
        if (signal.aborted) return
        const { g, chunk } = blocks[p]
        update(p + 1 + ' / ' + blocks.length)
        const rows = chunk ? await loadBlock(chunk, signal) : g.sample
        if (signal.aborted) return
        for (let i = p === cursor.part ? cursor.offset : 0; i < rows.length; i++) {
          if (!includesText(rows[i], q)) continue
          if (found.length === batch) {
            remaining = { ...cursor, part: p, offset: i }
            break scan
          }
          found.push(rows[i])
        }
      }
      if (signal.aborted) return
      show((old) => (append ? [...old, ...found] : found))
      setNext(remaining)
    } catch {
      if (!signal.aborted) {
        setError(true)
        setNext(cursor)
      }
    } finally {
      if (!signal.aborted) update('')
    }
  }
  const start = (key = group, query = q) => run({ group: key, query, part: 0, offset: 0 })
  useEffect(() => {
    if (!visible || !seed) return
    if (seed === 'search' && query) {
      type(query)
      pick('all')
      void start('all', query)
      return
    }
    let term: string
    try {
      term = decodeURIComponent(seed)
    } catch {
      return
    }
    if (!clay.some((o) => o.pid === term) && !Object.values(sourceTerms).includes(term)) return
    type(term)
    pick('sux')
    void start('sux', term)
  }, [seed, visible, query])
  const title = tag
    ? (groups.find((g) => g.key === tag.group)?.[lang] ?? t('Tümü', 'All'))
    : t('Seçme metinler', 'Featured texts')
  return (
    <section className="archive">
      <p>
        {numbers(total)} {full ? t('kayıt', 'records') : t('örnek kayıt', 'sample records')} ·{' '}
        {t(
          'Tabletler, yazıtlar, papirüsler ve ayetler. Kaynak yazımları ve eksik bölümler korunur.',
          'Tablets, inscriptions, papyri and verses. Search the edited readings and check gaps against the source.',
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void start()
        }}
      >
        <select
          aria-label={t('Derlem', 'Collection')}
          value={group}
          onChange={(e) => {
            const key = e.target.value
            pick(key)
            void start(key, q)
          }}
        >
          <option value="all">{t('Tüm derlemler', 'All collections')}</option>
          {groups.map((g) => (
            <option key={g.key} value={g.key}>
              {g[lang]} · {numbers(available(g))}
            </option>
          ))}
        </select>
        <input
          type="search"
          dir="auto"
          aria-label={t('Arşivde ara', 'Search archive')}
          value={q}
          onChange={(e) => type(e.target.value)}
          placeholder={t('Sözcük, yer veya kayıt numarası', 'Word, place or record ID')}
        />
        <button className="btn primary">
          <Search size={18} />
          {t('Ara', 'Search')}
        </button>
      </form>
      <div className="archive-controls examples">
        {(
          [
            ['sux', 'P233915'],
            ['heb', 'בראשית'],
            ['ar', 'محمد'],
            ['sic', 'Zethi'],
          ] as const
        ).map(([key, term]) => (
          <button
            key={term}
            onClick={() => {
              pick(key)
              type(term)
              void start(key, term)
            }}
          >
            {term}
          </button>
        ))}
        <button onClick={reset}>{t('Temizle', 'Reset')}</button>
      </div>
      {full && (
        <small>
          {t(
            'Bölümler gerektiğinde yüklenir. Seçili kapsamda bir arama en fazla',
            'Blocks load on demand. Searching this selection may use up to',
          )}{' '}
          {(cost / 1000000).toFixed(2)} MB{t(' veri kullanır.', '.')}
        </small>
      )}
      <details className="xp-notes">
        <summary>{t('Kaynaklar ve metin işaretleri', 'Sources and editorial marks')}</summary>
        <p>
          {t(
            'Arama için sadeleştirilmiş metinler. Köşeli parantez tamamlama veya kaybı, yuvarlak parantez açılımı gösterebilir. Çeviriler kısmi olabilir. Kayıt sayısı eser sayısından farklıdır. Çivi yazısı verisi CDLI’nin 2022 dökümünden.',
            'These are simplified search texts. Brackets can mark restoration or loss and parentheses can indicate an expansion. Translations may be partial. Records can share an object. Cuneiform texts are from the 2022 CDLI snapshot.',
          )}
        </p>
        {Object.entries(credits).map(([key, c]) => (
          <p key={key}>
            {c.credit}{' '}
            <a target="_blank" href={c.terms} rel="noreferrer">
              {key} <ExternalLink size={14} />
            </a>
          </p>
        ))}
      </details>
      <div className="xp-caption" aria-live="polite">
        <span>
          {progress
            ? t('Taranıyor', 'Searching') + ' · ' + progress
            : title +
              (tag?.query.trim() ? ' · ' + tag.query : '') +
              ' · ' +
              numbers(results.length)}
        </span>
        {progress && (
          <button
            className="xp-button"
            onClick={() => {
              stop()
              setNext(tag)
              setError(true)
            }}
          >
            {t('Durdur', 'Stop')}
          </button>
        )}
      </div>
      {error && (
        <p role="alert">
          {t(
            'Tarama tamamlanmadı. Bağlantını kontrol edip yeniden deneyebilirsin.',
            'Search incomplete. Check the connection and retry.',
          )}
        </p>
      )}
      {!error && !progress && !results.length && (
        <p role="status">
          {t('Eşleşme yok. Başka bir yazım dene.', 'No matches. Try another spelling.')}
        </p>
      )}
      <div className="archive-grid">
        {results.map((item) => (
          <Card key={item.id} item={item} lang={lang} />
        ))}
      </div>
      {!tag && !progress && (
        <button type="button" className="btn ghost" onClick={() => void start()}>
          {t('Tüm kayıtları tara', 'Browse all records')}
        </button>
      )}
      {next && !progress && (
        <button type="button" className="btn ghost" onClick={() => void run(next, true)}>
          {error ? t('Yeniden dene', 'Retry') : t('Daha fazla göster', 'Show more')}
        </button>
      )}
    </section>
  )
}
