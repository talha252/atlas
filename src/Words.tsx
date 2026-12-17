import { sourceByWord } from './facsimiles'
import { useState, useRef, useEffect, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  Check,
  BookOpen,
  BookmarkPlus,
  ChevronLeft,
  ChevronDown,
  LibraryBig,
  List,
  MapPin,
  Network,
  RotateCcw,
  GraduationCap,
} from 'lucide-react'
import { Modal, Source, type Shared } from './common'
import { getCase, tr, sources, type Lang } from './data'
import {
  viewOf,
  views,
  titleFor,
  word,
  lookup,
  entryPoints,
  related,
  label,
  linkedNote,
  canDisplay,
  defaultScope,
  version,
  links,
  explanationFor,
} from './roots'
import { Cutoff } from './evidence'
import Diagram, { Glyph, relationName } from './Diagram'
import names from '../content/characters.json' with { type: 'json' }
import './words.css'

type Props = Shared & { target: string; origin: string }
const guides = [
  {
    ask: ['Mektep hangi Arapça sözcükten gelir?', 'Which Arabic word is the source of mektep?'],
    options: ['katib', 'maktab', 'maktub'],
    answer: 'maktab',
    proof: 'C-026',
  },
  {
    ask: [
      'Hangi Arapça biçim işi yapan kişiyi anlatır?',
      'Which Arabic form names the person doing the writing?',
    ],
    options: ['kitab', 'maktub', 'katib'],
    answer: 'katib',
    proof: 'C-013',
  },
  {
    ask: [
      'Kehf 18:27’deki kitābi sözcüğünün sözlük biçimi hangisi?',
      'Which dictionary form lies behind kitābi in Al-Kahf 18:27?',
    ],
    options: ['kitab', 'mektep', 'katib'],
    answer: 'kitab',
    proof: 'C-033',
  },
  {
    ask: [
      '“Duvardaki yazı” için Danyal 5:8’de hangi biçim geçer?',
      'Which form names the writing on the wall in Daniel 5:8?',
    ],
    options: ['ketav', 'kitabi', 'ktaba'],
    answer: 'ktaba',
    proof: 'C-032',
  },
]
function Trial({
  lang,
  inspect,
  close,
}: {
  lang: Lang
  inspect: (id: string) => void
  close: () => void
}) {
  const t = tr(lang),
    [step, setStep] = useState(0),
    [answer, setAnswer] = useState(''),
    [score, setScore] = useState(0)
  const q = guides[step]
  const c = q ? lookup(q.proof) : undefined
  return (
    <Modal onClose={close} title={t('Kök alıştırması', 'Root practice')}>
      <div className="word-trial">
        {q && c ? (
          <>
            <div className="eyebrow">
              {t('Soru', 'Question')} {step + 1} / {guides.length}
            </div>
            <h3>{q.ask[lang === 'tr' ? 0 : 1]}</h3>
            {q.options.map((id) => (
              <button
                className={
                  'choice ' + (answer ? (id === q.answer ? 'yes' : id === answer ? 'no' : '') : '')
                }
                disabled={!!answer}
                key={id}
                onClick={() => {
                  setAnswer(id)
                  if (id === q.answer) setScore((n) => n + 1)
                }}
              >
                <bdi>{word(id).latin}</bdi> <Glyph w={word(id)} />
                {answer && id === q.answer && <Check size={18} />}
              </button>
            ))}
            {answer && (
              <div className="feedback" role="status">
                <b>
                  {answer === q.answer
                    ? t('Doğru', 'Correct')
                    : t('Doğru yanıt', 'Answer') + ' · ' + word(q.answer).latin}
                </b>
                <p>{c.explanation[lang]}</p>
                <Source id={c.refs[0]} />
                <div className="actions">
                  <button
                    className="btn primary"
                    onClick={() => {
                      setStep(step + 1)
                      setAnswer('')
                    }}
                  >
                    {step === guides.length - 1 ? t('Sonuç', 'Results') : t('Sonraki', 'Next')}
                    <ArrowRight />
                  </button>
                  <button className="link" onClick={() => inspect(q.proof)}>
                    {t('Ağda incele', 'Explore link')}
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <h3>
              {score} / {guides.length} {t('doğru', 'correct')}
            </h3>
            <p>
              {t(
                'Bir bağlantı seçip dayandığı kaynağı inceleyebilirsin. Bu denemenin puanı deftere kaydedilmez.',
                'Choose a link to inspect its evidence. This practice score is local to this round.',
              )}
            </p>
            {guides.map((g) => (
              <button className="place-btn" key={g.proof} onClick={() => inspect(g.proof)}>
                {relationName(lookup(g.proof)!, lang)} <ArrowRight size={16} />
              </button>
            ))}
            <button
              className="btn primary"
              onClick={() => {
                setStep(0)
                setScore(0)
                setAnswer('')
              }}
            >
              <RotateCcw />
              {t('Tekrar dene', 'Try again')}
            </button>
          </>
        )}
      </div>
    </Modal>
  )
}

export default function Words({ lang, target, origin, journal, roots, evidence, open, atlas }: Props) {
  const t = tr(lang)
  const view = viewOf(target),
    [list, setList] = useState(false),
    [suffix, setSuffix] = useState(false)
  const [test, setTest] = useState(false),
    [visited, setVisited] = useState(false)
  const holder = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const [note, setNote] = useState<string | null>(null)
  const link = lookup(target)
  const w = word(link?.to ?? target)
  const live = canDisplay(target, evidence.scope)
  const asSuffix = suffix && view === 'loans'
  const edges = related(w.id).filter((e) => canDisplay(e.id, evidence.scope))
  const explanation = explanationFor(target, evidence.scope)
  const noteId = linkedNote(target)
  const cited = Array.from(
    new Set([
      ...(explanation?.refs ?? (view === 'compare' ? ['kogan'] : ['habash', 'ktb'])),
      ...(asSuffix && w.suffix ? ['orthography'] : []),
    ]),
  )
  const scope = evidence.scope
  function select(id: string, move = true) {
    if (target !== id) roots(id, origin)
    if (move && window.matchMedia('(max-width: 900px)').matches) {
      setVisited(true)
      if (id === target) panel.current?.scrollIntoView({ block: 'start' })
    }
    if (!move && holder.current && holder.current.getBoundingClientRect().top < 0)
      holder.current.scrollIntoView({ block: 'start' })
  }
  useEffect(() => {
    if (!visited) return
    const job = requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true })
      panel.current?.scrollIntoView({ block: 'start' })
      setVisited(false)
    })
    return () => cancelAnimationFrame(job)
  }, [visited, target])
  function saveDraft() {
    const refId = explanation?.to === w.id ? explanation.id : w.id
    const block = [
      '[#/words/' + refId + '] · ' + (explanation ? relationName(explanation, lang) : w.latin),
      explanation?.explanation[lang] ?? w.gloss[lang],
      ...(asSuffix && w.suffix ? [w.latin + ' → ' + w.suffix] : []),
      ...(view === 'records' && ['mekteb', 'redhouse', 'istanbul'].includes(w.id)
        ? [t('Yayım sınırı', 'Publication cutoff') + ' ' + scope.cut + ' · ' + sources.redhouse.family]
        : []),
      'v' + version + ' · ' + cited.map((id) => sources[id].url).join(' · '),
    ].join('\n')
    const original = journal.note(noteId)
    setNote(original.includes(block) ? original : [original, block].filter(Boolean).join('\n\n'))
  }
  function action(id: string, text: string, icon: ReactNode = <ArrowRight size={16} />) {
    return (
      <button className="link word-next" onClick={() => select(id, viewOf(id) === view)}>
        {text}
        {icon}
      </button>
    )
  }
  const nodes = links.filter((e) => e.view === view && canDisplay(e.id, scope))
  const types = [...new Set(nodes.map((e) => e.type))]
  const detail = live ? (
    <div className="word-body" key={target}>
      <div className="flex-between">
        <div className="eyebrow">{link ? label[link.type][lang] : label[w.lang][lang]}</div>
        <button
          className="iconbtn"
          disabled={!journal.ready}
          title={t('Notuma ekle', 'Add to note')}
          aria-label={t('Notuma ekle', 'Add to note')}
          onClick={saveDraft}
        >
          <BookmarkPlus size={18} />
        </button>
      </div>
      {link ? (
        <div className="word-title edge-title">
          <bdi>{word(link.from).latin}</bdi>
          {link.type === 'comparison' ? ' · ' : <ArrowRight size={21} />}
          <bdi>{w.latin}</bdi>
        </div>
      ) : (
        <div className="word-title">
          <h2>{w.latin}</h2>
          {w.glyph && <Glyph w={w} />}
        </div>
      )}
      <p className="word-translation">{w.gloss[lang]}</p>
      {explanation ? (
        <>
          <button
            className={'relation-type type-' + explanation.type}
            aria-label={
              t('Bağlantıyı incele', 'Inspect link') + ' · ' + relationName(explanation, lang)
            }
            onClick={() => select(explanation.id)}
            disabled={!!link}
          >
            {relationName(explanation, lang)}
          </button>
          <p>{explanation.explanation[lang]}</p>
        </>
      ) : (
        <p>
          {w.id === 'letters'
            ? t(
                'Her örnekte üç ünsüzü bul. Kökleri karşılaştırırken çevriyazıdaki ses farklarını da izle.',
                'Find the three consonants in each example. The transcription also shows differences in sound.',
              )
            : t(
                'Arapçada aynı üç ünsüz farklı kalıplarda farklı sözcükler oluşturur. Dört biçimin her birinde k, t ve b harflerini sırayla bul.',
                'The same three Arabic consonants fit different patterns to form words. Locate k, t and b in order in each form.',
              )}
        </p>
      )}
      {view === 'compare' && (
        <p className="root-remark">
          {t(
            'Ortak harfler tek başına hangi dilin hangisinden sözcük aldığını göstermez.',
            'The shared letters alone cannot show which language borrowed from another.',
          )}
        </p>
      )}
      {asSuffix && w.suffix && (
        <div className="suffix-card">
          <b>
            {w.latin} → {w.suffix}
          </b>
          <p>
            {t(
              'Bu örnekte ünlüyle başlayan ek gelince sondaki p, b olur.',
              'In this example the final p becomes b before a vowel-initial suffix.',
            )}
          </p>
        </div>
      )}
      {w.glyph && (
        <details className="word-chars">
          <summary>
            {t('Harfler ve Unicode', 'Characters and Unicode')}
            <ChevronDown size={15} />
          </summary>
          {Array.from(w.glyph)
            .filter((c) => c !== ' ')
            .map((c, i) => (
              <div key={i}>
                <bdi dir="rtl" className="native">
                  {/\p{M}/u.test(c) ? '◌' + c : c}
                </bdi>
                <code>U+{c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}</code>
                <small>{names[c as keyof typeof names]}</small>
              </div>
            ))}
        </details>
      )}
      <div className="next-links">
        {sourceByWord[w.id] &&
          (sourceByWord[w.id].startsWith('birmingham/') || canDisplay('redhouse', scope)) && (
            <a className="link word-next" href={'#/item/' + sourceByWord[w.id]}>
              {t('Sayfada göster', 'Show on the page')}
              <BookOpen size={16} />
            </a>
          )}
        {link &&
          action(
            link.from,
            t('Başlangıç', 'From') + ' · ' + word(link.from).latin,
            <ArrowLeft size={16} />,
          )}
        {link && action(link.to, t('Hedef', 'Open') + ' · ' + w.latin)}
        {!link &&
          edges.map((e) => {
            const to = e.to === w.id ? e.from : e.to
            return (
              <button className="link word-next" key={e.id} onClick={() => select(to)}>
                <span>
                  {word(to).latin} <small>· {label[e.type][lang]}</small>
                </span>
                <ArrowRight size={16} />
              </button>
            )
          })}
        {['mektep', 'maktab'].includes(w.id) &&
          action('mekteb', t('1890 sözlüğünü incele', 'Inspect the 1890 lexicon'))}
        {['kitab', 'kitap', 'arabic'].includes(w.id) &&
          action('kitabi', t('Kehf 18:27’de kitābi', 'Kitābi in Al-Kahf 18:27'))}
        {['kitabi', 'kahf', 'lemma', 'mekteb', 'redhouse', 'istanbul'].includes(w.id) && (
          <button className="link word-next" onClick={() => open(noteId + '/' + target)}>
            {getCase(noteId).title[lang]}
            <BookOpen size={16} />
          </button>
        )}
        {['redhouse', 'istanbul', 'mekteb'].includes(w.id) && (
          <button className="link word-next" onClick={() => atlas('istanbul/' + target)}>
            {t('Haritada gör', 'View on map')}
            <MapPin size={16} />
          </button>
        )}
        {['lemma', 'kitabi'].includes(w.id) &&
          action('kitab', t('Kitābın kökünü incele', 'See the root of kitāb'))}
        {w.id === 'mekteb' &&
          action('mektep', t('Mektebin kökenini incele', 'See the origin of mektep'))}
        {w.id === 'kitab' &&
          action('arabic', t('İbranice ve Aramice ile karşılaştır', 'Compare with Hebrew and Aramaic'))}
      </div>
      <div className="word-sources">
        <div className="flex-between">
          <span>
            <LibraryBig size={15} />
            {t('Kaynaklar', 'Sources')}
          </span>
          <small>{explanation?.id}</small>
        </div>
        {cited.map((id) => (
          <Source id={id} key={id} />
        ))}
      </div>
    </div>
  ) : (
    <div className="word-body">
      <div className="eyebrow">{t('Yayım filtresi', 'Publication filter')}</div>
      <h2>{t('Kayıt gizlendi', 'Record hidden')}</h2>
      <p>
        {t(
          'Bu filtre Redhouse’u ve İstanbul işaretini gizler. TDK’nın Arapça köken bilgisi geçerliliğini korur.',
          'This filter hides Redhouse and its İstanbul pin. The dictionary evidence for Arabic origin remains available.',
        )}
      </p>
      <button className="btn primary" onClick={() => evidence.set(defaultScope)}>
        {t('Kaydı geri getir', 'Restore record')}
      </button>
      {action('mektep', t('Köken bilgisini aç', 'See evidence for origin'))}
    </div>
  )
  return (
    <div className="word-screen">
      {origin && (
        <button className="link return-read" onClick={() => open(origin)}>
          <ChevronLeft size={16} />
          {t('Metne dön', 'Back to reading')} · {getCase(origin).title[lang]}
        </button>
      )}
      <div className="word-intro">
        <div>
          <div className="eyebrow">
            <Network size={17} />
            {t('Kökler', 'Roots')} · K–T–B
          </div>
          <h1>{t('Kelime ağı', 'Word network')}</h1>
        </div>
        <button className="btn ghost" onClick={() => setTest(true)}>
          <GraduationCap />
          {t('Kendini dene', 'Practice')}
        </button>
      </div>
      <div className="word-toolbar" ref={holder}>
        <div className="scope-tabs">
          {views.map((v) => (
            <button
              aria-pressed={view === v}
              key={v}
              onClick={() => view !== v && select(entryPoints[v], false)}
            >
              {titleFor(v, lang)}
            </button>
          ))}
        </div>
        <div className="modes">
          {[Network, List].map((Icon, i) => (
            <button
              key={i}
              title={i ? t('Liste', 'List') : t('Ağ', 'Network')}
              aria-label={i ? t('Liste', 'List') : t('Ağ', 'Network')}
              aria-pressed={list === !!i}
              onClick={() => setList(!!i)}
            >
              <Icon size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className="word-layout">
        <section className="word-board">
          <div className="board-head">
            <h2>
              {view === 'loans'
                ? t('Kitap ile mektep nasıl bağlantılı?', 'How are kitap and mektep connected?')
                : view === 'compare'
                  ? t('Aynı üç harfi bulabilir misin?', 'Can you spot the same three letters?')
                  : t('Belgeler bize ne söylüyor?', 'What do the records show?')}
            </h2>
            {view === 'loans' && (
              <button className="mini" aria-pressed={suffix} onClick={() => setSuffix(!suffix)}>
                <span className="mini-switch" />
                {t('Ek getir', 'Add suffix')}
              </button>
            )}
          </div>
          <p className="network-tip">
            {t(
              'Bir sözcük ya da bağlantı seçerek kaynağını incele.',
              'Select a word or a link to see its evidence.',
            )}
          </p>
          {view === 'records' && (
            <div className="record-controls">
              <b>{t('Sözlük yayım yılı sınırı', 'Lexicon publication cutoff')}</b>
              <Cutoff lang={lang} evidence={evidence} />
            </div>
          )}
          <Diagram
            view={view}
            target={target}
            lang={lang}
            list={list}
            select={select}
            suffix={asSuffix}
            scope={evidence.scope}
          />
          <div className="root-legend">
            {types.map((kind) => (
              <span className={'type-' + kind} key={kind}>
                <i />
                {label[kind][lang]}
              </span>
            ))}
          </div>
          {view === 'compare' && (
            <p className="board-caption">
              {t(
                'Bu örneklerde İbranice ve Aramice için aynı yazı kullanılıyor. Arapçada da sağdan sola oku.',
                'The Hebrew and Aramaic examples use the same script here. All three are read from right to left.',
              )}
            </p>
          )}
          {view === 'records' && (
            <p className="board-caption">
              {t(
                'Yıl sınırı yalnızca sözlüğe uygulanır. Ayetin sırası ve sözcüğün kökeni bu filtreyle değişmez.',
                'The cutoff applies only to the lexicon. It leaves the verse reference and the word’s origin unchanged.',
              )}
            </p>
          )}
        </section>
        <aside
          ref={panel}
          className="word-info"
          tabIndex={-1}
          aria-label={t('Bağlantı ayrıntıları', 'Link details')}
          aria-live="polite"
        >
          <button
            className="link return-graph"
            onClick={() => holder.current?.scrollIntoView({ block: 'start' })}
          >
            <ArrowUp size={15} />
            {list ? t('Listeye dön', 'Back to list') : t('Ağa dön', 'Back to graph')}
          </button>
          {detail}
        </aside>
      </div>
      {test && (
        <Trial
          lang={lang}
          close={() => setTest(false)}
          inspect={(id) => {
            setTest(false)
            select(id)
          }}
        />
      )}
      {note !== null && (
        <Modal title={t('Notuma ekle', 'Add to note')} onClose={() => setNote(null)}>
          <p>
            {getCase(noteId).title[lang]} ·{' '}
            {t('Mevcut not ve yeni bağlantı', 'Current note and new link')}
          </p>
          <textarea
            className="mynote"
            aria-label={t('Okuma notum', 'My reading note')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="actions">
            <button
              className="btn primary"
              onClick={() => {
                journal.saveNote(noteId, note!)
                setNote(null)
                location.hash = '#/notes'
              }}
              disabled={!note.trim()}
            >
              <Check />
              {t('Deftere kaydet', 'Save to notebook')}
            </button>
            <button className="link" onClick={() => setNote(null)}>
              {t('Vazgeç', 'Cancel')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
