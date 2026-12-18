import test from 'node:test'
import assert from 'node:assert/strict'
import {
  day, eventSource, formKey, fromPosition, learningReport, mistake, progressUrl,
  recallUrl, uncertain, verdict,
} from '../src/learning.ts'
import { itemById, parseLearning, readingMask } from '../src/learningEvents.ts'

const at = Date.UTC(2026, 8, 1)
const halfHour = 30 * 60_000
const sky = 'orkhon/sky'
let serial = 0
function answer(offset = 0, override = {}) {
  return parseLearning({
    uid: 'answer-' + ++serial, kind: 'recall', id: sky, input: 'teŋri', at: at + offset,
    layer: 0, hints: 0, retry: false, prior: null, step: '', ...override,
  })
}
function visit(offset = 0, override = {}) {
  return parseLearning({
    uid: 'visit-' + ++serial, kind: 'read', id: sky, at: at + offset,
    layer: 0, sign: -1, mask: 0, ...override,
  })
}
const progress = (events, id = sky) => learningReport(events).byForm.get(formKey(itemById.get(id)))

test('reading and lookup history preserve source addresses and aid settings without claiming recall', () => {
  assert.equal(progress([]).stage, 'unseen')
  const mask = readingMask({ script: true, latin: false, translation: true, grammar: false })
  const first = visit(0, { layer: 1, sign: 3 })
  const lookup = visit(1, { kind: 'lookup', mask: 15 })
  const paper = visit(halfHour + 1, { id: 'irk/sky', sign: 1, mask })
  const report = learningReport([paper, first, lookup])
  assert.equal(mask, 5)
  assert.equal(report.independent, 0)
  assert.equal(report.viewed, 2)
  assert.equal(report.unaided, 1)
  assert.deepEqual(report.sessions.map((s) => s.events), [[paper], [first, lookup]])
  const row = progress(report.events)
  assert.deepEqual([row.reads, row.lookups, row.stage], [1, 1, 'seen'])
  assert.equal(eventSource(first), '#/line/orkhon/sky/p2/s4')
  assert.equal(eventSource(paper), '#/item/irk/sky/p1/s2')
  assert.equal(eventSource(answer(0, { layer: 1 })), '#/line/orkhon/sky/p2')
  const sons = fromPosition('5', '3')
  assert.equal(sons.id, 'orkhon-e5/sons')
  assert.equal(progressUrl(sons), '#/progress/orkhon-e5/sons')
  assert.equal(recallUrl(sons), '#/recall/5/3')
  assert.equal(fromPosition('5', '03'), undefined)
})

test('transliteration or lookup delays an independent check for thirty minutes', () => {
  for (const exposure of [visit(0, { mask: 2 }), visit(0, { kind: 'lookup', mask: 15 })]) {
    const same = answer(halfHour - 1)
    const early = progress([exposure, same])
    assert.equal(early.evidence.get(same.uid), 'recent')
    assert.equal(early.independent, 0)
    assert.equal(progress([exposure, answer(halfHour)]).independent, 1)
  }
  assert.equal(progress([visit(), answer(1)]).independent, 1)
})

test('three spaced successes must span seven full days and consecutive checks need 24 hours', () => {
  const first = answer(0, { input: 'TENGRI', kind: 'practice' })
  const second = answer(day)
  const early = answer(day - 1)
  assert.equal(verdict(first), 'keyboard')
  assert.equal(progress([first]).stage, 'familiar')
  assert.equal(progress([first, early]).evidence.get(early.uid), 'close')
  assert.equal(progress([second, first]).retained, 2)
  assert.equal(progress([first, second, answer(7 * day - 1)]).stage, 'familiar')
  const log = [answer(7 * day), first, second]
  const mastered = progress(log)
  assert.deepEqual([mastered.stage, mastered.successes, mastered.independent], ['mastered', 3, 3])
  assert.equal(log[0].at, at + 7 * day)
  const changed = progress([...log, answer(8 * day, { input: 'tanrı' })])
  assert.deepEqual([changed.stage, changed.retained, changed.needsReview], ['learning', 0, true])
})

test('legacy undated answers, hints, reveals, retries, and guided answers remain distinct evidence', () => {
  const log = [
    answer(0, { at: null, kind: 'practice' }),
    answer(day, { hints: 1 }),
    answer(2 * day, { input: '' }),
    answer(3 * day, { retry: true }),
    answer(4 * day, { kind: 'course', step: 'supply' }),
  ]
  const row = progress(log)
  assert.deepEqual([...row.evidence.values()], ['undated', 'help', 'help', 'retry', 'other'])
  assert.equal(row.stage, 'learning')
  assert.equal(row.independent, 0)
  assert.equal(row.needsReview, true)
  assert.equal(learningReport(log).sessions.length, 4)
  const passage = answer(day, { kind: 'passage', id: 'orkhon-e2/four', input: 'tört', prior: true })
  assert.equal(learningReport([passage]).independent, 0)
})

test('mistakes group repeated uses by form, distinguish endings and signs, and clear on a later reading', () => {
  const a = 'orkhon-e5/unwise-rulers', b = 'orkhon-e5/unwise-commanders'
  const wrong = answer(0, { id: a, input: 'biliğli' })
  const again = answer(day, { id: b, input: 'biliğ' })
  const sign = answer(2 * day, { kind: 'course', input: '0', step: 'nasal' })
  const log = [wrong, again, sign]
  const report = learningReport(log)
  assert.equal(mistake(wrong), 'ending')
  assert.equal(mistake(sign), 'sign')
  assert.deepEqual(report.errors, { reading: 0, ending: 2, sign: 1, guided: 0 })
  assert.deepEqual(report.review.map((r) => r.mistakes), [2, 1])
  assert.equal(report.review[0].item.id, b)
  assert.equal(progress(log, a).attempts.length, 2)
  const resolved = progress([...log, answer(3 * day, { id: b, input: 'biliğsiz' })], a)
  assert.deepEqual([resolved.needsReview, resolved.mistakes, resolved.successes], [false, 2, 1])
  const sons = answer(0, { id: 'orkhon-e5/sons', input: 'bad' })
  assert.equal(progress([sons], 'orkhon/son').stage, 'unseen')
})

test('alternate readings and uncertain traces do not produce false mistakes or mastery', () => {
  const alt = answer(day, { id: 'orkhon-e2/quarters', input: 'boluŋdakı' })
  const worn = answer(day, { id: 'orkhon/above', input: 'bad', layer: 1 })
  const editorial = answer(day, { id: 'orkhon-e3/wise', input: 'bile' })
  assert.equal(verdict(alt), 'variant')
  assert.equal(verdict(editorial), 'surface')
  assert.equal(uncertain(itemById.get(worn.id), 0), false)
  assert.equal(uncertain(itemById.get(worn.id), 1), true)
  const report = learningReport([alt, worn, editorial])
  assert.deepEqual([report.review.length, report.independent, report.errors.reading], [0, 0, 0])
  const missed = answer(0, { id: 'orkhon-e3/wise-officials', input: 'bad' })
  assert.equal(learningReport([missed, editorial]).review[0].item.id, missed.id)
})

test('an unavailable occurrence stays out of review, sessions, errors and form totals after import', () => {
  const allowed = itemById.get('orkhon-e3/ruler-1')
  const hidden = answer(day, { id: 'orkhon-e3/ruler-2', input: 'bad' })
  const visible = visit(0, { id: allowed.id })
  const report = learningReport([hidden, visible], [allowed])
  assert.deepEqual(report.events, [visible])
  assert.deepEqual(report.sessions[0].events, [visible])
  assert.equal(report.forms.length, 1)
  assert.equal(report.forms[0].stage, 'seen')
  assert.equal(report.review.length, 0)
  assert.equal(report.errors.reading, 0)
})

test('revealing Latin in place or opening recent answer history prevents immediate mastery', () => {
  const hidden = visit()
  const shown = visit(100, { kind: 'display', mask: 2 })
  const result = answer(200)
  const report = learningReport([hidden, shown, result])
  assert.equal(report.visits.length, 1)
  assert.equal(report.independent, 0)
  assert.equal(progress([hidden, shown, result]).evidence.get(result.uid), 'recent')
  assert.equal(progress([answer(0, { reviewed: true })]).independent, 0)
  assert.throws(() => visit(0, { kind: 'display' }))
})

test('hint comparison separates first answers and retries without counting reveals or suggested readings', () => {
  const first = answer(0, { input: 'tanrı' })
  const retry = answer(1, { retry: true, input: 'tengri' })
  const results = learningReport([
    first, retry, answer(2, { hints: 1 }), answer(3, { retry: true, hints: 1, input: '' }),
    answer(4, { kind: 'course', step: 'supply' }), answer(5, { id: 'orkhon-e3/wise', input: 'bile' }),
  ])
  assert.deepEqual(results.performance.first, { plain: { correct: 0, total: 1 }, hinted: { correct: 1, total: 1 } })
  assert.deepEqual(results.performance.retry, { plain: { correct: 1, total: 1 }, hinted: { correct: 0, total: 0 } })
  assert.equal(learningReport([first, retry]).review[0].latest.uid, first.uid)
})
