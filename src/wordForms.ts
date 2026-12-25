import { normalize } from './search.ts'

// Spellings are folded for retrieval only. The database keeps the source reading.
// Languages compared with one another. Every other language is compared with itself.
const groups: Record<string, string> = {
  otk: 'turkic', ota: 'turkic', ar: 'semitic', he: 'semitic', arc: 'semitic',
}
export const groupOf = (lang: string) => groups[lang] ?? lang

export function fold(word: string, lang: string) {
  let s = word
  if (lang === 'otk') s = s.replace(/ä/g, 'e').replace(/č/g, 'ç')
  // CDLI ATF: determinatives, sign variants and flags are not part of the spelling.
  if (/^(sux|akk|ebl|cuneiform)$/.test(lang))
    s = s.replace(/\{[^}]*\}/g, '').replace(/~[a-z]\d?/g, '').normalize('NFKD').replace(/sz/gi, 's')
  s = normalize(s).replace(/ـ/g, '').replace(/[ςϲ]/g, 'σ')
  return lang === 'la' ? s.replace(/v/g, 'u').replace(/j/g, 'i') : s
}

const greek: Record<string, string> = {
  α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'e', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm',
  ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', τ: 't', υ: 'u', φ: 'ph', χ: 'ch', ψ: 'ps', ω: 'o',
}
export const romanize = (form: string) => form.replace(/[α-ω]/g, (c) => greek[c] ?? c)

// Corresponding consonants share a letter. Weak letters are omitted, so a
// weak root yields fewer than three radicals and no result.
const consonants: Record<string, string> = {
  ب: 'b', ت: 't', ث: 'š', ج: 'g', ح: 'ḥ', خ: 'ḥ', د: 'd', ذ: 'z', ر: 'r', ز: 'z', س: 'š', ش: 'š', ص: 'ṣ',
  ض: 'ṣ', ط: 'ṭ', ظ: 'ṭ', ع: 'ʿ', غ: 'ʿ', ف: 'p', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', ة: 'h',
  ב: 'b', ת: 't', ג: 'g', ד: 'd', ה: 'h', ז: 'z', ח: 'ḥ', ט: 'ṭ', כ: 'k', ך: 'k', ל: 'l', מ: 'm', ם: 'm',
  נ: 'n', ן: 'n', ס: 's', ע: 'ʿ', פ: 'p', ף: 'p', צ: 'ṣ', ץ: 'ṣ', ק: 'q', ר: 'r', ש: 'š',
}
// ponytail: strips common affixes until three consonants remain. It can mistake
// an affix for a radical. Use the OSHB lemmas if the full Hebrew corpus is added.
export function radicals(form: string) {
  let s = Array.from(form, (c) => consonants[c] ?? '').join('')
  if (s.length > 3) s = s.replace(/[ht]$/, '')
  while (s.length > 3 && /^[lbhmt]/.test(s)) s = s.slice(1)
  while (s.length > 3 && /[hmntk]$/.test(s)) s = s.slice(0, -1)
  // No Semitic root repeats its first consonant in second place, as in Allāh.
  return s.length === 3 && s[0] !== s[1] ? Array.from(s).join('-') : ''
}

const pairs = (s: string) => Array.from({ length: s.length }, (_, i) => (' ' + s).slice(i, i + 2))
// Shared letter pairs, or a long shared beginning for languages that add endings.
export function similarity(a: string, b: string) {
  if (a === b) return 1
  if (Math.min(a.length, b.length) < 3) return 0
  const rest = pairs(b)
  let shared = 0
  for (const p of pairs(a)) {
    const i = rest.indexOf(p)
    if (i >= 0) { shared++; rest.splice(i, 1) }
  }
  let start = 0
  while (start < a.length && a[start] === b[start]) start++
  return (2 * Math.max(shared, start >= 4 ? start : 0)) / (a.length + b.length)
}
