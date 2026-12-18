import assert from 'node:assert/strict'
import test from 'node:test'
import { alignReading, attemptKey, exercise, firstAction, restoreFirst, d8SeenKey } from '../src/firstReading.ts'
import { key, d2SeenKey, d6SeenKey } from '../src/independentSession.ts'

test('five groups, independent storage and a short, ungraded comparison', () => {
  assert.deepEqual(exercise.map((h) => h.number), [2,3,4,5,6])
  assert.equal(new Set([attemptKey,d8SeenKey,d2SeenKey,d6SeenKey,key]).size, 5)
  assert.ok(alignReading('eliğ yıl işiğ küçüğ birmiş.').every((v) => v.match === 'exact'))
  assert.ok(alignReading('elig yil isig kucug birmis').every((v) => v.match !== 'different'))
  assert.equal(alignReading('eliğ yıl işiğ küçüğ birmiş x'), undefined)
  assert.equal(alignReading('eliğ yıl işiğ'), undefined)
  assert.equal(alignReading('eliğ yıl kelti küçüğ birmiş')[2].match, 'different')
})

test('first reading and exposure survive retries, hint and explanation keep their own timing', () => {
  const start = restoreFirst('')
  for (const raw of ['null', '{', '{"hint":true}', '{"first":{"input":10},"hint":true,"explanation":false}'])
    assert.deepEqual(restoreFirst(raw), start)
  assert.equal(firstAction(start, 'submit', '  '), start)
  const before = firstAction(start, 'hint')
  const original = firstAction(before, 'submit', '  eliğ  ', true)
  assert.deepEqual(original.first, {input: 'eliğ', seen: true, hinted: true, revealed: false})
  const later = restoreFirst(JSON.stringify(firstAction(original, 'reveal')))
  assert.equal(later.explanation, true)
  assert.equal(later.hint, true)
  assert.deepEqual(firstAction(later, 'submit', 'changed').first, original.first)
  const shown = firstAction(firstAction(start, 'reveal'), 'submit', 'eliğ')
  assert.equal(shown.first.revealed, true)
  assert.equal(shown.first.hinted, false)
})
