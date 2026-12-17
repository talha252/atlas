import { useState, useEffect } from 'react'
import {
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
import { tr, type Lang, type Text } from './data'
import { localPhoto } from './leafPhotos'
import { media } from './media'
import { readCursor, resumeFocus } from './focusWords'
import { objects, collectionId, findObject } from './facsimiles'
import { resumeUrl, preference, remember } from './readingPlace'
import { leafUrl, leaves, rotation } from './leaves'
import { clay, clayUrl } from './clay'
import { lineUrl, lines } from './linePractice'
import { PracticeLink } from './Practice'
import inventory from '../content/public-files.json'
import './room.css'

type Work = {
  id: string
  title: Text
  language: Text
  date: Text
  kind: string
  href: string
  photo: string
  glyph: string
}
type Props = { lang: Lang }
function works(): Work[] {
  const records = objects
    .filter((o) => o.id !== 'tugra')
    .map((o) => ({
      ...o,
      date: o.period,
      href: ['irk','orkhon'].includes(o.id)?resumeFocus(o.id).href:resumeUrl(o),
      kind: ['orkhon', 'nippur', 'grain'].includes(o.id)
        ? 'stone'
        : ['irk', 'birmingham', 'taha'].includes(o.id)
          ? 'ms'
          : 'print',
      photo: Object.hasOwn(inventory, o.pages[0].image + '.webp')
        ? '/' + o.pages[0].image + '.webp'
        : '',
      glyph: o.regions[0].glyph,
    }))
  const tablets = clay.map((c) => {
    const file =
      c.id === 'gudea'
        ? 'gudea.webp'
        : 'press/' + c.objectID + (c.id === 'mixed' ? '-drawing' : '') + '.jpg'
    return {
      ...c,
      kind: 'stone',
      href: clayUrl(c),
      language: { tr: 'Sümerce', en: 'Sumerian' },
      date: { tr: 'MÖ ' + c.year + ' civarı', en: 'c. ' + c.year + ' BCE' },
      photo: Object.hasOwn(inventory, file) ? '/' + file : '',
      glyph: c.reading,
    }
  })
  const texts = leaves.map((d) => ({
    ...d,
    kind:
      d.id === 'rosetta'
        ? 'stone'
        : d.id === 'dinar'
          ? 'coin'
          : d.id === 'ottoman'
            ? 'print'
            : 'ms',
    href: leafUrl(d),
    photo: localPhoto(d),
    glyph: d.words[0].glyph,
  }))
  return [...texts, ...records, ...tablets]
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
  return (
    <div className="work-shelf">
      {list.map((work) => (
        <a key={work.id} href={work.href}>
          <Cover work={work} />
          <h3>{work.title[lang]}</h3>
          <span>
            {work.language[lang]} · {work.date[lang]}
          </span>
        </a>
      ))}
    </div>
  )
}
function lastReading(all: Work[], last: string, saved: string) {
  const find = (id: string) => all.find((w) => w.id === id)
  const line = lines.find((l) => lineUrl(l) === last)
  const focus=readCursor(last)
  if(focus)return {...find(focus.word.o.id)!,href:focus.href}
  const stone = find('orkhon')!
  if (line) return { ...stone, href: lineUrl(line), title: line.title }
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
  const [feature, ...list] = order.slice(0, 5).map((id) => all.find((w) => w.id === id)!)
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
      <div className="shelf-title">
        <h2>{t('Koleksiyondan', 'From the collection')}</h2>
        <a href="#/collection">{t('Tümünü gör', 'View all')}</a>
      </div>
      <Shelf lang={lang} list={list} />
    </div>
  )
}
const types = [
  ['all', 'Tümü', 'All'],
  ['stone', 'Taş ve kil', 'Stone and clay'],
  ['ms', 'El yazmaları', 'Manuscripts'],
  ['print', 'Baskılar', 'Print'],
  ['coin', 'Sikkeler', 'Coins'],
] as const
export function Collection({ lang, filter }: Props & { filter: string }) {
  const t = tr(lang),
    all = works()
  const chosen = types.some((tab) => tab[0] === filter) ? filter : 'all'
  const links = [
    ['#/discover/books', LibraryBig, 'Eski kitaplar', 'Early books'],
    ['#/discover/archive', Archive, 'Metin arşivi', 'Text archive'],
    ['#/atlas', Map, 'Harita', 'Map'],
    ['#/words', Network, 'Kökler', 'Roots'],
    ['#/texts', ScrollText, 'Metin incelemeleri', 'Text studies'],
  ] as const
  return (
    <section className="room library">
      <div className="library-row">
        <h1>{t('Koleksiyon', 'Collection')}</h1>
        <div className="library-tools">
          {links.map(([href, Icon, a, b]) => (
            <a href={href} key={href}>
              <Icon size={17} />
              {t(a, b)}
            </a>
          ))}
        </div>
      </div>
      <div className="library-filters">
        {types.map(([id, a, b]) => (
          <a
            key={id}
            href={id === 'all' ? '#/collection' : '#/collection/' + id}
            aria-current={chosen === id ? 'page' : undefined}
          >
            {t(a, b)}
          </a>
        ))}
      </div>
      <Shelf list={all.filter((w) => chosen === 'all' || chosen === w.kind)} lang={lang} />
    </section>
  )
}
export function Study({ lang }: Props) {
  const t = tr(lang)
  return (
    <section className="room study">
      <h1>{t('Alıştırmalar', 'Practice')}</h1>
      <div className="study-options">
        <a href="#/course">
          <GraduationCap />
          <span>
            {t('Rehberli ders', 'Guided lesson')}
            <small>{t('Eski Türkçe · Taştan kâğıda', 'Old Turkic · From stone to paper')}</small>
          </span>
        </a>
        <a href="#/discover/signs">
          <ScanSearch />
          <span>
            {t('İşareti bul', 'Spot a sign')}
            <small>{t('Taş, kâğıt ve kil', 'Stone, paper and clay')}</small>
          </span>
        </a>
        <a href="#/independent">
          <TextSearch />
          <span>
            {t('Bağımsız okuma', 'Independent reading')}
            <small>{t('İpucu olmadan dene', 'Read without hints')}</small>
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
