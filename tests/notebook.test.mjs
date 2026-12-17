import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyJournal, mergeBackup, parseBackup } from '../src/journal.ts'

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
