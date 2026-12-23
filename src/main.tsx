import { LearningContext } from './useLearning'
import { media } from './media'
import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CircleHelp,
  BookOpen,
  NotebookPen,
  Search,
  ChevronRight,
  Network,
  X,
  Grid2X2,
  List,
  SlidersHorizontal,
  History,
  LibraryBig,
  GraduationCap,
} from 'lucide-react'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/source-sans-3'
import '@fontsource/noto-naskh-arabic/400.css'
import '@fontsource/noto-sans-old-turkic/400.css'
import '@fontsource/noto-sans-cuneiform/400.css'
import '@fontsource/noto-sans-hebrew/hebrew-400.css'
import './style.css'
import { useScope } from './evidence'
import { searchWords, label, validTarget } from './roots'
import { cases, type Entry, type Lang, getCase, tr } from './data'
import { matches } from './search'
import { Card, Modal, type Shared } from './common'
import { useJournal } from './journal'
import Reader from './Reader'
import Notebook from './Notebook'
import DeviceCheck from './DeviceCheck'
import Facsimile from './Facsimile'
import './explore.css'
import Practice from './Practice'
import { Start, Collection, Study } from './ReadingRoom'
import { extraResults, searchUrl } from './library'
import { leafById, leafResults } from './leaves'
import LeafReader from './LeafReader'
import Course from './Course'
import Independent from './Independent'
import { lines, defaultLine } from './linePractice'
import { findRegions, urlOf, findObject } from './facsimiles'
import { readCursor } from './focusWords'
import { stripPlace } from './inscription'
import { hasSeenTour, initialGuide, nearbyTopic, type GuideMode } from './tutorial'
import AtlasGuide from './AtlasGuide'
const Research = lazy(() => import('./Research'))
const Progress = lazy(() => import('./Progress'))
const Inscription = lazy(() => import('./Inscription'))
const Focus = lazy(() => import('./Focus'))
const Explore = lazy(() => import('./Explore'))
const Words = lazy(() => import('./Words'))
const Atlas = lazy(() => import('./Atlas'))
const AnabasisReader = lazy(() => import('./AnabasisReader'))
const groups = [
  ['start', BookOpen, 'Oku', 'Read'],
  ['collection', LibraryBig, 'Koleksiyon', 'Collection'],
  ['read', GraduationCap, 'Alıştırma', 'Practice'],
  ['notes', NotebookPen, 'Defter', 'Notebook'],
] as const
const filters = [
  ['all', 'Tüm dönemler', 'All periods'],
  ['aga', 'Eski Babil', 'Old Babylonian'],
  ['kitabi', '6–7. yüzyıl', '6th–7th century'],
  ['tengri', '8. yüzyıl', '8th century'],
  ['mektep', '19. yüzyıl', '19th century'],
] as const
function memory(k: string) {
  try {
    return localStorage.getItem('ya.' + k) || ''
  } catch {
    return ''
  }
}
function persist(k: string, v: string) {
  try {
    localStorage.setItem('ya.' + k, v)
  } catch {
    /* preferences are optional */
  }
}
function jump(path: string) {
  const hash = '#/' + path
  if (location.hash === hash) window.scrollTo(0, 0)
  else location.hash = hash
}
function App() {
  const [lang, setLang] = useState<Lang>(memory('lang') === 'en' ? 'en' : 'tr'),
    t = tr(lang)
  const [hash, setHash] = useState(location.hash),
    [search, setSearch] = useState(false)
  const [route = 'start', id = '', focus = '', ...position] = hash
    .replace(/^#\//, '')
    .split('/')
    .filter(Boolean)
  const guideRoute = route === 'guide' || route === 'tutorial'
  const page = guideRoute ? 'start' : route
  const [guide, showGuide] = useState<GuideMode | undefined>(() => initialGuide(route, hasSeenTour()))
  function closeGuide() {
    showGuide(undefined)
    if (guideRoute) {
      history.replaceState(history.state, '', '#/start')
      setHash('#/start')
    }
  }
  const journal = useJournal()
  const evidence = useScope()
  const [last, setLast] = useState(memory('last'))
  const isDesk = ['home', 'item', 'test'].includes(page)
  const progress = page === 'progress' || page === 'recall'
  const strip = page === 'line' ? stripPlace(hash) : undefined
  const cursor = page === 'focus' ? readCursor(hash) : undefined
  const leaf = page === 'leaf' ? leafById(id) : undefined
  const activeNav =
    page === 'notes' || page === 'check'
      ? 'notes'
      : progress || ['course', 'independent', 'practice', 'test'].includes(page) ||
          (page === 'read' && !id) ||
          (page === 'discover' && id === 'signs')
        ? 'read'
        : ['start', 'line', 'item', 'home', 'focus', 'leaf', 'research', 'anabasis'].includes(page)
          ? 'start'
          : 'collection'
  const practiceLine = lines.find((l) => l.id === id) ?? defaultLine
  const [filter, setFilter] = useState('all')
  const [asList, setAsList] = useState(false)

  useEffect(() => {
    function onChange() {
      setHash(location.hash)
      const route = location.hash.split('/')[1]
      showGuide(route === 'tutorial' || route === 'guide' ? initialGuide(route, true) : undefined)
      setSearch(false)
      const keep =
        location.hash.startsWith('#/item/') &&
        document.querySelector('.ms-page')?.getAttribute('data-object') ===
          location.hash.split('/')[2]
      if (
        !keep &&
        (!location.hash.startsWith('#/words/') || !document.querySelector('.word-screen'))
      )
        window.scrollTo(0, 0)
    }
    function shortcut(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('textarea,input,select,dialog,[contenteditable]')
      )
        return
      if (document.querySelector('dialog[open]')) return
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setSearch(false)
        showGuide('index')
        return
      }
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener('hashchange', onChange)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    persist('lang', lang)
    if (page === 'research') {
      document.title = (leafById(id)?.title[lang] ?? 'Kül Tigin') + ' · ' + t('Araştırma', 'Research') + ' · Yazı Atlası'
      return
    }
    if (progress) {
      document.title = t('İlerlemem', 'My progress') + ' · Yazı Atlası'
      return
    }
    if (strip || cursor) return
    if (page === 'anabasis') {
      document.title = 'Anabasis I · Yazı Atlası'
      return
    }
    if (page === 'check') {
      document.title = t('Cihaz kontrolü', 'Device check') + ' · Yazı Atlası'
      return
    }
    document.title =
      (leaf
        ? leaf.title[lang] + ' · '
        : page === 'collection'
          ? t('Koleksiyon', 'Collection') + ' · '
          : page === 'read' && !id
            ? t('Alıştırmalar', 'Practice') + ' · '
            : page === 'independent'
              ? t('Okuma alıştırması', 'Reading practice') + ' · '
              : page === 'course'
                ? (id === 'continuation'
                    ? t('Kağanlar ve halk', 'Rulers and people')
                    : t('Taştan kâğıda', 'From stone to paper')) + ' · '
                : page === 'practice'
                  ? practiceLine.title[lang] + ' · '
                  : page === 'item' && findObject(id)
                    ? findObject(id)!.title[lang] + ' · '
                    : page === 'words'
                      ? t('Kelime ağı', 'Word network') + ' · '
                      : page === 'read' && id
                        ? getCase(id).title[lang] + ' · '
                        : '') + 'Yazı Atlası'
  }, [lang, page, id])
  useEffect(() => {
    if (page === 'read' && id && cases.some((e) => e.id === id)) {
      setLast(id)
      persist('last', id)
    }
  }, [id, page])
  function open(id: string) {
    setSearch(false)
    jump('read/' + id)
  }
  function atlas(id: string) {
    setSearch(false)
    jump('atlas/' + id)
  }
  function roots(target: string, origin = '') {
    setSearch(false)
    jump('words/' + target + (origin ? '/' + origin : ''))
  }
  const shared = { lang, journal, open, atlas, evidence, roots }
  const nav = (
    <nav aria-label={t('Ana menü', 'Main menu')}>
      {groups.map(([k, Icon, tur, eng]) => (
        <a
          className={activeNav === k ? 'current' : ''}
          href={'#/' + k}
          key={k}
          aria-current={activeNav === k ? 'page' : undefined}
          onClick={() => {
            if (k === 'collection') {
              setFilter('all')
            }
          }}
        >
          <Icon size={19} />
          {t(tur, eng)}
        </a>
      ))}
    </nav>
  )
  const title = t('Koleksiyonda ara', 'Search collection')
  return (
    <LearningContext.Provider value={journal}>
      <header className="mast">
        <div className="wrap navwrap">
          <a
            className="brand"
            href="#/start"
            onClick={() => {
              setFilter('all')
            }}
          >
            <img alt="" src={media('/mark.svg')} />
            Yazı Atlası
          </a>
          {nav}
          <div className="utility">
            <button
              aria-label={title}
              title={title}
              className="search-btn"
              onClick={() => setSearch(true)}
            >
              <Search size={18} />
              <span>{t('Ara', 'Search')}</span>
              <kbd>/</kbd>
            </button>
            <button className="guide-launch" aria-haspopup="dialog"
              aria-label={t('Kullanım rehberi', 'How to use Yazı Atlası')}
              title={t('Kullanım rehberi', 'How to use Yazı Atlası')}
              onClick={() => showGuide('index')}>
              <CircleHelp size={20}/><span>{t('Rehber', 'Guide')}</span>
            </button>
            <div className="language" aria-label="Language">
              {(['tr', 'en'] as const).map((l) => (
                <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>
      <main className={isDesk ? 'wrap desk-wrap' : 'wrap'}>
        {journal.warning && (
          <p role="alert">
            {t(
              'Yerel depolama kullanılamıyor. Defterinin yedeğini indir.',
              'Storage unavailable. Download your notebook backup.',
            )}
          </p>
        )}
        {page === 'research' ? (
          <Suspense fallback={<p>…</p>}>
            <Research key={hash} id={id} lang={lang} focus={focus} position={position[0]} />
          </Suspense>
        ) : progress ? (
          <Suspense fallback={<p>…</p>}>
            <Progress key={hash} lang={lang} id={id} focus={focus} recall={page === 'recall'} />
          </Suspense>
        ) : page === 'anabasis' ? (
          <Suspense fallback={<p>…</p>}><AnabasisReader key={hash} lang={lang} chapter={id || '1'} section={focus} /></Suspense>
        ) : page === 'start' ? (
          <Start lang={lang} last={memory('lastView')} saved={memory('facsimile')} />
        ) : strip ? (
          <Suspense fallback={<p>…</p>}>
            <Inscription
              place={strip}
              lang={lang}
              onSelect={(url) => {
                history.replaceState(history.state, '', url)
                setHash(url)
              }}
            />
          </Suspense>
        ) : cursor ? (
          <Suspense fallback={<p>…</p>}>
            <Focus key={hash} initial={cursor} lang={lang} />
          </Suspense>
        ) : leaf ? (
          <LeafReader key={hash} lang={lang} d={leaf} position={focus} />
        ) : page === 'collection' ? (
          <Collection key={hash} lang={lang} filter={id} period={focus} term={position[0]} />
        ) : page === 'leaf' || page === 'focus' || page === 'line' ? (
          <Collection key={hash} lang={lang} filter="all" />
        ) : page === 'read' && !id ? (
          <Study lang={lang} />
        ) : page === 'discover' ? (
          <Suspense fallback={<p>…</p>}>
            <Explore lang={lang} section={id} focus={focus} position={position[0]} />
          </Suspense>
        ) : page === 'independent' ? (
          <Independent lang={lang} resume={id === 'resume'} />
        ) : page === 'course' ? (
          <Course key={id} lang={lang} second={id === 'continuation'} />
        ) : page === 'practice' ? (
          <Practice line={practiceLine} key={practiceLine.id} lang={lang} />
        ) : isDesk ? (
          <Facsimile
            id={id}
            spot={focus}
            position={position.join('/')}
            testing={page === 'test'}
            {...shared}
          />
        ) : page === 'read' && id && cases.some((c) => c.id === id) ? (
          <Reader
            key={id + '/' + focus}
            graphOrigin={validTarget(focus) ? focus : ''}
            entry={getCase(id)}
            {...shared}
            home={() => jump('texts')}
            atlas={(p) => {
              jump('atlas/' + p + '/' + id)
            }}
          />
        ) : page === 'words' ? (
          <Suspense fallback={<p>{t('Kökler yükleniyor…', 'Loading roots…')}</p>}>
            <Words
              target={validTarget(id) ? id : 'mektep'}
              origin={cases.some((c) => c.id === focus) ? focus : ''}
              {...shared}
            />
          </Suspense>
        ) : page === 'check' ? (
          <DeviceCheck lang={lang} />
        ) : page === 'notes' ? (
          <Notebook lang={lang} journal={journal} open={open} />
        ) : page === 'atlas' ? (
          <Suspense fallback={<p>{t('Harita yükleniyor…', 'Loading map…')}</p>}>
            <Atlas
              key={id + '/' + focus}
              initial={id}
              graphOrigin={validTarget(focus) && !cases.some((e) => e.id === focus) ? focus : ''}
              back={cases.some((e) => e.id === focus) ? focus : ''}
              {...shared}
            />
          </Suspense>
        ) : (
          <>
            <div className="sectionTop">
              <h1>{t('Metin incelemeleri', 'Text studies')}</h1>
              {last && (
                <button className="btn primary" onClick={() => open(last)}>
                  <History />
                  {t('Devam et', 'Resume')} · {getCase(last).title[lang]}
                </button>
              )}
            </div>
            <div className="flex-between collectionbar">
              <h2>
                {page === 'read'
                  ? t('Tüm okumalar', 'All readings')
                  : t('Zamanda keşfet', 'Explore through time')}
              </h2>
              <div className="actions tiny">
                <label className="period">
                  <SlidersHorizontal size={16} />
                  <span>{filters.find((f) => f[0] === filter)?.[lang === 'tr' ? 1 : 2]}</span>
                  <select
                    value={filter}
                    aria-label={t('Dönem seç', 'Choose period')}
                    onChange={(ev) => setFilter(ev.target.value)}
                  >
                    {filters.map(([fid, tr, en]) => (
                      <option key={fid} value={fid}>
                        {t(tr, en)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="modes">
                  {[Grid2X2, List].map((Icon, i) => (
                    <button
                      key={i}
                      aria-label={i ? t('Liste', 'List') : t('Kartlar', 'Cards')}
                      aria-pressed={i === Number(asList)}
                      onClick={() => setAsList(!!i)}
                    >
                      <Icon size={17} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="timeline">
              {cases.map((c, i) => (
                <button
                  key={c.id}
                  className={filter === 'all' || filter === c.id ? 'lit ' + c.id : c.id}
                  aria-pressed={filter === c.id}
                  onClick={() => setFilter(filter === c.id ? 'all' : c.id)}
                >
                  <span className="rail">
                    <i />
                  </span>
                  <b>{c.date[lang]}</b>
                </button>
              ))}
            </div>
            <div className={'cards ' + (asList || filter !== 'all' ? 'as-list' : '')}>
              {cases
                .filter((c) => filter === 'all' || c.id === filter)
                .map((c) => (
                  <Card key={c.id} entry={c} {...shared} />
                ))}
            </div>
            {filter !== 'all' && (
              <button className="link reset" onClick={() => setFilter('all')}>
                <X size={16} />
                {t('Dönem filtresini temizle', 'Clear period filter')}
              </button>
            )}
            <p className="caption">
              {t(
                'Tarihler sırasıyla kopya dönemini, parşömeni, anıtı ve sözlüğün basımını gösterir. Görseller temsilîdir.',
                'Dates refer to copies, parchment, dedication and publication respectively. The artwork is illustrative.',
              )}
            </p>
          </>
        )}
      </main>
      <div className="mobile-nav">{nav}</div>
      {guide && <AtlasGuide key={guide} lang={lang} language={setLang} mode={guide}
        nearby={nearbyTopic(page,id)} close={closeGuide}/>}
      {search && <Find lang={lang} roots={roots} open={open} close={() => setSearch(false)} />}
    </LearningContext.Provider>
  )
}
function Find({
  lang,
  roots,
  open,
  close,
}: {
  lang: Lang
  roots: (id: string) => void
  open: (id: string) => void
  close: () => void
}) {
  const t = tr(lang),
    [q, set] = useState(''),
    input = useRef<HTMLInputElement>(null)
  const found = q.trim() ? matches(cases, q) : []
  const readings = [
    ...leafResults(q).map(({ d, href }) => ({
      id: d.id,
      href,
      title: d.title,
      detail: d.language[lang] + ' · ' + d.date[lang],
      exact: false,
    })),
    ...extraResults(q).map((hit) => ({
      ...hit,
      detail: hit.date[lang],
      exact: 'exact' in hit && hit.exact,
    })),
  ].sort((a, b) => Number(b.exact) - Number(a.exact))
  const regions = q.trim() ? findRegions(q).slice(0, 10) : []
  function chooseRegion(i: number) {
    const { o, r } = regions[i]
    close()
    jump(urlOf(o, r).slice(2))
  }
  const terms = q.trim() ? searchWords(q).slice(0, 8) : []
  useEffect(() => {
    const frame = requestAnimationFrame(() => input.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <Modal title={t('Koleksiyonda ara', 'Search the collection')} onClose={close}>
      <label className="findinput">
        <Search size={20} />
        <input
          ref={input}
          type="search"
          value={q}
          onChange={(ev) => set(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter') {
              if (readings[0]) {
                close()
                jump(readings[0].href.slice(2))
              } else if (regions.length) chooseRegion(0)
              else if (terms[0]) roots(terms[0].id)
              else if (found[0]) open(found[0].id)
            }
          }}
          placeholder={t('Sözcük, dil, metin veya işaret', 'Word, language, reading or sign')}
        />
      </label>
      <div className="find-links">
        <a href={searchUrl('books', q)} onClick={close}>
          {q.trim() ? t('Kitaplarda ara', 'Search books') : t('Kitaplar', 'Books')}
        </a>
        <a href={searchUrl('archive', q)} onClick={close}>
          {q.trim() ? t('Arşivde ara', 'Search archive') : t('Metin arşivi', 'Text archive')}
        </a>
      </div>
      <div className="results">
        {readings.map((hit) => (
          <button
            key={hit.id}
            onClick={() => {
              close()
              jump(hit.href.slice(2))
            }}
          >
            <i className="root-hit">
              <BookOpen size={21} />
            </i>
            <span>
              <b>{hit.title[lang]}</b>
              <small>{hit.detail}</small>
            </span>
          </button>
        ))}
        {regions.map(({ o, r, id }, i) => (
          <button key={id} onClick={() => chooseRegion(i)}>
            <img src={media('/' + o.id + '-sm.webp')} alt="" />
            <span>
              <b>
                {o.title[lang]} · {r.latin}
              </b>{' '}
              <bdi className={'hit-script f-' + o.id}>{r.glyph}</bdi>
              <small>
                {r.loc[lang]} · {r.gloss[lang]}
              </small>
            </span>
          </button>
        ))}
        {terms.map((w) => (
          <button key={'term-' + w.id} onClick={() => roots(w.id)}>
            <i className="root-hit">
              <Network size={21} />
            </i>
            <span>
              <b>{w.latin}</b> <bdi className="hit-script">{w.glyph}</bdi>
              <small>
                {t('Kökler', 'Roots')} · {label[w.lang][lang]} · {w.gloss[lang]}
              </small>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
        {found.map((e) => (
          <button key={e.id} onClick={() => open(e.id)}>
            <img alt="" src={media('/' + e.art + '.webp')} />
            <span>
              <b>{e.title[lang]}</b>
              <small>
                {e.language[lang]} · {e.date[lang]}
              </small>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      {q.trim() &&
        !readings.length &&
        !found.length &&
        !terms.length &&
        !regions.length && (
          <p>
            {t(
              'Okumalarda sonuç yok. Kitaplarda veya arşivde arayabilirsin.',
              'No matching readings. Try the books or text archive.',
            )}
          </p>
        )}
    </Modal>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
