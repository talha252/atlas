import { samples } from './independentData.ts'

export const key = 'ya.independent.v1'
export const week = 7 * 24 * 60 * 60 * 1000
type Draft = {
  occurrence: string
  revision: number
  familiar: boolean
  start: number | null
  readings: string[]
  hint: boolean
  sealed: boolean
}
export type Attempt = Draft & { choice: number; at: number }
export type Round = { first?: Attempt; latest?: Attempt; draft?: Draft }
export type Session = { active: number; rounds: Round[] }

function blank(i: number): Draft {
  const p = samples[i]
  return {
    occurrence: p.id,
    revision: p.revision,
    familiar: false,
    start: null,
    readings: p.words.map(() => ''),
    hint: false,
    sealed: false,
  }
}
export function begin(): Session {
  return { active: 0, rounds: [{ draft: blank(0) }, {}] }
}
export const dueAt = (s: Session) => (s.rounds[0].first ? s.rounds[0].first.at + week : null)
export function available(s: Session, now: number) {
  const due = dueAt(s)
  return !!(s.rounds[1].draft || s.rounds[1].first) || (due !== null && now >= due)
}
export type Event =
  | { type: 'open'; index: number; now: number }
  | { type: 'start'; index: number }
  | { type: 'input'; index: number; value: string }
  | { type: 'familiar' | 'hint' | 'seal' | 'retry' | 'cancel' }
  | { type: 'finish'; choice: number; now: number }

const isIndex = (value: number, length: number) =>
  Number.isInteger(value) && value >= 0 && value < length
const isText = (v: string) => typeof v === 'string' && v.length <= 40
const isTime = (v: number) => Number.isSafeInteger(v) && v > 0 && v < 8640000000000000 - week
export function update(s: Session, event: Event): Session {
  const i = s.active,
    round = s.rounds[i],
    draft = round.draft,
    sample = samples[i]
  function put(active: number, next: Round) {
    return { active, rounds: s.rounds.map((x, j) => (j === active ? next : x)) }
  }
  if (event.type === 'open') {
    const j = event.index
    if (!isIndex(j, samples.length) || j === i || (j === 1 && !available(s, event.now))) return s
    const target = s.rounds[j]
    return put(j, target.draft || target.first ? target : { draft: blank(j) })
  }
  if (!draft) {
    return event.type === 'retry' && round.first ? put(i, { ...round, draft: blank(i) }) : s
  }
  const save = (patch: Partial<Draft>) => put(i, { ...round, draft: { ...draft, ...patch } })
  if (event.type === 'cancel' && round.first) {
    const { draft: discarded, ...history } = round
    return put(i, history)
  }
  if (draft.start === null) {
    if (event.type === 'familiar' && !round.first) return save({ familiar: !draft.familiar })
    if (event.type === 'start' && isIndex(event.index, sample.words.length))
      return save({ start: event.index })
    return s
  }
  if (!draft.sealed) {
    if (event.type === 'hint') return save({ hint: true })
    if (event.type === 'input' && isIndex(event.index, sample.words.length) && isText(event.value)) {
      return save({ readings: draft.readings.map((v, j) => (j === event.index ? event.value : v)) })
    }
    if (event.type === 'seal')
      return save({ sealed: true, readings: draft.readings.map((v) => v.trim()) })
    return s
  }
  if (
    event.type !== 'finish' ||
    !isTime(event.now) ||
    !isIndex(event.choice, sample.choices.length + 1)
  )
    return s
  if (event.now < (round.latest?.at ?? round.first?.at ?? (i === 1 ? dueAt(s) : 0) ?? 0)) return s
  const result: Attempt = { ...draft, choice: event.choice, at: event.now }
  return put(i, round.first ? { first: round.first, latest: result } : { first: result })
}

export function restore(raw: string | null): Session {
  if (!raw || raw.length > 16000) return begin()
  try {
    const s: Session = JSON.parse(raw)
    if (!isIndex(s.active, 2) || !Array.isArray(s.rounds) || s.rounds.length !== 2) return begin()
    for (const [i, r] of s.rounds.entries()) {
      const p = samples[i]
      const valid = (d: Draft) =>
        d.occurrence === p.id &&
        d.revision === p.revision &&
        typeof d.familiar === 'boolean' &&
        typeof d.sealed === 'boolean' &&
        typeof d.hint === 'boolean' &&
        Array.isArray(d.readings) &&
        d.readings.length === p.words.length &&
        d.readings.every(isText) &&
        (d.start === null
          ? !d.sealed && !d.hint && d.readings.every((v) => v === '')
          : isIndex(d.start, p.words.length))
      const complete = (a: Attempt) =>
        valid(a) && a.sealed && isTime(a.at) && isIndex(a.choice, p.choices.length + 1)
      if (
        !r ||
        typeof r !== 'object' ||
        Array.isArray(r) ||
        (r.draft !== undefined && !valid(r.draft)) ||
        (r.first !== undefined && !complete(r.first)) ||
        (r.latest !== undefined && (!r.first || !complete(r.latest) || r.latest.at < r.first.at)) ||
        (!r.first && !r.draft && (i === 0 || i === s.active))
      )
        return begin()
    }
    const second = s.rounds[1],
      due = dueAt(s)
    if ((second.first || second.draft) && (!due || (second.first && second.first.at < due)))
      return begin()
    return s
  } catch {
    return begin()
  }
}
