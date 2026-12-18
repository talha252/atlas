import test from 'node:test'
import assert from 'node:assert/strict'
import { importEarlier, lineEvent, mergeLearning } from '../src/learningEvents.ts'
import { lines, progressKey, begin, answer, advance, retry } from '../src/linePractice.ts'
import { courseKey, startCourse, courseReducer } from '../src/courseSession.ts'
import { begin as independent, key, update } from '../src/independentSession.ts'
import { emptyJournal, stageBackup } from '../src/journal.ts'

const line = lines[0]
const drill = progressKey(line)
const migrate = (saved) => importEarlier((k) => JSON.stringify(saved[k]) ?? null)
const snapshot = (saved) => ({ ...emptyJournal(), version: 2, learning: migrate(saved) })
const first = (input) => answer({ ...begin(line), draft: input })
const submit = (now) => [
  { type: 'start', index: 0 }, { type: 'input', index: 0, value: 'tört' },
  { type: 'seal' }, { type: 'sense', choice: 0 }, { type: 'finish', choice: 1, now },
].reduce(update, independent())

test('rebuilding the journal from the same legacy snapshot keeps backup merges idempotent', () => {
  const saved = {
    [drill]: first('üze'),
    [courseKey]: courseReducer(startCourse(), { type: 'answer', value: '0' }),
    [key]: submit(1000),
  }
  const backup = JSON.parse(JSON.stringify(snapshot(saved)))
  assert.equal(backup.learning.length, 7)
  const rebuilt = snapshot(saved)
  assert.deepEqual(rebuilt.learning, backup.learning)
  assert.equal(stageBackup(rebuilt, backup).added.learning, 0)
  // Finishing another word must leave the first word's identity intact.
  saved[drill] = answer({ ...advance(saved[drill]), draft: 'kök' })
  assert.equal(stageBackup(backup, snapshot(saved)).added.learning, 1)
})

test('migration distinguishes exact input, first and retry rounds, and passage dates', () => {
  const a = migrate({ [drill]: first('ı') })
  const b = migrate({ [drill]: first('i') })
  assert.equal(mergeLearning(a, b).length, 2)
  let session = begin(line)
  for (const word of line.words) session = advance(answer({ ...session, draft: 'x' }))
  const repeated = answer({ ...retry(session, line), draft: 'x' })
  const attempts = migrate({ [drill]: repeated }).filter((e) => e.id.endsWith('/' + line.words[0].id))
  assert.deepEqual(attempts.map((e) => e.retry), [false, true])
  assert.notEqual(attempts[0].uid, attempts[1].uid)
  assert.equal(mergeLearning(migrate({ [key]: submit(1000) }), migrate({ [key]: submit(1001) })).length, 10)
})

test('new submissions keep distinct identities even when their payload and time match', () => {
  const attempt = first('üze').attempts[0]
  const submitNow = () => lineEvent(line, attempt, false, 1000)
  assert.equal(mergeLearning([submitNow()], [submitNow()]).length, 2)
})
