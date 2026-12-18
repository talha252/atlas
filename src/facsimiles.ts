import archive from '../content/facsimiles.json' with { type: 'json' }
import paper from '../content/irk-signs.json' with { type: 'json' }
import passages from '../content/passages.json' with { type: 'json' }
import extra from '../content/excerpts.json' with { type: 'json' }
import continuation from '../content/east.json' with { type: 'json' }
import thirdRow from '../content/d3.json' with { type: 'json' }
import fourthRow from '../content/d4.json' with { type: 'json' }
import fifthRow from '../content/d5.json' with { type: 'json' }
import sixthRow from '../content/d6.json' with { type: 'json' }
import eighthRow from '../content/d8.json' with { type: 'json' }
import seventhRow from '../content/d7.json' with { type: 'json' }
import { normalize } from './search.ts'

export const { objects, edition } = archive
export const names: Record<string, string> = {
  ...archive.names,
  '𐰶': 'OLD TURKIC LETTER ORKHON IQ',
  '𐰡': 'OLD TURKIC LETTER ORKHON ELT',
  '𐰪': 'OLD TURKIC LETTER ORKHON ENY',
  '𐱁': 'OLD TURKIC LETTER ORKHON ESH',
  '𐰜': 'OLD TURKIC LETTER ORKHON OEK',
}
export type Artifact = (typeof objects)[number]
export type Region = Artifact['regions'][number]
// Keep study IDs stable for the two text-only manuscripts.
export const hasScan = (o: Artifact) => o.id !== 'birmingham' && o.id !== 'taha' && o.pages.length > 0
export const regionKey = (o: string, r: string) => 'ms/' + o + '/' + r
export const entries = objects.flatMap((o) =>
  o.regions.map((r) => ({ o, r, id: regionKey(o.id, r.id) })),
)
// A passage borrows a catalogued image, never the parent's notebook IDs.
// Regions are owned by the passage so two occurrences can share a spelling.
type Text = { tr: string; en: string }
type Excerpt = Omit<(typeof passages.lines)[number], 'words'> & {
  parent: string
  images: string[]
  unit: Text
  overview: Text
  warning: Text
  guidance: Text
  stops?: number[]
  clauseBreaks?: number[]
  trailing?: string
  supply?: typeof thirdRow.supply
  comparisonUrl: string
  words: (Region & {
    units: string
    edges?: Record<string, number[]>
    editorial?: string
    restored?: number[]
    caution?: Text
  })[]
}
export const drills: Excerpt[] = extra
const eastPage = { image: 'orkhon-east', width: 8100, height: 1680 }

// The exercises keep their original numbering, word order and crop. Both
// images of XVIII share the upper right corner and scale, so within-word
// offsets are unchanged when we place these groups on the wider image.
function fullRow(row: number, data: typeof thirdRow | typeof fourthRow | typeof fifthRow): Excerpt {
  const drill = drills.find((e) => e.id === 'orkhon-e' + row)!
  const { opening, continuation, ...details } = data
  const narrow = objects.find((o) => o.id === drill.parent)!.pages[0]
  const offset = eastPage.width - narrow.width
  const middle = drill.words.map((word, index) => {
    const [x, y, width, height] = word.boxes[0]
    const n = opening.length + index + 1
    const edges = word.edges?.[narrow.image]
    return {
      ...word,
      loc: { tr: 'D' + row + ' · ' + n + '. sözcük grubu', en: 'E' + row + ' · word group ' + n },
      boxes: [[(offset + x * narrow.width) / eastPage.width, y, width * narrow.width / eastPage.width, height]],
      edges: edges ? { [eastPage.image]: edges } : undefined,
    }
  })
  return {
    ...drill, ...details, images: [eastPage.image],
    words: [...opening, ...middle, ...continuation],
  }
}
export const east: Excerpt[] = [...continuation, fullRow(3, thirdRow), fullRow(4, fourthRow), fullRow(5, fifthRow), sixthRow, seventhRow, eighthRow]
const excerpts = [...east, ...drills.filter((d) => !east.some((e) => e.id === d.id))]
export function passageView(e: Excerpt): Artifact {
  const parent = objects.find((o) => o.id === e.parent)!
  return {
    ...parent,
    id: e.object,
    ref: e.reference,
    unit: e.unit,
    overview: e.overview,
    warning: e.warning,
    pages: e.images.map((image) =>
      image === eastPage.image ? eastPage : parent.pages.find((p) => p.image === image)!,
    ),
    first: e.words[0].id,
    regions: e.words,
    links: [
      ...parent.links.filter((link) => link.url !== e.comparisonUrl),
      { label: e.comparison, url: e.comparisonUrl },
    ],
  }
}
const views = excerpts.map(passageView)
export const collectionId = (o: Artifact) => excerpts.find((e) => e.object === o.id)?.parent ?? o.id
export const studyOnly = (o: Artifact) => collectionId(o) !== o.id
export const findObject = (id: string) =>
  objects.find((o) => o.id === id) ?? views.find((o) => o.id === id)
export const regionOf = (o: Artifact, id?: string) =>
  o.regions.find((r) => r.id === id) ?? o.regions.find((r) => r.id === o.first)!
export const urlOf = (o: Artifact, r?: Region, testing = false) =>
  '#/' +
  (testing && hasScan(o) && !studyOnly(o) ? 'test' : 'item') +
  '/' +
  o.id +
  '/' +
  (r?.id ?? o.first)
// Sign positions count Unicode code points in reading order, excluding word gaps.
// Values come only from the edition. A Unicode letter name is not a reading.
export function turkicSigns(r: Region) {
  if (!/^[\p{Script=Old_Turkic} ]+$/u.test(r.glyph)) return []
  return Array.from(r.glyph.replaceAll(' ', '')).map((glyph, i) => ({
    glyph,
    name: names[glyph],
    value: r.values[i] || '',
    code: 'U+' + glyph.codePointAt(0)!.toString(16).toUpperCase(),
  }))
}

export function readingUrl(o: Artifact, r: Region, layer = 0, sign = -1) {
  const suffix = layer > 0 || sign >= 0 ? '/p' + (layer + 1) : ''
  return urlOf(o, r) + suffix + (sign >= 0 ? '/s' + (sign + 1) : '')
}

export function restoreSelection(id: string, spot: string, remembered: string, position = '') {
  const [, saved, part, ...stored] = remembered.split('/')
  const o = findObject(id) || (!id && findObject(saved)) || objects[0]
  const target = spot || (!id && o.id === saved ? part : '')
  const r = regionOf(o, target)
  const match = /^p([1-9]\d?)(?:\/s([1-9]\d?))?$/.exec(id ? position : stored.join('/'))
  if (match && (id || saved) === o.id && target === r.id && +match[1] <= o.pages.length) {
    const i = Number(match[2]) - 1
    return { o, r, layer: +match[1] - 1, sign: turkicSigns(r)[i] ? i : -1 }
  }
  return { o, r, layer: 0, sign: -1 }
}
type Trial = { id: string; correct: boolean; assisted: boolean; at: number }
export function reviewState(attempts: Trial[], id: string, now = Date.now()) {
  let stage = 0,
    next = 0,
    total = 0
  for (const item of attempts) {
    if (item.id !== id) continue
    total++
    if (!item.correct || item.assisted) {
      stage = 0
      next = item.at
      continue
    }
    // Extra practice during a waiting interval does not prove delayed recall.
    if (item.at < next) continue
    stage = Math.min(3, stage + 1)
    next = item.at + [0, 1, 7, 30][stage] * 86400000
  }
  return { stage, next, total, due: total > 0 && next <= now }
}
export function findRegions(raw: string) {
  const cp = /^u\+([a-f0-9]{4,6})$/i.exec(raw.trim())
  const q = normalize(raw),
    char = cp && parseInt(cp[1], 16) <= 0x10ffff ? String.fromCodePoint(parseInt(cp[1], 16)) : ''
  if (!q) return []
  return entries
    .map((item) => {
      const { o, r } = item
      const read = [r.glyph, r.latin, r.gloss.tr, r.gloss.en].map(normalize).filter(Boolean)
      const meta = [
        o.ref,
        o.title.tr,
        o.title.en,
        o.language.tr,
        o.language.en,
        o.place.tr,
        o.place.en,
        r.loc.tr,
        r.loc.en,
      ].map(normalize)
      const score = cp
        ? char && r.glyph.includes(char)
          ? 6
          : 0
        : read.includes(q)
          ? 5
          : read.some((s) => s.startsWith(q))
            ? 4
            : q.length >= 2 && read.some((s) => s.includes(q))
              ? 3
              : meta.some((s) => s.includes(q)) && q.length >= 2
                ? o.first === r.id
                  ? 2
                  : 1
                : 0
      return { ...item, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
}
export const isDictionary = (o: Artifact) => ['redhouse', 'katib', 'kitab', 'mektub'].includes(o.id)
export const sourceByLesson: Record<string, string[]> = {
  tengri: ['orkhon/sky', 'irk/sky'],
  kitabi: ['birmingham/book', 'taha/negative'],
  mektep: ['redhouse/head', 'kitab/head', 'katib/head', 'mektub/head'],
  aga: ['nippur/king', 'grain/pair'],
}
export const sourceByWord: Record<string, string> = {
  maktab: 'redhouse/head',
  mektep: 'redhouse/head',
  mekteb: 'redhouse/head',
  redhouse: 'redhouse/head',
  istanbul: 'redhouse/head',
  kitab: 'kitab/head',
  kitap: 'kitab/head',
  katip: 'katib/head',
  katib: 'katib/head',
  maktub: 'mektub/head',
  mektup: 'mektub/head',
  kitabi: 'birmingham/book',
  kahf: 'birmingham/book',
  lemma: 'birmingham/book',
}
export const wordBySource: Record<string, string> = {
  birmingham: 'kitabi',
  redhouse: 'mekteb',
  kitab: 'kitap',
  katib: 'katip',
  mektub: 'mektup',
}
export type Frame = { width: number; height: number }
export type Camera = { x: number; y: number; z: number }
export function dimensions(view: Frame, page: Frame) {
  const factor = Math.min(view.width / page.width, view.height / page.height)
  return { width: page.width * factor, height: page.height * factor }
}
export function bounds(view: Frame, base: Frame, point: Camera): Camera {
  const z = Math.max(1, Math.min(18, point.z))
  const restrict = (v: number, a: number, b: number) => {
    const gap = Math.max(0, (b * z - a) / 2)
    return Math.min(gap, Math.max(-gap, v))
  }
  return {
    x: restrict(point.x, view.width, base.width),
    y: restrict(point.y, view.height, base.height),
    z,
  }
}
export function fitArea(view: Frame, base: Frame, boxes: number[][], maxZoom = 10, pad = 0.76) {
  const loX = Math.min(...boxes.map((a) => a[0])),
    loY = Math.min(...boxes.map((a) => a[1]))
  const hiX = Math.max(...boxes.map((a) => a[0] + a[2])),
    hiY = Math.max(...boxes.map((a) => a[1] + a[3]))
  const z = Math.max(
    1,
    Math.min(
      maxZoom,
      (view.width * pad) / (base.width * (hiX - loX)),
      (view.height * pad) / (base.height * (hiY - loY)),
    ),
  )
  return bounds(view, base, {
    z,
    x: ((1 - loX - hiX) * base.width * z) / 2,
    y: ((1 - loY - hiY) * base.height * z) / 2,
  })
}

// Percentages run from the left edge of each word. Indices follow logical reading order.
const ink: Record<string, Record<string, number[]>> = passages.signEdges
const excerptWords = new Map<Region, Excerpt['words'][number]>(
  [...excerpts, ...drills].flatMap((e) => e.words.map((w) => [w, w] as const)),
)
export const excerptWord = (r: Region) => excerptWords.get(r)
// Coordinates on the manuscript are measured separately. The punctuation
// inside the two groups of tänsi is outside both neighbouring spans.
const manuscript = findObject('irk')!
const paperWords: Record<string,{units:string;spans?:number[][]}> = paper.words
export function paperWord(r:Region) {
  return manuscript.regions.includes(r) ? paperWords[r.id] : undefined
}
export function signBounds(image: string, r: Region, index: number) {
  if (image===manuscript.pages[0].image) {
    const word=paperWord(r)
    if (!word) return
    if (word.spans) {
      const edge=word.spans[index]
      if(!edge) return
      return {left:edge[0]+'%',width:edge[1]-edge[0]+'%'}
    }
  }
  const extra = excerptWord(r)
  const edges = extra ? extra.edges?.[image] : ink[image]?.[r.id]
  if (!edges || !Number.isInteger(index) || index < 0 || index >= edges.length - 1) return
  const i = edges.length - 2 - index
  return {
    left: edges[i] + '%',
    width: edges[i + 1] - edges[i] + '%',
  }
}
export function firstView(
  view: Frame,
  base: Frame,
  o: Artifact,
  layer: number,
  r: Region,
  testing: boolean,
) {
  const all = fitArea(
    view,
    base,
    o.regions.map((a) => a.boxes[layer]),
    layer && collectionId(o) !== 'orkhon' ? 1.3 : o.zoom,
    0.82,
  )
  if (testing) return all
  // Leave enough neighbouring text to follow the line. Full spreads are one click away.
  const minWidth = collectionId(o) === 'orkhon' ? 1620 : isDictionary(o) ? 800 : 0
  if (minWidth && base.width * all.z < minWidth) {
    const z = Math.min(minWidth / base.width, collectionId(o) === 'orkhon' ? 4.6 : 6)
    return fitArea(view, base, [r.boxes[layer]], Math.max(z, all.z), 0.78)
  }
  return all
}
