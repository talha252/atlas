import test from 'node:test'
import assert from 'node:assert/strict'
import { findObject, regionOf, turkicSigns } from '../src/facsimiles.ts'
import { defaultLine } from '../src/linePractice.ts'
import { inspectSigns } from '../src/signReading.ts'

test('a column reads in logical order, independently of UTF-16 length and supplied vowels', () => {
  const word = regionOf(defaultLine.o, 'sky')
  const signs = inspectSigns(word, defaultLine)
  assert.deepEqual(
    signs.map((s) => s.display),
    ['t(e)', 'ŋ', 'r', 'i'],
  )
  assert.deepEqual(
    signs.map((s) => s.index),
    [0, 1, 2, 3],
  )
  assert.equal(signs[3].code, 'U+10C03')
  assert.equal(signs[3].glyph, '𐰃')
  assert.ok(signs.every((s) => s.note.tr && s.note.en))
  const paper = inspectSigns(regionOf(findObject('irk'), 'sky'))
  assert.equal(paper[0].display, 't²')
  assert.equal(paper[0].chunk, undefined)
  assert.equal(paper[3].glyph, signs[3].glyph)
  assert.deepEqual(inspectSigns(regionOf(findObject('birmingham'), 'book')), [])
})

test('each sign keeps its own code, reading and separation across all Old Turkic records', () => {
  let regions = 0
  for (const o of [defaultLine.o, findObject('irk')]) {
    for (const r of o.regions) {
      const s = inspectSigns(r, defaultLine)
      assert.equal(s.length, turkicSigns(r).length)
      assert.equal(s.map((x) => (x.gap ? ' ' : '') + x.glyph).join(''), r.glyph)
      assert.ok(
        s.every((x, i) => x.index === i && x.display && x.name && x.code.startsWith('U+10C')),
      )
      if (o === defaultLine.o)
        assert.equal(
          s
            .map((x) => x.chunk)
            .join('')
            .replace(/[()]/g, ''),
          r.latin,
        )
      regions++
    }
  }
  assert.equal(regions, 22)
  const title = inspectSigns(regionOf(findObject('irk'), 'title'))
  assert.deepEqual(
    title.map((s) => s.gap),
    [false, false, true, false],
  )
  const repeated = inspectSigns(regionOf(defaultLine.o, 'blue'), defaultLine)
  assert.equal(repeated[0].glyph, repeated[2].glyph)
  assert.notEqual(repeated[0].index, repeated[2].index)
})
