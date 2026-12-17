import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { signBounds, readingUrl, restoreSelection } from '../src/facsimiles.ts'
import {
  defaultLine as line,
  lines,
  begin,
  answer,
  advance,
  compareReading,
  wordById,
  retry,
  restoreProgress,
  needsReview,
} from '../src/linePractice.ts'

const submit = (s, draft, hints = 0) => answer({ ...s, draft, hints }, !draft)
const roundtrip = (s) => restoreProgress(JSON.stringify(s), line)

test('every word is backed by an edition, the image records and one chunk per written sign', () => {
  const reference = JSON.parse(
    readFileSync(new URL('../research/KT-E1-alignment.json', import.meta.url)),
  )
  assert.equal(line.words.length, 12)
  assert.equal(line.words.flatMap((w) => w.chunks).length, 44)
  assert.deepEqual(
    line.words.map((w) => w.r.glyph),
    reference.words.map((w) => w.runes),
  )
  assert.equal(line.source.url, reference.normalizedReading)
  assert.equal(line.other.url, reference.normalizedRunes)
  for (const l of lines) {
    assert.equal(new Set(l.words.map((w) => w.id)).size, l.words.length)
    assert.equal(l.o.pages.length, l.plates.length)
    for (const w of l.words) {
      assert.equal(w.chunks.length, Array.from(w.r.glyph).length)
      const surface = w.editorial?.replace(/⟨[^⟩]+⟩/gu, '') ?? w.r.latin
      assert.equal(w.units.replace(/[ ()]/g, ''), surface)
      if (w.editorial) assert.equal(w.editorial.replace(/[⟨⟩]/gu, ''), w.r.latin)
      assert.equal(compareReading(w.r.latin, w), 'exact')
      if (w.variant) assert.equal(compareReading(w.variant, w), 'variant')
    }
  }
})

test('all 44 sign frames on XVIII are in right-to-left order, XVII never borrows another plate’s geometry', () => {
  for (const w of line.words) {
    let right = 100
    for (const i of w.chunks.keys()) {
      const box = signBounds('orkhon', w.r, i)
      assert.ok(parseFloat(box.width) > 0)
      assert.equal(parseFloat(box.left) + parseFloat(box.width), right)
      right = parseFloat(box.left)
      assert.equal(!!signBounds('orkhon-ink', w.r, i), w.id === 'sky')
      for (const layer of [0, 1]) {
        const url = readingUrl(line.o, w.r, layer, i)
        const found = restoreSelection('orkhon', w.id, '', url.split('/').slice(4).join('/'))
        assert.equal(found.sign, i)
        assert.equal(found.layer, layer)
        assert.equal(found.r, w.r)
      }
    }
    assert.equal(right, 0)
    assert.equal(signBounds('orkhon', w.r, -1), undefined)
    assert.equal(signBounds('orkhon', w.r, w.chunks.length), undefined)
  }
})

test('phone spelling matches are directional and preserve evidence for alternative readings', () => {
  for (const [id, typed, expected] of [
    ['above', 'UZE', 'keyboard'],
    ['above', 'U\u0308ze', 'exact'],
    ['blue', 'kok', 'keyboard'],
    ['sky', 'TENGRI', 'keyboard'],
    ['sky', 'teŋri', 'exact'],
    ['sky', 'tengri', 'keyboard'],
    ['sky', 'tengırı', 'different'],
    ['sky', 'tenri', 'different'],
    ['sky', 'tnŋri', 'different'],
    ['dark', 'YAGIZ', 'keyboard'],
    ['dark', 'yağIz', 'exact'],
    ['dark', 'yağız!', 'different'],
    ['when', 'kilintukda', 'keyboard'],
    ['when', 'kilindukda', 'variant'],
    ['two', 'ikin', 'variant'],
    ['person', 'KİŞİ', 'exact'],
    ['person', 'KISI', 'keyboard'],
    ['person', 'kışı', 'different'],
    ['son', 'ogli', 'keyboard'],
    ['created', 'kilinmis', 'keyboard'],
    ['created', ' ', 'reveal'],
  ])
    assert.equal(compareReading(typed, wordById(line, id)), expected, typed)
})

test('hints, hand-entered text, plate and focused sign survive reload. An answer cannot be submitted twice', () => {
  const start = { ...begin(line), draft: 'üz', plate: 1, hints: 1 }
  assert.deepEqual(roundtrip(start), start)
  assert.deepEqual(advance(start), start)
  const result = { ...submit(start, 'uze', 1), sign: 2 }
  assert.deepEqual(roundtrip(result), result)
  assert.equal(answer(result, true), result)
  assert.ok(needsReview(result.attempts[0], line))
  assert.ok(needsReview({ ...result.attempts[0], hints: 0 }, line))
  assert.deepEqual(advance(result), { ...begin(line), position: 1, attempts: result.attempts })
})
test('review isolates hints, mismatches and reveals, retaining the original round across repeated practice', () => {
  let s = begin(line)
  for (const { id, r } of line.words) {
    const typed = { above: 'uze', sky: 'tengri', earth: '', two: 'ikin', between: 'an' }[id] ?? r.latin
    s = advance(submit(s, typed, id === 'person' ? 2 : 0))
    assert.deepEqual(roundtrip(s), s)
  }
  assert.equal(answer(s, true), s)
  let next = retry(s, line)
  assert.deepEqual(next.order, ['earth', 'between', 'person'])
  for (const id of next.order)
    next = advance(submit(next, id === 'earth' ? '' : wordById(line, id).r.latin))
  next = retry(next, line)
  assert.deepEqual(next.first, s.attempts)
  assert.deepEqual(next.order, ['earth'])
  assert.deepEqual(roundtrip(next), next)
  const end = advance(submit(next, 'yer'))
  assert.equal(retry(end, line), end)
})
test('incompatible or damaged resume data cannot invent a word, hint, answer or position', () => {
  const initial = begin(line)
  for (const changes of [
    { position: 3 },
    { position: -1 },
    { plate: 9 },
    { hints: -1 },
    { draft: 3 },
    { draft: 'x'.repeat(49) },
    { order: ['sky'] },
    { first: [null] },
    { attempts: [{ id: 'blue', input: 'kok', plate: 0, hints: 0 }] },
  ]) {
    assert.deepEqual(roundtrip({ ...initial, ...changes }), initial)
  }
  assert.deepEqual(restoreProgress('{broken', line), initial)
  assert.deepEqual(roundtrip({ ...initial, sign: 2 }), initial)
})
