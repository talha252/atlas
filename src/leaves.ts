import pages from '../content/leaves.json' with { type: 'json' }
import greekRows from '../content/rosetta.json' with { type: 'json' }
import { union } from './plateGeometry.ts'
import { findObject } from './facsimiles.ts'
import { normalize } from './search.ts'
import { preference } from './readingPlace.ts'

export type Leaf = (typeof pages)[number]
const seal = findObject('tugra')!
const { width, height } = seal.pages[0]
const tughra: Leaf = {
  id: seal.id,
  title: seal.title,
  language: seal.language,
  date: seal.period,
  location: seal.place,
  photo: '/tugra.webp',
  width,
  height,
  view: '0 100 2600 1830',
  attribution: seal.credit + ' · CC0',
  source: seal.links[1].url,
  catalog: seal.links[0].url,
  reading: 'Süleyman bin Selim Han, el-muzaffer dâimâ',
  meaning: {
    tr: 'Selim Han oğlu Süleyman, daima muzaffer.',
    en: 'Süleyman, son of Selim Khan, ever victorious.',
  },
  note: seal.warning,
  words: seal.regions.map((r) => ({
    box: r.boxes[0].map((v, i) => v * (i % 2 ? height : width)),
    glyph: '',
    latin: r.latin,
    ...r.gloss,
  })),
}
// Global word numbers keep the original three links stable when a new
// excerpt is added. Word frames refer to the locally served detail photo.
export const rosettaRows = greekRows.map((p, i) => ({
  ...p, start: greekRows.slice(0, i).reduce((sum, row) => sum + row.words.length, 0),
}))
export const greekWords = rosettaRows.flatMap((p) => p.words)
export const greekRowAt = (index: number) =>
  rosettaRows.find((row) => index >= row.start && index < row.start + row.words.length) ?? rosettaRows[0]

export function passageAt(leaf: Leaf, index: number) {
  if (leaf.id !== 'rosetta') return { page: leaf, offset: 0 }
  const row = greekRowAt(index)
  const [x, y, w, h] = union(row.words.map((word) => word.box))
  const width = Math.min(leaf.width, Math.max(950, w + 190))
  const height = Math.min(445, Math.max(h * 2.6, width * .24))
  const view = row.line === 1 ? '0 0 2160 550' : [
    Math.max(0, Math.min(leaf.width - width, x - (width - w) / 2)),
    Math.max(0, Math.min(leaf.height - height, y - (height - h) / 2)), width, height,
  ].join(' ')
  const page: Leaf = { ...leaf, view, reading: row.phrase, words: row.words, meaning: row.meaning,
    note: row.line === 1 ? leaf.note : {
      tr: 'G' + row.line + ' · Harfler taşta bitişiktir. Çerçeveler yaklaşık sözcük sınırlarını, aksanlar modern yayımı gösterir.',
      en: 'G' + row.line + ' · Letters run together on the stone. Frames approximate word boundaries. Accents follow the modern edition.',
    },
  }
  return { page, offset: row.start, row }
}

export const leaves: Leaf[] = [tughra, ...pages.map((p) => p.id === 'rosetta'
  ? { ...p, width: 2160, height: 1440, view: '0 0 2160 1440', words: greekWords } : p)]
export const leafById = (id: string) => leaves.find((d) => d.id === id)
export function wordIndex(d: Leaf, raw: string) {
  const index = Number(raw) - 1
  return Number.isInteger(index) && index >= 0 && index < d.words.length ? index : 0
}
export function leafUrl(d: Leaf, i = wordIndex(d, preference('leaf.' + d.id))) {
  return '#/leaf/' + d.id + '/' + (i + 1)
}
// John 1:1. The Greek article has no separate counterpart in Latin.
export function parallel(d: Leaf, i: number) {
  if (d.id === 'greek') return leafUrl(leafById('latin')!, Math.min(i, 3))
  if (d.id === 'latin') return leafUrl(leafById('greek')!, i === 3 ? 4 : i)
}
export function leafResults(raw: string) {
  const q = normalize(raw)
  if (!q) return []
  return leaves.slice(1).flatMap((d) => {
    if (d.id === 'rosetta') {
      const byLine = rosettaRows.find((row) => 'g' + row.line === q || normalize(row.phrase) === q)
      if (byLine) return [{ d, href: leafUrl(d, byLine.start) }]
    }
    const i = d.words.findIndex((w) =>
      [w.glyph, w.latin, w.tr, w.en, 'lemma' in w ? String(w.lemma) : ''].some((a) => normalize(a).includes(q)),
    )
    const matches = [
      d.id,
      d.title.tr,
      d.title.en,
      d.language.tr,
      d.language.en,
      d.reading,
      d.attribution,
      d.meaning.tr,
      d.meaning.en,
    ].some((a) => normalize(a).includes(q))
    return matches || i >= 0 ? [{ d, href: leafUrl(d, i >= 0 ? i : undefined) }] : []
  })
}

// Move forward once per visit. Do not reshuffle when the language changes.
export function rotation(last: string, reading?: string, available?: Set<string>) {
  const cycle = [
    'tugra',
    'rosetta',
    'greek',
    'dinar',
    'ottoman',
    'latin',
    'irk',
    'nippur',
    'orkhon',
    'grain',
    'redhouse',
    'gudea',
    'cattle',
    'lambs',
    'mixed',
    'birmingham',
    'taha',
  ].filter((id) => !available || available.has(id))
  const start = cycle.indexOf(last) + 1
  return [...cycle.slice(start), ...cycle.slice(0, start)].filter((id) => id !== reading)
}
