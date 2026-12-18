import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpenText, ChevronRight, History, ScanText, Search } from 'lucide-react'
import { tr, type Lang } from './data'
import { Plate } from './Practice'
import { answerText } from './Course'
import { byId } from './courseSession'
import { stripUrl } from './inscription'
import { headwords, searchWords, occurrences, type Occurrence } from './lexicon'
import { inOpening, recordOpening, useOpeningVisibility } from './exposure'
import { useLearning } from './useLearning'
import { isAnswer, itemById, makeUid, sourceOf, type Answer, type LearningEvent } from './learningEvents'
import {
  learningReport, fromPosition, eventSource, formKey, mistake, progressUrl, recallUrl, stages,
  uncertain, verdict, type FormProgress, type LearningReport, type Stage,
} from './learning'
import './progress.css'

type Local = { lang: Lang }
type Report = Local & { report: LearningReport }
type Detail = Report & { hit: Occurrence; row: FormProgress }

function stageName(stage: Stage, lang: Lang) {
  const t = tr(lang)
  return {
    unseen: t('Görmedim', 'Unseen'), seen: t('Gördüm', 'Seen'), learning: t('Öğreniyorum', 'Learning'),
    familiar: t('Tanıdık', 'Familiar'), mastered: t('Kalıcı', 'Mastered'),
  }[stage]
}
function ref(hit: Occurrence, lang: Lang) {
  return (lang === 'tr' ? 'D' : 'E') + hit.row + ' · ' + hit.number
}
function when(at: number | null, lang: Lang, short = false) {
  if (!at) return tr(lang)('Tarihsiz', 'Undated')
  return new Date(at).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', {
    ...(short ? {} : { day: 'numeric', month: 'short', year: 'numeric' }), hour: '2-digit', minute: '2-digit',
  })
}
function reason(row: FormProgress, e: Answer, lang: Lang) {
  const t = tr(lang)
  const key = row.evidence.get(e.uid)
  return key && {
    correct: t('Bağımsız okuma', 'Independent reading'), wrong: t('Bağımsız okuma', 'Independent reading'),
    help: t('Destekli çalışma', 'Assisted practice'), retry: t('Tekrar çalışması', 'Retry practice'),
    recent: t('Okuma son 30 dakikada gösterildi', 'Reading shown in the past 30 minutes'),
    close: t('Önceki ölçümden bu yana 24 saat geçmedi', 'Less than 24 hours since the last check'),
    uncertain: t('Belirsiz okuma · yalnız karşılaştırma', 'Uncertain reading · comparison only'),
    undated: t('Tarihsiz eski kayıt', 'Undated earlier record'),
    other: t('Ayrı alıştırma', 'Separate exercise'), alternate: t('Alternatif okuma', 'Alternative reading'),
  }[key]
}
function outcome(e: Answer, lang: Lang) {
  const t = tr(lang)
  return {
    exact: t('Eşleşti', 'Matched'), keyboard: t('Klavye yazımı', 'Keyboard spelling'),
    reveal: t('Yanıt gösterildi', 'Answer shown'), different: t('Farklı', 'Different'),
    variant: t('Diğer okuma', 'Variant'), surface: t('Yazılı biçim', 'Written form'),
  }[verdict(e)]
}
function issues(lang: Lang) {
  const t = tr(lang)
  return {
    reading: t('Çevriyazı', 'Transcription'), ending: t('Olası ek farkı', 'Possible ending difference'),
    sign: t('İşaret seçimi', 'Sign choice'), guided: t('Ders sorusu', 'Guided question'),
  }
}

// Seeing an answer in a history list must not turn a quick retry into a cold check.
// Only remember visible answers, without creating more history as history is read.
const recentlySeen = new Map<string, number>()
function shown(key: string) {
  const now = Date.now()
  recentlySeen.set(key, now)
  try { sessionStorage.setItem('ya.shown.' + key, String(now)) } catch { /* memory only */ }
}
function reviewed(key: string) {
  let at = recentlySeen.get(key) || 0
  try { at = Math.max(at, Number(sessionStorage.getItem('ya.shown.' + key)) || 0) } catch { /* memory only */ }
  return Date.now() - at < 30 * 60_000
}
function useDisplayed(content: string) {
  const root = useRef<HTMLDivElement>(null)
  useOpeningVisibility(root, content)
  useEffect(() => {
    if (!root.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.intersectionRatio < .5 || document.hidden) continue
        const key = e.target.getAttribute('data-displayed')
        if (key) shown(key)
      }
    }, { threshold: .5 })
    const observe = () => {
      observer.disconnect()
      if (!document.hidden) root.current?.querySelectorAll('[data-displayed]').forEach((el) => observer.observe(el))
    }
    observe()
    document.addEventListener('visibilitychange', observe)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', observe)
    }
  }, [content])
  return root
}

function Back({ lang }: Local) {
  return <a href={progressUrl()} className="learn-back"><ArrowLeft size={17} />{tr(lang)('İlerlemem', 'My progress')}</a>
}
function LogItem({ event: e, report, lang }: Report & { event: LearningEvent }) {
  const t = tr(lang)
  const item = itemById.get(e.id)
  const word = item?.word.r ?? sourceOf(e.id)?.r
  const row = item && report.byForm.get(formKey(item))
  const kind = {
    read: t('Okuma', 'Reading'), lookup: t('Sözlük', 'Dictionary'), display: t('Çevriyazı açıldı', 'Transliteration enabled'),
    course: t('Ders', 'Lesson'), practice: t('Satır', 'Line practice'), recall: t('Levhadan okuma', 'Plate reading'),
    passage: t('Parça', 'Passage'),
  }[e.kind]
  const step = e.kind === 'course' ? byId(e.step) : null
  const label = item ? ref(item, lang) : word?.loc[lang]
  const tags = [t('Yazı', 'Script'), t('Çevriyazı', 'Transliteration'), t('Çeviri', 'Translation'), t('Dil bilgisi', 'Grammar')]
  return <div className="learn-log">
    <div>
      <small>{when(e.at, lang)} · {kind}{isAnswer(e) && ' · ' + (e.retry ? t('Tekrar', 'Retry') : t('İlk deneme', 'First try'))}</small>
      <div data-displayed={row?.key} data-opening={item && inOpening(item.line, item.index)}>
        {isAnswer(e) ? <>
          <bdi>{step ? answerText(step, lang, e.input) : e.input || '—'}</bdi>
          {' → '}<strong>{step ? answerText(step, lang) : item?.form}</strong>
          {' · '}{outcome(e, lang)}
        </> : <strong>{item?.form ?? word?.latin}</strong>}
      </div>
      {isAnswer(e) ? <small>
        {e.hints ? e.hints + ' ' + t('ipucu', e.hints === 1 ? 'hint' : 'hints') : t('İpucusuz', 'No hint')}
        {e.kind === 'passage' && ' · ' + (e.prior === null ? t('Ön bilgi bilinmiyor', 'Exposure unknown') : e.prior
          ? t('Önceden görüldü', 'Previously seen') : t('Ön izleme kaydı yok', 'No recorded preview'))}
        {row && ' · ' + reason(row, e, lang)}
      </small> : <small>{tags.filter((_, i) => e.mask & (1 << i)).join(' · ') || t('Tüm destekler kapalı', 'All aids off')}</small>}
    </div>
    <a href={eventSource(e)}>{label || t('Aç', 'Open')} <ChevronRight size={15} /></a>
  </div>
}

function Assistance({ lang, report }: Report) {
  const t = tr(lang)
  function score(cell: { correct: number; total: number }) {
    return cell.total ? cell.correct + ' / ' + cell.total : '—'
  }
  return <>
    <table className="learn-compare">
      <caption>{t('Satır ve levha alıştırmalarında eşleşen yanıtlar', 'Matching answers in line and plate exercises')}</caption>
      <thead><tr>
        <th scope="col">{t('Deneme', 'Attempt')}</th>
        <th scope="col">{t('İpucusuz', 'No hint')}</th>
        <th scope="col">{t('İpucuyla', 'With hints')}</th>
      </tr></thead>
      <tbody>{(['first', 'retry'] as const).map((kind) => (
        <tr key={kind}>
          <th scope="row">{kind === 'first' ? t('İlk yanıt', 'First try') : t('Tekrar', 'Retry')}</th>
          <td>{score(report.performance[kind].plain)}</td>
          <td>{score(report.performance[kind].hinted)}</td>
        </tr>
      ))}</tbody>
    </table>
    <p className="learn-note">{t('Bu tablo yazdığın yanıtları karşılaştırır. Yanıt gösterimleri, belirsiz izler ve farklı kabul edilen okumalar hariçtir.',
      'These are spelling matches. Reveals, unclear examples and accepted alternative readings are excluded.')}</p>
  </>
}

function HistoryList({ lang, report }: Report) {
  const t = tr(lang)
  const old = report.events.filter((e) => !e.at)
  const [limit, setLimit] = useState(8)
  const [opened, setOpened] = useState<number | null>(report.sessions[0]?.start ?? 0)
  const root = useDisplayed('log-' + opened + '-' + report.events.length)
  const block = (key: number, title: string, events: LearningEvent[]) => <section key={key} className="learn-session">
    <button aria-expanded={opened === key} onClick={() => setOpened(opened === key ? null : key)}>
      <History size={18} /><b>{title}</b><span>{events.length} {t('kayıt', events.length === 1 ? 'entry' : 'entries')}</span><ChevronRight size={17} />
    </button>
    {opened === key && [...events].reverse().map((e) => <LogItem key={e.uid} event={e} report={report} lang={lang} />)}
  </section>
  return <div ref={root}>
    <p className="learn-note">{report.sessions.length} {t('oturum', report.sessions.length === 1 ? 'session' : 'sessions')} · {t('30 dakika ara verince yeni bir oturum başlar.', 'A 30-minute break starts a new session.')}</p>
    {report.sessions.slice(0, limit).map((s) => block(s.start, when(s.start, lang) + (s.end - s.start >= 60000 ? ' – ' + when(s.end, lang, true) : ''), s.events))}
    {report.sessions.length > limit && <button className="btn" onClick={() => setLimit(limit + 8)}>{t('Daha eski oturumlar', 'Older sessions')}</button>}
    {!!old.length && block(0, t('Önceki kayıtlar · tarihsiz', 'Earlier records · undated'), old)}
    {!report.events.length && <p>{t('Bir sözcük seçince okuma geçmişin burada başlayacak.', 'Select a word in the reader to start your history.')}</p>}
  </div>
}

function FormHistory({ hit, row, report, lang }: Detail) {
  const t = tr(lang)
  const root = useDisplayed(row.key + report.events.length)
  const family = headwords.get(hit.entry.lemma)!
  const related = [...new Map(family.map((v) => [formKey(v), v])).values()]
  useEffect(() => { recordOpening(hit.line, hit.index) }, [hit])
  return <div ref={root}>
    <Back lang={lang} />
    <div className="learn-overline">Kül Tigin · {ref(hit, lang)} · {stageName(row.stage, lang)}</div>
    <h1 data-displayed={row.key} data-opening={inOpening(hit.line, hit.index)}>{hit.form}</h1>
    <p className="learn-meaning"><bdi lang="otk" dir="rtl">{hit.word.r.glyph}</bdi> {hit.entry.parse} · {hit.word.r.gloss[lang]}</p>
    <div className="learn-actions">
      <a className="btn primary" href={recallUrl(hit)}><ScanText size={18}/>{t('Levhadan oku', 'Read from plate')}</a>
      <a className="btn" href={stripUrl(hit.line, hit.word.r)}><BookOpenText size={18}/>{t('Metinde aç', 'Open in context')}</a>
    </div>
    <div className="learn-totals">
      <span><b>{row.reads}</b>{t('Okuma', 'Visits')}</span>
      <span><b>{row.lookups}</b>{t('Sözlük', 'Lookups')}</span>
      <span><b>{row.attempts.length}</b>{t('Deneme', 'Attempts')}</span>
      <span><b>{row.independent ? row.successes + '/' + row.independent : '—'}</b>{t('Bağımsız doğru', 'Independent correct')}</span>
    </div>
    {related.length > 1 && <div className="learn-related"><span>{t('Aynı madde', 'Same entry')} · {hit.entry.lemma}</span>
      {related.filter((other) => formKey(other) !== row.key).map((other) =>
        <a key={other.id} data-displayed={formKey(other)} data-opening={inOpening(other.line, other.index)} href={progressUrl(other)}>{other.form}</a>)}</div>}
    <h2>{t('Sözcük geçmişim', 'Word history')}</h2>
    <p className="learn-note">{t('Aynı biçimin tüm kullanımları birlikte izlenir. Konumdan ilgili levhaya gidebilirsin.',
      'All occurrences of this form share one record. Each location opens the original plate.')}</p>
    {!row.log.length && <p>{t('Henüz kayıt yok.', 'No records yet.')}</p>}
    {[...row.log].reverse().map((e) => <LogItem key={e.uid} event={e} lang={lang} report={report} />)}
  </div>
}

function Recall({ hit, row, lang, report }: Detail) {
  const t = tr(lang)
  const journal = useLearning()!
  const [layer, setLayer] = useState(0)
  const [text, setText] = useState('')
  const [hint, setHint] = useState(false)
  const [retry, setRetry] = useState(false)
  const [result, setResult] = useState<Answer>()
  const sent = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  const { line, word } = hit
  const next = report.review.find((other) => other.key !== row.key) ??
    report.forms.find((other) => other.key !== row.key && !other.log.length && !uncertain(other.item, 0))
  useEffect(() => { recordOpening(line, hit.index) }, [line, hit])
  useEffect(() => { if (!result && retry) field.current?.focus() }, [retry, result])
  function submit(input: string) {
    if (sent.current) return
    const answer: Answer = { uid: makeUid(), kind: 'recall', id: hit.id, at: Date.now(), layer,
      input: input.trim(), hints: Number(hint), retry, step: '', prior: null, ...(reviewed(row.key) ? { reviewed: true as const } : {}) }
    sent.current = true
    journal.learn(answer)
    setResult(answer)
  }
  return <div className="learn-recall">
    <Back lang={lang}/>
    <div className="learn-overline">Kül Tigin · {ref(hit, lang)}</div>
    <h1>{t('Levhadan oku', 'Read from plate')}</h1>
    <Plate lang={lang} line={line} word={word} layer={layer} change={setLayer} sign={-1} masked={!result} />
    {result ? <div className="learn-answer">
      <div role="status">
        <small>{outcome(result, lang)} · {reason(row, result, lang)}</small>
        <h2>{hit.form}</h2>
        <p>{word.r.gloss[lang]} · {hit.entry.parse}</p>
        <p>{t('Yanıtın', 'Your reading')} · <bdi>{result.input || '—'}</bdi></p>
      </div>
      <div className="learn-actions">
        {next && <a className="btn primary" href={recallUrl(next.item)}>{t('Sonraki sözcük', 'Next word')}<ArrowRight size={17}/></a>}
        <button className="btn" onClick={() => {
          setRetry(true); setText(''); setHint(false); sent.current = false; setResult(undefined)
        }}>{t('Tekrar dene', 'Try again')}</button>
        <a className="link" href={stripUrl(line, word.r, result.layer)}>{t('Metinde aç', 'Open in context')}</a>
        <a className="link" href={progressUrl(hit)}>{t('Sözcük geçmişim', 'Word history')}</a>
      </div>
    </div> : <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) submit(text) }}>
      <label htmlFor="learn-reading">{t('Çerçevedeki sözcüğü Latin harfleriyle yaz.', 'Transcribe the framed word in Latin letters.')}</label>
      <input id="learn-reading" ref={field} value={text} onChange={(e) => setText(e.target.value)} maxLength={48}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} dir="ltr" />
      <div className="learn-actions">
        <button className="btn primary" type="submit" disabled={!text.trim()}>{t('Kontrol et', 'Check reading')}</button>
        <button type="button" className="btn" aria-pressed={hint} disabled={hint} onClick={() => setHint(true)}>{t('İpucu', 'Hint')}</button>
        <button type="button" className="link" onClick={() => submit('')}>{t('Yanıtı göster', 'Show answer')}</button>
      </div>
      {hint && <p role="status"><bdi lang="otk" dir="rtl">{word.r.glyph}</bdi></p>}
      <p className="learn-note">{uncertain(hit, layer)
        ? t('Bu örneğin okuması veya görüntüsü belirsiz. Yalnızca karşılaştırma yapabilirsin.', 'This example is uncertain or worn. Use it for comparison only.')
        : t('İpucu veya yakın zamanda görülen yanıt, bu denemeyi destekli çalışma yapar.', 'Hints and recently displayed readings make this a practice attempt.')}</p>
    </form>}
  </div>
}
function Dashboard({ report, lang }: Report) {
  const t = tr(lang)
  const [tab, setTab] = useState<'review' | 'words' | 'history'>('review')
  const [stage, setStage] = useState<Stage | ''>('')
  const [query, setQuery] = useState('')
  const root = useDisplayed([tab, stage, query, report.events.length].join('/'))
  const counts = stages.map((s) => report.forms.filter((row) => row.stage === s).length)
  const covered = report.forms.length - counts[0]
  const readings = report.visits.length
  const matches = query.trim() ? new Set(searchWords(query).map(formKey)) : undefined
  const filtered = report.forms.filter((row) => (!stage || row.stage === stage) && (!matches || matches.has(row.key)))
    .sort((a, b) => a.item.entry.lemma.localeCompare(b.item.entry.lemma, 'tr') || a.item.number - b.item.number)
  const candidate = report.forms.find((r) => r.stage === 'seen' && !uncertain(r.item, 0)) ??
    report.forms.find((r) => !r.log.length && !uncertain(r.item, 0)) ?? report.forms[0]
  const tabs = [
    ['review', t('Tekrar', 'Review') + ' · ' + report.review.length],
    ['words', t('Sözcükler', 'Vocabulary')],
    ['history', t('Geçmiş', 'History')],
  ] as const
  const errors = issues(lang)
  const types = (Object.keys(errors) as (keyof typeof errors)[]).filter((k) => report.errors[k])
  return <div ref={root}>
    <div className="learn-heading">
      <h1>{t('İlerlemem', 'My progress')}</h1>
      <a href="#/notes"><BookOpenText size={17}/>{t('Defter ve yedek', 'Notebook & backup')}</a>
    </div>
    <div className="learn-overline">Kül Tigin · {t('Sözcük biçimleri', 'Word forms')}</div>
    <div className="learn-totals">
      <span><b>{covered}<em> / {report.forms.length}</em></b>{t('Karşılaştım', 'Encountered')}</span>
      <span><b>{counts[4]}</b>{t('Kalıcı', 'Mastered')}</span>
      <span><b>{report.independent ? report.successes + '/' + report.independent : '—'}</b>{t('Bağımsız doğru', 'Independent correct')}</span>
    </div>
    <div className="learn-range" aria-hidden="true">
      {stages.map((s, i) => counts[i] > 0 && <span key={s} data-stage={s} style={{ flex: counts[i] }} />)}
    </div>
    <div className="learn-stages">
      {stages.map((s, i) => <button key={s} data-stage={s} aria-pressed={stage === s && tab === 'words'}
        onClick={() => { setTab('words'); setStage(tab === 'words' && stage === s ? '' : s); setQuery('') }}>
        <i/>{stageName(s, lang)} <b>{counts[i]}</b>
      </button>)}
    </div>
    <details className="learn-rules">
      <summary>{t('Okumalar nasıl sayılıyor?', 'How are readings counted?')}</summary>
      <p>{t('Bir biçimi açınca “Gördüm”, ilk denemede “Öğreniyorum”, doğru bağımsız okumada “Tanıdık” olur. En az yedi güne yayılan üç doğru bağımsız okumayla “Kalıcı” olur.',
        'Opening a form marks it seen. An attempt starts learning. One correct independent reading makes it familiar. Three correct independent readings spanning at least seven days mark it mastered.')}</p>
      <p>{t('Aynı biçimde iki ölçüm arasında en az 24 saat gerekir. İpucu, tekrar, son 30 dakikada görülen yanıt, ders, parça ve belirsiz okumalar bu ölçüme girmez. Hata veya ipucu doğru okuma serisini sıfırlar.',
        'Checks of one form must be at least 24 hours apart. Hints, retries, readings seen in the past 30 minutes, lessons, passages and uncertain readings are excluded. A miss or a hint resets the run of correct readings.')}</p>
      <p>{t('Yalnızca bu tarayıcıdaki kayıtlar kullanılır. Eski tarihsiz yanıtlar geçmişte kalır. Defterden JSON yedeği alabilirsin.',
        'Records stay in this browser. Earlier undated answers remain in history. Export a JSON backup from the notebook.')}</p>
    </details>
    <nav className="learn-tabs" aria-label={t('İlerleme bölümleri', 'Progress sections')}>
      {tabs.map(([key, label]) => <button key={key} aria-pressed={key === tab} onClick={() => {
        setTab(key); setStage(''); setQuery('')
      }}>{label}</button>)}
    </nav>

    {tab === 'history' ? <>
      <Assistance report={report} lang={lang} />
      <h2>{t('Okuma oturumları', 'Reading sessions')}</h2>
      <p>{t('Tüm belgeler', 'All documents')} · {report.viewed} {t('ayrı konum', report.viewed === 1 ? 'location' : 'locations')} · {report.unaided}/{readings} {t('okumada başlangıçta dört destek de kapalı', 'visits started with all aids off')}</p>
      <HistoryList lang={lang} report={report} />
    </> : tab === 'words' ? <>
      <label className="learn-search"><Search size={18}/>
        <input type="search" placeholder={t('Sözcük, kök veya satır ara', 'Search by word, stem or line')} aria-label={t('Sözcük ara', 'Search vocabulary')}
          value={query} onChange={(e) => setQuery(e.target.value)}/></label>
      <div className="learn-related" role="status">{filtered.length} {t('biçim', filtered.length === 1 ? 'form' : 'forms')}
        {stage && <button onClick={() => setStage('')}>{stageName(stage, lang)} ×</button>}</div>
      {filtered.map((row, i) => <div key={row.key}>
        {filtered[i - 1]?.item.entry.lemma !== row.item.entry.lemma &&
          <div className="learn-lemma">{row.item.entry.lemma} · {row.item.entry.pos[lang]}</div>}
        <a className="learn-word" href={progressUrl(row.item)} data-displayed={row.key} data-opening={inOpening(row.item.line, row.item.index)}>
          <span><b>{row.item.form}</b> · {row.item.word.r.gloss[lang]}</span>
          <small data-stage={row.stage}><i/>{stageName(row.stage, lang)}</small><ChevronRight size={16} />
        </a>
      </div>)}
    </> : <>
      {!!types.length && <div className="learn-patterns">
        <small>{t('Tüm denemelerdeki farklar', 'Differences across all attempts')}</small>
        <div>{types.map((k) => <span key={k}>{errors[k]} <b>{report.errors[k]}</b></span>)}</div>
      </div>}
      {report.review.length ? <>
        <h2>{t('Yeniden oku', 'Read again')}</h2>
        <p className="learn-note">{t('En sık zorlandığın biçimler önce gelir. Yanıtı görmeden levhadan oku veya geçmişi aç.',
          'The most frequent misses come first. Try the plate before opening the answer history.')}</p>
        {report.review.map((row) => {
          const e = row.latest!
          const issue = mistake(e)
          return <div className="learn-review" key={row.key}>
            <div><b>{ref(row.item, lang)} · {issue ? errors[issue] : t('Destekli okuma', 'Assisted reading')}</b>
              <small>{when(e.at, lang)}{row.mistakes > 0 && ' · ' + row.mistakes + ' ' + t('fark', row.mistakes === 1 ? 'difference' : 'differences')}</small>
            </div>
            <a className="link" href={progressUrl(row.item)}>{t('Geçmiş', 'History')}</a>
            <a className="btn" href={recallUrl(row.item)}><ScanText size={17}/>{t('Oku', 'Read')}</a>
          </div>
        })}
      </> : <div className="learn-start">
        <div><h2>{covered ? t('Tekrar bekleyen sözcük yok', 'No words awaiting review') : t('İlk sözcüğünü levhadan oku', 'Read your first word from the plate')}</h2>
          <p>{t('Çerçevedeki işaretleri çöz. Takıldığın sözcükler, özgün konumlarıyla burada görünecek.',
            'Decipher the signs inside the frame. Words you need to revisit will appear here with their original locations.')}</p></div>
        <a className="btn primary" href={recallUrl(candidate.item)}>{t('Levhadan oku', 'Read from plate')}<ArrowRight size={17}/></a>
      </div>}
      <a className="learn-back" href="#/start"><BookOpenText size={17}/>{t('Okumaya dön', 'Return to reading')}</a>
    </>}
  </div>
}

export default function Progress({ lang, id, focus, recall }: Local & { id: string; focus: string; recall: boolean }) {
  const journal = useLearning()!
  const report = useMemo(() => learningReport(journal.data.learning ?? []), [journal.data.learning])
  if (!journal.ready) return <p role="status">{tr(lang)('Geçmiş yükleniyor…', 'Loading history…')}</p>
  const hit = recall ? fromPosition(id, focus) : id ? occurrences.find((w) => w.id === id + '/' + focus) : undefined
  const row = hit && report.byForm.get(formKey(hit))
  return <div className="learn">
    {hit && row ? (recall ? <Recall {...{ lang, hit, row, report }} /> : <FormHistory {...{ lang, hit, row, report }} />)
      : id || recall ? <><Back lang={lang} /><p>{tr(lang)('Sözcük bulunamadı.', 'Word unavailable.')}</p></>
        : <Dashboard {...{ lang, report }} />}
  </div>
}
