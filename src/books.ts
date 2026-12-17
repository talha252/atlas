import books from '../content/books.json' with { type: 'json' }
import { normalized } from './discovery.ts'
export type Book = (typeof books.sample)[number]
export type Volume = (typeof books.focus)[number]
export const recordUrl = (id: number) => 'https://www.gutenberg.org/ebooks/' + id
export const shelfPath = '#/discover/books'
export const volumeUrl = (id: number, page?: number) =>
  shelfPath + '/' + id + (page ? '/' + page : '')
export const volumeTitle = (id: number) => books.sample.find((r) => r.id === id)!.title
export const pageNumber = (candidate: string | undefined, vol: Volume) => {
  const n = Number(candidate)
  return Number.isSafeInteger(n) && n > 0 && n <= vol.pages ? n : vol.page
}
export function validCatalogue(data: unknown): data is Book[] {
  return (
    Array.isArray(data) &&
    data.length === books.total &&
    data.every(
      (r) =>
        r &&
        Number.isSafeInteger(r.id) &&
        r.id > 0 &&
        typeof r.title === 'string' &&
        typeof r.author === 'string' &&
        typeof r.lang === 'string' &&
        typeof r.pdf === 'boolean' &&
        typeof r.early === 'boolean',
    )
  )
}
export const fold = (text: string) =>
  normalized(text.normalize('NFKC')).replaceAll('æ', 'ae').replaceAll('œ', 'oe')
export function filterBooks(rows: Book[], q: string, mode: string, lang: string) {
  const terms = fold(q).trim().split(/\s+/).filter(Boolean)
  return rows.filter((b) => {
    if (
      (mode === 'pdf' && !b.pdf) ||
      (mode === 'early' && !b.early) ||
      (lang && !b.lang.split('; ').includes(lang))
    )
      return false
    if (!terms.length) return true
    if (/^\d+$/.test(q.trim())) return b.id === Number(q)
    const key = fold(b.title + ' ' + b.author + ' ' + b.lang)
    return terms.every((s) => key.includes(s))
  })
}
// x coordinates on the original 800 × 45 facsimile heading, including the pilcrow.
export const heading: [number, number, string, string, string][] = [
  [0, 107, '¶ Here', 'Here', 'Burada'],
  [107, 254, 'begynnyth', 'begins', 'başlar'],
  [254, 302, 'the', 'the', 'belirli tanımlık'],
  [302, 405, 'treatyse', 'treatise', 'inceleme'],
  [405, 435, 'of', 'of', 'hakkında'],
  [435, 569, 'fysshynge', 'fishing', 'balık tutma'],
  [569, 642, 'wyth', 'with', 'ile'],
  [642, 682, 'an', 'an', 'belirsiz tanımlık'],
  [682, 777, 'Angle', 'fishing tackle', 'olta'],
]
