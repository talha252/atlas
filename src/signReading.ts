import data from '../content/passages.json' with { type: 'json' }
import { paperWord, turkicSigns, type Region } from './facsimiles.ts'
import type { Line } from './linePractice.ts'

const notes: Record<string, { tr: string; en: string }[]> = data.signNotes

// Atlas notation follows the existing entries. Superscripts mark back/front
// consonant series. The reading may include a vowel or differ by edition.
const d1Values: Record<string, string> = {
  dark: 'y¹ g¹ z',
  earth: 'y² r²',
  when: 'k¹ ı l¹ nt uk d¹ a',
  two: 'k² i n²',
  between: 'r¹ a',
  person: 'k² i s² i',
  son: 'o g¹ l¹ ı',
  created: 'k¹ ı l¹ n¹ m s²',
}

// Offsets count written signs. Keep word gaps, supplied vowels and Latin
// digraphs outside that coordinate system. Each occurrence gets its own ID.
export function inspectSigns(region: Region, line?: Line) {
  const parts = line?.words.find((w) => w.r === region)?.chunks
  const values = line?.id === 'orkhon' && parts ? d1Values[region.id]?.split(' ') : undefined
  const paperParts = paperWord(region)?.units.split(' ')
  const glyphs = Array.from(region.glyph)
  let cursor = 0
  return turkicSigns(region).map((sign, index) => {
    const start = cursor
    while (glyphs[cursor] === ' ') cursor++
    const gap = cursor > start
    cursor++
    const chunk = parts?.[index]
    const value = sign.value || values?.[index] || ''
    return {
      ...sign,
      value,
      index,
      gap,
      chunk,
      reading: chunk || paperParts?.[index],
      note: notes[region.glyph]?.[index],
      display: chunk || value || sign.code,
    }
  })
}
export type InspectedSign = ReturnType<typeof inspectSigns>[number]
