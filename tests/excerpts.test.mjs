import test from 'node:test'
import assert from 'node:assert/strict'
import {
  collectionId,
  entries,
  objects,
  restoreSelection,
  signBounds,
  studyOnly,
  urlOf,
} from '../src/facsimiles.ts'
import {
  advance,
  answer,
  begin,
  compareReading,
  defaultLine,
  lines,
  needsReview,
  progressKey,
  restoreProgress,
  retry,
} from '../src/linePractice.ts'
import { inspectSigns } from '../src/signReading.ts'
import { readingPlace } from '../src/readingPlace.ts'

const line = lines.find((l) => l.id === 'orkhon-e3')

test('passage views share an existing page and leave notebook and catalog identities intact', () => {
  assert.equal(new Set(lines.map(progressKey)).size, lines.length)
  assert.equal(new Set(lines.map((l) => l.object)).size, lines.length)
  assert.equal(objects.length, 11)
  assert.equal(entries.length, 68)
  for (const l of lines.filter((l) => l !== defaultLine)) {
    const parent = objects.find((o) => o.id === collectionId(l.o))
    assert.ok(studyOnly(l.o))
    assert.equal(
      entries.some((e) => e.o.id === l.object),
      false,
    )
    assert.ok(l.o.pages.every((p) => parent.pages.includes(p)))
    assert.ok(l.source.url.startsWith('https://') && l.other.url.startsWith('https://'))
    for (const w of l.words) {
      assert.equal(w.r.boxes.length, l.plates.length)
      assert.equal(urlOf(l.o, w.r, true), urlOf(l.o, w.r))
      for (const [i, [x, y, width, height]] of w.r.boxes.entries()) {
        assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 1 && y + height <= 1)
        const image = l.o.pages[i].image
        const signs = inspectSigns(w.r, l)
        assert.ok(signs.every((s) => s.name && s.code && s.chunk))
        if (w.caution || w.editorial) {
          assert.ok(signs.every((s) => !signBounds(image, w.r, s.index)))
        } else {
          let edge = 100
          for (const sign of signs) {
            const box = signBounds(image, w.r, sign.index)
            assert.ok(parseFloat(box.width) > 0)
            assert.equal(parseFloat(box.left) + parseFloat(box.width), edge)
            edge = parseFloat(box.left)
          }
          assert.equal(edge, 0)
        }
      }
    }
  }
})

test('E3 records the editorial g outside its four typeset positions and qualifies the last verb', () => {
  const [wise, first, verb, brave, second, last] = line.words
  assert.equal(line.o.pages.length, 1)
  assert.equal(line.o.pages[0], defaultLine.o.pages[0])
  assert.equal(line.source.url, defaultLine.source.url)
  assert.equal(line.other.label, 'Türk Bitig · D3')
  assert.equal(line.words.map((w) => w.r.latin).join(' '), 'bilge kağan ermiş alp kağan ermiş')
  assert.equal(line.words.map((w) => w.r.glyph).join(' '), '𐰋𐰃𐰠𐰀 𐰴𐰍𐰣 𐰼𐰢𐰾 𐰞𐰯 𐰴𐰍𐰣 𐰼𐰢𐰾')
  assert.deepEqual(line.breaks, [3])
  assert.equal(wise.editorial, 'bil⟨g⟩e')
  assert.equal(restoreSelection(line.object, wise.id, '', 'p1/s5').sign, -1)
  assert.equal(inspectSigns(verb.r, line).at(-1).code, 'U+10C3E')
  assert.equal(compareReading('BİLE', wise), 'surface')
  assert.equal(compareReading('bilge', wise), 'exact')
  assert.equal(compareReading('kagan', first), 'keyboard')
  assert.equal(compareReading('ermis', verb), 'keyboard')
  assert.equal(compareReading('lp', brave), 'different')
  assert.equal(compareReading('kagn', second), 'different')
  assert.ok(last.caution.en && last.caution.tr)
  assert.equal(signBounds('orkhon-ink', verb.r, 0), undefined)
  assert.equal(readingPlace(line.o, '#/item/orkhon-e3/wise/p2/s1'), undefined)
  assert.equal(readingPlace(line.o, '#/item/orkhon-e3/wise/p1/s4').sign, 3)
  let right = Infinity
  for (const { r } of line.words) {
    const [x, , w] = r.boxes[0]
    assert.ok(x + w <= right + 1e-7)
    right = x
  }
})

test('D3 accepts the printed restoration and distinguishes just the written traces', () => {
  const [wise] = line.words
  for (const [input, expected] of [
    ['bil⟨g⟩e', 'exact'],
    [' BIL⟨G⟩E ', 'keyboard'],
    ['BILE', 'surface'],
    ['bile', 'surface'],
    ['bil⟨k⟩e', 'different'],
    ['bil⟨g⟩ge', 'different'],
    ['bile!', 'different'],
  ]) {
    assert.equal(compareReading(input, wise), expected, input)
    assert.equal(
      needsReview({ id: wise.id, input, plate: 0, hints: 0 }, line),
      expected === 'different',
      input,
    )
  }
  assert.equal(compareReading('bil⟨g⟩e', line.words[1]), 'different')
})

test('repeated words keep distinct attempts, overlays, cross-links and independent local progress', () => {
  for (const i of [1, 2]) {
    const a = line.words[i].r,
      b = line.words[i + 3].r
    assert.equal(a.latin, b.latin)
    assert.notEqual(a.id, b.id)
    assert.notDeepEqual(a.boxes, b.boxes)
    assert.equal(a.related, line.object + '/' + b.id)
    assert.equal(b.related, line.object + '/' + a.id)
  }
  let state = begin(line)
  for (const draft of ['bile', 'kagan', 'ermis', 'alp', 'bad', '']) {
    state = advance(answer({ ...state, draft }, !draft))
    assert.deepEqual(restoreProgress(JSON.stringify(state), line), state)
    assert.deepEqual(restoreProgress(JSON.stringify(state), defaultLine), begin(defaultLine))
  }
  assert.equal(needsReview(state.attempts.at(-1), line), false)
  const again = retry(state, line)
  assert.deepEqual(again.order, ['ruler-2'])
  assert.deepEqual(restoreProgress(JSON.stringify(again), line), again)
})
