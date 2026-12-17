import { steps, continuation, type Step } from './courseData.ts'
import { findObject } from './facsimiles.ts'
import { compareReading, lines, wordById } from './linePractice.ts'

export const courseKey = 'ya.course.stone-paper.v1'
export const continuationKey = 'ya.course.continuation.v1'
const all = [...steps, ...continuation]
export const byId = (id: string) => all.find((s) => s.id === id)!
export function witness(path: string) {
  const [object, region] = path.split('/')
  const o = findObject(object)!
  return { o, r: o.regions.find((r) => r.id === region)! }
}
export type Response = { id: string; input: string; hint: boolean }
export type Session = {
  queue: string[]
  cursor: number
  hint: boolean
  draft: string
  answers: Response[]
  first: Response[]
}
const packFor = (s: Session) => (continuation.includes(byId(s.queue[0])) ? continuation : steps)
export function startCourse(pack: Step[] = steps): Session {
  return { queue: pack.map((s) => s.id), cursor: 0, hint: false, draft: '', answers: [], first: [] }
}
export function match(step: Step, input: string) {
  if (step.kind === 'type') {
    const { o, r } = witness(step.target)
    const word = wordById(lines.find((l) => l.o.id === o.id)!, r.id)
    const result = compareReading(input, word)
    return result === 'exact' || result === 'keyboard'
  }
  if (step.kind === 'assemble') return input === step.order.join('')
  return String(step.correct) === input
}
export const revisit = (item: Response) => item.hint || !match(byId(item.id), item.input)
export function skillReport(state: Session) {
  const rows = state.first.length ? state.first : state.answers
  const pack = packFor(state)
  return [...new Set(pack.map((x) => x.skill))].map((skill) => {
    const members = pack.filter((s) => s.skill === skill)
    const attempts = rows.filter((a) => byId(a.id).skill === skill)
    return {
      skill,
      total: members.length,
      seen: attempts.length,
      help: attempts.filter((a) => a.hint).length,
      review: attempts.filter(revisit).length,
    }
  })
}
function possible(step: Step, value: string, final: boolean) {
  if (typeof value !== 'string' || value.length > 48) return false
  if (!value) return !final
  if (step.kind === 'type') return !final || !!value.trim()
  if (step.kind === 'assemble') {
    const pieces = Array.from(value)
    return (
      (!final || pieces.length === step.blocks.length) &&
      new Set(pieces).size === pieces.length &&
      pieces.every((c) => /^\d$/.test(c) && Number(c) < step.blocks.length)
    )
  }
  const n =
    step.kind === 'choice' ? step.options.length : Array.from(witness(step.target).r.glyph).length
  return /^\d$/.test(value) && Number(value) < n
}

export type Action =
  | { type: 'answer' | 'edit'; value: string }
  | { type: 'help' | 'next' | 'retry' | 'new' }
export function courseReducer(s: Session, action: Action): Session {
  const step = byId(s.queue[s.cursor])
  if (!step) {
    if (action.type === 'new') return startCourse(packFor(s))
    if (action.type !== 'retry') return s
    const queue = s.answers.filter(revisit).map((a) => a.id)
    return queue.length
      ? { ...startCourse(packFor(s)), queue, first: s.first.length ? s.first : s.answers }
      : s
  }
  if (s.answers[s.cursor]) {
    return action.type === 'next' ? { ...s, cursor: s.cursor + 1, draft: '', hint: false } : s
  }
  if (action.type === 'help') return { ...s, hint: true }
  if (action.type === 'edit' && possible(step, action.value, false))
    return { ...s, draft: action.value }
  if (action.type !== 'answer' || !possible(step, action.value, true)) return s
  const item = { id: step.id, hint: s.hint, input: action.value.trim() }
  return { ...s, draft: '', answers: [...s.answers, item] }
}

export function restoreCourse(raw: string | null, pack: Step[] = steps): Session {
  const initial = startCourse(pack)
  if (!raw || raw.length > 12000) return initial
  try {
    const s = JSON.parse(raw)
    const valid = (a: Response, id: string) =>
      a.id === id && typeof a.hint === 'boolean' && possible(byId(id), a.input, true)
    if (
      !Array.isArray(s.queue) ||
      !s.queue.length ||
      !Array.isArray(s.first) ||
      !Array.isArray(s.answers) ||
      typeof s.hint !== 'boolean' ||
      !Number.isInteger(s.cursor) ||
      s.cursor < 0 ||
      s.cursor > s.queue.length ||
      s.answers.length > s.queue.length ||
      s.answers.length < s.cursor ||
      s.answers.length > s.cursor + 1
    )
      return initial
    if (s.first.length) {
      if (
        s.first.length !== pack.length ||
        !s.first.every((a: Response, i: number) => valid(a, pack[i].id))
      )
        return initial
      const pending = s.first.filter(revisit).map((a: Response) => a.id)
      if (
        !s.queue.every(
          (id: string, i: number) =>
            pending.includes(id) &&
            (i === 0 || pending.indexOf(id) > pending.indexOf(s.queue[i - 1])),
        )
      )
        return initial
    } else if (
      s.queue.length !== pack.length ||
      !s.queue.every((id: string, i: number) => id === pack[i].id)
    )
      return initial
    if (!s.answers.every((a: Response, i: number) => valid(a, s.queue[i]))) return initial
    if (s.cursor === s.queue.length || s.answers[s.cursor]) {
      if (s.draft !== '' || s.hint !== (s.answers[s.cursor]?.hint ?? false)) return initial
    } else if (!possible(byId(s.queue[s.cursor]), s.draft, false)) return initial
    return s
  } catch {
    return initial
  }
}
