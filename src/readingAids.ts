import type { Artifact } from './facsimiles.ts'
import { preference, remember } from './readingPlace.ts'

// A few lexicon titles include the entry's transliteration.
export function sourceTitle(o: Artifact, lang: 'en' | 'tr', latin: boolean) {
  const title = o.title[lang]
  return !latin && title.startsWith('Redhouse · ') ? o.ref : title
}

// Retain the original translation preference. These settings affect reading only.
const keys = {
  script: 'reading.script',
  latin: 'reading.latin',
  translation: 'strip.translation',
  grammar: 'reading.grammar',
}
export type Aid = keyof typeof keys
export type Aids = Record<Aid, boolean>
export const aidOrder = Object.keys(keys) as Aid[]
export function readAids(): Aids {
  return Object.fromEntries(aidOrder.map((key) => [key, preference(keys[key]) !== 'off'])) as Aids
}
export function toggleAid(aids: Aids, key: Aid): Aids {
  const on = !aids[key]
  remember(keys[key], on ? 'on' : 'off')
  return { ...aids, [key]: on }
}
