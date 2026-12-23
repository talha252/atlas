const sectionCounts = [11, 27, 21, 19, 17, 11, 20, 29, 31, 19] as const
export const chapters = sectionCounts.map((_, i) => String(i + 1))
export const routeExample = '#/anabasis/2/5'
export function anabasisRoute(chapter: string, section = '') {
  const index = chapters.indexOf(chapter)
  if (index < 0) return undefined
  if (section && (!/^[1-9][0-9]*$/.test(section) || Number(section) > sectionCounts[index])) return undefined
  return '#/anabasis/' + chapter + (section ? '/' + section : '')
}
