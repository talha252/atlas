import { createContext, useContext, useEffect, useRef } from 'react'
import type { Journal } from './journal'
import { makeUid, readingMask } from './learningEvents'
import type { Aids } from './readingAids'

export const LearningContext = createContext<Journal | null>(null)
export function useLearning() {
  return useContext(LearningContext)
}

// A selection is one encounter. Panning, opening the sign panel, changing
// languages or toggling aids in place must not inflate the number of visits.
export function useVisit(id: string | undefined, layer: number, sign: number, aids: Aids) {
  const journal = useLearning()
  const last = useRef<string>('')
  const latin = useRef(false)
  useEffect(() => {
    if (!id) {
      last.current = ''
      return
    }
    if (!journal) return
    const same = last.current === id
    const revealed = !latin.current && aids.latin
    latin.current = aids.latin
    if (same && !revealed) return
    last.current = id
    journal.learn({ kind: same ? 'display' : 'read', id, uid: makeUid(), at: Date.now(), mask: readingMask(aids), layer, sign })
  }, [journal, id, layer, sign, aids])
}
