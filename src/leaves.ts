import pages from '../content/leaves.json' with { type: 'json' }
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
export const leaves = [tughra, ...pages]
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
  return pages.flatMap((d) => {
    const i = d.words.findIndex((w) =>
      [w.glyph, w.latin, w.tr, w.en].some((a) => normalize(a).includes(q)),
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
