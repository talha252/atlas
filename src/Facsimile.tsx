import { useState, useEffect, useRef } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Copy,
  ExternalLink,
  Grid2X2,
  History,
  Layers,
  Library,
  MapPin,
  Network,
  NotebookPen,
  ScanSearch,
  ScanText,
} from 'lucide-react'
import { tr, getCase, type Lang } from './data'
import { media } from './media'
import { Save, Modal, type Shared } from './common'
import {
  findObject,
  collectionId,
  excerptWord,
  studyOnly,
  hasScan,
  objects,
  names,
  entries,
  regionKey,
  regionOf,
  urlOf,
  readingUrl,
  signBounds,
  turkicSigns,
  restoreSelection,
  reviewState,
  wordBySource,
  sourceByLesson,
  type Artifact,
  type Region,
} from './facsimiles'
import Surface from './Surface'
import SignReader, { useScriptFont } from './SignReader'
import { inspectSigns } from './signReading'
import { preference, readingPlace, remember, resumeUrl } from './readingPlace'
import { PassageTabs, PracticeLink } from './Practice'
import { lines } from './linePractice'
import { stripUrl } from './inscription'
import './facsimile.css'
const small = (o: Artifact) => media('/' + collectionId(o) + '-sm.webp')
function readLocation() {
  try {
    return localStorage.getItem('ya.facsimile') || ''
  } catch {
    return ''
  }
}
export function SourceLinks({ lang, id }: { lang: Lang; id: string }) {
  const t = tr(lang)
  return (
    <section className="ms-bridges">
      <h2>
        <ScanText size={19} />
        {t('Eser üzerinde incele', 'Inspect the originals')}
      </h2>
      {id === 'aga' && (
        <p>
          {t(
            'Yazı karşılaştırması için iki ayrı eser. Gılgamış metni bu nesnelerde yer almıyor.',
            'Two separate objects for comparing writing. Neither carries this Gilgamesh passage.',
          )}
        </p>
      )}
      <div>
        {sourceByLesson[id]?.map((path) => {
          const [a, b] = path.split('/'),
            o = findObject(a)!,
            r = regionOf(o, b)
          return (
            <a href={urlOf(o, r)} key={path}>
              <img src={small(o)} alt="" />
              <span>
                {o.title[lang]}
                <small>
                  {r.latin} · {o.ref}
                </small>
              </span>
            </a>
          )
        })}
      </div>
    </section>
  )
}
function CharacterTable({
  r,
  o,
  lang,
  missing,
}: {
  r: Region
  o: Artifact
  lang: Lang
  missing: boolean
}) {
  const t = tr(lang)
  return (
    <details className="character-list">
      <summary>
        {t('İşaretler ve Unicode', 'Signs and Unicode')}
        <ChevronDown size={15} />
      </summary>
      {Array.from(r.glyph)
        .filter((ch) => ch !== ' ')
        .map((ch, i) => (
          <div key={i}>
            {missing ? (
              <span>{i + 1}</span>
            ) : (
              <bdi className={'entry-glyph f-' + collectionId(o)}>
                {/\p{M}/u.test(ch) ? '◌' + ch : ch}
              </bdi>
            )}
            <span>
              {r.values[i] && <b>{r.values[i]} · </b>}U+
              {ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}
              <small>{names[ch]}</small>
            </span>
          </div>
        ))}
    </details>
  )
}
const filters = [
  ['irk', 'orkhon'],
  ['grain', 'nippur'],
  ['birmingham', 'taha'],
  ['tugra', 'redhouse', 'katib', 'kitab', 'mektub'],
]
function dateSort(o: Artifact) {
  return [
    'grain',
    'nippur',
    'birmingham',
    'taha',
    'orkhon',
    'irk',
    'tugra',
    'katib',
    'kitab',
    'redhouse',
    'mektub',
  ].indexOf(o.id)
}
function ResumeLabel({ item, lang }: { item: Artifact; lang: Lang }) {
  const saved = readingPlace(item)
  if (!saved) return null
  const t = tr(lang)
  const ordinal = item.regions.indexOf(saved.r) + 1
  return (
    <small className="ms-resume">
      <History size={14} aria-hidden="true" />
      {t('Devam et', 'Resume')} · {ordinal}/{item.regions.length}
      {saved.sign >= 0 && ' · ' + t('İşaret ', 'Sign ') + (saved.sign + 1)}
    </small>
  )
}
function Browse({ o, lang, close }: { o: Artifact; lang: Lang; close: () => void }) {
  const t = tr(lang),
    [filter, setFilter] = useState(() => {
      const n = Number(preference('filter'))
      return Number.isInteger(n) && n > 0 && n <= filters.length ? n : 0
    })
  const group = [
    t('Tümü', 'All'),
    t('Eski Türkçe', 'Old Turkic'),
    t('Çivi yazısı', 'Cuneiform'),
    t('Arapça', 'Arabic'),
    t('Osmanlı', 'Ottoman'),
  ]
  return (
    <Modal title={t('Eser koleksiyonu', 'Object collection')} onClose={close}>
      <div className="ms-filter">
        {group.map((label, i) => (
          <button
            key={i}
            aria-pressed={i === filter}
            onClick={() => {
              setFilter(i)
              remember('filter', String(i))
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="ms-shelf">
        {objects
          .filter((obj) => !filter || filters[filter - 1].includes(obj.id))
          .sort((a, b) => dateSort(a) - dateSort(b))
          .map((item) => (
            <a
              href={resumeUrl(item)}
              onClick={close}
              key={item.id}
              aria-current={o === item ? 'page' : undefined}
            >
              <img src={small(item)} alt="" />
              <span>
                <strong>{item.title[lang]}</strong>
                <small>
                  {item.period[lang]} · {item.language[lang]}
                </small>
                <small>
                  {item.regions.length} {t('bölge', 'regions')}
                </small>
                <ResumeLabel item={item} lang={lang} />
              </span>
            </a>
          ))}
      </div>
    </Modal>
  )
}
function Filmstrip({
  o,
  current,
  lang,
  browse,
}: {
  o: Artifact
  current: string
  lang: Lang
  browse: () => void
}) {
  const t = tr(lang)
  const rail = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = rail.current!,
      card = el.querySelector<HTMLElement>('[aria-current]')!
    if (
      card.offsetLeft < el.scrollLeft ||
      card.offsetLeft + card.offsetWidth > el.scrollLeft + el.clientWidth
    )
      el.scrollLeft = card.offsetLeft - el.clientWidth / 2 + card.offsetWidth / 2
  }, [o])
  return (
    <section className="ms-film">
      <div className="ms-film-head">
        <h2>
          {t('Koleksiyon', 'Collection')} <span>{objects.length}</span>
        </h2>
        <div>
          <button onClick={browse}>
            <Grid2X2 size={16} />
            {t('Tümünü gör', 'View all')}
          </button>
          {[-1, 1].map((n) => (
            <button
              key={n}
              aria-label={
                n < 0 ? t('Sola kaydır', 'Scroll left') : t('Sağa kaydır', 'Scroll right')
              }
              onClick={() =>
                rail.current?.scrollBy({
                  left: n * rail.current.clientWidth * 0.7,
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'instant'
                    : 'smooth',
                })
              }
            >
              {n < 0 ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
          ))}
        </div>
      </div>
      <div className="ms-strip" ref={rail}>
        {objects.map((a) => (
          <a
            key={a.id}
            href={o === a ? current : resumeUrl(a)}
            aria-current={o === a ? 'page' : undefined}
          >
            <img loading="lazy" src={small(a)} alt="" />
            <span>
              <strong>{a.title[lang]}</strong>
              <small>{a.language[lang]}</small>
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
type Props = Shared & { id: string; spot: string; testing: boolean; position: string }
export default function Facsimile(props: Props) {
  const location = restoreSelection(props.id, props.spot, readLocation(), props.position)
  return (
    <Desk
      key={location.o.id}
      {...props}
      {...location}
      testing={props.testing && hasScan(location.o) && !studyOnly(location.o)}
    />
  )
}
function Desk({
  o,
  r,
  lang,
  journal,
  open,
  roots,
  testing,
  layer: savedLayer,
  sign,
}: Props & ReturnType<typeof restoreSelection>) {
  const t = tr(lang),
    idx = o.regions.indexOf(r),
    key = regionKey(o.id, r.id),
    n = o.regions.length
  const [tab, setTab] = useState<'reading' | 'source'>('reading')
  const [modal, setModal] = useState<'browse' | 'note' | ''>('')
  const [draft, setDraft] = useState(''),
    [showLatin, revealLatin] = useState(() => sign >= 0 || preference('hide.' + o.id) !== '1'),
    [copy, setCopy] = useState('')
  const [answer, setAnswer] = useState(''),
    [hint, setHint] = useState(false)
  const [finished, setFinished] = useState<string[]>([]),
    [right, setRight] = useState(0)
  const [practiceLayer, setPracticeLayer] = useState(0)
  const layer = testing ? practiceLayer : savedLayer
  function selectSign(index: number) {
    if (!testing && sign !== index) location.hash = readingUrl(o, r, layer, index)
  }
  function changeLayer(next: number) {
    if (testing) setPracticeLayer(next)
    else location.hash = readingUrl(o, r, next, sign)
  }
  const stage = useRef<HTMLDivElement>(null)
  const line = lines.find((l) => l.object === o.id)
  const word = excerptWord(r)
  const parent = findObject(collectionId(o))!
  const canRecord = !studyOnly(o)
  const signs = inspectSigns(r, line)
  const missing = useScriptFont(signs[0]?.glyph)
  const interactive = signs.length > 0
  const focusSign = tab === 'reading' && !testing && showLatin ? sign : -1
  const selected = signs[focusSign]
  const aligned = !!signBounds(o.pages[layer].image, r, 0)
  const unit = selected?.reading
  const worn = line?.plates[layer]?.worn.includes(r.id)
  const returnToImage = () => {
    const el = stage.current
    if (el && window.innerWidth <= 850 && el.getBoundingClientRect().top < 0)
      el.scrollIntoView({ block: 'start' })
  }
  const passages: Record<string, string> = {
    ...(line ? { [o.id]: line.translation[lang] } : {}),
    birmingham: t(
      'Rabbinin kitabından sana vahyedileni oku. O’nun sözlerini değiştirecek kimse yoktur.',
      'Recite what has been revealed to you from your Lord’s book. No one can change His words.',
    ),
    taha: t(
      'Rahmân ve Rahîm olan Allah’ın adıyla. Tâ Hâ. Kur’an’ı sana sıkıntı çekesin diye indirmedik.',
      'In the name of God, the Compassionate, the Merciful. Ṭā Hā. We did not send the Qur’an down to you for you to suffer.',
    ),
  }
  const current = reviewState(journal.activeAttempts, key)
  const completed = o.regions.filter(
    (a) => reviewState(journal.activeAttempts, regionKey(o.id, a.id)).stage > 0,
  ).length
  const due = entries.filter((e) => hasScan(e.o) && reviewState(journal.activeAttempts, e.id).due)
  const other = r.related.split('/'),
    pair = findObject(other[0]),
    compare = pair ? regionOf(pair, other[1]) : null
  const sameSign = selected && aligned && compare?.glyph === r.glyph
  const nextInOrder = (by: number) => o.regions[(idx + by + n) % n]
  const readingTarget = testing
    ? (readingPlace(o)?.href ?? urlOf(o, r))
    : readingUrl(o, r, layer, sign)
  const backToReading = () => {
    setTab('reading')
    if (testing) location.hash = readingTarget
  }
  useEffect(() => {
    if (testing) return
    remember(o.id, readingUrl(o, r, layer, sign))
    if (sign >= 0) revealLatin(true)
    try {
      localStorage.setItem('ya.facsimile', readingUrl(o, r, layer, sign).replace('#/item/', 'ms/'))
      localStorage.setItem('ya.lastView', '#/home')
    } catch {}
  }, [o, r, layer, sign, testing])
  useEffect(() => setCopy(''), [key, focusSign])
  useEffect(() => {
    setAnswer('')
    setHint(false)
    setModal('')
    if (!testing) {
      setPracticeLayer(savedLayer)
      setFinished([])
      setRight(0)
    }
  }, [key, testing, savedLayer])
  function pick(item: Region) {
    if (!testing) {
      setTab('reading')
      location.hash = readingUrl(o, item, layer)
      returnToImage()
      return
    }
    if (answer || !journal.ready) return
    setAnswer(item.id)
    const hit = item.id === r.id
    journal.record(key, 0, hit, hint)
    setFinished((xs) => [...new Set([...xs, r.id])])
    if (hit && !hint) setRight((v) => v + 1)
  }
  function goTest() {
    setTab('reading')
    setAnswer('')
    setHint(false)
    setRight(0)
    setFinished([])
    const todo = o.regions.find(
      (a) => reviewState(journal.activeAttempts, regionKey(o.id, a.id)).due,
    )
    const pending = o.regions.filter(
      (a) => !reviewState(journal.activeAttempts, regionKey(o.id, a.id)).stage && a !== r,
    )
    const list = pending.length ? pending : o.regions.filter((a) => a !== r)
    const next = todo ?? list[Math.floor(Math.random() * list.length)]
    location.hash = urlOf(o, next, true)
  }
  function advance() {
    const remaining = o.regions.filter((a) => !finished.includes(a.id))
    const next = remaining[Math.floor(Math.random() * remaining.length)]
    if (next) location.replace(urlOf(o, next, true))
    else backToReading()
  }
  async function copyText(text: string, mode: 'word' | 'sign') {
    try {
      await navigator.clipboard.writeText(text)
      setCopy(mode)
    } catch {
      setCopy('manual-' + mode)
    }
  }
  const tabs = [t('Okuma', 'Read'), t('Bul', 'Find'), t('Kaynaklar', 'Sources')]
  const chooseTab = (i: number) => {
    if (i === 1) {
      if (!testing) goTest()
      return
    }
    if (testing) location.hash = readingTarget
    setTab(i === 0 ? 'reading' : 'source')
  }
  const graph = wordBySource[o.id]
  const styleClass = 'entry-glyph f-' + parent.id
  return (
    <div className="ms-page" data-object={o.id}>
      <div className="ms-head">
        <div>
          <div className="ms-kicker">
            {o.language[lang]}
          </div>
          <div className="ms-title">
            <h1>{o.title[lang]}</h1>
            <button
              title={t('Eser seç', 'Choose an object')}
              aria-label={t('Eser seç', 'Choose an object')}
              onClick={() => setModal('browse')}
            >
              <ChevronDown size={20} />
            </button>
          </div>
          <div className="ms-meta">
            <span>{o.period[lang]}</span>
            <span>
              <MapPin size={15} />
              {o.place[lang]}
            </span>
          </div>
        </div>
        <div className="ms-actions">
          {due.length > 0 && !testing && (
            <a className="btn ghost" href={urlOf(due[0].o, due[0].r, true)}>
              <History />
              {t('Tekrar', 'Review')} · {due.length}
            </a>
          )}
        </div>
      </div>
      {!testing && line && (
        <PassageTabs line={line} lang={lang} reader strip={stripUrl(line, r, layer, sign)} />
      )}
      {!testing && (line || o.id === 'irk') && <PracticeLink line={line} lang={lang} />}
      <div className="ms-layout">
        <div className="ms-stage" ref={stage}>
          {testing && (
            <div className="ms-question" role="status">
              <ScanSearch size={19} />
              {answer || hint
                ? hint || answer !== r.id
                  ? t('Doğru bölge', 'Correct area') + ' · ' + (idx + 1)
                  : t('Doğru', 'Correct')
                : t('Görüntüde bul', 'Find in the image')}{' '}
              <strong>{r.latin}</strong> · {r.gloss[lang]}
            </div>
          )}
          {hasScan(o) ? (
            <Surface
              o={o}
              r={r}
              lang={lang}
              choose={pick}
              testing={testing}
              answer={answer}
              hint={hint}
              sign={focusSign}
              layer={layer}
              changeLayer={changeLayer}
              masked={!showLatin}
              clearSign={() => selectSign(-1)}
            />
          ) : (
            <section className="ms-side ms-info text-witness">
              <div className="ms-kicker">
                {o.ref} · {o.unit[lang]}
              </div>
              <p>
                {t(
                  'Bu kopyada sayfa fotoğrafı yerine editörlü okuma metni var. İncelemek için bir sözcüğe dokun.',
                  'This edition provides an edited reading. Tap a word to inspect it. The original scan is available separately.',
                )}
              </p>
              <div dir="rtl" lang="ar" className="text-witness-words">
                {o.regions.map((item) => (
                  <button key={item.id} aria-pressed={item.id === r.id} onClick={() => pick(item)}>
                    {item.glyph}
                  </button>
                ))}
              </div>
              <p>{o.warning[lang]}</p>
              <a className="link" target="_blank" rel="noopener noreferrer" href={o.links[0].url}>
                {t('Kütüphane kaydı', 'Library information')} <ExternalLink size={16} />
              </a>
              <a
                className="link"
                target="_blank"
                rel="noopener noreferrer"
                href={o.links.at(-1)!.url}
              >
                {t('Sayfa görselini aç', 'View the manuscript page')} <ExternalLink size={16} />
              </a>
            </section>
          )}
        </div>
        <aside className="ms-side">
          <div className="ms-tabs">
            {[BookOpen, ScanSearch, Library].map((Icon, i) =>
              i === 1 && (!hasScan(o) || !canRecord) ? null : (
                <button
                  key={i}
                  onClick={() => chooseTab(i)}
                  aria-pressed={testing ? i === 1 : tab === 'reading' ? i === 0 : i === 2}
                >
                  <Icon size={17} />
                  {tabs[i]}
                </button>
              ),
            )}
          </div>
          {testing ? (
            <div className="ms-info ms-drill">
              <div className="ms-kicker">
                {t('Görsel alıştırma', 'Image practice')} ·{' '}
                {Math.min(n, finished.length + (answer ? 0 : 1))} / {n}
              </div>
              <h2>{t('Hangi bölge?', 'Which region?')}</h2>
              <p>
                {t(
                  'Görüntüdeki çerçeveye veya numarasına dokun. Gerekirse önce yakınlaştır.',
                  'Choose a frame in the image or its number. Zoom in if needed.',
                )}
              </p>
              <div className="ms-digits">
                {o.regions.map((a, i) => (
                  <button
                    key={a.id}
                    disabled={!!answer || !journal.ready}
                    className={answer && a === r ? 'yes' : a.id === answer ? 'no' : ''}
                    onClick={() => pick(a)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              {!answer ? (
                <>
                  <button className="link" disabled={hint} onClick={() => setHint(true)}>
                    <CircleHelp size={17} />
                    {t('Konumu göster', 'Reveal location')}
                  </button>
                  {hint && (
                    <p>
                      {r.loc[lang]} · {idx + 1}. {t('bölge', 'region')}
                    </p>
                  )}
                </>
              ) : (
                <div className="drill-result" role="status">
                  <strong>
                    {answer === r.id
                      ? hint
                        ? t('İpucuyla buldun', 'Located with help')
                        : t('Doğru', 'Correct')
                      : t('Doğru bölge', 'Correct area') + ' · ' + (idx + 1)}
                  </strong>
                  <p>{r.explain[lang]}</p>
                  {finished.length === n && (
                    <b>
                      {t('Tur bitti. Yardımsız doğru', 'Round complete. Unassisted correct')} ·{' '}
                      {right}/{n}
                    </b>
                  )}
                  <button className="btn primary" onClick={advance}>
                    {finished.length === n
                      ? t('Okumaya dön', 'Return to reading')
                      : t('Sıradaki', 'Next')}
                  </button>
                </div>
              )}
              <div className="ms-status">
                {completed} / {n} {t('yardımsız bulundu', 'found without help')}
              </div>
              <button className="link" onClick={backToReading}>
                {t('Alıştırmayı kapat', 'End practice')}
              </button>
            </div>
          ) : tab === 'reading' ? (
            <>
              <div className="ms-info">
                <div className="ms-counter">
                  <span>{r.loc[lang]}</span>
                  <div>
                    <button
                      aria-label={t('Önceki bölge', 'Previous region')}
                      onClick={() => pick(nextInOrder(-1))}
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <b>
                      {idx + 1} / {n}
                    </b>
                    <button
                      aria-label={t('Sonraki bölge', 'Next region')}
                      onClick={() => pick(nextInOrder(1))}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
                <div className="ms-focus" aria-live="polite">
                  <div className="ms-word">
                    {interactive ? (
                      <SignReader
                        documentId={parent.id}
                        signs={signs}
                        selected={focusSign}
                        lang={lang}
                        missing={missing}
                        masked={!showLatin}
                        select={(index) => {
                          selectSign(index)
                          if (aligned && index >= 0) returnToImage()
                        }}
                      />
                    ) : r.glyph ? (
                      <bdi dir={o.direction} className={styleClass}>
                        {r.glyph}
                      </bdi>
                    ) : (
                      <strong>{showLatin ? r.latin : t('Bölge ', 'Area ') + (idx + 1)}</strong>
                    )}
                    {interactive && (
                      <span className="sign-position">
                        {focusSign < 0
                          ? signs.length + t(' işaret', ' signs')
                          : t('İşaret ', 'Sign ') + (focusSign + 1) + ' / ' + signs.length}
                      </span>
                    )}
                    <div className="ms-edit">
                      <button
                        className="iconbtn"
                        aria-label={t('Metni kopyala', 'Copy text')}
                        title={t('Metni kopyala', 'Copy text')}
                        onClick={() => copyText(r.glyph || r.latin, 'word')}
                      >
                        {copy === 'word' ? <Check size={18} /> : <Copy size={17} />}
                      </button>
                      {canRecord && <Save lang={lang} id={key} journal={journal} />}
                    </div>
                  </div>
                  {word?.caution && (
                    <span className="ms-caution worn-word">{word.caution[lang]}</span>
                  )}
                  {worn && (
                    <span className="ms-caution worn-word">
                      {t(
                        'Bu levhada izler silik. Çerçeve sözcüğün yaklaşık yerini gösterir.',
                        'The traces on this plate are faint. The frame gives the approximate word position.',
                      )}
                    </span>
                  )}
                  {copy.startsWith('manual-') && (
                    <input
                      aria-label={t('Kopyalanacak metin', 'Text to copy')}
                      readOnly
                      value={copy === 'manual-sign' ? selected?.glyph : r.glyph || r.latin}
                      onFocus={(e) => e.target.select()}
                    />
                  )}
                  {interactive &&
                    showLatin &&
                    (selected ? (
                      <div className="sky-info">
                        <div className="sign-heading">
                          <b>
                            {(unit || selected.value) && (unit || selected.value) + ' · '}
                            {selected.code}
                          </b>
                          <button onClick={() => copyText(selected.glyph, 'sign')}>
                            {copy === 'sign' ? <Check size={16} /> : <Copy size={16} />}
                            {copy === 'sign'
                              ? t('Kopyalandı', 'Copied')
                              : t('İşareti kopyala', 'Copy sign')}
                          </button>
                        </div>
                        {selected.value && unit && selected.value !== unit && (
                          <small>{t('İşaret değeri', 'Sign value')} · {selected.value}</small>
                        )}
                        <small>{selected.name}</small>
                        {aligned
                          ? selected.note
                            ? selected.note[lang]
                            : t(
                                'Çerçeve yaklaşık konumu gösterir.',
                                'The frame marks an approximate position.',
                              )
                          : t(
                              'Görüntüdeki çerçeve sözcüğün tamamını gösterir.',
                              'The image frame marks the whole word.',
                            )}
                        {unit?.includes('(') && (
                          <p>
                            {unit} ·{' '}
                            {t(
                              'Parantezdeki ünlü okurken eklenir.',
                              'The vowel in parentheses is supplied when reading.',
                            )}
                          </p>
                        )}
                        {sameSign && pair && compare && (
                          <a
                            className="ms-compare sign-compare"
                            href={readingUrl(pair, compare, 0, focusSign)}
                          >
                            <Layers size={16} />
                            {t('Aynı işaret', 'Same sign')} ·{' '}
                            {pair === o ? compare.loc[lang] : pair.title[lang]}
                          </a>
                        )}
                      </div>
                    ) : (
                      <span className="sky-help">
                        {aligned
                          ? t(
                              'Taşta veya kâğıtta görmek için bir harfe dokun.',
                              'Select a sign to locate it on the image.',
                            )
                          : t(
                              'İşareti seçerek okunuşunu incele.',
                              'Select a sign to inspect its reading.',
                            )}
                      </span>
                    ))}
                  {!showLatin ? null : (
                    <>
                      <div className="ms-gloss">
                        {r.glyph && (
                          <>
                            <bdi>{word?.editorial ?? r.latin}</bdi>
                            <span>·</span>
                          </>
                        )}
                        {r.gloss[lang]}
                      </div>
                      <details className="reading-note" key={r.id}><summary>{t('Okuma notu','Reading note')}</summary><p>{r.explain[lang]}</p></details>
                    </>
                  )}
                </div>
                <div className="ms-sequence-title">
                  <b>
                    {passages[o.id] ? t('Okuma sırası', 'Reading order') : t('Bölgeler', 'Regions')}
                  </b>
                  <button
                    onClick={() => {
                      revealLatin(!showLatin)
                      remember('hide.' + o.id, showLatin ? '1' : '')
                      selectSign(-1)
                    }}
                    aria-pressed={showLatin}
                  >
                    {showLatin
                      ? t('Okumayı gizle', 'Hide reading')
                      : t('Okumayı göster', 'Show reading')}
                  </button>
                </div>
                <div className="ms-sequence">
                  {o.regions.map((a, i) => (
                    <button key={a.id} aria-pressed={r === a} onClick={() => pick(a)}>
                      <span>{i + 1}</span>
                      {showLatin ? (
                        (excerptWord(a)?.editorial ?? a.latin)
                      ) : a.glyph ? (
                        missing ? (
                          <bdi className="code-sequence" dir="ltr">
                            {turkicSigns(a)
                              .map((x) => x.code)
                              .join(' ')}
                          </bdi>
                        ) : (
                          <bdi className={styleClass}>{a.glyph}</bdi>
                        )
                      ) : null}
                    </button>
                  ))}
                </div>
                {passages[o.id] && showLatin && (
                  <blockquote className="ms-passage">{passages[o.id]}</blockquote>
                )}
                {showLatin && r.glyph && (
                  <CharacterTable r={r} o={o} lang={lang} key={key} missing={missing} />
                )}
                {showLatin && !sameSign && pair && compare && (
                  <a
                    href={readingUrl(pair, compare, pair === o ? layer : 0)}
                    className="ms-compare"
                  >
                    <img src={small(pair)} alt="" />
                    <span>
                      <small>{t('Karşılaştır', 'Compare')}</small>
                      {pair === o ? compare.loc[lang] : pair.title[lang]} · {compare.latin}
                    </span>
                    <Layers size={17} />
                  </a>
                )}
                {graph && showLatin && (
                  <button className="link" onClick={() => roots(graph)}>
                    <Network size={16} />
                    {t('K–T–B ağında incele', 'Explore the K–T–B network')}
                  </button>
                )}
                {hasScan(o) && current.total > 0 && (
                  <span className="ms-status">
                    {current.due
                      ? t('Tekrar zamanı', 'Due for review')
                      : t('Sonraki tekrar', 'Next review') +
                        ' · ' +
                        new Date(current.next).toLocaleDateString(
                          lang === 'tr' ? 'tr-TR' : 'en-GB',
                        )}
                  </span>
                )}
              </div>
              {canRecord && (
                <div className="ms-bottom">
                  <button
                    className="btn ghost"
                    disabled={!journal.ready}
                    onClick={() => {
                      setDraft(journal.note(key))
                      setModal('note')
                    }}
                  >
                    <NotebookPen />
                    {journal.note(key) ? t('Notum', 'My note') : t('Not al', 'Add note')}
                  </button>
                  {hasScan(o) && (
                    <button className="btn primary" onClick={goTest} disabled={!journal.ready}>
                      <ScanSearch />
                      {t('Kendini dene', 'Practice')}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="ms-info ms-sources">
              <div className="ms-kicker">{o.ref}</div>
              <h2>{o.title[lang]}</h2>
              <p>{o.overview[lang]}</p>
              <p>{o.medium[lang]}</p>
              <p className="ms-caution">{o.warning[lang]}</p>
              <div className="ms-credit">
                {o.credit}
                <small>{o.rights[lang]}</small>
              </div>
              {o.links.map((a) => (
                <a key={a.url} href={a.url} rel="noopener noreferrer" target="_blank">
                  {a.label}
                  <ExternalLink size={16} />
                </a>
              ))}
              <button className="btn ghost" onClick={() => open(o.lesson)}>
                <BookOpen />
                {getCase(o.lesson).title[lang]}
              </button>
            </div>
          )}
        </aside>
      </div>
      <Filmstrip o={parent} current={readingTarget} lang={lang} browse={() => setModal('browse')} />
      {modal === 'browse' && <Browse o={parent} lang={lang} close={() => setModal('')} />}
      {modal === 'note' && (
        <Modal title={t('Bölge notu', 'Region note')} onClose={() => setModal('')}>
          <p>
            {o.title[lang]} · {r.loc[lang]} · {r.latin}
          </p>
          <textarea
            className="mynote"
            aria-label={t('Notum', 'My note')}
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="actions">
            <button
              className="btn primary"
              disabled={!draft.trim() || !journal.ready}
              onClick={() => {
                journal.saveNote(key, draft)
                setModal('')
              }}
            >
              <Check />
              {t('Kaydet', 'Save')}
            </button>
            <button className="link" onClick={() => setModal('')}>
              {t('Vazgeç', 'Cancel')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
