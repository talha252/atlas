export type GuideMode = 'tour' | 'index'

// Help opens only on request, never over the home page.
export function initialGuide(page: string): GuideMode | undefined {
  if (page === 'tutorial') return 'tour'
  if (page === 'guide') return 'index'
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
