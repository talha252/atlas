import { useEffect, type RefObject } from 'react'
import { d8SeenKey } from './firstReading'
import { d2SeenKey, d6SeenKey } from './independentSession'
import { remember, preference } from './readingPlace'
import type { Line } from './linePractice'

// E2 keeps its five-word scope. Reading the new E6 line before the delayed
// exercise is allowed, including starting from a word in the middle.
export function inOpening(line: Line, index: number) {
  if (index < 0 || index >= line.words.length) return
  if (line.id === 'orkhon-e2' && index < 5) return d2SeenKey
  if (line.id === 'orkhon-e6') return d6SeenKey
  if (line.id === 'orkhon-e8' && index >= 1 && index <= 5) return d8SeenKey
}
export function recordOpening(line: Line, index: number) {
  const key = inOpening(line, index)
  if (key) remember(key, '1')
}

// The mobile reader mounts its whole transcript. Ignore hidden rows, line
// titles and off-screen matches. Observe each passage independently.
export function useOpeningVisibility(root: RefObject<HTMLElement | null>, content: unknown) {
  useEffect(() => {
    if (!root.current || !window.IntersectionObserver) return
    const pending = new Set([d2SeenKey, d6SeenKey, d8SeenKey].filter((key) => preference(key) !== '1'))
    if (!pending.size) return
    const targets = root.current.querySelectorAll('[data-opening]')
    if (!targets.length) return
    const observer = new IntersectionObserver((entries) => {
      if (document.hidden) return
      for (const entry of entries) {
        const key = entry.target.getAttribute('data-opening')
        if (entry.intersectionRatio >= .5 && key && pending.delete(key)) remember(key, '1')
      }
      if (!pending.size) observer.disconnect()
    }, { threshold: .5 })
    const observe = () => {
      observer.disconnect()
      if (!document.hidden) targets.forEach((node) => {
        if (pending.has(node.getAttribute('data-opening') ?? '')) observer.observe(node)
      })
    }
    observe()
    document.addEventListener('visibilitychange', observe)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', observe)
    }
  }, [root, content])
}
