import type { Entry } from './data.ts'

export function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/ı/g, 'i')
    .replace(/ŋ/g, 'ng')
    .replace(/š/g, 's')
    .replace(/[^\p{L}\p{N}]/gu, '')
}
export function matches(all: Entry[], query: string) {
  const raw = query.trim()
  const cp = /^u\+([a-f\d]{4,6})$/i.exec(raw)
  const target = cp && parseInt(cp[1], 16) <= 0x10ffff ? String.fromCodePoint(parseInt(cp[1], 16)) : raw
  const key = normalize(target)
  if (!raw) return all
  if (!key) return []
  const scored = all.map((e) => {
    const aliases = [
      e.id,
      e.title.tr,
      e.title.en,
      e.language.tr,
      e.language.en,
      e.date.tr,
      e.date.en,
      e.locator.tr,
      e.locator.en,
      ...e.keywords,
      ...e.tokens.flatMap((t) => [t.reading, t.glyph, t.name, t.gloss.tr, t.gloss.en]),
    ].map(normalize)
    const score = aliases.includes(key)
      ? 3
      : aliases.some((a) => a.startsWith(key))
        ? 2
        : aliases.some((a) => a.includes(key))
          ? 1
          : 0
    return { e, score }
  })
  return scored
    .filter((m) => m.score)
    .sort((a, b) => b.score - a.score)
    .map((m) => m.e)
}
export function families(
  records: { family: string; year?: number }[],
  cutoff: number,
  excluded: string[] = [],
) {
  return [
    ...new Set(
      records
        .filter((r) => r.year !== undefined && r.year <= cutoff && !excluded.includes(r.family))
        .map((r) => r.family),
    ),
  ]
}
