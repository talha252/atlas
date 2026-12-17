import { useEffect, useState } from 'react'
import { type Lang, tr } from './data'
import { type Scope, defaultScope, publicationIncluded } from './roots'
export function useScope() {
  const [scope, set] = useState<Scope>(() => {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem('yazi.scope') || sessionStorage.getItem('yazi.read.mektep') || '{}',
      )
      return { cut: saved.cut === 1800 ? 1800 : 1890, exclude: saved.exclude === true }
    } catch {
      return defaultScope
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem('yazi.scope', JSON.stringify(scope))
    } catch {}
  }, [scope])
  return { scope, set }
}
export type Evidence = ReturnType<typeof useScope>
export function Cutoff({ evidence, lang }: { evidence: Evidence; lang: Lang }) {
  const t = tr(lang),
    { scope, set } = evidence
  return (
    <div className="cutoffs">
      <div
        className="switches"
        role="group"
        aria-label={t('Yayım yılı üst sınırı', 'Publication cutoff')}
      >
        {[1800, 1890].map((cut) => (
          <button key={cut} aria-pressed={cut === scope.cut} onClick={() => set({ ...scope, cut })}>
            {cut}
          </button>
        ))}
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={scope.exclude}
          onChange={(ev) => set({ ...scope, exclude: ev.target.checked })}
        />
        {t('Redhouse’u çıkar', 'Exclude Redhouse')}
      </label>
      <p className="result" aria-live="polite">
        {publicationIncluded(scope)
          ? t('1 kayıt · İstanbul, 1890', '1 entry · İstanbul, 1890')
          : scope.exclude
            ? t('0 kayıt · Redhouse çıkarıldı.', '0 entries · Redhouse excluded.')
            : t(
                '0 kayıt · Sözlük bu tarihten sonra basıldı.',
                '0 entries · Published after this cutoff.',
              )}
      </p>
    </div>
  )
}
