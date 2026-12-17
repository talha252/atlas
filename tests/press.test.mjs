import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import books from '../content/books.json' with { type: 'json' }
import inventory from '../content/public-files.json' with { type: 'json' }
import shelf from '../content/shelf.json' with { type: 'json' }
import { clay, clayUrl } from '../src/clay.ts'
import { targets } from '../src/discovery.ts'
import { pageNumber, filterBooks, fold, validCatalogue, heading } from '../src/books.ts'

test('museum objects have bounded marks on each view and exact source matches', () => {
  const rows = shelf.groups.flatMap((g) => g.sample)
  assert.equal(rows.length, 101)
  assert.equal(new Set(clay.map(clayUrl)).size, 4)
  assert.equal(clay.flatMap((c) => c.words).length, 17)
  for (const c of clay) {
    assert.equal(rows.find((r) => r.ref === c.pid)?.met, String(c.objectID))
    for (const word of c.words)
      for (const char of word.glyph) assert.ok(c.names[char].startsWith('CUNEIFORM '))
    for (const layer of [c, c.drawing].filter(Boolean)) {
      const [x, y, w, h] = layer.view.split(' ').map(Number)
      assert.ok(x >= 0 && y >= 0 && x + w <= layer.width && y + h <= layer.height)
      const boxes = layer.boxes ?? c.words.map((word) => word.box)
      assert.equal(boxes.length, c.words.length)
      for (const [a, b, r, s] of boxes)
        assert.ok(
          r > 0 && s > 0 && a >= x && b >= y && a + r <= x + w && b + s <= y + h,
          c.pid + ' ' + a,
        )
    }
  }
})
test('whole-word study has 23 source positions and keeps unframed crops inside the plate', () => {
  assert.equal(new Set(targets.map((t) => t.ref + ' ' + t.wordId)).size, 23)
  for (const t of targets) {
    const [x, y, w, h] = t.wordBox.split(' ').map(Number)
    assert.ok(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= t.page.width && y + h <= t.page.height)
  }
})
test('printing lesson follows the heading of no. 57943 in reading order', () => {
  assert.equal(
    heading.map((row) => row[2]).join(' '),
    '¶ Here begynnyth the treatyse of fysshynge wyth an Angle',
  )
  for (const [i, [a, b]] of heading.entries())
    assert.ok(a === (i === 0 ? 0 : heading[i - 1][1]) && b > a && b <= 800)
})
test('catalogue separates language and early-work tags from edition dates and file formats', () => {
  assert.equal(books.focus.length, 11)
  assert.equal(
    books.focus.reduce((s, b) => s + b.pages, 0),
    2597,
  )
  assert.equal(filterBooks(books.sample, 'newton', 'early', 'la')[0].id, 28233)
  assert.equal(filterBooks(books.sample, '57943', 'pdf', '').length, 0)
  assert.equal(filterBooks(books.sample, 'beowulf', 'featured', 'ang')[0].id, 9700)
  assert.equal(filterBooks(books.sample, 'Sumerian langdon', 'pdf', '')[0].id, 31935)
  assert.equal(fold('Materiæ'), 'materiae')
  assert.equal(pageNumber('002', books.focus[0]), 2)
  for (const input of ['-1', '3.2', '9000', '3/2', '', undefined])
    assert.equal(pageNumber(input, books.focus[0]), 193)
  assert.equal(validCatalogue(books.sample), false)
  for (const vol of books.focus) assert.ok(books.sample.find((r) => r.id === vol.id).pdf)
})
if (Object.hasOwn(inventory, 'press/catalog.json.gz')) {
  const read = (file) => readFileSync(new URL('../public/press/' + file, import.meta.url))
  const load = (name) => JSON.parse(gunzipSync(read(name + '.json.gz')))
  test('local collection verifies title counts, original PDF digests and page-level indexes', () => {
    const catalog = load('catalog')
    assert.ok(validCatalogue(catalog))
    assert.equal(catalog.filter((r) => r.pdf).length, books.pdf)
    assert.equal(new Set(catalog.map((r) => r.id)).size, catalog.length)
    for (const sample of books.sample)
      assert.deepEqual(
        catalog.find((r) => r.id === sample.id),
        sample,
      )
    for (const vol of books.focus) {
      const bytes = read(vol.id + '.pdf')
      assert.equal(bytes.length, vol.bytes)
      assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
      assert.equal(createHash('sha256').update(bytes).digest('hex'), vol.sha256)
      const pages = load(vol.id)
      assert.equal(pages.length, vol.pages)
      assert.ok(pages.every((p) => typeof p === 'string'))
      assert.ok(pages[vol.page - 1].trim())
    }
    assert.match(load(31935)[192], /Plate LXXI/)
    assert.match(load(39292)[6], /ALPHABET/)
    assert.match(load(28233)[7], /Quantitas/)
  })
}
