import { occurrences, type Occurrence } from '../lexicon.ts'

export const size = 4

// Teach each form once, in reading order. Skip names and glosses that only make
// sense inside their sentence, such as “yönetmişler (tuta ile)”.
const taught = new Set<string>()
const words = occurrences.filter(({ form, word }) => {
  const { tr, en } = word.r.gloss
  if (taught.has(tr) || taught.has(form) || /[(“]/.test(tr + en) || tr === en || /^\p{Lu}/u.test(tr) || /[[⟨]/.test(form)) return false
  taught.add(tr).add(form)
  return true
})
// ponytail: a short tail of fewer than four words waits for the next line of the inscription.
export const lessons = Array.from({ length: Math.floor(words.length / size) }, (_, i) =>
  words.slice(i * size, (i + 1) * size))

const stems = (text: string) => text.toLocaleLowerCase('tr').split(/[\s,]+/).map((s) => s.slice(0, 4))
function close(a: Occurrence, b: Occurrence) {
  if (a.entry.lemma === b.entry.lemma) return true
  return (['tr', 'en'] as const).some((lang) => {
    const seen = new Set(stems(b.word.r.gloss[lang]))
    return stems(a.word.r.gloss[lang]).some((s) => s.length > 2 && seen.has(s))
  })
}
/** The right meaning and two clearly different ones, in a stable order. */
export function choices(target: Occurrence) {
  const at = words.indexOf(target)
  const others: Occurrence[] = []
  for (let step = 1; others.length < 2; step++) {
    const other = words[(at + step * 7) % words.length]
    if (![target, ...others].some((w) => close(w, other))) others.push(other)
  }
  const place = target.number % 3
  return [...others.slice(0, place), target, ...others.slice(place)]
}
