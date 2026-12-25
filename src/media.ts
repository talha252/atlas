// The single-file export supplies a data URI dictionary at build time.
// The hosted reader uses normal cacheable files from public/.
declare const __PORTABLE_MEDIA__: Record<string, string> | undefined
const files = typeof __PORTABLE_MEDIA__ === 'undefined' ? undefined : __PORTABLE_MEDIA__
export const portable = !!files
export function media(path: string) {
  if (/^\/(birmingham|taha)(-sm)?\.webp$/.test(path)) path = '/mark.svg'
  return files?.[path] ?? path
}
