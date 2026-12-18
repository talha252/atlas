import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyJournal, parseBackup, stageBackup } from '../src/journal.ts'
import { importEarlier, parseLearning, mergeLearning } from '../src/learningEvents.ts'
import { lines, progressKey, begin, answer, advance, retry } from '../src/linePractice.ts'
import { courseKey, startCourse, courseReducer } from '../src/courseSession.ts'
import { begin as independent, key, update, flagExposure } from '../src/independentSession.ts'

const at = Date.UTC(2026, 11, 18)
const visit = { uid: 'v', kind: 'read', id: 'orkhon/sky', at, layer: 1, mask: 11, sign: 3 }
const result = {
  uid: 'a', kind: 'practice', id: 'orkhon/sky', at: at + 1, layer: 0,
  input: 'teŋri', hints: 0, retry: false, prior: null, step: '',
}
const v2 = (...learning) => ({ ...emptyJournal(), version: 2, learning })
const migrate = (values) => importEarlier((k) => values[k] ? JSON.stringify(values[k]) : null)

test('JSON merges in either version order keep notebook attempts and learning history separate', () => {
  const old = emptyJournal()
  old.bookmarks.push('tengri')
  old.attempts.push({ uid: 'q', id: 'ms/orkhon/sky', at, checkIndex: 0, correct: true, assisted: false })
  const incoming = v2(visit, result)
  const { added, after } = stageBackup(old, incoming)
  assert.deepEqual(added, { marks: 0, notes: 0, attempts: 0, learning: 2 })
  assert.deepEqual(stageBackup(incoming, old).after, after)
  assert.deepEqual(after.attempts, old.attempts)
  assert.deepEqual(parseBackup(JSON.parse(JSON.stringify(after))), after)
  assert.deepEqual(stageBackup(after, incoming).added, { marks: 0, notes: 0, attempts: 0, learning: 0 })
  assert.deepEqual(stageBackup(after, old).after, after)
  assert.equal(old.version, 1)
})

test('a conflicting learning UID in the file or against local history rejects the whole import', () => {
  const before = v2(visit, result)
  const conflict = { ...result, input: 'different' }
  assert.throws(() => parseBackup(v2(result, conflict)))
  assert.throws(() => stageBackup(before, v2({ ...visit, uid: 'new' }, conflict)))
  assert.deepEqual(before, v2(visit, result))
  assert.deepEqual(parseBackup(v2(result, result)).learning, [result])
})

test('invalid IDs, source positions, answer shapes and malformed versions cannot enter the journal', () => {
  for (const malformed of [
    { ...emptyJournal(), learning: [] }, { ...emptyJournal(), version: 2 }, { ...v2(), learning: null },
    ...[null, [], ...[
      { uid: '' }, { id: 'unknown/sky' }, { id: 'orkhon/sky/extra' }, { sign: 4 },
      { layer: 2 }, { at: null }, { at: -1 }, { mask: 16 }, { mask: 0.5 }, { kind: 'grade' },
    ].map((patch) => ({ ...visit, ...patch })), ...[
      { id: 'orkhon-e5/became-first' }, { id: 'orkhon/absent' }, { hints: 3 }, { retry: 0 },
      { prior: true }, { input: 'x'.repeat(49) }, { kind: 'course', step: 'time' },
      { kind: 'passage' }, { kind: 'recall', at: null },
    ].map((patch) => ({ ...result, ...patch }))].map((event) => v2(event)),
  ]) assert.throws(() => parseBackup(malformed), JSON.stringify(malformed))
  assert.deepEqual(parseLearning({ ...visit, href: 'https://example.com', mastered: true }), visit)
})

test('old drills and guided lessons retain undated submissions and retries, never drafts', () => {
  const line = lines.find((l) => l.id === 'orkhon-e5')
  let s = begin(line)
  for (const w of line.words) s = advance(answer({ ...s, draft: w.r.latin, hints: Number(w.id === 'sons') }))
  s = answer({ ...retry(s, line), draft: 'oğlıtı' })
  const c = [{ type: 'help' }, { type: 'answer', value: '0' }, { type: 'next' }, { type: 'edit', value: '2' }]
    .reduce(courseReducer, startCourse())
  const records = migrate({ [progressKey(line)]: s, [courseKey]: c })
  assert.equal(records.length, line.words.length + 2)
  assert.ok(records.every((event) => event.at === null && event.prior === null))
  assert.deepEqual(records.filter((e) => e.id === 'orkhon-e5/sons').map((e) => [e.input, e.hints, e.retry]),
    [['oğlıtı', 1, false], ['oğlıtı', 0, true]])
  assert.deepEqual(records.filter((e) => e.kind === 'course').map((e) => [e.step, e.input, e.hints]), [['start', '0', 1]])
  const before = v2(...mergeLearning([], records))
  assert.deepEqual(stageBackup(before, JSON.parse(JSON.stringify(before))).after, before)
})

test('sealed drafts contribute no readings and later exposure never rewrites the first submission', () => {
  const seal = (s, value) => [
    { type: 'start', index: 0 }, { type: 'input', index: 0, value }, { type: 'seal' }, { type: 'sense', choice: 0 },
  ].reduce(update, s)
  const first = seal(independent(), 'tort')
  assert.deepEqual(migrate({ [key]: first }), [])
  const saved = update(first, { type: 'finish', choice: 1, now: at })
  const again = seal(flagExposure(update(saved, { type: 'retry' }), true), 'tört')
  const complete = update(again, { type: 'finish', choice: 1, now: at + 100 })
  const records = migrate({ [key]: complete }).filter((e) => e.id === 'orkhon-e2/four')
  assert.deepEqual(records.map((e) => [e.input, e.at, e.retry, e.prior]),
    [['tort', at, false, false], ['tört', at + 100, true, true]])
  delete saved.rounds[0].first.seenInAtlas
  assert.equal(migrate({ [key]: saved })[0].prior, null)
})
