import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import {
  targets,
  alternatives,
  safeIndex,
  includesText,
  normalized,
  validRows,
} from '../src/discovery.ts'
import { restoreSelection } from '../src/facsimiles.ts'
import { lines } from '../src/linePractice.ts'
import cone from '../content/gudea.json' with { type: 'json' }
import shelf from '../content/shelf.json' with { type: 'json' }

test('85 ungraded sign targets resolve to distinct real positions and four choices each', () => {
  assert.equal(targets.length, 85)
  assert.equal(new Set(targets.map((t) => t.id)).size, 85)
  assert.equal(new Set(targets.map((t) => t.glyph)).size, 29)
  for (const [i, t] of targets.entries()) {
    const [, , id, spot, plate, part] = t.id.split('/')
    const { r, sign } = restoreSelection(id, spot, '', plate + '/' + part)
    assert.equal(Array.from(r.glyph)[sign], t.glyph)
    assert.ok(t.name && t.code.startsWith('U+10C'))
    const [x, y, w, h] = t.box
    assert.ok(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= t.page.width && y + h <= t.page.height)
    assert.equal(new Set(alternatives(i)).size, 4)
    assert.ok(alternatives(i).includes(t.glyph))
  }
  assert.equal(safeIndex('90', 85), 0)
  assert.equal(safeIndex('5', 6), 5)
  assert.equal(safeIndex('-1', 6), 0)
})

test('editions and alternatives resolve on both additional lines', () => {
  const [four, five] = lines.slice(2)
  assert.ok(four.source.url.endsWith('page=21'))
  assert.ok(five.source.url.endsWith('page=22'))
  assert.equal(four.words[2].variant, 'yugçı')
  assert.equal(four.trailing, '…')
  assert.equal(five.words.at(-1).r.glyph, '𐰼𐰨')
  assert.ok(!targets.some((t) => t.id.includes('/lamenter/')))
})

test('the votive cone is studied in two rows with eight Unicode signs over six regions', () => {
  assert.equal(cone.words.length, 6)
  assert.equal(cone.pid, 'P233915')
  for (const [i, w] of cone.words.entries()) {
    const [x, y, width, height] = w.box
    assert.ok(x >= 0 && y >= 0 && x + width <= cone.width && y + height <= cone.height)
    if (i > 0 && i !== 4) assert.ok(x > cone.words[i - 1].box[0])
    assert.ok(w.explain.tr && w.explain.en)
    for (const char of w.glyph) assert.ok(cone.names[char].startsWith('CUNEIFORM SIGN '))
  }
  assert.equal(cone.words.map((w) => w.glyph).join(''), '𒀭𒎏𒄈𒋢𒌨𒊕𒆗𒂵')
})

test('every sample query resolves, credits exist and invalid destinations are rejected', () => {
  const all = shelf.groups.flatMap((g) => g.sample)
  assert.equal(new Set(all.map((r) => r.id)).size, all.length)
  assert.ok(validRows(all, all.length))
  assert.ok(all.every((r) => shelf.credits[r.source]))
  assert.equal(all.find((r) => r.ref === cone.pid).met, String(cone.objectID))
  for (const [k, q] of [
    ['sux', 'P233915'],
    ['heb', 'בראשית'],
    ['ar', 'محمد'],
    ['sic', 'Zethi'],
  ]) {
    assert.ok(
      shelf.groups.find((g) => g.key === k).sample.some((r) => includesText(r, normalized(q))),
      k,
    )
  }
  assert.ok(!validRows([{ ...all[0], url: 'javascript:alert(1)' }], 1))
  assert.ok(!validRows(all, all.length + 1))
})

test('all installed blocks have verified filenames, source domains, record counts and unique keys', () => {
  const ids = new Set()
  let total = 0
  for (const g of shelf.groups) {
    total += g.count
    if (!g.chunks.length) continue
    let count = 0
    for (const c of g.chunks) {
      const data = readFileSync(new URL('../public/shelf/' + c.file, import.meta.url))
      assert.equal(data.length, c.bytes)
      assert.ok(c.file.includes(createHash('sha256').update(data).digest('hex').slice(0, 16)))
      const rows = JSON.parse(gunzipSync(data))
      assert.ok(validRows(rows, c.count))
      if (rows[0].source === 'CDLI') assert.ok(rows.every((r) => r.ref >= c.lo && r.ref <= c.hi))
      for (const r of rows) {
        assert.ok(!ids.has(r.id))
        ids.add(r.id)
      }
      count += rows.length
    }
    assert.equal(count, g.count)
  }
  assert.equal(total, 224366)
  assert.ok(ids.size === 0 || ids.size === total)
})
