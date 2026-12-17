import data from '../content/passages.json' with { type: 'json' }
import { turkicSigns, type Region } from './facsimiles.ts'
import type { Line } from './linePractice.ts'

const notes: Record<string, { tr: string; en: string }[]> = data.signNotes

// Offsets count written signs. Keep word gaps, supplied vowels and Latin
// digraphs outside that coordinate system. Each occurrence gets its own ID.
export function inspectSigns(region: Region, line?: Line) {
  const parts = line?.words.find((w) => w.r === region)?.chunks
  const glyphs = Array.from(region.glyph)
  let cursor = 0
  return turkicSigns(region).map((sign, index) => {
    const start = cursor
    while (glyphs[cursor] === ' ') cursor++
    const gap = cursor > start
    cursor++
    const chunk = parts?.[index]
    return {
      ...sign,
      index,
      gap,
      chunk,
      note: notes[region.glyph]?.[index],
      display: chunk || sign.value || sign.code,
    }
  })
}
export type InspectedSign = ReturnType<typeof inspectSigns>[number]
