import { useState } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'
import { tr, type Lang } from './data'
import { aidOrder, readAids, toggleAid, type Aid, type Aids } from './readingAids'
import './readingAids.css'

export function useReadingAids() {
  const [aids, set] = useState(readAids)
  const toggle = (key: Aid) => set(toggleAid(aids, key))
  return [aids, toggle] as const
}

type Props = {
  unavailable?: Aid[]
  aids: Aids
  toggle: (key: Aid) => void
  lang: Lang
}

// Closed by default. The count keeps a hidden translation from looking like a missing one.
export function AidsMenu(props: Props) {
  const { aids, lang, unavailable = [] } = props
  const keys = aidOrder.filter((key) => !unavailable.includes(key))
  return (
    <details className="fold aids-menu">
      <summary>
        <SlidersHorizontal size={17} />
        {tr(lang)('Okuma destekleri', 'Reading aids')}
        <small>{keys.filter((key) => aids[key]).length} / {keys.length}</small>
      </summary>
      <ReadingAids {...props} />
    </details>
  )
}

export default function ReadingAids({ aids, toggle, lang, unavailable = [] }: Props) {
  const t = tr(lang)
  const labels = {
    script: t('Özgün yazı', 'Original script'),
    latin: t('Çevriyazı', 'Transliteration'),
    translation: t('Çeviri', 'Translation'),
    grammar: t('Dil bilgisi', 'Grammar'),
  }
  return (
    <div className="reading-aids" role="group" aria-label={t('Okuma destekleri', 'Reading aids')}>
      {aidOrder.filter((key) => !unavailable.includes(key)).map((key) => (
        <button key={key} data-aid={key} aria-pressed={aids[key]} onClick={() => toggle(key)}>
          <span>{aids[key] && <Check size={13} strokeWidth={3} />}</span>
          {labels[key]}
        </button>
      ))}
    </div>
  )
}
