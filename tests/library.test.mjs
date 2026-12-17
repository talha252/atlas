import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  works,
  periods,
  eraOf,
  browseUrl,
  counts,
  selectWorks,
  searchUrl,
  extraResults,
  decodeTerm,
} from '../src/library.ts'
import books from '../content/books.json' with { type: 'json' }
import shelf from '../content/shelf.json' with { type: 'json' }
import inventory from '../content/public-files.json' with { type: 'json' }

const collection = works()
test('the timeline includes all twenty entries, a printed heading and eleven editions exactly once', () => {
  assert.equal(collection.length, 32)
  assert.equal(new Set(collection.map((w) => w.href)).size, 32)
  assert.equal(collection.filter((w) => w.kind !== 'book').length, 20)
  assert.deepEqual(
    collection.map((w) => w.order),
    [
      -3100, -2112, -2090, -2045, -2041, -2041, -196, 568, 568, 701, 716, 732, 801, 901, 1496, 1555,
      1687, 1862, 1884, 1885, 1886, 1890, 1890, 1890, 1890, 1901, 1901, 1903, 1909, 1914, 1919,
      1921,
    ],
  )
  assert.deepEqual(
    periods.map((p) => collection.filter((w) => eraOf(w) === p).length),
    [7, 7, 3, 15],
  )
  for (const p of periods)
    assert.ok(collection.some((w) => w.id === p.cover && eraOf(w) === p && w.photo))
  for (const w of collection) {
    assert.ok(w.language.tr && w.language.en && w.title.en && w.title.tr && w.date.tr && w.date.en)
    assert.ok(w.href.startsWith('#/'))
    if (w.photo) assert.ok(Object.hasOwn(inventory, w.photo.slice(1)))
  }
  for (const b of books.focus)
    assert.equal(collection.find((w) => w.href === '#/discover/books/' + b.id).order, b.year)
  assert.match(collection.find((w) => w.id === 'birmingham').date.tr, /Parşömen/)
  assert.match(collection.find((w) => w.id === 'book-57943').date.en, /1880 facsimile/)
})
test('entry counts follow the installed catalogue and record blocks', () => {
  assert.equal(counts.groups, 13)
  assert.equal(
    counts.titles,
    'press/catalog.json.gz' in inventory ? books.total : books.sample.length,
  )
  assert.equal(counts.records, shelf.groups.some((g) => g.chunks.length) ? 224366 : 101)
})
test('date, language, term, material and period compose in either UI language', () => {
  const ids = (raw, kind = 'all', period = 'all') =>
    selectWorks(collection, kind, period, raw).map((w) => w.id)
  assert.deepEqual(ids('sumerce', 'stone', 'ancient'), [
    'nippur',
    'gudea',
    'cattle',
    'lambs',
    'mixed',
  ])
  assert.deepEqual(ids('eski turkce', 'ms', 'first'), ['irk'])
  assert.deepEqual(ids('old turkic', 'stone'), ['orkhon'])
  assert.deepEqual(ids('tengri'), ['orkhon'])
  assert.deepEqual(ids('sonmez'), ['ottoman'])
  assert.deepEqual(ids('P233915'), ['gudea'])
  assert.deepEqual(ids('Newton', 'book', 'ancient'), [])
  assert.deepEqual(ids('Newton 1687'), ['book-28233'])
  assert.deepEqual(ids('𐰀', 'stone'), ['orkhon'])
  assert.equal(extraResults('D4')[0].href, '#/practice/orkhon-e4')
  assert.equal(extraResults('31935')[0].href, '#/discover/books/31935')
  assert.equal(extraResults('P233915')[0].href, '#/discover')
})
test('fragment links carry searches across scopes and keep prior routes', () => {
  assert.equal(browseUrl(), '#/collection')
  assert.equal(browseUrl('ms'), '#/collection/ms')
  assert.equal(searchUrl('books', ''), '#/discover/books')
  for (const term of ['𐰀', 'a / b?#', 'مُحَمَّد', 'İstiklâl', '100%']) {
    for (const link of [
      searchUrl('archive', term),
      searchUrl('books', term),
      browseUrl('all', 'first', term),
    ]) {
      assert.equal(link.split('/').length, 5)
      assert.equal(decodeTerm(link.split('/').at(-1)), term)
    }
  }
  assert.equal(decodeTerm('%E1%'), '')
  assert.doesNotThrow(() => searchUrl('archive', 'a'.repeat(159) + '𐰀'))
})
