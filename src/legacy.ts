import baseline from '../content/legacy-v1.json' with { type: 'json' }
import collection from '../content/collection.json' with { type: 'json' }
import { entries } from './facsimiles.ts'

// V1 stores an ordinal within a reading. The ordinal always belongs to the
// original edition, even when the current lesson is displayed in a new order.
export const frozen: Record<string, string[][]> = baseline.keys
export const v1Collection = baseline.collection
export function mapPrompts(cases = collection.cases, regions = entries) {
  const live = new Map<string, string[][]>()
  for (const item of cases)
    live.set(
      item.id,
      item.checks.map(({ question: q, choices, correct }) => {
        const answer = choices[correct]
        return [q.tr, q.en, answer.tr, answer.en]
      }),
    )
  for (const { id, r } of regions) live.set(id, [[r.glyph, r.latin, r.loc.tr, r.loc.en]])
  const slots = new Map<string, number[]>()
  for (const [id, keys] of live) {
    const prev = (frozen[id] ?? []).map((k) => JSON.stringify(k))
    const current = keys.map((k) => JSON.stringify(k))
    slots.set(
      id,
      current.map((key) => {
        const index = prev.indexOf(key)
        return prev.lastIndexOf(key) === index && current.indexOf(key) === current.lastIndexOf(key)
          ? index
          : -1
      }),
    )
  }
  return {
    slots,
    toStored: (id: string, index: number) => slots.get(id)?.[index] ?? -1,
    toCurrent: (id: string, index: number) => (index < 0 ? -1 : (slots.get(id)?.indexOf(index) ?? -1)),
    present: (id: string) => live.has(id) && (!id.startsWith('ms/') || slots.get(id)?.[0] === 0),
  }
}
export const prompts = mapPrompts()
