import { readingUrl, signBounds } from './facsimiles.ts'
import { lines, type Line, type Word } from './linePractice.ts'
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

export function transcription(line: Line) {
  return line.words.map((w, i) => ({
    word: w,
    text: w.editorial ?? w.r.latin,
    mark: line.stops?.includes(i + 1)
      ? '.'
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
