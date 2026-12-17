import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rotation, leaves, leafById, leafResults, wordIndex, parallel } from '../src/leaves.ts'

test('new reading windows and targets fit their cited image', () => {
  assert.equal(new Set(leaves.map((d) => d.id)).size, 6)
  for (const d of leaves) {
    const [x, y, w, h] = d.view.split(' ').map(Number)
    assert.ok(x >= 0 && y >= 0 && x + w <= d.width && y + h <= d.height, d.id)
    for (const url of [d.catalog, d.source, ...(d.id === 'tugra' ? [] : [d.photo])])
      assert.equal(new URL(url).protocol, 'https:')
    for (const label of [d.language, d.date, d.title, d.note, d.meaning, ...d.words])
      assert.ok(label.tr && label.en)
    for (const {
      box: [l, t, a, b],
      latin,
    } of d.words) {
      assert.ok(
        latin && a > 0 && b > 0 && l >= x && t >= y && l + a <= x + w && t + b <= y + h,
        d.id + ' ' + latin,
      )
    }
    assert.equal(wordIndex(d, '-2'), 0)
    assert.equal(wordIndex(d, '999'), 0)
    assert.equal(wordIndex(d, '2'), 1)
  }
})
test('cross-language locations match the word, including after the Greek article', () => {
  assert.equal(parallel(leafById('greek'), 4), '#/leaf/latin/4')
  assert.equal(parallel(leafById('latin'), 3), '#/leaf/greek/5')
  assert.equal(leafResults('logos')[0].href, '#/leaf/greek/5')
  assert.equal(leafResults('sonmez')[0].href, '#/leaf/ottoman/2')
  assert.equal(leafResults('شريك')[0].href, '#/leaf/dinar/3')
  assert.deepEqual(leafResults(' '), [])
})
test('visits rotate the full selection without repeating the previous feature or the current reading', () => {
  const cycle = rotation('')
  assert.equal(cycle[0], 'tugra')
  assert.equal(rotation('tugra', 'rosetta')[0], 'greek')
  assert.equal(rotation('untrusted')[0], 'tugra')
  assert.equal(new Set(cycle).size, cycle.length)
  for (let i = 0; i < cycle.length; i++)
    assert.equal(rotation(cycle[i])[0], cycle[(i + 1) % cycle.length])
})
