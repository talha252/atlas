import { ProgressLink } from './ProgressLink'
import { version } from '../package.json'
import { linksInNote, word, lookup } from './roots'
import { media } from './media'
import { resumeUrl } from './readingPlace'
import { edition, entries, reviewState, urlOf, hasScan } from './facsimiles'
import { useRef, useState } from 'react'
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  CircleCheck,
  Download,
  FileText,
  ScanSearch,
  History,
  NotebookPen,
  Network,
  RotateCcw,
  Upload,
} from 'lucide-react'
import { cases, sources, tr, type Lang } from './data'
import { stageBackup, StalePreview, type Journal } from './journal'
import { prompts } from './legacy'
import './notebook.css'

type Props = { lang: Lang; journal: Journal; open: (id: string) => void }

function download(text: string, format: 'json' | 'md') {
  const a = document.createElement('a')
  const mime = format === 'json' ? 'application/json' : 'text/markdown'
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }))
  a.href = url
  a.download = 'yazi-atlasi-' + new Date().toISOString().slice(0, 10) + '.' + format
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function markdown(lang: Lang, journal: Journal) {
  const t = tr(lang)
  const data = journal.data
  const lines = [
    '# Yazı Atlası · ' + t('Defterim', 'My notebook'),
    '',
    t('Koleksiyon sürümü', 'Collection version') + ' ' + data.collection,
  ]
  for (const item of savedRecords(journal)) {
    const { entry, region, id, notes, attempts } = item
    if (region) {
      const { o, r } = region
      lines.push(
        '',
        '## ' + o.title[lang] + ' · ' + r.latin,
        '',
        o.ref + ' · ' + r.loc[lang],
        '',
        [r.glyph, r.latin, r.gloss[lang]].filter(Boolean).join(' · '),
        '',
        [o.language[lang], o.medium[lang], o.period[lang], o.place[lang]].join(' · '),
        '',
        t('Görüntü sürümü', 'Image edition') +
          ' ' +
          edition +
          ' · `' +
          id +
          '` · `' +
          urlOf(o, r) +
          '`',
        '',
      )
    } else {
      lines.push('', '## ' + entry.title[lang], '', entry.locator[lang], '')
    }
    for (const note of notes)
      lines.push(
        note.text
          .split(/\r\n?|\n/)
          .map((s) => '    ' + s)
          .join('\n'),
        '',
      )
    if (region) {
      const { o, schedule } = region
      if (attempts.length) {
        const total = t('Deneme sayısı', 'Attempts') + ' ' + schedule.total
        const stage = t('Aşama', 'Stage') + ' ' + schedule.stage + '/3'
        lines.push(total + ' · ' + stage, '')
      }
      lines.push(
        '### ' + t('Kaynaklar', 'Sources'),
        '',
        o.credit,
        '',
        o.rights[lang],
        '',
        o.warning[lang],
        '',
      )
      for (const ref of o.links) {
        const label = ref.label.replace(/[\[\]]/g, '\\$&')
        lines.push('- [' + label + '](<' + ref.url + '>)')
      }
    } else {
      if (attempts.length) {
        const solved = journal.completed(id) + '/' + entry.checks.length
        lines.push(t('Çözülen sorular', 'Solved checks') + ' ' + solved, '')
      }
      lines.push('### ' + t('Kaynaklar', 'Sources'), '')
      for (const key of entry.refs) {
        const ref = sources[key]
        lines.push('- [' + ref.label + ' · ' + ref.locator + '](' + ref.url + ')')
      }
    }
  }
  for (const record of archivedRecords(journal)) {
    lines.push('', '## ' + t('Eski kayıt', 'Legacy record') + ' · ' + record.id, '')
    for (const note of record.notes)
      lines.push(...note.text.split(/\r\n?|\n/).map((line) => '    ' + line), '')
    lines.push(t('Eşleşmeyen yanıtlar', 'Unmatched attempts') + ' ' + record.attempts.length, '')
  }
  return lines.join('\n') + '\n'
}

function Backup({ journal, lang }: Omit<Props, 'open'>) {
  const t = tr(lang)
  const file = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<ReturnType<typeof stageBackup> | null>(null)
  const [state, setState] = useState<
    'idle' | 'reading' | 'error' | 'saving' | 'failed' | 'stale' | 'merged'
  >('idle')
  const data = journal.data
  const busy = state === 'reading' || state === 'saving'
  const noNotes = !(data.attempts.length || data.bookmarks.length || data.notes.length)
  const empty = noNotes && !data.learning?.length

  async function prepare(input: File) {
    setPreview(null)
    setState('reading')
    try {
      setPreview(stageBackup(data, JSON.parse(await input.text())))
      setState('idle')
    } catch {
      setState('error')
    }
  }

  async function confirm() {
    if (!preview) return
    setState('saving')
    setPreview(null)
    try {
      await journal.merge(preview)
      setState('merged')
    } catch (error) {
      setState(error instanceof StalePreview ? 'stale' : 'failed')
    }
  }
  const added = preview?.added

  return (
    <aside className="jn-backup">
      <h2>{t('Defter yedeği', 'Notebook backup')}</h2>
      <p>
        {t(
          'JSON yedeği defteri, okuma geçmişini ve gönderdiğin yanıtları içerir. Taslaklar ve yedi günlük alıştırma takvimi bu tarayıcıda kalır.',
          'The JSON backup includes your notebook, reading history and submitted answers. Drafts and the seven-day practice schedule stay in this browser.',
        )}
      </p>
      <button
        type="button"
        disabled={empty}
        onClick={() => download(JSON.stringify(data, null, 2), 'json')}
      >
        <Download size={18} />
        {t('Yedeği indir', 'Download backup')}
      </button>
      <button
        type="button"
        disabled={busy || journal.warning}
        onClick={() => file.current?.click()}
      >
        <Upload size={18} />
        {t('Yedek yükle', 'Import backup')}
      </button>
      <input
        ref={file}
        hidden
        type="file"
        accept="application/json,.json"
        aria-label={t('JSON dosyası seç', 'Select a JSON file')}
        onChange={(e) => {
          const selected = e.target.files?.[0]
          e.target.value = ''
          if (selected) void prepare(selected)
        }}
      />
      <button
        type="button"
        disabled={noNotes}
        onClick={() => download(markdown(lang, journal), 'md')}
      >
        <FileText size={18} />
        {t('Markdown olarak indir', 'Download Markdown')}
      </button>
      {journal.rollback && (
        <button
          type="button"
          className="jn-rollback"
          disabled={busy}
          onClick={() => download(JSON.stringify(journal.rollback, null, 2), 'json')}
        >
          <History size={18} />
          {t('Birleştirme öncesi yedeği indir', 'Download pre-merge backup')}
        </button>
      )}
      <div role="status" aria-live="polite">
        {state === 'reading' && <p>{t('Dosya inceleniyor…', 'Checking file…')}</p>}
        {state === 'saving' && <p>{t('Kayıtlar doğrulanıyor…', 'Verifying saved records…')}</p>}
        {state === 'stale' && (
          <p className="jn-alert jn-stale" role="alert">
            {t(
              'Önizlemeden sonra defter değişti. Yedek birleştirilmedi. Açık notlarını kaydet, sayfayı yenile ve dosyayı yeniden seç.',
              'Your notebook changed after the preview. No merge was made. Save any open notes, reload the page and select the file again.',
            )}
          </p>
        )}
        {state === 'failed' && (
          <p className="jn-alert" role="alert">
            {t(
              'Birleştirme kaydedilemedi. Depolama alanını kontrol et ve güncel defterle yeniden dene.',
              'Merge was not saved. Check browser storage and retry with the latest notebook.',
            )}
          </p>
        )}
        {state === 'error' && (
          <p className="jn-alert">
            {t(
              'Yedek geçersiz veya farklı bir sürüme ait. Kayıtlar değişmedi.',
              'Invalid or incompatible backup. Your notebook is unchanged.',
            )}
          </p>
        )}
        {state === 'merged' && (
          <p className="jn-ok">{t('Kayıtlar birleştirildi.', 'Notebook merged.')}</p>
        )}
        {added && (
          <div className="jn-preview">
            <strong>{t('Eklenecek kayıtlar', 'New records')}</strong>
            <p>
              {added.marks} {t('yer imi', 'bookmarks')} · {added.notes} {t('not', 'notes')} ·{' '}
              {added.attempts} {t('yanıt', 'answers')}
              {added.learning !== undefined && <> · {added.learning} {t('öğrenme kaydı', 'learning records')}</>}
            </p>
            <p>
              {t(
                'Farklı notlar ayrı kopyalar olarak saklanır.',
                'Different notes are kept as separate copies.',
              )}
            </p>
            <button type="button" className="jn-confirm" onClick={confirm}>
              {t('Birleştir', 'Merge')}
            </button>
            <button type="button" onClick={() => setPreview(null)}>
              {t('Vazgeç', 'Cancel')}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

function archivedRecords({ data }: Journal) {
  const attempts = data.attempts.filter((a) => prompts.toCurrent(a.id, a.checkIndex) < 0)
  const notes = data.notes.filter((n) => !prompts.present(n.id))
  const ids = new Set([
    ...data.bookmarks.filter((id) => !prompts.present(id)),
    ...notes.map((n) => n.id),
    ...attempts.map((a) => a.id),
  ])
  return [...ids].map((id) => ({
    id,
    notes: notes.filter((n) => n.id === id),
    attempts: attempts.filter((a) => a.id === id),
  }))
}

function savedRecords(journal: Journal) {
  const { data } = journal
  const active = new Set([
    ...data.bookmarks,
    ...data.notes.map((n) => n.id),
    ...data.attempts.map((a) => a.id),
  ])
  const activity = (id: string) => ({
    id,
    marked: journal.has(id),
    notes: data.notes.filter((n) => n.id === id),
    attempts: journal.activeAttempts.filter((a) => a.id === id),
  })
  const readings = cases
    .filter((e) => active.has(e.id))
    .map((entry) => {
      const item = activity(entry.id)
      const latest = new Map(item.attempts.map((a) => [a.checkIndex, a]))
      const review = [...latest.values()].filter((a) => !a.correct || a.assisted)
      return { ...item, entry, region: null, review, due: review.length > 0 }
    })
  const selections = entries
    .filter(({ id }) => active.has(id) && prompts.present(id))
    .map(({ o, r, id }) => {
      const item = activity(id)
      const schedule = reviewState(item.attempts, id)
      return {
        ...item,
        entry: null,
        region: { o, r, schedule },
        review: [],
        due: hasScan(o) && schedule.due,
      }
    })
  return [...readings, ...selections].sort(
    (a, b) => (b.attempts.at(-1)?.at ?? 0) - (a.attempts.at(-1)?.at ?? 0),
  )
}

function dateLabel(ms: number, lang: Lang) {
  return new Date(ms).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

type Item = ReturnType<typeof savedRecords>[number]

function RegionHeader({ region, lang }: { region: NonNullable<Item['region']>; lang: Lang }) {
  const t = tr(lang)
  const { o, r, schedule } = region
  const [fallback, setFallback] = useState(false)
  return (
    <a className="jn-region" href={resumeUrl(o, r)}>
      <img
        src={media('/' + (fallback ? o.pages[0].image : o.id + '-sm') + '.webp')}
        onError={() => setFallback(true)}
        alt=""
        width="84"
        height="84"
        loading="lazy"
      />
      <div>
        <div className="jn-meta">
          {o.title[lang]} · {r.loc[lang]}
        </div>
        <h2>
          <bdi>{r.latin}</bdi>
          {r.glyph && <bdi className="jn-glyph">{r.glyph}</bdi>}
        </h2>
        <div className="jn-gloss">{r.gloss[lang]}</div>
        {hasScan(o) && schedule.total > 0 && (
          <div className="jn-schedule">
            <span>
              {t('Aşama', 'Stage')} {schedule.stage}/3
            </span>
            {schedule.due ? (
              <strong>{t('Tekrar zamanı', 'Review due')}</strong>
            ) : (
              <span>
                {t('Sonraki tekrar', 'Next review')} · {dateLabel(schedule.next, lang)}
              </span>
            )}
          </div>
        )}
      </div>
    </a>
  )
}

function RecordCard({ item, open, journal, lang }: Props & { item: Item }) {
  const t = tr(lang)
  const { id, entry, region, marked, notes, attempts, review } = item
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const solved = entry ? journal.completed(id) : 0
  const openText = () => open(id)
  const markLabel = marked
    ? t('Yer imini kaldır', 'Remove bookmark')
    : t('Yer imi ekle', 'Bookmark')
  const label = region
    ? [region.o.title[lang], region.r.latin, region.r.loc[lang]].join(' · ')
    : entry.title[lang]
  return (
    <article className="jn-record">
      <div className="jn-row">
        {region ? (
          <RegionHeader region={region} lang={lang} />
        ) : (
          <>
            <img src={media('/' + entry.art + '.webp')} alt="" width="84" height="84" />
            <div>
              <div className="jn-meta">
                {entry.language[lang]} · {entry.date[lang]}
              </div>
              <h2>
                <button type="button" onClick={openText}>
                  {entry.title[lang]}
                </button>
              </h2>
              {entry.guided ? (
                <div className="jn-progress">
                  {t('Rehberli çalışma · puansız', 'Guided practice · ungraded')}
                </div>
              ) : (
                <div className="jn-progress">
                  {entry.checks.map((_, i) => (
                    <span key={i} className={i < solved ? 'jn-solved' : ''} />
                  ))}
                  {solved}/{entry.checks.length} {t('soru çözüldü', 'checks solved')}
                </div>
              )}
            </div>
          </>
        )}
        <button
          type="button"
          aria-label={markLabel + ' · ' + label}
          aria-pressed={marked}
          title={markLabel}
          className="jn-mark"
          onClick={() => journal.toggle(id)}
        >
          <Bookmark size={21} fill={marked ? 'currentColor' : 'none'} />
        </button>
      </div>
      {entry && review.length > 0 && (
        <div className="jn-review">
          <strong>
            <RotateCcw size={16} />
            {t('Yeniden dene', 'Try again')}
          </strong>
          {review.map((a) => (
            <p key={a.uid}>{entry.checks[a.checkIndex].question[lang]}</p>
          ))}
        </div>
      )}
      {!editing &&
        notes.map((n, i) => (
          <div className="jn-note" key={i}>
            {i > 0 && <strong>{t('Ek kopya', 'Additional copy')}</strong>}
            <p dir="auto">{n.text}</p>
            {linksInNote(n.text).map((id) => (
              <a className="link" key={id} href={'#/words/' + id}>
                <Network size={16} />
                {t('Ağda aç', 'Open network')} · {word(lookup(id)?.to ?? id).latin}
              </a>
            ))}
          </div>
        ))}
      {editing && (
        <form
          className="jn-editor"
          onSubmit={(e) => {
            e.preventDefault()
            journal.saveNote(id, draft)
            setEditing(false)
          }}
        >
          <textarea
            rows={4}
            dir="auto"
            autoFocus
            aria-label={t('Okuma notu', 'Reading note')}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="jn-confirm" disabled={!draft.trim() && !notes.length}>
            {draft.trim() || !notes.length ? t('Kaydet', 'Save') : t('Notu sil', 'Delete note')}
          </button>
          <button type="button" onClick={() => setEditing(false)}>
            {t('Vazgeç', 'Cancel')}
          </button>
        </form>
      )}
      <div className="jn-actions">
        {region ? (
          <>
            <a href={resumeUrl(region.o, region.r)}>
              <ScanSearch size={17} />
              {hasScan(region.o) ? t('Görüntüde aç', 'Open on image') : t('Metni aç', 'Open text')}
            </a>
            {hasScan(region.o) && (
              <a href={urlOf(region.o, region.r, true)}>
                <RotateCcw size={17} />
                {region.schedule.total ? t('Tekrar et', 'Review') : t('Alıştırma', 'Practice')}
              </a>
            )}
          </>
        ) : (
          <button type="button" onClick={openText}>
            <BookOpen size={17} />
            {t('Okumayı aç', 'Open reading')}
          </button>
        )}
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setDraft(journal.note(id))
              setEditing(true)
            }}
          >
            <NotebookPen size={17} />
            {notes.length ? t('Notu düzenle', 'Edit note') : t('Not ekle', 'Add note')}
          </button>
        )}
      </div>
      {attempts.length > 0 && (
        <details className="jn-history">
          <summary>
            <History size={17} />
            {t('Yanıt geçmişi', 'Answer history')} ({attempts.length})<ChevronDown size={16} />
          </summary>
          {[...attempts].reverse().map((a) => (
            <div key={a.uid}>
              {a.correct ? <CircleCheck size={17} /> : <RotateCcw size={17} />}
              <span>
                {region
                  ? t('Alıştırma', 'Practice')
                  : t('Soru', 'Check') + ' ' + (a.checkIndex + 1)}{' '}
                ·{' '}
                {a.correct
                  ? a.assisted
                    ? t('İpuçlu doğru', 'Correct with help')
                    : t('Doğru', 'Correct')
                  : t('Yanlış', 'Incorrect')}
              </span>
              <time dateTime={new Date(a.at).toISOString()}>{dateLabel(a.at, lang)}</time>
            </div>
          ))}
        </details>
      )}
    </article>
  )
}

export default function Notebook(props: Props) {
  const { journal, lang, open } = props
  const t = tr(lang)
  const [tab, setTab] = useState(0)
  const records = savedRecords(journal)
  const archive = archivedRecords(journal)
  const views = [
    { title: t('Tümü', 'All'), list: records },
    { title: t('Yer imleri', 'Bookmarks'), list: records.filter((r) => r.marked) },
    { title: t('Notlar', 'Notes'), list: records.filter((r) => r.notes.length) },
    { title: t('Tekrar', 'Review'), list: records.filter((r) => r.due) },
  ]
  const visible = views[tab].list
  const emptyText = [
    t('Defterin henüz boş', 'Your notebook is empty'),
    t('Henüz yer imi eklemedin', 'No bookmarks yet'),
    t('Henüz not eklemedin', 'No notes yet'),
    t('Tekrar bekleyen kayıt yok', 'Nothing due for review'),
  ]

  return (
    <section className="journal">
      <h1>{t('Defterim', 'My notebook')}</h1>
      <ProgressLink lang={lang} />
      {!journal.ready ? (
        <p role="status">{t('Defter açılıyor…', 'Opening notebook…')}</p>
      ) : (
        <>
          {journal.warning && (
            <p role="alert" className="jn-alert">
              {t(
                'Tarayıcı kayıt alanına erişilemiyor. Ayrılmadan önce yedeğini indir.',
                'Browser storage is unavailable. Download a backup before leaving.',
              )}
            </p>
          )}
          <div className="jn-layout">
            <div>
              <div
                className="jn-tabs"
                role="group"
                aria-label={t('Defteri filtrele', 'Filter notebook')}
              >
                {views.map((v, i) => (
                  <button type="button" key={i} aria-pressed={tab === i} onClick={() => setTab(i)}>
                    {v.title} <span>{v.list.length}</span>
                  </button>
                ))}
              </div>
              {visible.length ? (
                visible.map((item) => <RecordCard {...props} key={item.id} item={item} />)
              ) : archive.length && tab === 0 ? null : (
                <div className="jn-empty">
                  <NotebookPen size={31} strokeWidth={1.5} />
                  <h2>{emptyText[tab]}</h2>
                  <p>
                    {tab === 3
                      ? t(
                          'Yanlış veya yardımla yanıtladığın sorular ve tekrar zamanı gelen görüntü bölümleri burada görünür.',
                          'Missed checks, answers given with help and image regions due for review appear here.',
                        )
                      : t(
                          'Bir metne ya da görüntünün bir bölümüne yer imi ekle, not yaz veya bir soru çöz.',
                          'Bookmark a reading or an image region, write a note or answer a question to get started.',
                        )}
                  </p>
                  {records.length ? (
                    <button type="button" onClick={() => setTab(0)}>
                      {t('Tümünü göster', 'Show all')}
                    </button>
                  ) : (
                    <button type="button" onClick={() => open(cases[0].id)}>
                      <BookOpen size={18} />
                      {cases[0].title[lang]}
                    </button>
                  )}
                </div>
              )}
            </div>
            <Backup lang={lang} journal={journal} />
          </div>
          {archive.length > 0 && (
            <section>
              <h2>{t('Eski kayıtlar', 'Legacy records')}</h2>
              <p>
                {t(
                  'Bu kayıtlar güncel sorularla eşleşmedi. İlerlemene dahil edilmez.',
                  'These records have no matching prompt and do not count toward progress.',
                )}
              </p>
              {archive.map(({ id, notes, attempts }) => (
                <article className="jn-record" key={id}>
                  <bdi>{id}</bdi>
                  {notes.map((n) => (
                    <p dir="auto" key={n.text}>
                      {n.text}
                    </p>
                  ))}
                  <p>
                    {t('Eşleşmeyen yanıtlar', 'Unmatched attempts')} · {attempts.length}
                  </p>
                </article>
              ))}
            </section>
          )}
        </>
      )}
      <a className="device-version" href="#/check">
        Yazı Atlası · v{version} · {t('Cihaz kontrolü', 'Device check')}
      </a>
    </section>
  )
}
