import assert from 'node:assert/strict'
import { test } from 'node:test'
import alignment from '../research/KT-E1-alignment.json' with { type: 'json' }
import addresses from './fixtures/rosetta-addresses.json' with { type: 'json' }
import { turkicSigns } from '../src/facsimiles.ts'
import { defaultLine } from '../src/linePractice.ts'
import { greekRowAt, greekWords, leafById, leafUrl, passageAt, wordIndex } from '../src/leaves.ts'

function pixels(box, { width, height }) {
  return box.map((n, i) => Math.round(n * (i % 2 ? height : width)))
}

test('the D1 opening retains its 44 Unicode sign identities and reading order', () => {
  assert.equal(alignment.words.length, 12)
  assert.equal(defaultLine.words.length, alignment.words.length)
  let count = 0
  for (const [i, word] of alignment.words.entries()) {
    const { r } = defaultLine.words[i]
    const signs = turkicSigns(r)
    assert.equal(r.latin, word.word, r.id)
    assert.equal(r.glyph, word.runes, r.id)
    assert.deepEqual(signs.map((s) => s.code), word.codepoints, r.id)
    assert.deepEqual(signs.map((s) => s.name), word.names, r.id)
    count += signs.length
  }
  assert.equal(count, 44)
})

test('all 24 D1 frames recover their original source pixels on XVII and XVIII', () => {
  // These transforms are independent of the reader. Plate XVII is cropped
  // first, then rotated 90 degrees clockwise. Neither plate is resampled.
  const transforms = {
    XVII: { image: 'orkhon-ink', crop: ([x, y, w, h]) => [2400 - (y - 2650) - h, x - 4140, h, w] },
    XVIII: { image: 'orkhon', crop: ([x, y, w, h]) => [x - 6090, y - 4490, w, h] },
  }
  assert.deepEqual(alignment.sources.map((s) => s.plate).sort(), ['XVII', 'XVIII'])
  for (const source of alignment.sources) {
    const { plate } = source
    const { image, crop } = transforms[plate]
    const layer = defaultLine.o.pages.findIndex((p) => p.image === image)
    assert.equal(defaultLine.plates[layer]?.label, plate)
    for (const [i, word] of alignment.words.entries()) {
      const { xywh, normalizedXYWH } = word[plate]
      const label = plate + ' · ' + word.word
      assert.deepEqual(pixels(normalizedXYWH, source), xywh, label)
      const frame = defaultLine.words[i].r.boxes[layer]
      assert.deepEqual(pixels(frame, defaultLine.o.pages[layer]), crop(xywh), label)
    }
  }
})

// Frozen from Build 29 (1c1a5e7). Never regenerate from a reordered corpus.
// Future words may change internal reading order. Only a reviewed correction
// to a historical reading or frame should alter the corresponding fixture.
test('the 20 published Rosetta numbers still identify their Greek words in both views', () => {
  const leaf = leafById('rosetta')
  const indices = new Set()
  assert.equal(addresses.length, 20)
  for (const [n, { reader, research, line, ...expected }] of addresses.entries()) {
    assert.equal(reader, '#/leaf/rosetta/' + (n + 1))
    assert.equal(research, '#/research/rosetta/greek/' + (n + 1))
    // LeafReader and Research both decode a public number with wordIndex.
    const index = wordIndex(leaf, reader.split('/').at(-1))
    const researchIndex = wordIndex(leaf, research.split('/').at(-1))
    const { row, page, offset } = passageAt(leaf, index)
    assert.equal(row.line, line, reader)
    assert.equal(greekRowAt(researchIndex).line, line, research)
    assert.equal(index, researchIndex, research)
    // Find the physical occurrence independently. Two rows share ΒΑΣΙΛΕΙΑΝ,
    // so reverse lookup by spelling alone could send G10 back to G1.
    const positions = leaf.words.flatMap((word, i) =>
      expected.box.every((v, j) => v === word.box[j]) ? [i] : [])
    assert.deepEqual(positions, [index], reader)
    assert.equal(leafUrl(leaf, positions[0]), reader)
    indices.add(index)
    for (const word of [page.words[index - offset], leaf.words[index], greekWords[researchIndex]]) {
      for (const [field, value] of Object.entries(expected)) {
        assert.deepEqual(word[field], value, reader + ' · ' + field)
      }
    }
  }
  assert.equal(indices.size, 20)
})
