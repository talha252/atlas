import books from '../content/books.json' with { type: 'json' }
import shelf from '../content/shelf.json' with { type: 'json' }
import { type Text } from './data.ts'
import { normalize } from './search.ts'
import { objects, collectionId, findObject } from './facsimiles.ts'
import { clay, clayUrl } from './clay.ts'
import { readingLines as lines, type Line } from './linePractice.ts'
import { keywords, searchWords, splitQuery } from './lexicon.ts'
import { passageLayer, resumeStrip, stripPlace, stripUrl } from './inscription.ts'
import { leafUrl, leaves } from './leaves.ts'
import { inventory, localPhoto } from './leafPhotos.ts'
import { readCursor, resumeFocus } from './focusWords.ts'
import { readingPlace, resumeUrl } from './readingPlace.ts'
import { pageNumber, volumeUrl } from './books.ts'
import { anabasisRoute, routeExample } from './anabasisRoute.ts'

export const periods = [
  {
    id: 'ancient',
    end: -1,
    cover: 'grain',
    dates: { tr: 'MÖ 3100–196', en: '3100–196 BCE' },
    example: { tr: 'Kilden taşa', en: 'From clay to stone' },
  },
  {
    id: 'first',
    end: 1000,
    cover: 'orkhon',
    dates: { tr: 'MS 568–1000', en: '568–1000 CE' },
    example: { tr: 'Parşömen ve yazıtlar', en: 'Parchment and inscriptions' },
  },
  {
    id: 'early',
    end: 1800,
    cover: 'tugra',
    dates: { tr: '1496–1687', en: '1496–1687' },
    example: { tr: 'Tuğra ve ilk baskılar', en: 'A tughra and early print' },
  },
  {
    id: 'modern',
    end: Number.POSITIVE_INFINITY,
    cover: 'redhouse',
    dates: { tr: '1862–1921', en: '1862–1921' },
    example: { tr: 'Sözlükler ve kitaplar', en: 'Dictionaries and books' },
  },
]
export const mediaTypes = [
  ['all', 'Tümü', 'All'],
  ['stone', 'Taş ve kil', 'Stone and clay'],
  ['ms', 'El yazmaları', 'Manuscripts'],
  ['print', 'Baskılar', 'Print'],
  ['coin', 'Sikkeler', 'Coins'],
  ['book', 'Kitaplar', 'Books'],
] as const
export type Work = {
  id: string
  title: Text
  language: Text
  date: Text
  kind: string
  href: string
  photo: string
  glyph: string
  order: number
  keywords: string[]
}
// Sort by the opening bound of the object's date range or the source edition.
// Keep the actual qualifiers on each label, including the parchment dates.
const order: Record<string, number> = {
  grain: -3100,
  nippur: -2112,
  rosetta: -196,
  birmingham: 568,
  taha: 568,
  latin: 701,
  dinar: 716,
  orkhon: 732,
  greek: 801,
  irk: 901,
  tugra: 1555,
  redhouse: 1890,
  katib: 1890,
  kitab: 1890,
  mektub: 1890,
  ottoman: 1921,
}
const common = (v: string): Text => ({ tr: v, en: v })
const image = (file: string) => (Object.hasOwn(inventory, file) ? '/' + file : '')
const languages: Record<string, Text> = {
  en: { tr: 'İngilizce', en: 'English' },
  la: { tr: 'Latince', en: 'Latin' },
  fr: { tr: 'Fransızca', en: 'French' },
}
const shortTitles: Record<number, string> = {
  57943: 'A Treatyse of Fysshynge wyth an Angle',
  28282: 'Egyptian Literature',
  39292: 'A Greek Primer',
  7825: 'Geometrical Solutions Derived from Mechanics',
  21076: 'The First Six Books of the Elements of Euclid',
}
export const counts = {
  titles: image('press/catalog.json.gz') ? books.total : books.sample.length,
  records: shelf.groups.reduce((n, g) => n + (g.chunks.length ? g.count : g.sample.length), 0),
  groups: shelf.groups.length,
  samples: !shelf.groups.some((g) => g.chunks.length),
}
export function works(): Work[] {
  const records = objects
    .filter((o) => o.id !== 'tugra')
    .map((o) => ({
      id: o.id,
      title: o.title,
      language: o.language,
      date: o.period,
      order: order[o.id],
      href: o.id === 'orkhon' ? resumeStrip() : o.id === 'irk' ? resumeFocus(o.id).href : resumeUrl(o),
      kind: ['orkhon', 'nippur', 'grain'].includes(o.id)
        ? 'stone'
        : ['irk', 'birmingham', 'taha'].includes(o.id)
          ? 'ms'
          : 'print',
      photo: image(o.pages[0].image + '.webp'),
      glyph: o.regions[0].glyph,
      keywords: [
        o.ref,
        o.place.tr,
        o.place.en,
        ...o.regions.flatMap((r) => [r.glyph, r.latin, r.gloss.tr, r.gloss.en]),
        ...(o.id === 'orkhon'
          ? ['Orhun', 'Orhon', 'Göktürk', ...lines.flatMap(passageKeywords)]
          : []),
      ],
    }))
  const tablets = clay.map((c) => ({
    id: c.id,
    title: c.title,
    kind: 'stone',
    href: clayUrl(c),
    language: { tr: 'Sümerce', en: 'Sumerian' },
    date: { tr: 'MÖ ' + c.year + ' civarı', en: 'c. ' + c.year + ' BCE' },
    order: -c.year,
    photo: image(
      c.id === 'gudea'
        ? 'gudea.webp'
        : 'press/' + c.objectID + (c.id === 'mixed' ? '-drawing' : '') + '.jpg',
    ),
    glyph: c.reading,
    keywords: [
      c.reading,
      c.pid,
      c.accession,
      ...c.words.flatMap((w) => [w.glyph, w.latin, w.tr, w.en]),
    ],
  }))
  const texts = leaves.map((d) => ({
    id: d.id,
    title: d.title,
    date: d.date,
    language: d.language,
    order: order[d.id],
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
    keywords: [
      d.reading,
      d.location.tr,
      d.location.en,
      d.attribution,
      ...d.words.flatMap((w) => [w.glyph, w.latin, w.tr, w.en]),
    ],
  }))
  const volumes = [57943, ...books.focus.map((v) => v.id)].map((id) => {
    const b = books.sample.find((b) => b.id === id)!
    const v = books.focus.find((v) => v.id === id)
    const date = v
      ? common(String(v.year))
      : { tr: '1496 · 1880 tıpkıbasımı', en: '1496 · 1880 facsimile' }
    return {
      id: 'book-' + id,
      title: common(shortTitles[id] || b.title),
      date,
      order: v?.year ?? 1496,
      language: languages[b.lang],
      kind: 'book',
      href: volumeUrl(id),
      photo: image('press/' + (v ? id : 'angler') + '.png'),
      glyph: v ? 'PDF' : '¶',
      keywords: [
        String(id),
        b.author,
        b.title,
        v?.tr || 'Gotik yazı',
        v?.en || 'Blackletter',
        v ? 'PDF' : '1496',
        'Gutenberg',
      ],
    }
  })
  const anabasisWork: Work = {
    id: 'book-anabasis', title: common('Anabasis · I'), date: {tr: 'MÖ 401 seferi', en: '401 BCE narrative'},
    language: {tr: 'Antik Yunanca · İngilizce', en: 'Ancient Greek · English'}, kind: 'book',
    href: routeExample, order: -401, photo: '', glyph: 'Ἀνάβασις',
    keywords: ['Ksenophon', 'Xenophon', 'Onbinler', 'Ten Thousand', 'Sardes', 'Sardis', 'Maeander', 'Menderes', 'Kolossai', 'Colossae', 'Ἀνάβασις'],
  }
  return [...texts, ...records, ...tablets, ...volumes, anabasisWork].sort((a, b) => a.order - b.order)
}
export const eraOf = (work: Work) => periods.find((p) => work.order <= p.end)!

// Persisted URLs are untrusted. Rebuild each one against the catalogue and
// current edition, including the legacy links used before document resume.
export function savedDocument(all: Work[], last: string, saved = ''): Work | undefined {
  const find = (id: string) => all.find((w) => w.id === id)
  const strip = stripPlace(last)
  if (strip) return { ...find(collectionId(strip.line.o))!, href: strip.href, title: strip.line.title }
  const focus = readCursor(last)
  if (focus) return { ...find(focus.word.o.id)!, href: focus.href }
  if (last === '#/home' || (!last && saved)) {
    const obj = findObject(saved.split('/')[1])
    const cover = obj && find(collectionId(obj))
    const position = obj && readingPlace(obj, saved.replace(/^ms\//, '#/item/'))
    if (obj && cover && position) return { ...cover, title: obj.title, href: position.href }
    return
  }
  const [root, section, kind, id, page] = last.split('/')
  if (root === '#' && section === 'anabasis' && !page && anabasisRoute(kind, id || '') === last) {
    const work = find('book-anabasis')
    if (work) return {...work, href: last}
  }
  if (root === '#' && section === 'discover' && kind === 'books' && page) {
    const volume = books.focus.find((v) => String(v.id) === id)
    if (volume && volumeUrl(volume.id, pageNumber(page, volume)) === last)
      return { ...find('book-' + id)!, href: last }
  }
  return all.find(
    (w) =>
      (last === '#/leaf/' + w.id && w.href.startsWith('#/leaf/')) ||
      (last === w.href && w.href.startsWith('#/discover')),
  )
}

export function previousReading(all: Work[], last: string, saved: string, prior: string, strip: string) {
  return (
    savedDocument(all, last, saved) ??
    savedDocument(all, prior, saved) ??
    savedDocument(all, strip)
  )
}
function passageKeywords(l: Line) {
  return [
    l.reference,
    ...l.reference.split(' · '),
    l.title.tr,
    l.title.en,
    ...l.words.flatMap(keywords),
  ]
}

// Rank an attested form above matches in a lemma or gloss. Let the shared
// dictionary parse a scoped query such as “D5 erinç” in both search views.
function passageResults(raw: string) {
  const { row, term } = splitQuery(raw)
  const q = normalize(term)
  const ranked = term ? searchWords(raw) : []
  return lines.flatMap((l) => {
    if (row && !l.reference.startsWith('KT D' + row + ' ·')) return []
    const hit = ranked.find((item) => item.line === l)
    if (!hit && term && !passageKeywords(l).some((s) => normalize(s).includes(q))) return []
    const surface = hit && [hit.form, hit.word.r.glyph].some((s) => normalize(s) === q)
    const exact = !!row || !!surface || !!hit?.terms.some((s) => normalize(s) === q)
    const href = hit ? stripUrl(l, hit.word.r, passageLayer(l)) : resumeStrip(l)
    return [{ id: l.id, title: l.title, href, exact, date: common(l.reference), rank: surface ? 2 : Number(exact) }]
  }).sort((a, b) => b.rank - a.rank)
}
export function selectWorks(all: Work[], kind: string, period: string, raw: string) {
  const terms = raw.trim().split(/\s+/).map(normalize).filter(Boolean)
  const scoped = !!splitQuery(raw).row
  const best = terms.length && all.some((w) => w.id === 'orkhon')
    ? passageResults(raw).find((hit) => hit.exact) : undefined
  const selected = all.filter((w) => {
    if ((kind !== 'all' && w.kind !== kind) || (period !== 'all' && eraOf(w).id !== period))
      return false
    if (!terms.length) return !raw.trim()
    if (w.id === 'orkhon' && scoped) return !!best
    const labels = [
      w.id,
      w.title.tr,
      w.title.en,
      w.language.tr,
      w.language.en,
      w.date.tr,
      w.date.en,
      ...w.keywords,
    ].map(normalize)
    return terms.every((term) => labels.some((label) => label.includes(term)))
  })
  if (!terms.length) return selected
  return selected.map((work) => {
    if (work.id !== 'orkhon') return work
    return best ? { ...work, href: best.href } : work
  })
}
export function extraResults(raw: string) {
  const q = normalize(raw)
  if (!q) return []
  const passages = passageResults(raw)
  const additional = selectWorks(
    works().filter((w) => w.kind === 'book' || clay.some((c) => c.id === w.id)),
    'all',
    'all',
    raw,
  )
  return [...passages, ...additional]
}
export function browseUrl(kind = 'all', period = 'all', query = '') {
  const path = ['#/collection']
  if (kind !== 'all' || period !== 'all' || query) path.push(kind)
  if (period !== 'all' || query) path.push(period)
  if (query) path.push(encodeURIComponent(limitTerm(query)))
  return path.join('/')
}
// A pasted astral sign can straddle the input length boundary.
function limitTerm(text: string) {
  return text
    .trim()
    .slice(0, 160)
    .replace(/[\uD800-\uDFFF]/gu, '')
}
export function decodeTerm(encoded = '') {
  try {
    return limitTerm(decodeURIComponent(encoded))
  } catch {
    return ''
  }
}
export function searchUrl(destination: 'books' | 'archive', term: string) {
  const base = '#/discover/' + destination
  const q = limitTerm(term)
  return q ? base + '/search/' + encodeURIComponent(q) : base
}
