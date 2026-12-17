import test from 'node:test'
import assert from 'node:assert/strict'
import { steps, continuation, spellings } from '../src/courseData.ts'
import {
  byId,
  courseReducer as reduce,
  match,
  restoreCourse,
  skillReport,
  startCourse,
  witness,
} from '../src/courseSession.ts'
import { signBounds } from '../src/facsimiles.ts'

const answers = ['0', '1', 'tengri', '1', '2', '120', '0', '1', '2']
const restore = (s) => restoreCourse(JSON.stringify(s))
const answer = (s, value) => reduce(s, { type: 'answer', value })
const next = (s) => reduce(s, { type: 'next' })
const review = (s) => reduce(s, { type: 'retry' })
const play = (s, value) => next(answer(s, value))

test('all prompts have bilingual guidance, valid evidence and correct answers', () => {
  assert.equal(steps.length, answers.length)
  assert.equal(new Set(steps.map((step) => step.id)).size, steps.length)
  steps.forEach((step, i) => {
    assert.ok(match(step, answers[i]), step.id)
    for (const field of [
      step.title,
      step.question,
      step.reason,
      step.hint,
      ...(step.options ?? []),
    ])
      assert.ok(field.tr.trim() && field.en.trim())
    for (const path of [step.target, step.pair].filter(Boolean)) {
      const { o, r } = witness(path)
      assert.ok(r.boxes[0] && o.pages[0])
      if (step.kind === 'sign') assert.ok(signBounds(o.pages[0].image, r, step.correct))
    }
  })
  const stone = witness('orkhon/sky').r,
    paper = witness('irk/sky').r
  assert.equal(stone.glyph, paper.glyph)
  assert.deepEqual([stone.latin, paper.latin], ['teŋri', 'täŋri'])
  const build = byId('assemble')
  assert.equal(build.order.map((i) => build.blocks[i]).join(''), witness(build.target).r.latin)
})
test('reload preserves a draft and a submitted answer, and double submits are ignored', () => {
  let s = startCourse()
  assert.equal(next(s), s)
  assert.equal(answer(s, '4'), s)
  s = play(play(s, '0'), '1')
  s = reduce(s, { type: 'edit', value: 'teng' })
  assert.deepEqual(restore(s), s)
  assert.equal(answer(s, '   '), s)
  assert.ok(match(byId('supply'), 'teŋri'))
  assert.ok(match(byId('supply'), 'tengri'))
  assert.ok(!match(byId('supply'), 'tenri'))
  s = answer(s, 'tengri')
  assert.deepEqual(restore(s), s)
  assert.equal(answer(s, 'tenri'), s)
  assert.equal(reduce(s, { type: 'help' }), s)
  assert.equal(s.answers[2].input, 'tengri')
})
test('only complete word assemblies can be submitted and each piece can be used once', () => {
  let s = answers.slice(0, 5).reduce(play, startCourse())
  for (const input of ['12', '121', '3', '-10', 'x', '0120']) assert.equal(answer(s, input), s)
  s = reduce(s, { type: 'edit', value: '12' })
  assert.deepEqual(restore(s), s)
  assert.equal(reduce(s, { type: 'edit', value: '121' }), s)
  assert.equal(play(s, '120').cursor, 6)
})
test('misses and assisted matches recur until unaided, keeping first attempt counts', () => {
  const s = answers.reduce(
    (s, value, i) => play(i === 0 ? reduce(s, { type: 'help' }) : s, i === 3 ? '0' : value),
    startCourse(),
  )
  assert.deepEqual(restore(s), s)
  const report = skillReport(s)
  assert.deepEqual(
    report.map((r) => [r.total, r.help, r.review]),
    [
      [1, 1, 1],
      [3, 0, 1],
      [3, 0, 0],
      [2, 0, 0],
    ],
  )
  const first = review(s)
  assert.deepEqual(first.queue, ['start', 'harmony'])
  const second = review(play(play(first, '0'), '2'))
  assert.deepEqual(second.queue, ['harmony'])
  assert.deepEqual(restore(second), second)
  const done = play(second, '1')
  assert.equal(review(done), done)
  assert.deepEqual(skillReport(done), report)
  assert.deepEqual(restore(done), done)
  assert.deepEqual(reduce(done, { type: 'new' }), startCourse())
})
test('reject malformed, reordered, impossible and stale state', () => {
  const s = startCourse()
  for (const patch of [
    { cursor: 1 },
    { draft: 7 },
    { draft: '3x' },
    { queue: [...s.queue].reverse() },
    { first: [null] },
    { answers: [{ id: 'start', input: '99', hint: false }] },
  ])
    assert.deepEqual(restore({ ...s, ...patch }), s)
  assert.deepEqual(restoreCourse('broken'), s)
  const done = answers.reduce((s, a, i) => play(s, i === 1 ? '0' : a), s)
  assert.deepEqual(restore({ ...review(done), queue: ['supply'] }), s)
})

test('continuation keeps a separate cursor, edition links, keyboard readings and review', () => {
  const restore2 = (s) => restoreCourse(JSON.stringify(s), continuation)
  let s = startCourse(continuation)
  assert.deepEqual(restore(s), startCourse())
  assert.deepEqual(restore2(startCourse()), s)
  assert.equal(new Set([...steps, ...continuation].map((x) => x.id)).size, 16)
  assert.deepEqual(
    spellings.map((x) => Array.from(x.glyph).length),
    [4, 5],
  )
  assert.equal(
    Array.from(spellings[1].glyph)
      .filter((_, i) => i !== 3)
      .join(''),
    spellings[0].glyph,
  )
  assert.deepEqual(
    spellings.map((x) => x.reading.replace(/[()]/g, '')),
    ['bodun', 'bodun'],
  )
  const input = ['1', '2', 'kagan', '0', '1', '2', '0']
  for (const [i, step] of continuation.entries()) {
    for (const path of [step.target, step.pair].filter(Boolean)) {
      if (step.cite === 'pair') assert.equal(path, 'KT-E14')
      else assert.ok(witness(path).r.boxes[0].length === 4)
    }
    assert.equal(match(step, input[i]), true)
    assert.ok(step.hint.en && step.hint.tr && step.reason.en && step.reason.tr)
    if (i === 1) s = reduce(s, { type: 'help' })
    if (i === 2) s = reduce(s, { type: 'edit', value: 'kag' })
    assert.deepEqual(restore2(s), s)
    s = next(answer(restore2(s), input[i]))
    assert.deepEqual(restore2(s), s)
  }
  assert.deepEqual(
    skillReport(s).map((r) => [r.skill, r.total, r.review]),
    [
      ['comparison', 2, 1],
      ['sound', 1, 0],
      ['grammar', 2, 0],
      ['meaning', 2, 0],
    ],
  )
  const retry = reduce(s, { type: 'retry' })
  assert.deepEqual(restore2(retry).queue, ['bodun'])
  const end = next(answer(retry, '2'))
  assert.deepEqual(skillReport(end), skillReport(s))
  assert.deepEqual(reduce(end, { type: 'new' }), startCourse(continuation))
})
