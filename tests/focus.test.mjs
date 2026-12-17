import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  closeups,
  examples,
  atSign,
  adjacent,
  readCursor,
  resumeFocus,
  matchesSign,
  startFocus,
} from '../src/focusWords.ts'
import { restoreSelection, signBounds } from '../src/facsimiles.ts'
import paper from '../content/irk-signs.json' with { type: 'json' }

test('all 76 close-up positions align in reading order, including repeated signs', () => {
  const slots = new Set()
  assert.equal(closeups.length, 22)
  for (const word of closeups) {
    const { o, r, page, signs } = word
    const [x, y, w, h] = word.view.split(' ').map(Number)
    assert.ok(x >= 0 && y >= 0 && x + w <= page.width && y + h <= page.height)
    assert.equal(
      signs
        .map((s) => s.reading)
        .join('')
        .replace(/[()]/g, ''),
      r.latin,
    )
    assert.equal(signs.map((s) => s.glyph).join(''), r.glyph.replaceAll(' ', ''))
    let right = x + w
    for (const s of signs) {
      const pos = atSign(word, s.index)
      slots.add(pos.href)
      assert.deepEqual(readCursor(pos.href), pos)
      const box = s.rect
      assert.ok(
        box.x + box.width <= right + 1e-7 &&
          box.width > 0 &&
          box.x >= x &&
          box.y >= y &&
          box.y + box.height <= y + h,
      )
      right = box.x
      const orig = restoreSelection(o.id, r.id, '', s.source.split('/').slice(4).join('/'))
      assert.equal(orig.r, r)
      assert.equal(orig.sign, s.index)
      assert.ok(s.name.startsWith('OLD TURKIC LETTER'))
      assert.ok(s.code && s.reading && s.value)
    }
    assert.equal(adjacent(adjacent(word, 1).word, -1).word, word)
    if (o.id === 'irk') {
      assert.ok(paper.words[r.id])
      assert.equal(signBounds(page.image, r, signs.length), undefined)
      assert.equal(signBounds(page.image, r, -1), undefined)
    }
  }
  assert.equal(slots.size, 76)
  assert.equal(new Set(closeups.flatMap((w) => w.signs.map((s) => s.code))).size, 27)
})

test('the separator in tänsi is outside both boxes and no vowel gets a separate hit area', () => {
  const title = closeups.find((w) => w.r.id === 'title')
  const spans = title.signs.map((s) => s.rect)
  assert.ok(spans[2].x + spans[2].width < spans[1].x)
  assert.equal(title.signs[2].gap, true)
  const a = startFocus('orkhon').word,
    b = startFocus('irk').word
  assert.deepEqual(
    a.signs.map((s) => s.glyph),
    b.signs.map((s) => s.glyph),
  )
  assert.equal(a.signs[0].reading, 't(e)')
  assert.equal(b.signs[0].reading, 't(ä)')
  assert.equal(b.signs[0].value, 't²')
  assert.equal(a.signs[3].code, 'U+10C03')
  for (const [word, i, value] of [
    ['above', 2, 'ä'],
    ['evening', 1, 'i'],
  ]) {
    const s = closeups.find((w) => w.r.id === word).signs[i]
    assert.equal(s.reading, 'e')
    assert.equal(s.value, value)
  }
})
test('only identical glyphs match, and either repeated occurrence is accepted', () => {
  let withExample = 0,
    across = 0
  const shared = new Set()
  for (const word of closeups) {
    for (const sign of word.signs) {
      const choices = examples(word, sign.index)
      if (!choices.length) continue
      withExample++
      if (choices.some((w) => w.o !== word.o)) {
        assert.notEqual(choices[0].o, word.o)
        across++
        shared.add(sign.glyph)
      }
      for (const other of choices) {
        assert.notEqual(word, other)
        assert.ok(other.signs.some((s) => matchesSign(sign, other, s.index)))
        assert.equal(matchesSign(sign, other, -1), false)
        for (const s of other.signs)
          assert.equal(matchesSign(sign, other, s.index), s.code === sign.code)
      }
    }
  }
  assert.deepEqual([withExample, across, shared.size], [68, 62, 16])
  const sky = startFocus('orkhon').word
  assert.equal(examples(sky, 0)[0].r.latin, 'täŋri')
  const person = closeups.find((w) => w.r.id === 'person')
  assert.deepEqual(
    person.signs.map((s) => matchesSign(sky.signs[3], person, s.index)),
    [false, true, false, true],
  )
})
test('only canonical, in-range source positions can be used as resume destinations', () => {
  for (const raw of [
    '#/focus/orkhon/sky/5',
    '#/focus/irk/sky/01',
    '#/focus/irk/sky/0',
    '#/focus/irk/sky/2/x',
    'https://example.com',
    '#/focus/irk/sky/1?x',
  ])
    assert.equal(readCursor(raw), undefined)
  assert.equal(resumeFocus('irk').href, '#/focus/irk/sky/1')
})
