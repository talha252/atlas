import { findObject, readingUrl, signBounds } from './facsimiles.ts'
import { defaultLine } from './linePractice.ts'
import { inspectSigns } from './signReading.ts'
import { preference } from './readingPlace.ts'

const paper = findObject('irk')!
const stone = defaultLine.o
export const closeups = [stone, paper].flatMap((o) =>
  o.regions.map((r, index) => {
    const page = o.pages[0]
    const [x, y, w, h] = r.boxes[0].map((v, i) => v * (i % 2 ? page.height : page.width))
    const signs = inspectSigns(r, o === stone ? defaultLine : undefined).map((s) => {
      const edge = signBounds(page.image, r, s.index)!
      const left = x + (parseFloat(edge.left) * w) / 100
      const width = (parseFloat(edge.width) * w) / 100
      return { ...s, rect: { x: left, y, width, height: h }, source: readingUrl(o, r, 0, s.index) }
    })
    const pad = h * 0.18
    const view = [x - pad, y - pad, w + 2 * pad, h + 2 * pad].join(' ')
    return { o, r, index, signs, page, view, base: '#/focus/' + o.id + '/' + r.id }
  }),
)
export type Detail = (typeof closeups)[number]
export function atSign(word: Detail, sign: number) {
  const index = word.signs[sign] ? sign : 0
  return { word, index, href: word.base + '/' + (index + 1) }
}
export type Cursor = ReturnType<typeof atSign>
export function startFocus(id: string) {
  return atSign(closeups.find((w) => w.o.id === id && w.r.id === 'sky')!, 0)
}
export function readCursor(url: string) {
  const word = closeups.find((w) => url.startsWith(w.base + '/'))
  if (!word) return
  const selection = atSign(word, Number(url.slice(word.base.length + 1)) - 1)
  return selection.href === url ? selection : undefined
}
export function resumeFocus(id: string) {
  const saved = readCursor(preference('focus.' + id))
  return saved?.word.o.id === id ? saved : startFocus(id)
}
export function adjacent(word: Detail, step: number) {
  const words = closeups.filter((w) => w.o === word.o)
  return atSign(words[(word.index + words.length + step) % words.length], 0)
}
// Compare exact written signs only. Prefer the other source, then another word.
// A repeated character has several valid answers, each with its own source link.
export function examples(word: Detail, index: number) {
  const glyph = word.signs[index].glyph
  return closeups
    .filter((w) => w !== word && w.signs.some((s) => s.glyph === glyph))
    .sort(
      (a, b) =>
        Number(a.o === word.o) - Number(b.o === word.o) ||
        Number(b.r.glyph === word.r.glyph) - Number(a.r.glyph === word.r.glyph),
    )
}
export function matchesSign(target: Detail['signs'][number], other: Detail, index: number) {
  return target.glyph === other.signs[index]?.glyph
}
