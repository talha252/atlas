import { signBounds, readingUrl, turkicSigns } from './facsimiles.ts'
import { lines } from './linePractice.ts'
import cone from '../content/gudea.json' with { type: 'json' }

export { cone }

// A target is one visible occurrence, never an arbitrary Unicode offset.
export const targets = lines.flatMap((line) =>
  line.words.flatMap(({ r, caution }) => {
    const page = line.o.pages[0]
    const [x, y, w, h] = r.boxes[0].map((v, i) => v * (i % 2 ? page.height : page.width))
    return caution
      ? []
      : turkicSigns(r).flatMap((sign, i) => {
          const edge = signBounds(page.image, r, i)
          if (!edge) return []
          const left = x + (w * parseFloat(edge.left)) / 100
          const width = (w * parseFloat(edge.width)) / 100
          const span = Math.max(h * 3.1, width * 3)
          return [
            {
              ...sign,
              id: readingUrl(line.o, r, 0, i),
              ref: line.reference,
              page,
              word: r.latin,
              wordId: r.id,
              wordBox: [x - 0.1 * h, y - 0.2 * h, w + 0.2 * h, h * 1.4].join(' '),
              gloss: r.gloss,
              box: [left, y, width, h],
              viewBox: [
                left + width / 2 - span / 2,
                y + h / 2 - span * 0.27,
                span,
                span * 0.54,
              ].join(' '),
            },
          ]
        })
  }),
)

export function alternatives(index: number) {
  // Prefer other signs actually used in this corpus. Keep the order stable on reload.
  const choices = [...new Set(targets.map((t) => t.glyph))].filter(
    (c) => c !== targets[index].glyph,
  )
  const start = (index * 13) % choices.length
  const row = [...choices.slice(start), ...choices.slice(0, start)].slice(0, 3)
  row.splice((index * 17 + Math.floor(index / 4) + 2) % 4, 0, targets[index].glyph)
  return row
}

export function safeIndex(value: string | undefined, max: number) {
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 && n < max ? n : 0
}
export const coneNames: Record<string, string> = cone.names
export const normalized = (v: string) =>
  v
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ς/g, 'σ')
    .replace(/ـ/g, '')
export type Reading = {
  id: string
  source: string
  ref: string
  title: string
  lang: string
  period: string
  place: string
  accession: string
  met: string
  reading: string
  translation: string
  url: string
}
export type Chunk = { file: string; bytes: number; count: number; lo: string; hi: string }
export type Group = {
  key: string
  tr: string
  en: string
  count: number
  sample: Reading[]
  chunks: Chunk[]
}
export function includesText(row: Reading, q: string) {
  if (!q) return true
  return [
    row.ref,
    row.title,
    row.accession,
    row.place,
    row.period,
    row.lang,
    row.source,
    row.met,
    row.reading,
    row.translation,
  ].some((value) => normalized(value).includes(q))
}

export function validRows(raw: unknown, count: number): raw is Reading[] {
  const allowed = ['cdli.earth', 'github.com', 'sicily.classics.ox.ac.uk', 'papyri.info']
  return (
    Array.isArray(raw) &&
    raw.length === count &&
    raw.every((r) => {
      if (
        !r ||
        typeof r !== 'object' ||
        ![
          'id',
          'source',
          'ref',
          'title',
          'lang',
          'period',
          'place',
          'accession',
          'met',
          'reading',
          'translation',
          'url',
        ].every((k) => typeof r[k] === 'string') ||
        !/^\d*$/.test(r.met)
      )
        return false
      try {
        const url = new URL(r.url)
        return url.protocol === 'https:' && allowed.includes(url.hostname)
      } catch {
        return false
      }
    })
  )
}

// The web edition retrieves a single bounded block at a time. Preview samples stay offline.
export async function loadBlock(chunk: Chunk, signal: AbortSignal) {
  if (!/^[a-z]+-[a-f0-9]{16}\.json\.gz$/.test(chunk.file)) throw Error('Invalid collection name')
  const data: unknown = await readCompressed('/shelf/' + chunk.file, signal)
  if (!validRows(data, chunk.count)) throw Error('Invalid collection block')
  return data
}
export async function readCompressed(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(path, { signal })
  if (!response.ok) throw Error('Text unavailable')
  const bytes = new Uint8Array(await response.arrayBuffer())
  const body = new Blob([bytes])
  const decoded =
    bytes[0] === 31 && bytes[1] === 139
      ? await new Response(body.stream().pipeThrough(new DecompressionStream('gzip'))).text()
      : await body.text()
  return JSON.parse(decoded)
}
