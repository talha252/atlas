import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { emptyJournal, mergeBackup, parseBackup, stageBackup } from '../src/journal.ts'
import { frozen, mapPrompts, prompts } from '../src/legacy.ts'
import collection from '../content/collection.json' with { type: 'json' }
import { entries } from '../src/facsimiles.ts'

test('every current prompt has precisely one original v1 answer key', () => {
  const baseline = readFileSync(new URL('../content/legacy-v1.json', import.meta.url))
  assert.equal(
    createHash('sha256').update(baseline).digest('hex'),
    '9c4b5341b021b80d7a13c309e669b560a9208aa2464cd656fe52667519d012b7',
  )
  for (const [id, slots] of prompts.slots) {
    for (const [index, slot] of slots.entries()) {
      assert.ok(slot >= 0, id)
      assert.equal(prompts.toCurrent(id, slot), index)
    }
  }
})

test('v1 uses the same prompt after reorder, isolates corrected answers and keeps withdrawn notes', () => {
  const cases = structuredClone(collection.cases)
  const lesson = cases.find((e) => e.id === 'aga')
  lesson.checks.reverse()
  const index = lesson.checks.length - 1
  const reordered = mapPrompts(
    cases,
    entries.filter((e) => e.id !== 'ms/orkhon/sky'),
  )
  assert.equal(reordered.toCurrent('aga', 0), index)
  assert.equal(reordered.toStored('aga', index), 0)
  assert.equal(lesson.checks[index].question.en, frozen.aga[0][1])
  lesson.checks[index].correct = lesson.checks[index].correct === 0 ? 1 : 0
  const corrected = mapPrompts(cases)
  assert.equal(corrected.toCurrent('aga', 0), -1)
  assert.equal(corrected.toStored('aga', index), -1)
  assert.equal(reordered.present('ms/orkhon/sky'), false)
  assert.equal(reordered.toCurrent('ms/orkhon/sky', 0), -1)
  const old = sample()
  old.notes.push({ id: 'ms/orkhon/sky', text: '𐰃' })
  assert.deepEqual(parseBackup(old), old)
})

test('staging reports the exact delta without mutating prior data', () => {
  const before = emptyJournal()
  const stage = stageBackup(before, sample())
  assert.deepEqual(stage.added, { marks: 2, notes: 2, attempts: 1 })
  assert.deepEqual(stage.after, sample())
  assert.deepEqual(before, emptyJournal())
  assert.deepEqual(stageBackup(stage.after, sample()).added, { marks: 0, notes: 0, attempts: 0 })
})

function sample() {
  const data = emptyJournal()
  data.bookmarks.push('tengri', 'kitabi')
  data.notes.push({ id: 'tengri', text: '𐱅𐰭𐰼𐰃 · 𐰃' }, { id: 'kitabi', text: 'كِتَابِ' })
  data.attempts.push({
    uid: 'sample-01',
    id: 'aga',
    checkIndex: 1,
    correct: true,
    assisted: false,
    at: 1790000000000,
  })
  return data
}
test('a clean restore preserves historical scripts and a repeat adds nothing', () => {
  const a = sample(),
    parsed = parseBackup(JSON.parse(JSON.stringify(a)))
  const once = mergeBackup(emptyJournal(), parsed)
  assert.deepEqual(once, a)
  assert.deepEqual(mergeBackup(once, parsed), a)
})
test('a conflicting note preserves both versions with the local one first', () => {
  const a = sample(),
    b = sample()
  b.notes[0].text = 'Revised'
  const merged = mergeBackup(a, b)
  assert.equal(merged.notes.length, 3)
  assert.equal(merged.notes[0].text, a.notes[0].text)
  assert.equal(merged.notes[2].text, 'Revised')
})
test('invalid versions, indices, unknown IDs and conflicting attempts leave local data intact', () => {
  const local = sample()
  for (const change of [
    (a) => a.version++,
    (a) => (a.attempts[0].checkIndex = 99),
    (a) => a.bookmarks.push('unknown'),
    (a) => (a.attempts[0].correct = false),
  ]) {
    const b = sample()
    change(b)
    assert.throws(() => mergeBackup(local, parseBackup(b)))
    assert.deepEqual(local, sample())
  }
})

test('legacy mixed-script recovery keeps text-only and image records across two imports', () => {
  const original = emptyJournal()
  original.notes = [{ id: 'ms/birmingham/book', text: 'كِتَابِ' }]
  original.bookmarks = ['ms/orkhon/sky']
  original.attempts = ['aga', 'ms/birmingham/book', 'ms/orkhon/sky'].map((id, i) => ({
    id,
    uid: 'fixture-' + i,
    checkIndex: 0,
    correct: i !== 1,
    assisted: i === 1,
    at: 1790000000000 + i,
  }))
  const imported = parseBackup(JSON.parse(JSON.stringify(original)))
  const first = mergeBackup(emptyJournal(), imported)
  assert.deepEqual(first, original)
  assert.deepEqual(mergeBackup(first, imported), original)
  const invalid = structuredClone(imported)
  invalid.attempts[0].uid = 'fixture-1'
  assert.throws(() => parseBackup(invalid))
  assert.deepEqual(first, original)
})
