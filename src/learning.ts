import { byId, match } from './courseSession.ts'
import { compareReading } from './linePractice.ts'
import { normalize } from './search.ts'
import { stripUrl } from './inscription.ts'
import { readingUrl } from './facsimiles.ts'
import { occurrences, type Occurrence } from './lexicon.ts'
import { itemById, sourceOf, isAnswer, type LearningEvent, type Answer } from './learningEvents.ts'

export const day = 86_400_000
const gap = 30 * 60_000
export const stages = ['unseen', 'seen', 'learning', 'familiar', 'mastered'] as const
export type Stage = typeof stages[number]
export const formKey = (hit: Occurrence) => hit.entry.lemma + '/' + hit.word.r.latin
export const progressUrl = (item?: Occurrence) => '#/progress' + (item ? '/' + item.id : '')
export const recallUrl = (item: Occurrence) => '#/recall/' + item.row + '/' + item.number
export const fromPosition = (row: string, number: string) =>
  occurrences.find((hit) => hit.row === row && String(hit.number) === number)
export function eventSource(e: LearningEvent) {
  const hit = itemById.get(e.id)
  const sign = isAnswer(e) ? -1 : e.sign
  if (hit) return stripUrl(hit.line, hit.word.r, e.layer, sign)
  const pair = sourceOf(e.id)
  return pair ? readingUrl(pair.o, pair.r, e.layer, sign) : '#/course/continuation'
}
export function uncertain(hit: Occurrence, layer: number) {
  const { word, line } = hit
  return !!(word.caution || word.restored?.length || word.editorial || line.plates[layer].worn.includes(word.id))
}

export function verdict(a: Answer) {
  if (a.kind === 'course') return match(byId(a.step), a.input) ? 'exact' : 'different'
  return compareReading(a.input, itemById.get(a.id)!.word)
}
export function mistake(a: Answer) {
  if (verdict(a) !== 'different') return
  if (a.kind === 'course') {
    const step = byId(a.step)
    if (step.kind === 'sign') return 'sign'
    if (step.kind !== 'type') return 'guided'
  }
  const hit = itemById.get(a.id)!
  const suffix = hit.entry.parse.match(/[+\-]([\p{L}]+)$/u)?.[1]
  const target = normalize(hit.word.r.latin)
  if (suffix && target.endsWith(normalize(suffix))) {
    const stem = target.slice(0, -normalize(suffix).length)
    if (stem.length >= 2 && normalize(a.input).startsWith(stem)) return 'ending'
  }
  return 'reading'
}

function assess(item: Occurrence, log: LearningEvent[]) {
  const attempts = log.filter(isAnswer)
  const evidence = new Map<string, 'wrong' | 'correct' | 'help' | 'retry' | 'recent' | 'close' | 'uncertain' | 'undated' | 'other' | 'alternate'>()
  const dates: number[] = []
  let lastCheck = 0
  let lastShown = 0
  let latest: Answer | undefined
  let mistakes = 0
  let successes = 0
  let needsReview = false
  for (const e of log) {
    const at = e.at ?? 0
    if (!isAnswer(e)) {
      if (e.kind === 'lookup' || (e.mask & 2)) lastShown = at
      continue
    }
    const target = itemById.get(e.id)!
    const result = verdict(e)
    const recent = e.reviewed || (!!lastShown && at >= lastShown && at - lastShown < gap)
    if (at) lastShown = at
    const problem = mistake(e)
    const unclear = uncertain(target, e.layer)
    if (problem && !unclear) mistakes++
    if (e.kind === 'course' || e.kind === 'passage') {
      evidence.set(e.uid, 'other')
      if (problem && !unclear) {
        needsReview = true
        latest = e
      }
      continue
    }
    if (unclear) {
      evidence.set(e.uid, 'uncertain')
      continue
    }
    if (result === 'surface' || result === 'variant') {
      evidence.set(e.uid, 'alternate')
      continue
    }
    const missed = result === 'different' || result === 'reveal' || e.hints > 0
    if (!needsReview || missed) latest = e
    if (missed) needsReview = true
    const reason = !at ? 'undated' : e.hints || result === 'reveal' ? 'help'
      : e.retry ? 'retry' : recent ? 'recent'
      : lastCheck && at - lastCheck < day ? 'close'
      : result === 'different' ? 'wrong' : 'correct'
    evidence.set(e.uid, reason)
    if (missed && at) dates.length = 0
    if (reason === 'wrong' || reason === 'correct') {
      lastCheck = at
      if (reason === 'correct') {
        latest = e
        successes++
        dates.push(at)
        needsReview = false
      }
    }
  }
  const retained = dates.length >= 3 && dates.at(-1)! - dates[0] >= 7 * day
  const stage: Stage = retained ? 'mastered' : dates.length ? 'familiar'
    : attempts.length ? 'learning' : log.length ? 'seen' : 'unseen'
  const selected = latest ? itemById.get(latest.id)! : itemById.get(log.at(-1)?.id ?? '') ?? item
  return {
    item: selected, key: formKey(item), stage, evidence, log, attempts, mistakes, successes,
    last: log.at(-1)?.at ?? null, latest, needsReview, retained: dates.length,
    reads: log.filter((v) => v.kind === 'read').length,
    lookups: log.filter((v) => v.kind === 'lookup').length,
    independent: [...evidence.values()].filter((r) => r === 'correct' || r === 'wrong').length,
  }
}
export type FormProgress = ReturnType<typeof assess>

// Derive progress from the observations for the selected edition.
export function learningReport(history: LearningEvent[], visible: Occurrence[] = occurrences) {
  const available = new Set(visible.map((v) => v.id))
  const events = history.filter((e) => !itemById.has(e.id) || available.has(e.id))
    .sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
  const groups = new Map<string, { hit: Occurrence; log: LearningEvent[] }>()
  for (const hit of visible) {
    if (!groups.has(formKey(hit))) groups.set(formKey(hit), { hit, log: [] })
  }
  const sessions: { start: number; end: number; events: LearningEvent[] }[] = []
  const errors = { reading: 0, ending: 0, sign: 0, guided: 0 }
  const tally = () => ({ correct: 0, total: 0 })
  const performance = {
    first: { plain: tally(), hinted: tally() },
    retry: { plain: tally(), hinted: tally() },
  }
  for (const event of events) {
    const hit = itemById.get(event.id)
    if (hit) groups.get(formKey(hit))!.log.push(event)
    if (isAnswer(event) && (!hit || !uncertain(hit, event.layer))) {
      const type = mistake(event)
      if (type) errors[type]++
      // Present raw spelling matches separately from spaced recall. Do not
      // count revealed answers, variants, ungraded passages or guided tasks.
      if (event.kind === 'practice' || event.kind === 'recall') {
        const result = verdict(event)
        if (result === 'exact' || result === 'keyboard' || result === 'different') {
          const cell = performance[event.retry ? 'retry' : 'first'][event.hints ? 'hinted' : 'plain']
          cell.total++
          if (result !== 'different') cell.correct++
        }
      }
    }
    if (event.at) {
      let session = sessions.at(-1)
      if (!session || event.at - session.end >= gap) {
        session = { start: event.at, end: event.at, events: [] }
        sessions.push(session)
      }
      session.events.push(event)
      session.end = event.at
    }
  }
  const forms = [...groups.values()].map(({ hit, log }) => assess(hit, log))
  const byForm = new Map(forms.map((row) => [row.key, row]))
  const review = forms.filter((row) => row.needsReview)
    .sort((a, b) => b.mistakes - a.mistakes || (b.last ?? 0) - (a.last ?? 0))
  const visits = events.filter((e) => !isAnswer(e) && e.kind === 'read')
  return {
    events, forms, byForm, review, errors, performance, sessions: sessions.reverse(), visits,
    viewed: new Set(visits.map((e) => e.id)).size,
    unaided: visits.filter((e) => !isAnswer(e) && e.mask === 0).length,
    independent: forms.reduce((n, f) => n + f.independent, 0),
    successes: forms.reduce((n, f) => n + f.successes, 0),
  }
}
export type LearningReport = ReturnType<typeof learningReport>
