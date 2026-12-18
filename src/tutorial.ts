// Tutorial flags are intentionally separate from the journal and reading preferences.
export type TourResult = 'done' | 'skipped'
export type GuideMode = 'tour' | 'index'
const key = 'ya.guide.v1'

export function initialGuide(page: string, seen: boolean): GuideMode | undefined {
  if (page === 'tutorial') return 'tour'
  if (page === 'guide') return 'index'
  return page === 'start' && !seen ? 'tour' : undefined
}

export function hasSeenTour(): boolean {
  for (const storage of ['localStorage', 'sessionStorage'] as const) {
    try {
      const value = window[storage].getItem(key)
      if (value === 'done' || value === 'skipped') return true
    } catch { /* Privacy settings can disable either storage API. */ }
  }
  return false
}

export function recordTour(result: TourResult) {
  for (const storage of ['localStorage', 'sessionStorage'] as const) {
    try {
      window[storage].setItem(key, result)
      return
    } catch { /* The dialog can always close even when storage is blocked. */ }
  }
}

export function nearbyTopic(page: string, id: string) {
  switch (page) {
    case 'research': case 'leaf': return 'research'
    case 'line': return 'analysis'
    case 'focus': case 'item': case 'home': return 'reader'
    case 'discover': return id === 'signs' ? 'practice' : 'explore'
    case 'atlas': case 'words': return 'explore'
    case 'notes': return 'notes'
    case 'check': return 'device'
    case 'recall': case 'progress': return 'progress'
    case 'course': case 'practice': case 'independent': case 'test': return 'practice'
    case 'read': return id ? 'explore' : 'practice'
    case 'collection': return 'library'
    default: return ''
  }
}
