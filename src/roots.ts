import graph from '../content/roots.json' with { type: 'json' }
import collection from '../content/collection.json' with { type: 'json' }
import { normalize, families } from './search.ts'
import type { Lang, Text } from './data.ts'

export const { links, words, version } = graph
export type Word = (typeof words)[number]
export type Edge = (typeof links)[number]
export type View = 'loans' | 'compare' | 'records'
export const word = (id: string) => words.find((w) => w.id === id)!
export const related = (id: string) => links.filter((l) => l.from === id || l.to === id)
export const validTarget = (s: string) => links.some((l) => l.id === s) || words.some((w) => w.id === s)
export const lookup = (id: string) => links.find((l) => l.id === id)
export const viewOf = (id: string): View =>
  (lookup(id)?.view ?? related(id)[0]?.view ?? 'loans') as View
export const views: View[] = ['loans', 'compare', 'records']
export const entryPoints = { loans: 'mektep', compare: 'ketav', records: 'kitabi' }
export const ordering: Record<View, string[][]> = {
  loans: [
    ['root', 'maktab', 'mektep'],
    ['root', 'kitab', 'kitap'],
    ['root', 'katib', 'katip'],
    ['root', 'maktub', 'mektup'],
  ],
  compare: [
    ['letters', 'arabic'],
    ['letters', 'ketav'],
    ['letters', 'ktaba'],
  ],
  records: [
    ['lemma', 'kitabi', 'kahf'],
    ['mekteb', 'redhouse', 'istanbul'],
  ],
}
export const label: Record<string, Text> = {
  root: { tr: 'Arapça kök', en: 'Arabic root' },
  ar: { tr: 'Arapça', en: 'Arabic' },
  tr: { tr: 'Türkçe', en: 'Turkish' },
  he: { tr: 'İbranice', en: 'Biblical Hebrew' },
  arc: { tr: 'Aramice', en: 'Biblical Aramaic' },
  ota: { tr: 'Osmanlı Türkçesi', en: 'Ottoman Turkish' },
  compare: { tr: 'Kök harfleri', en: 'Root letters' },
  verse: { tr: 'Kehf', en: 'Al-Kahf' },
  city: { tr: 'Yayım yeri', en: 'Place of publication' },
  book: { tr: 'Sözlük', en: 'Lexicon' },
  loans: { tr: 'Türkçeye geçiş', en: 'Turkish loans' },
  records: { tr: 'Belgeler', en: 'Records' },
  formation: { tr: 'Türetme', en: 'Formation' },
  loan: { tr: 'Ödünçleme', en: 'Borrowing' },
  comparison: { tr: 'Kök karşılaştırması', en: 'Root comparison' },
  inflection: { tr: 'Çekim', en: 'Inflection' },
  attestation: { tr: 'Metin kaydı', en: 'Attestation' },
  publication: { tr: 'Yayım', en: 'Publication' },
}
export const titleFor = (v: View, lang: Lang) =>
  v === 'compare' ? (lang === 'tr' ? 'Sami dilleri' : 'Semitic languages') : label[v][lang]
export const recordIds = new Set(['mekteb', 'redhouse', 'istanbul', 'C-025', 'C-035'])
export type Scope = { cut: number; exclude: boolean }
export const defaultScope: Scope = { cut: 1890, exclude: false }
export function publicationIncluded(scope: Scope) {
  const s = collection.sources.redhouse
  return families([s], scope.cut, scope.exclude ? [s.family] : []).length > 0
}
export const canDisplay = (id: string, scope: Scope) => !recordIds.has(id) || publicationIncluded(scope)
// A row can begin with a written form that has only an outgoing documentary link.
export function explanationFor(id: string, scope: Scope) {
  if (!canDisplay(id, scope)) return
  const edges = related(id).filter((e) => canDisplay(e.id, scope))
  return (
    lookup(id) ?? edges.find((e) => e.to === id) ?? (viewOf(id) === 'records' ? edges[0] : undefined)
  )
}
export function readingIndex(entry: string, origin: string, previous: number) {
  if (!origin) return previous
  if (entry === 'kitabi') return origin === 'root' ? 1 : 0
  if (entry === 'mektep' && recordIds.has(origin)) return 1
  return previous
}
export const rowContaining = (view: View, id: string) =>
  ordering[view].find((row) => row.includes(lookup(id)?.to ?? id)) ?? []
export function trace(id: string) {
  const view = viewOf(id)
  const row = rowContaining(view, id)
  const end = row.indexOf(lookup(id)?.to ?? id)
  return row.slice(0, end + 1)
}
export function searchWords(raw: string) {
  const key = normalize(raw)
  if (!key) return []
  // Repeated display instances of kitāb and the comparative root have a canonical hit.
  return words
    .filter((w) => !['arabic', 'lemma', 'letters'].includes(w.id))
    .map((w) => {
      const alternatives = [
        w.latin,
        w.glyph,
        w.suffix,
        ...w.aliases,
        w.gloss.tr,
        w.gloss.en,
        label[w.lang].en,
        label[w.lang].tr,
      ].filter(Boolean)
      let score = 0
      for (const a of alternatives) {
        const n = normalize(a)
        if (!n) continue
        score = Math.max(
          score,
          n === key ? 4 : n.startsWith(key) ? 2 : n.includes(key) && key.length >= 2 ? 1 : 0,
        )
      }
      const exact = raw.trim().normalize('NFC').toLowerCase()
      if ([w.latin, w.glyph, w.suffix].some((a) => a.normalize('NFC').toLowerCase() === exact))
        score = 5
      return { w, score }
    })
    .filter((a) => a.score)
    .sort((a, b) => b.score - a.score)
    .map((a) => a.w)
}
export const linkedNote = (id: string) =>
  ['kitab', 'kitap', 'lemma', 'kitabi', 'kahf'].includes(lookup(id)?.to ?? id) ||
  viewOf(id) === 'compare'
    ? 'kitabi'
    : 'mektep'
export function linksInNote(text: string) {
  return [
    ...new Set(
      [...text.matchAll(/\[#\/words\/([A-Za-z0-9-]+)\]/g)].map((match) => match[1]).filter(validTarget),
    ),
  ]
}
