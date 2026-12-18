import { ChartNoAxesCombined, ChevronRight } from 'lucide-react'
import { tr, type Lang } from './data'

export function ProgressLink({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <a href="#/progress" className="progress-link">
      <ChartNoAxesCombined size={20} />
      <b>{t('İlerlemem', 'My progress')}</b>
      <span>{t('Tekrarlar ve okuma geçmişi', 'Review and reading history')}</span>
      <ChevronRight size={18} />
    </a>
  )
}
