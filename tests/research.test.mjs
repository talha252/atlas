import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparisons, eastRows, eastBand, radloff, stonePhoto, stonePrint, zones } from '../src/researchData.ts'
import { hitArea } from '../src/plateGeometry.ts'
import { leafById, greekWords, passageAt, rosettaRows } from '../src/leaves.ts'
import { inventory, localPhoto } from '../src/leafPhotos.ts'
import notes from '../content/technical-gloss.json' with { type: 'json' }

function inside([x, y, width, height], sheet) {
  assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0)
  assert.ok(x + width <= sheet.width && y + height <= sheet.height)
}

test('offline plates and previews are pinned, the optional colour photo uses Wikimedia, and guides fit each sheet', () => {
  const paths = [radloff, stonePrint].flatMap((sheet) => [sheet.src, sheet.preview])
  assert.equal(new Set(paths).size, 4)
  assert.equal(stonePhoto.src, 'https://upload.wikimedia.org/wikipedia/commons/2/23/Rosetta_Stone.JPG')
  for (const path of paths) assert.ok(Object.hasOwn(inventory, path.slice(1)), path)
  assert.deepEqual(zones.map((z) => z.code), ['H', 'D', 'G'])
  for (const [field, sheet] of [['photo', stonePhoto], ['plate', stonePrint]]) {
    let bottom = 0
    for (const zone of zones) {
      inside(zone[field], sheet)
      const [, y, , h] = zone[field]
      assert.ok(y >= bottom)
      bottom = y + h
    }
  }
})

test('comparisons respect the lost upper passages and reference areas on the historical plate', () => {
  assert.deepEqual(comparisons.map((pair) => pair.parts.map((p) => p?.line ?? null)), [
    [null, 'D1', 'G1'], [null, 'D2', 'G3–4'], ['H x+6', 'D23', 'G39'], ['H x+14', 'D32', 'G54'],
  ])
  for (const pair of comparisons) {
    assert.ok(pair.setting.en && pair.setting.tr && pair.source)
    let bottom = 0
    for (const item of pair.parts.filter(Boolean)) {
      inside(item.box, stonePrint)
      assert.ok(item.form && item.box[1] >= bottom)
      bottom = item.box[1] + item.box[3]
    }
  }
})

test('a tap at the centre of every east face group resolves to the correct reader occurrence', () => {
  const marks = eastRows.flatMap((r) => r.words)
  assert.equal(marks.length, 244)
  assert.equal(new Set(marks.map((m) => m.hit.id)).size, 244)
  const boxes = marks.map((m) => m.box)
  inside(eastBand, radloff)
  for (const [i, { hit, box }] of marks.entries()) {
    const row = eastRows[Number(hit.row) - 1]
    assert.equal(row.plate, 41 - Number(hit.row))
    assert.equal(row.words[hit.number - 1].hit, hit)
    inside(box, radloff)
    const [x, y, w, h] = box
    const point = [x + w / 2, y + h / 2]
    assert.equal(hitArea(boxes, ...point), i, hit.id)
    assert.equal(hitArea([eastBand], ...point), 0)
    const page = hit.line.o.pages[0]
    const [left, top, width, height] = hit.word.r.boxes[0]
    assert.ok(['orkhon', 'orkhon-east'].includes(page.image))
    assert.deepEqual(box, [(page.image === 'orkhon' ? 6090 : 1100) + left * page.width,
      4490 + top * page.height, width * page.width, height * page.height])
  }
})

test('every Rosetta selection fits the specific photograph excerpt and retains its original word index', () => {
  const leaf = leafById('rosetta')
  assert.equal(rosettaRows.length, 6)
  for (const [index, word] of greekWords.entries()) {
    const { row, page, offset } = passageAt(leaf, index)
    assert.equal(page.words[index - offset], word)
    assert.equal(row.phrase, page.reading)
    const [x, y, width, height] = page.view.split(' ').map(Number)
    inside([x, y, width, height], leaf)
    const [left, top, w, h] = word.box
    inside([left - x, top - y, w, h], { width, height })
  }
})

test('five documents link a local or opt-in image and every target to a bilingual technical note', () => {
  assert.equal(Object.keys(notes).length, 5)
  let count = 0
  for (const [id, source] of Object.entries(notes)) {
    const leaf = leafById(id)
    if (id === 'tugra') assert.equal(localPhoto(leaf), '/tugra.webp')
    else {
      assert.equal(localPhoto(leaf), '')
      const remote = new URL(leaf.photo)
      assert.equal(remote.protocol, 'https:')
      assert.equal(remote.hostname, 'upload.wikimedia.org')
    }
    assert.equal(source.items.length, leaf.words.length)
    assert.match(source.url, /^https:\/\//)
    for (const [i, entry] of source.items.entries()) {
      inside(leaf.words[i].box, leaf)
      assert.ok(entry.lemma.trim() && entry.tr.trim() && entry.en.trim())
      count++
    }
  }
  assert.equal(count, 23)
})
