import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import collection from '../content/collection.json' with { type: 'json' }
import graph from '../content/roots.json' with { type: 'json' }
import {
  bounds,
  dimensions,
  entries,
  findObject,
  hasScan,
  findRegions,
  fitArea,
  isDictionary,
  names,
  objects,
  firstView,
  signBounds,
  regionKey,
  regionOf,
  restoreSelection,
  readingUrl,
  turkicSigns,
  reviewState,
  sourceByLesson,
  sourceByWord,
  urlOf,
  wordBySource,
} from '../src/facsimiles.ts'
import { emptyJournal, mergeBackup, parseBackup } from '../src/journal.ts'

test('68 unique selections resolve across facsimiles, readings and the word graph', () => {
  const ids = new Set(entries.map(({ id }) => id))
  const lessons = new Set(collection.cases.map(({ id }) => id))
  const words = new Set(graph.words.map(({ id }) => id))
  assert.equal(new Set(objects.map((o) => o.id)).size, objects.length)
  assert.equal(entries.length, 68)
  assert.equal(ids.size, entries.length)
  assert.ok(ids.has('ms/irk/sky'))
  assert.equal(regionKey('orkhon', 'sky'), 'ms/orkhon/sky')
  for (const o of objects) {
    assert.ok(lessons.has(o.lesson), o.id)
    assert.ok(ids.has(regionKey(o.id, o.first)), o.first)
    assert.ok(o.links.length && o.credit && o.ref && o.rights.tr && o.rights.en, o.id)
    for (const { url, label } of o.links) {
      assert.equal(new URL(url).protocol, 'https:', o.id)
      assert.ok(label.trim(), o.id)
    }
  }
  for (const { o, r, id } of entries) {
    assert.equal(id, regionKey(o.id, r.id))
    if (r.related) assert.ok(ids.has('ms/' + r.related), r.related)
    for (const s of [r.loc, r.gloss, r.explain]) assert.ok(s.tr.trim() && s.en.trim(), id)
    for (const char of r.glyph.replaceAll(' ', '')) assert.ok(names[char], id + ' ' + char)
  }
  assert.deepEqual(new Set(Object.keys(sourceByLesson)), lessons)
  for (const [lesson, refs] of Object.entries(sourceByLesson)) {
    for (const ref of refs) {
      assert.ok(ids.has('ms/' + ref), ref)
      assert.equal(findObject(ref.split('/')[0]).lesson, lesson)
    }
  }
  for (const [word, ref] of Object.entries(sourceByWord)) {
    assert.ok(words.has(word) && ids.has('ms/' + ref), word)
  }
  for (const [id, word] of Object.entries(wordBySource)) {
    assert.ok(findObject(id) && words.has(word), id)
  }
  assert.deepEqual(
    objects
      .filter(isDictionary)
      .map((o) => o.id)
      .sort(),
    ['katib', 'kitab', 'mektub', 'redhouse'],
  )
})

// Read the actual WebP canvas size without a decoder or a network request.
function imageSize(stem) {
  const b = readFileSync(new URL('../public/' + stem + '.webp', import.meta.url))
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', stem)
  assert.equal(b.readUInt32LE(4) + 8, b.length, stem)
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', stem)
  switch (b.toString('ascii', 12, 16)) {
    case 'VP8X':
      return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
    case 'VP8 ':
      return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
    case 'VP8L':
      return [(b.readUInt16LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >>> 14) & 0x3fff) + 1]
    default:
      assert.fail('Unknown WebP header in ' + stem)
  }
}

test('page dimensions match the WebPs and every selection is inside each corresponding page', () => {
  for (const o of objects) {
    assert.ok(o.pages.length > 0)
    if (hasScan(o)) {
      const [w, h] = imageSize(o.id + '-sm')
      assert.ok(w > 0 && h > 0 && w <= o.pages[0].width && h <= o.pages[0].height, o.id)
      for (const page of o.pages) {
        assert.deepEqual(imageSize(page.image), [page.width, page.height], page.image)
      }
    }
    for (const r of o.regions) {
      const id = regionKey(o.id, r.id)
      assert.equal(r.boxes.length, o.pages.length, id)
      for (const box of r.boxes) {
        assert.equal(box.length, 4, id)
        const [x, y, width, height] = box
        assert.ok(box.every(Number.isFinite) && x >= 0 && y >= 0 && width > 0 && height > 0, id)
        assert.ok(x + width <= 1 && y + height <= 1, id)
      }
    }
  }
})

test('explicit selection wins over memory and unrecognized regions fall back to the object default', () => {
  const saved = 'ms/irk/title'
  const selected = (...args) => {
    const { o, r } = restoreSelection(...args)
    return regionKey(o.id, r.id)
  }
  assert.equal(selected('', '', saved), saved)
  assert.equal(selected('irk', '', saved), 'ms/irk/sky')
  assert.equal(selected('orkhon', 'below', saved), 'ms/orkhon/below')
  assert.equal(selected('birmingham', 'invalid', saved), 'ms/birmingham/book')
  const o = findObject('redhouse')
  assert.equal(regionOf(o, 'invalid').id, o.first)
  assert.equal(urlOf(o), '#/item/redhouse/head')
  assert.equal(urlOf(o, regionOf(o, 'second'), true), '#/test/redhouse/second')
})

test('sign positions round trip by code point and plate without changing journal keys', () => {
  const o = findObject('orkhon'),
    r = regionOf(o, 'sky')
  assert.equal(readingUrl(o, r, 1, 3), '#/item/orkhon/sky/p2/s4')
  assert.deepEqual(turkicSigns(r)[3], {
    glyph: '𐰃',
    code: 'U+10C03',
    name: 'OLD TURKIC LETTER ORKHON I',
    value: 'i',
  })
  assert.equal(regionKey(o.id, r.id), 'ms/orkhon/sky')
  const all = entries.filter(({ r }) => turkicSigns(r).length)
  assert.equal(all.length, 22)
  for (const { o, r } of all) {
    const signs = turkicSigns(r)
    assert.equal(signs.map((s) => s.glyph).join(''), r.glyph.replaceAll(' ', ''))
    for (const [sign, item] of signs.entries()) {
      assert.ok(item.name.startsWith('OLD TURKIC LETTER '))
      for (const layer of o.pages.keys()) {
        const url = readingUrl(o, r, layer, sign)
        const tail = url.split('/').slice(4).join('/')
        assert.deepEqual(restoreSelection(o.id, r.id, '', tail), { o, r, layer, sign })
        assert.deepEqual(restoreSelection('', '', url.replace('#/item/', 'ms/')), { o, r, layer, sign })
      }
    }
  }
})
test('stale signs never attach to another word or an unknown plate', () => {
  const saved = 'ms/orkhon/sky/p2/s4'
  for (const [id, word, tail] of [
    ['orkhon', 'sky', 'p2/s40'],
    ['orkhon', 'sky', 'p0/s1'],
    ['orkhon', 'none', 'p1/s1'],
    ['irk', 'sky', 'p2/s1'],
    ['grain', 'pair', 'p1/s1'],
    ['irk', 'sky', ''],
    ['orkhon', 'sky', 'p1/s1/x'],
  ]) {
    assert.equal(restoreSelection(id, word, saved, tail).sign, -1)
  }
  assert.equal(restoreSelection('irk', 'sky', saved, 'p2/s1').layer, 0)
  assert.equal(restoreSelection('', '', 'ms/orkhon/sky').sign, -1)
  assert.equal(turkicSigns(regionOf(findObject('orkhon'), 'dark'))[0].value, '')
})
test('search matches signs, vocalized words, Unicode numbers and catalogue references', () => {
  const ids = (q) => findRegions(q).map((v) => v.id)
  for (const q of ['𐱅𐰭𐰼𐰃', 'u+10c2d']) {
    assert.deepEqual(ids(q).sort(), ['ms/irk/sky', 'ms/orkhon/sky'])
  }
  assert.equal(ids('tengri')[0], 'ms/orkhon/sky')
  assert.equal(ids('كِتَابِ')[0], 'ms/birmingham/book')
  assert.ok(ids('كتب').includes('ms/kitab/kutub'))
  assert.ok(ids('𒈗').includes('ms/nippur/king'))
  assert.equal(ids('Or.8212/161')[0], 'ms/irk/sky')
  for (const q of ['', '   ', 'U+110000', 'unmatched-0000']) assert.deepEqual(ids(q), [])
})

test('v1 notes and region records round trip together, without collapsing namesakes on different objects', () => {
  const legacy = {
    format: 'yazi-atlasi',
    version: 1,
    collection: '0.1.0',
    bookmarks: ['tengri'],
    notes: [{ id: 'tengri', text: '𐰃' }],
    attempts: [],
  }
  const regions = emptyJournal()
  regions.bookmarks = ['ms/irk/sky', 'ms/orkhon/sky']
  regions.notes = regions.bookmarks.map((id) => ({ id, text: '𐱅𐰭𐰼𐰃' }))
  regions.attempts.push({
    uid: 'region-01',
    id: 'ms/irk/sky',
    checkIndex: 0,
    at: 1700000000000,
    correct: true,
    assisted: false,
  })
  const combined = mergeBackup(parseBackup(legacy), parseBackup(regions))
  assert.deepEqual(combined.bookmarks, ['tengri', ...regions.bookmarks])
  assert.deepEqual(combined.notes, [...legacy.notes, ...regions.notes])
  assert.deepEqual(combined.attempts, regions.attempts)
  const restored = parseBackup(JSON.parse(JSON.stringify(combined)))
  assert.deepEqual(restored, combined)
  assert.deepEqual(mergeBackup(restored, regions), combined)
  assert.throws(() => parseBackup({ ...regions, bookmarks: ['ms/irk/invalid'] }))
  assert.throws(() =>
    parseBackup({ ...regions, attempts: [{ ...regions.attempts[0], checkIndex: 1 }] }),
  )
})

test('reviews require delayed recall at 1, 7 and 30 days and reset on assistance or error', () => {
  const day = 86400000
  const id = 'ms/irk/sky'
  const trials = [{ id: 'ms/orkhon/sky', correct: true, assisted: false, at: 1 }]
  const at = (n) => reviewState(trials, id, n * day)
  const record = (n, correct = true, assisted = false) =>
    trials.push({ id, correct, assisted, at: n * day })
  assert.deepEqual(at(1), { stage: 0, total: 0, due: false, next: 0 })
  record(1)
  record(1.5)
  assert.deepEqual(at(1.5), { stage: 1, total: 2, due: false, next: 2 * day })
  assert.equal(at(2).due, true)
  record(2)
  assert.deepEqual(at(8), { stage: 2, total: 3, due: false, next: 9 * day })
  record(9)
  assert.deepEqual(at(39), { stage: 3, total: 4, due: true, next: 39 * day })
  record(39)
  assert.equal(at(39).stage, 3)
  record(40, true, true)
  assert.deepEqual(at(40), { stage: 0, total: 6, due: true, next: 40 * day })
  record(40)
  record(41, false)
  assert.deepEqual(at(41), { stage: 0, total: 8, due: true, next: 41 * day })
})

test('camera preserves aspect ratio, clamps pan and zoom, and fits the union of target boxes', () => {
  const view = { width: 400, height: 300 }
  const base = dimensions(view, { width: 2000, height: 1000 })
  assert.deepEqual(base, { width: 400, height: 200 })
  assert.deepEqual(bounds(view, base, { x: 1000, y: -999, z: 2 }), { x: 200, y: -50, z: 2 })
  assert.deepEqual(bounds(view, base, { x: 100, y: 30, z: 0 }), { x: 0, y: 0, z: 1 })
  assert.equal(bounds(view, base, { x: 0, y: 0, z: 100 }).z, 18)
  const union = fitArea(
    view,
    base,
    [
      [0.25, 0.4, 0.05, 0.1],
      [0.7, 0.5, 0.05, 0.1],
    ],
    8,
    0.8,
  )
  assert.equal(union.z, 1.6)
  assert.ok(Math.abs(union.x) < 1e-6 && Math.abs(union.y) < 1e-6)
  assert.equal(fitArea(view, base, [[0.3, 0.3, 0.01, 0.01]], 6).z, 6)
})

test('the sky word has four right-to-left signs on paper and both stone plates', () => {
  for (const id of ['irk', 'orkhon']) {
    const o = findObject(id),
      r = regionOf(o, 'sky')
    assert.equal(r.glyph, '𐱅𐰭𐰼𐰃')
    for (const { image } of o.pages) {
      let right = 100
      for (let i = 0; i < 4; i++) {
        const box = signBounds(image, r, i)
        assert.ok(Math.abs(parseFloat(box.left) + parseFloat(box.width) - right) < 0.0001)
        assert.ok(parseFloat(box.width) > 10)
        right = parseFloat(box.left)
      }
      assert.equal(right, 0)
      if (image === 'orkhon-ink') assert.equal(signBounds(image, o.regions[0], 1), undefined)
    }
  }
})
test('different screen sizes keep the selected region visible and hide the answer during practice', () => {
  for (const view of [
    { width: 312, height: 250 },
    { width: 810, height: 495 },
  ]) {
    for (const o of objects)
      for (const [layer, page] of o.pages.entries()) {
        const base = dimensions(view, page)
        const all = firstView(view, base, o, layer, o.regions[0], true)
        for (const r of o.regions) {
          assert.deepEqual(firstView(view, base, o, layer, r, true), all)
          const [x, y, w, h] = r.boxes[layer]
          const camera = firstView(view, base, o, layer, r, false)
          const cx = (x + w / 2 - 0.5) * base.width * camera.z + camera.x
          const cy = (y + h / 2 - 0.5) * base.height * camera.z + camera.y
          assert.ok(Math.abs(cx) < view.width / 2 && Math.abs(cy) < view.height / 2, o.id + '/' + r.id)
        }
      }
  }
})

test('each exercise identifies one area even if a sign occurs twice', () => {
  for (const o of objects) {
    for (const lang of ['tr', 'en']) {
      const prompts = o.regions.map((r) => r.latin + ' · ' + r.gloss[lang])
      assert.equal(new Set(prompts).size, prompts.length, o.id + ' ' + lang)
    }
  }
})

test('both external manuscript records preserve reading links and suppress image drills', () => {
  assert.deepEqual(
    objects
      .filter((o) => !hasScan(o))
      .map((o) => o.id)
      .sort(),
    ['birmingham', 'taha'],
  )
  for (const { o, r } of entries.filter(({ o }) => !hasScan(o))) {
    assert.ok(r.glyph.trim())
    assert.equal(urlOf(o, r, true), '#/item/' + o.id + '/' + r.id)
    assert.equal(new URL(o.links.at(-1).url).host, 'commons.wikimedia.org')
  }
})
