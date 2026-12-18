import ReadingAids, { useReadingAids } from './ReadingAids'
import { SourceLinks } from './Facsimile'
import { media } from './media'
import { useState, useEffect } from 'react'
import {
  BookOpen,
  MapPin,
  Network,
  LibraryBig,
  Check,
  Copy,
  ChevronLeft,
  NotebookPen,
  GraduationCap,
  RotateCcw,
  Info,
  ChevronDown,
} from 'lucide-react'
import { cases, type Entry, type Lang, sources, tr, placeInfo } from './data'
import { Modal, Save, Source, type Shared } from './common'
import { Cutoff } from './evidence'
import { publicationIncluded, readingIndex } from './roots'
import './reader.css'
import names from '../content/characters.json' with { type: 'json' }

const full = (entry: Entry) => entry.tokens.map((t) => t.glyph).join(entry.id === 'tengri' ? '' : '  ')
const literal = (s: string) =>
  Array.from(s)
    .map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0'))
    .join(' ')
function stored(id: string) {
  try {
    return JSON.parse(sessionStorage.getItem('yazi.read.' + id) ?? '{}') ?? {}
  } catch {
    return {}
  }
}
export default function Reader({
  entry: e,
  lang,
  open,
  journal,
  atlas,
  roots,
  graphOrigin,
  evidence,
  home,
}: Shared & { entry: Entry; home: () => void; graphOrigin: string }) {
  const t = tr(lang),
    [state] = useState(() => stored(e.id))
  const [idx, setIdx] = useState<number>(() =>
    readingIndex(e.id, graphOrigin, e.tokens[state.idx] ? state.idx : 0),
  )
  const [aids, toggle] = useReadingAids()
  const { script, latin, translation, grammar } = aids
  // The Aga expressions are already transliterated. Only KI has a typeset sign.
  const showForms = e.id === 'aga' ? latin : script
  const [fallback, setFallback] = useState('')
  const [popup, setPopup] = useState(''),
    [copied, setCopied] = useState(''),
    [note, setNote] = useState('')
  const { cut, exclude } = evidence.scope
  const [quiz, setQuiz] = useState(false),
    [q, setQ] = useState(0),
    [answer, setAnswer] = useState<number | null>(null),
    [hint, setHint] = useState(false)
  const [total, setTotal] = useState(0)
  const current = e.checks[q],
    token = e.tokens[idx],
    turk = e.id === 'tengri',
    lex = e.id === 'mektep'
  const active = !lex || publicationIncluded(evidence.scope)
  const next = cases[(cases.indexOf(e) + 1) % cases.length]
  useEffect(() => {
    try {
      sessionStorage.setItem('yazi.read.' + e.id, JSON.stringify({ idx, cut, exclude }))
    } catch {}
  }, [e.id, idx, cut, exclude])
  useEffect(() => {
    const y = state.scroll
    if (!graphOrigin && Number.isFinite(y) && y > 0) {
      const frame = requestAnimationFrame(() => window.scrollTo(0, y))
      return () => cancelAnimationFrame(frame)
    }
  }, [state, graphOrigin])
  function visit(p: string, graph = false) {
    try {
      sessionStorage.setItem(
        'yazi.read.' + e.id,
        JSON.stringify({ idx, cut, exclude, scroll: scrollY }),
      )
    } catch {}
    if (graph) roots(p, e.id)
    else atlas(p)
  }
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s)
      setCopied(s)
    } catch {
      setFallback(s)
      setPopup('copy')
    }
    setTimeout(() => setCopied(''), 1700)
  }
  function start() {
    setQ(0)
    setTotal(0)
    setHint(false)
    setAnswer(null)
    setQuiz(true)
    window.scrollTo(0, 0)
  }
  function reply(a: number) {
    if (answer !== null) return
    setAnswer(a)
    if (!e.guided) journal.record(e.id, q, current.correct === a, hint)
    if (!e.guided && current.correct === a && !hint) setTotal((n) => n + 1)
  }
  function compareNote() {
    const family = sources.redhouse.family
    const entry = [
      t('Yayım sınırı', 'Publication cutoff') + ' ' + cut,
      family + ' ' + (exclude ? t('hariç', 'excluded') : t('dahil', 'included')),
      active ? t('1 kayıt · İstanbul, 1890', '1 entry · İstanbul, 1890') : t('0 kayıt', '0 records'),
      'v' + journal.data.collection,
      sources.redhouse.url,
    ].join(' · ')
    const previous = journal.note(e.id)
    setNote(previous.includes(entry) ? previous : [previous, entry].filter(Boolean).join('\n\n'))
    setPopup('note')
  }
  const signText = turk ? full(e) : token.glyph
  // The full notes mix readings, meanings and analysis. Keep the grammatical
  // point available on its own without filling in the other layers.
  const shortNotes: Record<string, string[]> = {
    aga: [t('Ayrılma eki', 'Marker of departure'), t('Yönelme eki', 'Marker of direction')],
    kitabi: [t('İsim, mecrur', 'Noun, genitive'), t('Üç ünsüzlü kök', 'Three-consonant root')],
    tengri: [
      t('İlk ünlü yazılmamış.', 'The first vowel is supplied.'),
      t('Geniz ünsüzü', 'Nasal consonant'),
      t('İnce ünlülü dizi', 'Front-vowel series'),
      t('Yazılı ünlü', 'Written vowel'),
    ],
    mektep: [
      t('Mekân ismi', 'Noun of place'),
      t('Madde başı', 'Headword'),
      t('Ödünç sözcük', 'Loanword'),
    ],
  }
  const analysis = latin && translation && script ? token.info[lang] : shortNotes[e.id]?.[idx]
  const meaning = !latin && turk ? t('Mavi gök', 'Blue sky')
    : !latin && lex ? t('Okul', 'School') : e.translation[lang]
  return (
    <div className={'readscreen ' + e.id}>
      <div className="crumb flex-between">
        <button
          className="link"
          onClick={quiz ? () => setQuiz(false) : graphOrigin ? () => roots(graphOrigin) : home}
        >
          <ChevronLeft size={18} />
          {quiz
            ? t('Metne dön', 'Back to reading')
            : graphOrigin
              ? t('Kökler', 'Roots')
              : t('Metinler', 'Readings')}
        </button>
        <div className="actions">
          <button className="btn ghost" onClick={() => setPopup('sources')}>
            <LibraryBig />
            {t('Kaynaklar', 'Sources')}
          </button>
          <button
            className="iconbtn"
            aria-label={t('Not yaz', 'Write a note')}
            title={t('Not yaz', 'Write a note')}
            onClick={() => {
              setNote(journal.note(e.id))
              setPopup('note')
            }}
          >
            <NotebookPen size={18} />
          </button>
          <Save id={e.id} journal={journal} lang={lang} />
        </div>
      </div>
      <div className="readhead">
        <img alt="" src={media('/' + e.art + '.webp')} />
        <div>
          <div className="eyebrow">
            {e.language[lang]} · {e.date[lang]}
          </div>
          <h1>{!quiz && lex && !latin ? t('Redhouse sözlüğü', 'Redhouse Lexicon') : e.title[lang]}</h1>
          {(quiz || !lex || latin) && <p>{e.locator[lang]}</p>}
        </div>
      </div>
      {!quiz && <ReadingAids aids={aids} toggle={toggle} lang={lang} />}
      {!quiz && active && <SourceLinks lang={lang} id={e.id} latin={latin} />}
      {quiz ? (
        <div className="lessonbox test">
          {current ? (
            <>
              <div className="eyebrow">
                <GraduationCap size={19} />
                {e.guided
                  ? t('Rehberli çalışma · puansız', 'Guided practice · ungraded')
                  : t('Alıştırma', 'Practice')}{' '}
                · {q + 1} / {e.checks.length}
              </div>
              <h2>{current.question[lang]}</h2>
              {current.choices.map((choice, i) => (
                <button
                  key={i}
                  className={
                    'choice ' +
                    (answer === null ? '' : current.correct === i ? 'yes' : answer === i ? 'no' : '')
                  }
                  disabled={answer !== null}
                  onClick={() => reply(i)}
                >
                  <span>{'ABC'[i]}</span>
                  <bdi>{choice[lang]}</bdi>
                  {answer !== null && current.correct === i && <Check size={17} />}
                </button>
              ))}
              {answer === null ? (
                <>
                  <button className="link" onClick={() => setHint(true)}>
                    <Info size={17} />
                    {t('İpucu al', 'Show hint')}
                  </button>
                  {hint && <p role="status">{current.hint[lang]}</p>}
                </>
              ) : (
                <div role="status" className="feedback">
                  <b>
                    {e.guided
                      ? t('Önerilen okuma', 'Suggested reading')
                      : answer === current.correct
                        ? t('Doğru', 'Correct')
                        : t('Doğru yanıt', 'Correct answer') +
                          ' · ' +
                          current.choices[current.correct][lang]}
                  </b>
                  <p>{current.explanation[lang]}</p>
                  <Source id={current.ref} />
                  <button
                    className="btn primary"
                    onClick={() => {
                      setAnswer(null)
                      setHint(false)
                      setQ(q + 1)
                    }}
                  >
                    {q + 1 === e.checks.length
                      ? t('Sonucu gör', 'View result')
                      : t('Sonraki soru', 'Next question')}
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="eyebrow">{t('Alıştırma bitti', 'Practice complete')}</div>
              {e.guided ? (
                <h2>{t('İşaretleri gözden geçirdin.', 'You reviewed the signs.')}</h2>
              ) : (
                <>
                  <h2>
                    {total} / {e.checks.length} {t('yardımsız doğru', 'correct without hints')}
                  </h2>
                  <p>
                    {t(
                      'Yanıtlarını Defter bölümünde inceleyebilirsin.',
                      'Review your answers in the notebook.',
                    )}
                  </p>
                </>
              )}
              <div className="actions">
                <button className="btn ghost" onClick={start}>
                  <RotateCcw />
                  {t('Yeniden dene', 'Try again')}
                </button>
                <button className="btn primary" onClick={() => open(next.id)}>
                  <BookOpen />
                  {next.title[lang]}
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="columns">
          <section className="lessonbox primaryread">
            <h2>{e.label[lang]}</h2>
            {latin && translation && <p>{e.context[lang]}</p>}
            {showForms && (
              <div className="layer-actions">
                <button className="mini" onClick={() => copy(signText)}>
                  {copied === signText ? <Check size={17} /> : <Copy size={17} />}
                  {copied === signText ? t('Kopyalandı', 'Copied') : t('Kopyala', 'Copy')}
                </button>
              </div>
            )}
            <div className="scriptbox">
              <div className="tokens" dir={turk ? 'rtl' : 'ltr'}>
                {e.tokens.map((tok, i) => (
                  <button key={i} aria-pressed={i === idx} onClick={() => setIdx(i)}>
                    {showForms && (latin || !lex || i !== 2) && <bdi className="glyph" dir="auto">{tok.glyph}</bdi>}
                    {!latin && (!showForms || (lex && i === 2)) && <span>{i + 1}</span>}
                    {latin && <span dir="ltr">{tok.reading}</span>}
                  </button>
                ))}
              </div>
              <div className="tap">
                {turk
                  ? t('Sağdan sola · Bir işarete dokun', 'Right to left · Select a sign')
                  : t('İncelemek için bir ifade seç', 'Select a form to inspect')}
              </div>
              {translation && <p>{meaning}</p>}
            </div>
            <div className="analysis-panel" aria-live="polite">
              <div className="flex-between">
                <strong>
                  <bdi>{showForms && (latin || !lex || idx !== 2) ? token.glyph : latin ? token.reading : idx + 1}</bdi>
                  {translation && ' · ' + token.gloss[lang]}
                </strong>
                <button
                  className="link"
                  aria-label={t('Kaynağı aç', 'Open source')}
                  onClick={() => setPopup(token.ref)}
                >
                  <LibraryBig size={18} />
                </button>
              </div>
              {grammar && analysis && <p>{analysis}</p>}
              {showForms && latin && (
                <details key={idx}>
                  <summary>
                    {turk
                      ? t('Unicode ve işaret adı', 'Unicode and sign name')
                      : t('Gösterim ve Unicode', 'Notation and Unicode')}{' '}
                    <ChevronDown size={15} />
                  </summary>
                  <small dir="ltr">{token.name}</small>
                  <div className="codepoints">
                    {Array.from(token.glyph).map((c, i) => (
                      <div key={i}>
                        <code>{literal(c)}</code>
                        {!turk && <small>{names[c as keyof typeof names]}</small>}
                      </div>
                    ))}
                  </div>
                  <button className="link" onClick={() => copy(token.glyph)}>
                    <Copy size={15} />
                    {copied === token.glyph
                      ? t('Kopyalandı', 'Copied')
                      : t('Seçimi kopyala', 'Copy selection')}
                  </button>
                </details>
              )}
            </div>
            {e.sign && script && (
              <div className="signStudy">
                <button
                  className="inkSign"
                  onClick={() => setPopup(e.sign!.ref)}
                  aria-label={t('İşaretin kaynağını aç', 'Open sign source')}
                >
                  {e.sign.glyph}
                </button>
                <div>
                  <strong>
                    {latin && e.sign.name + ' · '}{literal(e.sign.glyph)}
                  </strong>
                  {grammar && latin && <p>{e.sign.info[lang]}</p>}
                </div>
              </div>
            )}
            {(lex || e.id === 'kitabi') && (
              <button
                className="root-promo"
                onClick={() =>
                  visit(lex ? ['maktab', 'mekteb', 'mektep'][idx] : ['kitabi', 'root'][idx], true)
                }
              >
                <Network size={23} />
                <span>
                  <b>{t('Kelime ağını aç', 'Explore the word network')}</b>
                  <small>{t('Kök, türetme ve ödünçleme', 'Root, word formation and borrowing')}</small>
                </span>
              </button>
            )}
            {((!turk && e.id !== 'aga') || (latin && grammar)) && (
              <p className="caution">
                <Info size={17} />
                {e.caution[lang]}
              </p>
            )}
          </section>
          <aside className="side">
            {lex && (
              <div className="lessonbox controls">
                <div className="eyebrow">{t('Kaynak deneyi', 'Evidence experiment')}</div>
                <h3>{t('Yayım yılını değiştir', 'Change the publication cutoff')}</h3>
                <Cutoff lang={lang} evidence={evidence} />
                <p>
                  {t(
                    'Arapça köken bilgisi TDK kaydıyla destekleniyor. Ödünçleme tarihi bilinmiyor.',
                    'The Turkish dictionary still supports Arabic origin. The borrowing date is unknown.',
                  )}
                </p>
                <button className="link" onClick={compareNote}>
                  <NotebookPen size={17} />
                  {t('Sonucu notuma ekle', 'Add result to my note')}
                </button>
                <br />
                <button className="link" onClick={() => open('kitabi')}>
                  {t('Aynı kökü Kehf 18:27’de gör', 'See this root in Al-Kahf 18:27')}
                </button>
              </div>
            )}
            <section className="lessonbox sidebox">
              <div className="eyebrow">
                <MapPin size={17} />
                {t('Atlas bağlantıları', 'Places')}
              </div>
              {active ? (
                e.places.map((p) => (
                  <button key={p} className="place-btn" onClick={() => visit(p)}>
                    <span>
                      <b>{placeInfo[p].label[lang]}</b>
                      <small>{placeInfo[p].role[lang]}</small>
                    </span>
                    <MapPin size={19} />
                  </button>
                ))
              ) : (
                <p>
                  {t(
                    'Seçili kanıtlarda yayım yeri yok.',
                    'No publication pin for the current evidence.',
                  )}
                </p>
              )}
              {e.id === 'kitabi' && latin && (
                <button className="link" onClick={() => open('mektep')}>
                  {t('Mektep ile karşılaştır', 'Compare with mektep')}
                </button>
              )}
            </section>
            <section className="lessonbox sidebox">
              <div className="eyebrow">
                <GraduationCap size={20} />
                {t('Kendini dene', 'Test yourself')}
              </div>
              <p>
                {e.guided
                  ? t(
                      'Bu okuma bilimsel basımla karşılaştırılana kadar çalışma puansızdır. Yanıtlar kaydedilmez.',
                      'This reading awaits comparison with a scholarly edition. Practice is ungraded and answers are not saved.',
                    )
                  : t('İki soruyla okuduklarını hatırla.', 'Recall what you read in two questions.')}
              </p>
              <button className="btn primary" onClick={start}>
                {journal.completed(e.id) === e.checks.length
                  ? t('Tekrar çalış', 'Review again')
                  : t('Alıştırmaya başla', 'Start practice')}
              </button>
            </section>
          </aside>
        </div>
      )}
      {popup && (
        <Modal
          title={
            popup === 'note'
              ? t('Okuma notum', 'My note')
              : popup === 'copy'
                ? t('Seç ve kopyala', 'Select and copy')
                : t('Kaynaklar', 'Sources')
          }
          onClose={() => setPopup('')}
        >
          {popup === 'note' ? (
            <>
              <p>{e.title[lang]}</p>
              <textarea
                className="mynote"
                autoFocus
                aria-label={t('Okuma notum', 'My reading note')}
                value={note}
                placeholder={t('Buraya yaz…', 'Write here…')}
                onChange={(ev) => setNote(ev.target.value)}
              />
              <button
                className="btn primary"
                onClick={() => {
                  journal.saveNote(e.id, note)
                  setPopup('')
                }}
              >
                {t('Kaydet', 'Save')}
              </button>
            </>
          ) : popup === 'copy' ? (
            <p className="copytext">{fallback}</p>
          ) : (
            <>
              {(popup === 'sources' ? e.refs : [popup]).map((k) => (
                <Source id={k} key={k} />
              ))}
              <p className="caption">
                {t(
                  'Çizimler temsilîdir. Belge görüntüleri için kurum kayıtlarını incele.',
                  'Art is illustrative. Consult the institutions for document images.',
                )}
              </p>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
