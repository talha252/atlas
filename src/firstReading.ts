import { compareReading } from './linePractice.ts'
import { occurrences } from './lexicon.ts'

export const exercise = occurrences.filter((h) => h.row === '8' && h.number >= 2 && h.number <= 6)
export const attemptKey = 'd8.2-6.first.v1'
export const d8SeenKey = 'd8.2-6.seen'

type First = { input: string; seen: boolean; hinted: boolean; revealed: boolean }
export type Record8 = { first?: First; hint: boolean; explanation: boolean }
export function restoreFirst(raw: string): Record8 {
  try {
    const { first, hint, explanation } = JSON.parse(raw)
    if (typeof hint === 'boolean' && typeof explanation === 'boolean' &&
      (!first || (typeof first.input === 'string' && first.input.trim() && first.input.length <= 200 &&
        [first.seen, first.hinted, first.revealed].every((v) => typeof v === 'boolean'))))
      return { first: first || undefined, hint, explanation }
  } catch { /* no local attempt */ }
  return { hint: false, explanation: false }
}

export function firstAction(record: Record8, action: 'hint' | 'reveal' | 'submit', text = '', seen = false): Record8 {
  if (action === 'hint') return { ...record, hint: true }
  if (action === 'reveal') return { ...record, explanation: true }
  const input = text.trim()
  if (record.first || !input || input.length > 200) return record
  return { ...record, first: { input, seen, hinted: record.hint, revealed: record.explanation } }
}

// A missing boundary can shift every subsequent word. Only align equal-length
// readings, never score this as recall or silently drop an extra word.
export function alignReading(text: string) {
  const tokens = text.normalize('NFC').split(/[\s:.,·⁚/]+/u).filter(Boolean)
  if (tokens.length !== exercise.length) return
  return exercise.map(({ word }, index) => ({
    typed: tokens[index], match: compareReading(tokens[index], word),
  }))
}
