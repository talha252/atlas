import { collectionId, readingUrl, signBounds } from './facsimiles.ts'
import { readingLines as lines, type Line, type Word } from './linePractice.ts'
import { readingPlace, preference } from './readingPlace.ts'
import { inspectSigns } from './signReading.ts'

// Mirror the full viewer's canonical plate and sign offsets. The two views keep
// their own resume links and never write to practice or notebook records.
export function stripUrl(line: Line, region = line.words[0].r, layer = 0, sign = -1) {
  return readingUrl(line.o, region, layer, sign).replace('#/item/', '#/line/')
}

export function stripPlace(path: string) {
  if (!path.startsWith('#/line/')) return
  const line = lines.find((l) => l.object === path.split('/')[2])
  if (!line) return
  const place = readingPlace(line.o, path.replace('#/line/', '#/item/'))
  if (!place) return
  const index = line.words.findIndex((w) => w.r === place.r)
  if (index < 0) return
  return { line, index, layer: place.layer, sign: place.sign, href: path }
}
export type StripPlace = NonNullable<ReturnType<typeof stripPlace>>
export function resumeStrip(line?: Line) {
  const saved = stripPlace(preference('strip.' + (line?.id ?? 'last')))
  return saved && (!line || saved.line === line) ? saved.href : stripUrl(line ?? lines[0])
}

// The first line spans two plate crops. Use its most recent crop for the
// single D1 tab, without changing per-crop layer and sign preferences.
export function resumeTab(line: Line) {
  const last = stripPlace(preference('strip.tab.' + line.reference))
  return last?.line.reference === line.reference ? last.href : resumeStrip(line)
}

export function documentLines(line: Line) {
  return lines.filter((l) => collectionId(l.o) === collectionId(line.o))
}

// A tab resumes a passage. A word step always reaches the adjacent word,
// including the very first or last word on the other side of a gap.
export function passageLayer(line: Line, current?: StripPlace) {
  if (line === current?.line) return current.layer
  return stripPlace(resumeStrip(line))!.layer
}

export function lastPlateForWord(line: Line, id: string) {
  const saved = stripPlace(resumeStrip(line))
  return saved && line.words[saved.index].id === id ? saved.layer : 0
}
export function documentPosition(place: StripPlace) {
  const parts = documentLines(place.line)
  const words = parts.flatMap((line) => line.words.map((word) => ({ line, word })))
  const at = words.findIndex(({ word }) => word === place.line.words[place.index])
  const step = (delta: number) => {
    const target = words[at + delta]
    if (!target) return
    const { line, word } = target
    return {
      line,
      crossing: line !== place.line,
      href: stripUrl(line, word.r, passageLayer(line, place)),
    }
  }
  return { parts, number: at + 1, total: words.length, previous: step(-1), next: step(1) }
}

export function transcription(line: Line) {
  return line.words.map((w, i) => ({
    word: w,
    text: w.editorial ?? w.r.latin,
    supply: line.supply?.after === w.id ? line.supply : undefined,
    mark: line.stops?.includes(i + 1)
      ? '.'
      : line.clauseBreaks?.includes(i + 1)
        ? ';'
        : line.breaks.includes(i + 1)
          ? ','
          : i === line.words.length - 1
            ? (line.trailing ?? '.')
            : '',
  }))
}
export function parallels(word: Word) {
  return lines.flatMap((line) =>
    line.words.flatMap((other, index) =>
      other !== word && other.r.glyph === word.r.glyph && other.r.latin === word.r.latin
        ? [{ line, word: other, index }]
        : [],
    ),
  )
}

export function plateStrip(line: Line, layer: number) {
  const page = line.o.pages[layer]
  const boxes = line.words.map((word) => {
    const [x, y, width, height] = word.r.boxes[layer].map(
      (v, i) => v * (i % 2 ? page.height : page.width),
    )
    const signs = inspectSigns(word.r, line).map((s) => ({
      ...s,
      bounds: signBounds(page.image, word.r, s.index),
    }))
    return {
      x,
      y,
      width,
      height,
      word,
      signs,
      worn: line.plates[layer].worn.includes(word.id) || !!word.caution,
    }
  })
  // Use one crop of the original plate, retaining gaps and uneven baselines.
  const pad = Math.max(...boxes.map((b) => b.height)) * 0.22
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad)
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad)
  const right = Math.min(page.width, Math.max(...boxes.map((b) => b.x + b.width)) + pad)
  const bottom = Math.min(page.height, Math.max(...boxes.map((b) => b.y + b.height)) + pad)
  const width = right - x,
    height = bottom - y
  return {
    page,
    x,
    y,
    width,
    height,
    boxes: boxes.map((b) => ({
      ...b,
      style: {
        left: (100 * (b.x - x)) / width + '%',
        top: (100 * (b.y - y)) / height + '%',
        width: (100 * b.width) / width + '%',
        height: (100 * b.height) / height + '%',
      },
    })),
  }
}

// One scale for the entire impression. Crop only unused margins on narrow screens.
// A missing sign boundary falls back to the word, never an invented division.
export function stripViewport(
  strip: ReturnType<typeof plateStrip>,
  index: number,
  sign: number,
  available: number,
  close: boolean,
) {
  const { boxes, width, height, x, y } = strip
  const active = boxes[index]
  const widest = Math.max(...boxes.map((b) => b.width))
  // The long east-face rows slope across the page. Follow that slope when
  // panning, so the selected row fills the window even near either edge.
  const long = strip.page.image === 'orkhon-east'
  const base = Math.max(
    available / width,
    Math.min(Math.max(1, available - 26) / widest, long ? 1.14 : (150 + available * 0.085) / height),
  )
  const scale = base * (close ? 1.75 : 1)
  const bounds = active.signs[sign]?.bounds
  const offset = bounds ? (parseFloat(bounds.left) + parseFloat(bounds.width) / 2) / 100 : 0.5
  const anchor = (active.x - x + active.width * offset) * scale
  const focus = close ? anchor : (active.x - x + active.width / 2) * scale
  const left = Math.max(0, Math.min(width * scale - available, focus - available / 2))
  const topEdge = Math.min(...boxes.map((b) => b.y)) - y
  const bottomEdge = Math.max(...boxes.map((b) => b.y + b.height)) - y
  const crop =
    available <= 760 ? Math.max(0, Math.min(topEdge, height - bottomEdge) - 10 / scale) : 0
  const visible = long
    ? Math.min(height * scale, Math.max(118, (Math.max(...boxes.map((b) => b.height)) + 46) * scale))
    : (height - crop * 2) * scale
  const topAt = (offset: number) => {
    if (!long) return crop * scale
    const delta = offset - left
    const target = (focus + delta) / scale + x
    let box = active
    if (Math.abs(delta) > 2) {
      const distance = (b: typeof active) => Math.abs(b.x + b.width / 2 - target)
      box = boxes.reduce((a, b) => distance(b) < distance(a) ? b : a, active)
    }
    const center = (box.y + box.height / 2 - y) * scale
    return Math.max(0, Math.min(height * scale - visible, center - visible / 2))
  }
  return {
    width: width * scale,
    height: visible,
    top: topAt(left),
    topAt,
    left,
    anchor,
    scale,
  }
}
