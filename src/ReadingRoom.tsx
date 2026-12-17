import { useState, useEffect, useLayoutEffect } from 'react'
import {
  ChevronDown,
  Search,
  LibraryBig,
  BookOpen,
  Bookmark,
  Map,
  Network,
  Archive,
  GraduationCap,
  ScanSearch,
  TextSearch,
  ScrollText,
} from 'lucide-react'
import { tr, type Lang } from './data'
import { media } from './media'
import { resumeStrip, stripPlace } from './inscription'
import { readCursor } from './focusWords'
import { collectionId, findObject } from './facsimiles'
import { resumeUrl, preference, remember } from './readingPlace'
import { rotation } from './leaves'
import { continuation, steps } from './courseData'
import { restoreCourse, courseKey, continuationKey } from './courseSession'
import { restore, key as soloKey, dueAt, studyTarget } from './independentSession'
import { lineUrl, lines } from './linePractice'
import { PracticeLink } from './Practice'
import { inventory } from './leafPhotos'
import './room.css'

import {
  counts,
  periods,
  works,
  eraOf,
  mediaTypes,
  selectWorks,
  type Work,
  browseUrl,
  decodeTerm,
  searchUrl,
} from './library'

type Props = { lang: Lang }
function Stacks({ lang, query = '' }: Props & { query?: string }) {
  const t = tr(lang),
    fmt = (n: number) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')
  return (
    <div className="library-tools stacks">
      <a href={searchUrl('books', query)}>
        <LibraryBig size={24} />
        <span>
          {query ? t('Kitaplarda ara', 'Search books') : t('Kitaplar', 'Books')}
          <small>
            {fmt(counts.titles)} {t('başlık', 'titles')}
          </small>
        </span>
      </a>
      <a href={searchUrl('archive', query)}>
        <Archive size={24} />
        <span>
          {query ? t('Arşivde ara', 'Search archive') : t('Metin arşivi', 'Text archive')}
          <small>
            {fmt(counts.records)} {counts.samples ? t('örnek', 'samples') : t('kayıt', 'records')}
          </small>
        </span>
      </a>
    </div>
  )
}
function Cover({ work, large = false }: { work: Work; large?: boolean }) {
  const thumb = [work.id + '-sm.webp', 'leaves/' + work.id + '-sm.webp'].find((file) =>
    Object.hasOwn(inventory, file),
  )
  const [failed, set] = useState(false)
  return (
    <div className={'work-art art-' + work.id}>
      {work.photo && !failed ? (
        <img
          loading={large ? 'eager' : 'lazy'}
          src={media(!large && thumb ? '/' + thumb : work.photo)}
          alt=""
          onError={() => set(true)}
        />
      ) : (
        <bdi aria-hidden="true">{work.glyph}</bdi>
      )}
    </div>
  )
}
function Shelf({ list, lang }: Props & { list: Work[] }) {
  const t = tr(lang)
  return (
    <div className="work-shelf">
      {list.map((work) => (
        <a
          key={work.id}
          href={work.href}
          data-work={work.id}
          onClick={() => {
            history.replaceState({ ...history.state, readingScroll: window.scrollY }, '')
          }}
        >
          <Cover work={work} />
          <span className="work-date">{work.date[lang]}</span>
          <h3>{work.title[lang]}</h3>
          <span>
            {work.language[lang]}
            {work.kind === 'book' &&
              (work.id === 'book-57943'
                ? ' · ' + t('Gotik yazı', 'Blackletter')
                : ' · ' + (work.photo ? 'PDF' : 'Gutenberg'))}
          </span>
        </a>
      ))}
    </div>
  )
}
function lastReading(all: Work[], last: string, saved: string) {
  const find = (id: string) => all.find((w) => w.id === id)
  const line = lines.find((l) => lineUrl(l) === last)
  const focus = readCursor(last)
  if (focus) return { ...find(focus.word.o.id)!, href: focus.href }
  const stone = find('orkhon')!
  const strip = stripPlace(last)
  if (strip) return { ...stone, href: strip.href, title: strip.line.title }
  if (line) return { ...stone, href: lineUrl(line), title: line.title }
  if (last === '#/course/continuation')
    return { ...stone, href: last, title: { tr: 'Kağanlar ve halk', en: 'Rulers and people' } }
  if (last === '#/course' || last === '#/independent')
    return {
      ...stone,
      href: last,
      title:
        last === '#/course'
          ? { tr: 'Taştan kâğıda', en: 'From stone to paper' }
          : { tr: 'Bağımsız okuma', en: 'Independent reading' },
    }
  if (last === '#/home' || (!last && saved)) {
    const obj = findObject(saved.split('/')[1])
    const cover = obj && find(collectionId(obj))
    if (obj && cover) return { ...cover, title: obj.title, href: resumeUrl(obj) }
  }
  // Only reconstruct known destinations, even when device settings are corrupt.
  return all.find(
    (w) =>
      (last === '#/leaf/' + w.id && w.href.startsWith('#/leaf/')) ||
      (last === w.href && w.href.startsWith('#/discover')),
  )
}
let sessionFeature = ''
export function Start({ lang, last, saved }: Props & { last: string; saved: string }) {
  const t = tr(lang),
    all = works(),
    previous = lastReading(all, last, saved)
  const [order] = useState(() =>
    rotation(
      preference('spotlight') || sessionFeature,
      previous?.id,
      new Set(all.filter((w) => w.photo || w.href.startsWith('#/leaf/')).map((w) => w.id)),
    ),
  )
  const feature = all.find((w) => w.id === order[0])!
  useEffect(() => {
    sessionFeature = feature.id
    remember('spotlight', feature.id)
  }, [feature.id])
  return (
    <div className="room">
      <a
        href={feature.href}
        className={'room-feature' + (feature.id === 'tugra' ? ' on-paper' : '')}
      >
        <Cover key={feature.id} work={feature} large />
        <div className="room-text">
          <span>
            {feature.language[lang]} · {feature.date[lang]}
          </span>
          <h1>{feature.title[lang]}</h1>
          <b>
            <BookOpen size={19} />
            {t('Okumaya başla', 'Start reading')}
          </b>
        </div>
      </a>
      {previous && (
        <a className="room-resume" href={previous.href}>
          <Bookmark size={17} />
          <span>{t('Devam et', 'Continue')}</span> <b>{previous.title[lang]}</b>
        </a>
      )}
      <Stacks lang={lang} />
      <div className="shelf-title">
        <h2>{t('Dönemlere göre', 'Browse by period')}</h2>
        <a href="#/collection">
          {t('Tümünü gör', 'View all')} · {all.length}
        </a>
      </div>
      <div className="work-shelf period-covers">
        {periods.map((p) => {
          const group = all.filter((w) => eraOf(w) === p)
          const cover = group.find((w) => w.id === p.cover)!
          const chosen =
            cover.id === feature.id
              ? (group.find((w) => w.photo && w.id !== feature.id) ?? cover)
              : cover
          return (
            <a key={p.id} href={browseUrl('all', p.id)}>
              <Cover work={chosen} />
              <h3>{p.dates[lang]}</h3>
              <span>{p.example[lang]}</span>
            </a>
          )
        })}
      </div>
    </div>
  )
}

export function Collection({
  lang,
  filter,
  period = '',
  term,
}: Props & { filter: string; period?: string; term?: string }) {
  const t = tr(lang),
    all = works()
  const chosen = mediaTypes.find((tab) => tab[0] === filter)?.[0] ?? 'all'
  const era = periods.find((p) => p.id === period)?.id ?? 'all'
  const [q, set] = useState(() => decodeTerm(term))
  const filtered = selectWorks(all, chosen, era, q)
  const outside =
    filtered.length || (chosen === 'all' && era === 'all')
      ? 0
      : selectWorks(all, 'all', 'all', q).length
  useEffect(() => {
    // Live typing replaces the current fragment. A navigation back to the
    // original route can have the same hash as the last router render.
    function sync() {
      if (location.hash.startsWith('#/collection')) set(decodeTerm(location.hash.split('/')[4]))
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const links = [
    ['#/atlas', Map, 'Harita', 'Map'],
    ['#/words', Network, 'Kökler', 'Roots'],
    ['#/texts', ScrollText, 'Metin incelemeleri', 'Text studies'],
  ] as const
  useLayoutEffect(() => {
    const y = history.state?.readingScroll
    if (Number.isFinite(y)) window.scrollTo(0, y)
  }, [])
  return (
    <section className="room library">
      <div className="library-row">
        <h1>{t('Koleksiyon', 'Collection')}</h1>
        <Stacks lang={lang} query={q.trim()} />
      </div>
      <div className="browse-controls">
        <label className="findinput">
          <Search size={19} />
          <input
            type="search"
            value={q}
            maxLength={160}
            aria-label={t('Okumalarda ara', 'Search readings')}
            placeholder={t('Eser, dil, sözcük veya yıl', 'Title, language, word or year')}
            onChange={(e) => {
              const value = e.target.value
              set(value)
              history.replaceState(
                { ...history.state, readingScroll: 0 },
                '',
                browseUrl(chosen, era, value.trim()),
              )
            }}
          />
        </label>
        <label className="medium-select">
          <select
            value={chosen}
            aria-label={t('Belge türü', 'Document type')}
            onChange={(e) => {
              location.hash = browseUrl(e.target.value, era, q.trim())
            }}
          >
            {mediaTypes.map(([id, a, b]) => (
              <option key={id} value={id}>
                {id === 'all' ? t('Tüm türler', 'All types') : t(a, b)}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
        <div className="library-filters">
          {mediaTypes.map(([id, a, b]) => (
            <a
              key={id}
              href={browseUrl(id, era, q.trim())}
              aria-current={chosen === id ? 'page' : undefined}
            >
              {t(a, b)}
            </a>
          ))}
        </div>
      </div>
      <div className="chronology">
        <div className="era-index" role="navigation" aria-label={t('Dönemler', 'Periods')}>
          <a
            href={browseUrl(chosen, 'all', q.trim())}
            aria-current={era === 'all' ? 'page' : undefined}
          >
            {t('Tüm dönemler', 'All periods')}
          </a>
          {periods.map((p) => (
            <a
              key={p.id}
              href={browseUrl(chosen, p.id, q.trim())}
              aria-current={era === p.id ? 'page' : undefined}
            >
              {p.dates[lang]}
            </a>
          ))}
        </div>
        <div className="era-results">
          <div className="browse-count">
            <span role="status">
              {filtered.length} {t('okuma', filtered.length === 1 ? 'reading' : 'readings')}
            </span>
            {(chosen !== 'all' || era !== 'all' || q) && (
              <a href="#/collection" onClick={() => set('')}>
                {t('Tümünü göster', 'Show all')}
              </a>
            )}
          </div>
          {!filtered.length && (
            <div className="no-reading">
              <h2>{t('Bu seçimde sonuç yok.', 'No matching readings.')}</h2>
              {outside > 0 && (
                <div className="find-links">
                  <a href={browseUrl('all', 'all', q.trim())}>
                    {t('Filtreleri kaldır', 'Remove filters')} · {outside}{' '}
                    {t('okuma', outside === 1 ? 'reading' : 'readings')}
                  </a>
                </div>
              )}
              {q.trim() && !outside && (
                <div className="find-links">
                  <a href={searchUrl('books', q)}>{t('Kitaplarda ara', 'Search books')}</a>
                  <a href={searchUrl('archive', q)}>{t('Arşivde ara', 'Search archive')}</a>
                </div>
              )}
            </div>
          )}
          {periods.map((p) => {
            const list = filtered.filter((w) => eraOf(w) === p)
            return (
              list.length > 0 && (
                <section className="era-section" key={p.id}>
                  <h2>{p.dates[lang]}</h2>
                  <Shelf list={list} lang={lang} />
                </section>
              )
            )
          })}
        </div>
      </div>
      <div className="library-tools side-studies">
        {links.map(([href, Icon, a, b]) => (
          <a href={href} key={href}>
            <Icon size={17} />
            {t(a, b)}
          </a>
        ))}
      </div>
    </section>
  )
}
function savedItem(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function InscriptionLink({ lang }: Props) {
  const t = tr(lang)
  const saved = stripPlace(preference('strip.last'))
  const { href, line, index, layer } = saved ?? stripPlace(resumeStrip())!
  const word = line.words[index]
  const page = line.o.pages[layer]
  const [x, y, w, h] = word.r.boxes[layer].map((n, i) => n * (i % 2 ? page.height : page.width))
  const width = Math.max(w * 1.14, h * 2)
  return (
    <div className="study-lines">
      <a href={href}>
        <svg
          aria-hidden="true"
          viewBox={[x - (width - w) / 2, y - h * 0.12, width, h * 1.24].join(' ')}
          preserveAspectRatio="xMidYMid slice"
        >
          <image href={media('/' + page.image + '.webp')} width={page.width} height={page.height} />
        </svg>
        <span>
          <b>Kül Tigin</b>
          <small>
            {line.o.unit[lang]} · {index + 1} / {line.words.length}
          </small>
          <span>
            <BookOpen size={17} />
            {saved
              ? t('Yazıta dön', 'Resume inscription')
              : t('Yazıtı oku', 'Read the inscription')}
          </span>
        </span>
      </a>
    </div>
  )
}
export function Study({ lang }: Props) {
  const t = tr(lang)
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const refresh = () => tick(Date.now())
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  const lessons = [
    restoreCourse(savedItem(courseKey), steps),
    restoreCourse(savedItem(continuationKey), continuation),
  ]
  function progress(i: number) {
    const l = lessons[i]
    if (l.cursor === l.queue.length) return t('Özet', 'Summary')
    if (!l.cursor && !l.answers.length && !l.draft && !l.hint && !l.first.length)
      return t(
        'Ders ' + (i + 1) + ' · ' + l.queue.length + ' adım',
        'Lesson ' + (i + 1) + ' · ' + l.queue.length + ' steps',
      )
    return [
      l.first.length ? t('Tekrar', 'Review') : t('Ders', 'Lesson') + ' ' + (i + 1),
      l.cursor + 1 + ' / ' + l.queue.length,
    ].join(' · ')
  }
  const solo = restore(savedItem(soloKey)),
    due = dueAt(solo)
  const target = studyTarget(solo, now)
  const next = solo.rounds[target]
  const label =
    next.draft && (next.first || next.draft.start !== null || next.draft.familiar)
      ? [
          target === 0 ? t('İlk parça', 'First passage') : t('İkinci parça', 'Second passage'),
          next.first ? t('Tekrara dön', 'Resume retry') : t('Devam et', 'Resume'),
        ].join(' · ')
      : solo.rounds[1].first
        ? t('Sonuçlar', 'Results')
        : target === 1
          ? t('İkinci parça hazır', 'Second passage ready')
          : due
            ? t('İkinci parça', 'Next') +
              ' · ' +
              new Date(due).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : t('İpucu olmadan dene', 'Read without hints')
  return (
    <section className="room study">
      <h1>{t('Alıştırmalar', 'Practice')}</h1>
      <InscriptionLink lang={lang} />
      <div className="study-options">
        <a href="#/course">
          <GraduationCap />
          <span>
            {t('Taştan kâğıda', 'From stone to paper')}
            <small>{progress(0)}</small>
          </span>
        </a>
        <a href="#/course/continuation">
          <ScrollText />
          <span>
            {t('Kağanlar ve halk', 'Rulers and people')}
            <small>{progress(1)}</small>
          </span>
        </a>
        <a href={target === solo.active ? '#/independent' : '#/independent/resume'}>
          <TextSearch />
          <span>
            {t('Bağımsız okuma', 'Independent reading')}
            <small>{label}</small>
          </span>
        </a>
        <a href="#/discover/signs">
          <ScanSearch />
          <span>
            {t('İşareti bul', 'Spot a sign')}
            <small>{t('Taş, kâğıt ve kil', 'Stone, paper and clay')}</small>
          </span>
        </a>
      </div>
      <h2>{t('Orhun’dan satırlar', 'Lines from Orkhon')}</h2>
      {lines.map((line) => (
        <PracticeLink key={line.id} line={line} lang={lang} />
      ))}
    </section>
  )
}
