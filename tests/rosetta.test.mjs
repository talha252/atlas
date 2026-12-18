import assert from 'node:assert/strict'
import { test } from 'node:test'
import excerpts from '../content/rosetta.json' with { type: 'json' }
import { leafById, leafResults, leafUrl } from '../src/leaves.ts'

const words = excerpts.flatMap((section) => section.words)
const stone = leafById('rosetta')

test('Rosetta excerpts follow the Greek lines and supply both languages for every reading', () => {
  assert.deepEqual(
    excerpts.map(({ line, phrase }) => [line, phrase.normalize('NFC')]),
    [
      [1, 'παραλαβόντος τὴν βασιλείαν'],
      [2, 'τὸν βίον'],
      [3, 'ἄνω καὶ τῶν κάτω χωρῶν'],
      [4, 'ἔτους ἐνάτου'],
      [7, 'οἱ ἄλλοι ἱερεῖς πάντες'],
      [10, 'ὑπὸ τὴν ἑαυτοῦ βασιλείαν'],
    ],
  )
  for (const { line, phrase, meaning, words } of excerpts) {
    const plain = phrase.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
    assert.equal(words.map((w) => w.glyph).join(' '), plain, 'Greek line ' + line)
    for (const word of words) {
      assert.ok(word.latin.trim(), word.glyph)
      for (const lang of ['tr', 'en']) {
        assert.ok(meaning[lang].trim(), phrase)
        assert.ok(word[lang].trim(), word.glyph)
        assert.ok(word.grammar[lang].trim(), word.glyph)
      }
    }
  }
})

test('Rosetta targets run left to right down the 2160 × 1440 detail photograph', () => {
  let lastRow = -1
  for (const { words, line } of excerpts) {
    let lastCenter = -1
    const rowCenters = []
    for (const { box, glyph } of words) {
      assert.equal(box.length, 4)
      assert.ok(box.every(Number.isFinite), glyph)
      const [x, y, width, height] = box
      assert.ok(x >= 0 && width > 0 && x + width <= 2160, glyph)
      assert.ok(y >= 0 && height > 0 && y + height <= 1440, glyph)
      assert.ok(x + width / 2 > lastCenter, glyph)
      lastCenter = x + width / 2
      rowCenters.push(y + height / 2)
    }
    assert.ok(Math.min(...rowCenters) > lastRow, 'Greek line ' + line)
    lastRow = Math.max(...rowCenters)
  }
})

test('the original three Rosetta links and all 17 new links select the correct occurrence', () => {
  assert.deepEqual(words.slice(0, 3).map((w) => w.latin), ['paralabontos', 'tēn', 'basileian'])
  assert.equal(words.length, 20)
  assert.equal(stone.words.length, words.length)
  for (const [index, word] of words.entries()) {
    assert.equal(leafUrl(stone, index), '#/leaf/rosetta/' + (index + 1))
    assert.equal(stone.words[index].glyph, word.glyph)
    assert.equal(stone.words[index].latin, word.latin)
    assert.deepEqual(stone.words[index].box, word.box)
  }
  assert.equal(stone.words[2].glyph, stone.words[19].glyph)
  assert.notDeepEqual(stone.words[2].box, stone.words[19].box)
})

test('Greek and Latin searches open the exact word across Rosetta excerpts', () => {
  for (const [query, number] of [
    ['παραλαβόντος', 1],
    ['ἐνάτου', 12],
    ['enatou', 12],
    ['ἑαυτοῦ', 19],
    ['heautou', 19],
  ]) {
    const hits = leafResults(query).filter(({ d }) => d.id === 'rosetta')
    assert.deepEqual(hits.map(({ href }) => href), ['#/leaf/rosetta/' + number], query)
  }
})
