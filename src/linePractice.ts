import data from '../content/passages.json' with { type: 'json' }
import { east, drills, findObject, passageView } from './facsimiles.ts'

type Text = { tr: string; en: string }
type Definition = Omit<(typeof data.lines)[number], 'words'> & {
  guidance?: Text
  stops?: number[]
  clauseBreaks?: number[]
  trailing?: string
  supply?: (typeof east)[number]['supply']
  words: { id: string; units: string; variant?: string; editorial?: string; restored?: number[]; caution?: Text }[]
}
function prepareLine(line: Definition, o = findObject(line.object)!) {
  const link = (label: string) => o.links.find((x) => x.label === label)!
  return {
    ...line,
    o,
    source: link(line.edition),
    other: link(line.comparison),
    words: line.words.map((item) => ({
      ...item,
      r: o.regions.find((r) => r.id === item.id)!,
      chunks: item.units.split(' '),
    })),
  }
}
// The original exercises have versioned word orders and their own saved attempts.
const expanded = (id: string) => east.some((e) => e.id === id)
export const lines = [
  ...data.lines.map((line) => prepareLine(line)),
  ...drills.map((d) => prepareLine(d, expanded(d.id) ? passageView(d) : findObject(d.id)!)),
]
export const readingLines = [
  lines[0], ...east.map((line) => prepareLine(line)), ...lines.slice(1).filter((l) => !expanded(l.id)),
]
export type Line = (typeof lines)[number]
export type Word = Line['words'][number]
export const defaultLine = lines[0]
export const lineUrl = (line: Line) => '#/practice/' + line.id
export const progressKey = (line: Line) => 'ya.line.' + line.id + '.v' + line.revision

// Exact transcription, keyboard substitution and a different edition are separate outcomes.
// Every replacement is directional. Never drop punctuation, vowels or arbitrary diacritics.
const keys: Record<string, string> = { ü: 'u', ö: 'o', ğ: 'g', ı: 'i', ŋ: 'ng', ş: 's', ç: 'c' }
function lower(s: string) {
  return s.normalize('NFC').trim().toLocaleLowerCase('tr')
}
function keyboardMatches(input: string, target: string) {
  const pattern = Array.from(target, (c) =>
    keys[c] ? '(?:' + c + '|' + keys[c] + ')' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  )
  return new RegExp('^' + pattern.join('') + '$', 'u').test(input)
}
export function compareReading(typed: string, word: Word) {
  if (word.editorial) {
    const restored = compareLatin(typed, word.editorial)
    if (restored === 'exact' || restored === 'keyboard') return restored
    // Remove supplied letters only from the edition, never from the learner's answer.
    const surface = compareLatin(typed, word.editorial.replace(/⟨[^⟩]+⟩/gu, ''))
    if (surface === 'exact' || surface === 'keyboard') return 'surface'
  }
  return compareLatin(typed, word.r.latin, word.variant)
}
export function compareLatin(typed: string, reading: string, variant?: string) {
  const a = lower(typed)
  if (!a) return 'reveal'
  if (a === reading) return 'exact'
  // ASCII upper case (KISI) needs locale-neutral folding as a second check.
  const plain = typed.normalize('NFC').trim().replaceAll('İ', 'i').toLowerCase()
  if (keyboardMatches(plain, reading)) return 'keyboard'
  if (variant && keyboardMatches(plain, variant)) return 'variant'
  return 'different'
}

export type Attempt = { id: string; input: string; hints: number; plate: number }
export type Progress = {
  order: string[]
  position: number
  attempts: Attempt[]
  first: Attempt[]
  plate: number
  hints: number
  sign: number
  draft: string
}
export function begin(line: Line): Progress {
  return {
    order: line.words.map((w) => w.id),
    position: 0,
    attempts: [],
    first: [],
    plate: 0,
    hints: 0,
    sign: -1,
    draft: '',
  }
}
export const wordById = (line: Line, id: string) => line.words.find((w) => w.id === id)!
export function answer(s: Progress, reveal = false): Progress {
  if (
    s.position !== s.attempts.length ||
    s.position >= s.order.length ||
    (!reveal && !s.draft.trim())
  )
    return s
  const attempt = {
    id: s.order[s.position],
    input: reveal ? '' : s.draft.trim(),
    hints: s.hints,
    plate: s.plate,
  }
  return { ...s, draft: '', attempts: [...s.attempts, attempt] }
}
export function advance(s: Progress): Progress {
  return s.position < s.attempts.length
    ? { ...s, position: s.position + 1, hints: 0, draft: '', plate: 0, sign: -1 }
    : s
}
export function needsReview(a: Attempt, line: Line) {
  const word = wordById(line, a.id)
  // A comparison with the edition cannot establish recognition on an unclear surface.
  if (word.caution) return false
  const kind = compareReading(a.input, word)
  return (
    a.hints > 0 ||
    kind === 'different' ||
    kind === 'reveal' ||
    line.plates[a.plate].worn.includes(a.id)
  )
}
export function retry(s: Progress, line: Line): Progress {
  const order = s.attempts.filter((a) => needsReview(a, line)).map((a) => a.id)
  if (!order.length || s.position !== s.order.length) return s
  return { ...begin(line), order, first: s.first.length ? s.first : s.attempts }
}

// Practice has a different meaning from finding a region in an image. Keep its
// local resume data independent of notebook v1 attempts and their review dates.
export function restoreProgress(raw: string | null, line: Line): Progress {
  const initial = begin(line)
  if (!raw || raw.length > 16000) return initial
  try {
    const v = JSON.parse(raw)
    const index = (n: unknown, max: number) =>
      Number.isInteger(n) && Number(n) >= 0 && Number(n) < max
    const text = (s: unknown) => typeof s === 'string' && s.length <= 48
    const check = (a: Attempt) =>
      text(a.input) && index(a.hints, 3) && index(a.plate, line.plates.length)
    if (
      !Array.isArray(v.order) ||
      !v.order.length ||
      !Array.isArray(v.attempts) ||
      !Array.isArray(v.first) ||
      !index(v.position, v.order.length + 1) ||
      !index(v.plate, line.plates.length) ||
      !index(v.hints, 3) ||
      !text(v.draft)
    )
      return initial
    const first = v.first as Attempt[],
      order = v.order as string[],
      attempts = v.attempts as Attempt[]
    if (
      first.length !== 0 &&
      (first.length !== initial.order.length ||
        !first.every((a, i) => check(a) && a.id === initial.order[i]))
    )
      return initial
    if (
      !first.length &&
      (order.length !== initial.order.length || !order.every((id, i) => id === initial.order[i]))
    )
      return initial
    if (
      new Set(order).size !== order.length ||
      !order.every((id) => initial.order.includes(id)) ||
      attempts.length > order.length ||
      attempts.length < v.position ||
      attempts.length > v.position + 1 ||
      !attempts.every((a, i) => check(a) && a.id === order[i])
    )
      return initial
    const current = attempts[v.position]
    const sign = current && index(v.sign, wordById(line, current.id).chunks.length) ? v.sign : -1
    return {
      first,
      order,
      attempts,
      position: v.position,
      plate: v.plate,
      hints: v.hints,
      draft: v.draft,
      sign,
    }
  } catch {
    return initial
  }
}
