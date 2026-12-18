import { lines, progressKey, restoreProgress, type Attempt as LineAnswer, type Line } from './linePractice.ts'
import { byId, continuationKey, courseKey, restoreCourse, type Response } from './courseSession.ts'
import { continuation, steps } from './courseData.ts'
import { key, restore, type Attempt, type Session } from './independentSession.ts'
import { findObject, turkicSigns, type Region } from './facsimiles.ts'
import { occurrences } from './lexicon.ts'
import { aidOrder, type Aids } from './readingAids.ts'

export const itemById = new Map(occurrences.map((hit) => [hit.id, hit]))
export const readingMask = (aids: Aids) =>
  aidOrder.reduce((bits, aid, index) => bits | (aids[aid] ? 1 << index : 0), 0)

type Base = { uid: string; at: number | null; id: string; layer: number }
export type Visit = Base & { kind: 'read' | 'lookup' | 'display'; at: number; mask: number; sign: number }
export type Answer = Base & {
  kind: 'practice' | 'recall' | 'course' | 'passage'
  input: string
  hints: number
  retry: boolean
  prior: boolean | null
  step: string
  reviewed?: true
}
export type LearningEvent = Visit | Answer
export function isAnswer(event: LearningEvent): event is Answer {
  return 'input' in event
}

export function makeUid() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
}
export const lineEvent = (line: Line, a: LineAnswer, retry: boolean, at: number | null = Date.now()): Answer => ({
  uid: makeUid(), kind: 'practice', id: line.id + '/' + a.id, at, layer: a.plate,
  hints: a.hints, retry, input: a.input, prior: null, step: '',
})
export const guidedEvent = (a: Response, retry: boolean, at: number | null = Date.now()): Answer => ({
  uid: makeUid(), kind: 'course', id: byId(a.id).target, at, layer: 0,
  hints: Number(a.hint), retry, input: a.input, prior: null, step: a.id,
})
export function passageEvents(session: Session, i: number, attempt: Attempt, retry: boolean): Answer[] {
  const words = occurrences.filter((hit) => hit.row === (i ? '6' : '2'))
  const prior = session.rounds[i].first?.familiar || attempt.seenInAtlas
    ? true : (attempt.seenInAtlas ?? null)
  return attempt.readings.flatMap((input, j) => {
    const hit = words[j]
    return !hit ? [] : [{
      uid: makeUid(), kind: 'passage' as const, id: hit.id, at: attempt.at,
      input, retry, hints: Number(attempt.hint), prior, layer: 0, step: '',
    }]
  })
}

// Rebuilding from the same legacy submissions must reproduce their backup IDs.
// Hash only the individual answer in a fixed order (FNV-1a 64). mergeLearning
// still checks the entire payload before treating two IDs as duplicates.
function legacyUid(e: Answer) {
  const fields = [e.kind, e.id, e.step, e.at, e.layer, e.input, e.hints, e.retry, e.prior]
  let hash = 0xcbf29ce484222325n
  for (const byte of new TextEncoder().encode(JSON.stringify(fields))) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n)
  }
  return 'legacy-' + hash.toString(16)
}

// Snapshot the surviving rounds before the first v2 write. Missing dates stay
// unknown. Never turn drafts or answer keys into demonstrations of recall.
export function importEarlier(read: (key: string) => string | null): Answer[] {
  const events: Answer[] = []
  for (const line of lines) {
    const s = restoreProgress(read(progressKey(line)), line)
    for (const a of s.first) events.push(lineEvent(line, a, false, null))
    for (const a of s.attempts) events.push(lineEvent(line, a, !!s.first.length, null))
  }
  for (const [name, pack] of [[courseKey, steps], [continuationKey, continuation]] as const) {
    const s = restoreCourse(read(name), pack)
    for (const a of s.first) events.push(guidedEvent(a, false, null))
    for (const a of s.answers) events.push(guidedEvent(a, !!s.first.length, null))
  }
  const s = restore(read(key))
  s.rounds.forEach((round, i) => {
    if (round.first) events.push(...passageEvents(s, i, round.first, false))
    if (round.latest) events.push(...passageEvents(s, i, round.latest, true))
  })
  return events.map((event) => parseLearning({ ...event, uid: legacyUid(event) }) as Answer)
}

function requireField(ok: unknown): asserts ok {
  if (!ok) throw new Error('Invalid learning record')
}
function integer(x: unknown, min: number, max: number): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max
}
export function sourceOf(id: string) {
  const [name, word, extra] = id.split('/')
  if (!name || !word || extra !== undefined) return
  const o = findObject(name)
  const r = o?.regions.find((r: Region) => r.id === word)
  return o && r ? { o, r } : undefined
}

// Reconstruct only known fields. The answer is rescored from the edition;
// no imported percentage, stage, URL or self-declared success is trusted.
export function parseLearning(raw: unknown): LearningEvent {
  requireField(raw && typeof raw === 'object' && !Array.isArray(raw))
  const { uid, kind, id, at, layer, mask, sign, input, hints, retry, prior, step } = raw as Record<string, unknown>
  requireField(typeof uid === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(uid))
  requireField(typeof id === 'string' && id.length <= 100)
  requireField(at === null || integer(at, 1, 8640000000000000))
  const source = sourceOf(id)
  requireField(integer(layer, 0, Math.max(0, (source?.o.pages.length ?? 0) - 1)))
  if (kind === 'read' || kind === 'lookup' || kind === 'display') {
    requireField(source && at && integer(mask, 0, 15) && integer(sign, -1, turkicSigns(source.r).length - 1))
    requireField(kind !== 'lookup' || itemById.has(id))
    requireField(kind !== 'display' || (mask & 2) === 2)
    return { uid, kind, id, at, layer, mask, sign }
  }
  requireField(kind === 'practice' || kind === 'recall' || kind === 'course' || kind === 'passage')
  requireField(typeof input === 'string' && input.length <= 48 && integer(hints, 0, kind === 'practice' ? 2 : 1))
  requireField(typeof retry === 'boolean' && (prior === null || typeof prior === 'boolean') && typeof step === 'string')
  if (kind === 'course') {
    const task = byId(step)
    requireField(task && task.target === id && layer === 0 && prior === null && input.trim())
    if (task.kind === 'choice' || task.kind === 'sign') {
      const length = task.kind === 'choice' ? task.options.length : Array.from(source!.r.glyph).length
      requireField(/^\d$/.test(input) && +input < length)
    } else if (task.kind === 'assemble') {
      requireField([...input].sort().join('') === task.blocks.map((_, i) => i).join(''))
    }
  } else {
    const hit = itemById.get(id)
    requireField(hit && !step)
    if (kind === 'practice') {
      requireField(prior === null && lines.some((l) => l.id === hit.line.id && l.words.some((w) => w.id === hit.word.id)))
    } else if (kind === 'passage') {
      requireField(at && !layer && input.length <= 40 && ((hit.row === '2' && hit.number <= 5) || (hit.row === '6' && hit.number <= 4)))
    } else requireField(at && prior === null)
  }
  const reviewed = (raw as Record<string, unknown>).reviewed
  requireField(reviewed === undefined || (reviewed === true && kind === 'recall'))
  return { uid, kind, id, at, layer, input, hints, retry, prior, step, ...(reviewed ? { reviewed: true as const } : {}) }
}

export function mergeLearning(before: LearningEvent[], added: LearningEvent[]) {
  const records = new Map<string, LearningEvent>()
  for (const item of [...before, ...added]) {
    const old = records.get(item.uid)
    if (old) requireField(JSON.stringify(old) === JSON.stringify(item))
    else records.set(item.uid, item)
  }
  return Array.from(records.values()).sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
}
