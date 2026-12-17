import test from 'node:test'
import assert from 'node:assert/strict'
import { samples, verdict } from '../src/independentData.ts'
import { update, begin, restore, week, dueAt, available } from '../src/independentSession.ts'
import { entries, names } from '../src/facsimiles.ts'
import { steps } from '../src/courseData.ts'
import { defaultLine } from '../src/linePractice.ts'

const at = Date.UTC(2026, 11, 17, 10)
const roundtrip = (s) => restore(JSON.stringify(s))
const start = (s, index = 0) => update(s, { type: 'start', index })
const submit = (s) => update(s, { type: 'seal' })
const finish = (s, now = at, choice = 1) => update(s, { type: 'finish', choice, now })
const write = (s, index, value) => update(s, { type: 'input', index, value })
const open = (s, now, index = 1) => update(s, { type: 'open', index, now })

test('reserved examples stay out of the normal reader, search records and guided course', () => {
  assert.deepEqual(
    samples.map((x) => x.row),
    [39, 35],
  )
  assert.equal(new Set(samples.map((p) => p.id)).size, 2)
  for (const p of samples) {
    assert.ok(!steps.some((step) => step.target.includes(p.id)))
    assert.ok(!entries.some((entry) => entry.id.includes(p.id)))
    const plate = defaultLine.o.pages[0]
    assert.equal(p.row, 41 - p.line)
    assert.ok(p.top > 0 && p.top + p.height < plate.height)
    let right = plate.width
    for (const w of p.words) {
      assert.ok(w.left > 0 && w.right > w.left && w.right < right)
      right = w.left
      assert.ok(Array.from(w.glyph).every((g) => names[g]?.startsWith('OLD TURKIC LETTER')))
      assert.equal(Array.from(w.glyph).length, w.units.split(' ').length)
      assert.equal(verdict(w.latin, w), 'exact')
      assert.ok(!defaultLine.words.some((item) => item.r.glyph === w.glyph))
    }
    for (const s of [
      p.question,
      p.translation,
      p.reason,
      p.note,
      ...p.choices,
      ...p.words.map((w) => w.meaning),
    ])
      assert.ok(s.tr.trim() && s.en.trim())
    assert.ok(p.words[p.focus].units.includes('('))
    assert.ok(p.choices[p.correct])
  }
})

test('keyboard forms, variant readings, blanks and mismatches are distinct', () => {
  const [x, y] = samples.map((p) => p.words)
  assert.equal(verdict('TORT', x[0]), 'keyboard')
  assert.equal(verdict('bulung', x[1]), 'keyboard')
  assert.equal(verdict('boling', x[1]), 'variant')
  assert.equal(verdict('yagi', x[3]), 'keyboard')
  assert.equal(verdict('BEĞLERİ', y[0]), 'exact')
  assert.equal(verdict('ucun', y[3]), 'keyboard')
  assert.equal(verdict('  ', x[0]), 'reveal')
  assert.equal(verdict('bol', x[1]), 'different')
})
test('first direction, hint and reading survive reopening without a route to revise a sealed answer', () => {
  let s = start(begin(), 4)
  assert.equal(start(s), s)
  s = update(write(s, 0, 'tort'), { type: 'hint' })
  assert.deepEqual(roundtrip(s), s)
  assert.equal(finish(s), s)
  assert.equal(write(s, 6, 'bad'), s)
  assert.equal(write(s, 1, 'x'.repeat(41)), s)
  s = submit(s)
  assert.equal(write(s, 0, 'tört'), s)
  assert.equal(update(s, { type: 'retry' }), s)
  assert.equal(finish(s, at, 24), s)
  const done = finish(roundtrip(s))
  const a = done.rounds[0].first
  assert.deepEqual(
    [a.occurrence, a.revision, a.start, a.readings[0], a.hint, a.choice, a.at],
    ['KT-E2.1-5', 1, 4, 'tort', true, 1, at],
  )
  assert.equal(finish(done), done)
  assert.deepEqual(roundtrip(done), done)
})
test('retakes preserve prior exposure, first answer, first time and the original unlock date', () => {
  const first = finish(submit(start(update(begin(), { type: 'familiar' }))))
  const redo = update(first, { type: 'retry' })
  assert.deepEqual(update(redo, { type: 'cancel' }), first)
  const done = finish(submit(write(start(redo), 1, 'bulung')), at + 5, 0)
  assert.equal(done.rounds[0].first.familiar, true)
  assert.equal(done.rounds[0].first.readings[1], '')
  assert.equal(done.rounds[0].latest.readings[1], 'bulung')
  assert.equal(dueAt(done), at + week)
  assert.deepEqual(roundtrip(done), done)
})
test('only completion opens the second occurrence after 168 hours and switching keeps both drafts', () => {
  assert.equal(available(start(begin()), at + 2 * week), false)
  const s = finish(submit(start(begin())))
  assert.equal(dueAt(s), at + 604800000)
  assert.equal(open(s, at + week - 1), s)
  const second = open(s, at + week)
  assert.equal(second.active, 1)
  assert.equal(second.rounds[1].draft.occurrence, 'KT-E6.1-4')
  const typed = write(start(second), 0, 'begleri')
  const one = open(typed, at + week, 0)
  assert.deepEqual(open(roundtrip(one), at + week), typed)
  const sealed = submit(typed)
  assert.equal(finish(sealed, at + week - 1), sealed)
  const done = finish(sealed, at + week, 0)
  assert.deepEqual(roundtrip(done), done)
  assert.equal(done.rounds[1].first.at - done.rounds[0].first.at, week)
})
test('malformed storage and forged cross-line records do not open an unstarted passage', () => {
  const empty = begin(),
    done = finish(submit(start(empty)))
  for (const s of [
    { ...empty, active: 1 },
    { active: 0, rounds: [{}, {}] },
    { active: 0, rounds: [empty.rounds[0], empty.rounds[0]] },
    { active: 0, rounds: [{ first: { ...done.rounds[0].first, revision: 88 } }, {}] },
    { active: 0, rounds: [{ draft: { ...empty.rounds[0].draft, readings: [null] } }, {}] },
  ])
    assert.deepEqual(roundtrip(s), empty)
  assert.deepEqual(restore('bad json'), empty)
})
