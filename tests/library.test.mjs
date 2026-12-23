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
  previousReading,
  savedDocument,
  decodeTerm,
} from '../src/library.ts'
import books from '../content/books.json' with { type: 'json' }
import shelf from '../content/shelf.json' with { type: 'json' }
import inventory from '../content/public-files.json' with { type: 'json' }
import { remember } from '../src/readingPlace.ts'

const collection = works()
test('the timeline includes all twenty entries, a printed heading and twelve editions exactly once', () => {
  assert.equal(collection.length, 33)
  assert.equal(new Set(collection.map((w) => w.href)).size, 33)
  assert.equal(collection.filter((w) => w.kind !== 'book').length, 20)
  assert.deepEqual(
    collection.map((w) => w.order),
    [
      -3100, -2112, -2090, -2045, -2041, -2041, -401, -196, 568, 568, 701, 716, 732, 801, 901, 1496, 1555,
      1687, 1862, 1884, 1885, 1886, 1890, 1890, 1890, 1890, 1901, 1901, 1903, 1909, 1914, 1919,
      1921,
    ],
  )
  assert.deepEqual(
    periods.map((p) => collection.filter((w) => eraOf(w) === p).length),
    [8, 7, 3, 15],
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
  assert.equal(extraResults('D4')[0].href, '#/line/orkhon-e4/kergek')
  assert.equal(extraResults('31935')[0].href, '#/discover/books/31935')
  assert.equal(extraResults('P233915')[0].href, '#/discover')
})
test('the collection and global search reach the same line or exact word', () => {
  assert.equal(collection.find((w) => w.id === 'orkhon').href, '#/line/orkhon/above')
  for (const [q, path] of [
    ['D4', 'orkhon-e4/kergek'],
    ['E5 erinç', 'orkhon-e5/surely-first'],
    ['KT D5 yablak', 'orkhon-e5/bad-rulers'],
    ['bodun', 'orkhon-e4/peoples'],
    ['E5', 'orkhon-e5/became-first'],
    ['oğlıtı', 'orkhon-e5/sons'],
    ['𐰇𐰭𐰼𐰀', 'orkhon-e4/eastward'],
    ['biliğsiz', 'orkhon-e5/unwise-rulers'],
    ['KT D3', 'orkhon-e3/idi'],
    ['oksuz', 'orkhon-e3/clanless'],
    ['buyrukı', 'orkhon-e3/officials'],
    ['tengri', 'orkhon/sky'],
    ['bil⟨g⟩e', 'orkhon-e3/wise'],
    ['alp', 'orkhon-e3/brave'],
    ['sigitci', 'orkhon-e4/lamenter'],
    ['𐰇𐰔𐰀', 'orkhon/above'],
    ['erinç', 'orkhon-e3/surely-wise'],
  ]) {
    assert.equal(extraResults(q)[0].href, '#/line/' + path, q)
    const card = selectWorks(collection, 'stone', 'first', q).find((w) => w.id === 'orkhon')
    assert.equal(card.href, '#/line/' + path, q)
  }
})
test('the last document survives exercises, including on older installs, without trusting stored URLs', () => {
  const line = '#/line/orkhon/sky/p2/s4'
  const read = (last, saved = '', prior = '', strip = '') =>
    previousReading(collection, last, saved, prior, strip)?.href
  assert.equal(read(''), undefined)
  assert.equal(read(line), line)
  assert.equal(read('#/practice/orkhon', '', line), line)
  assert.equal(read('#/course', '', '', line), line)
  assert.equal(read('#/independent', 'ms/orkhon/sky/p2/s4', '#/home'), '#/item/orkhon/sky/p2/s4')
  assert.equal(read('#/home', 'ms/orkhon-e5/ruler'), '#/item/orkhon-e5/ruler')
  assert.equal(read('#/focus/irk/sky/4'), '#/focus/irk/sky/4')
  assert.equal(read('#/leaf/greek', '', line), '#/leaf/greek/1')
  assert.equal(read('#/discover/books/31935/2'), '#/discover/books/31935/2')
  for (const path of [
    'https://example.com/', 'javascript:alert(1)', '#/line/orkhon/sky/p2/s7', '#/focus/irk/sky/99',
    '#/discover/books/31935/999999', '#/discover/books/31935/2/extra', '#/leaf/unknown',
  ]) {
    assert.equal(savedDocument(collection, path), undefined)
    assert.equal(read(path, '', path, line), line)
  }
  assert.equal(read('#/home', 'ms/orkhon/sky/p2/s9999'), undefined)
})
test('cover resumes the last selection while an exact search overrides its word', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map()
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) },
    })
    const last = '#/line/orkhon/sky/p2/s4'
    remember('strip.last', last)
    remember('strip.orkhon', last)
    assert.equal(works().find((w) => w.id === 'orkhon').href, last)
    assert.equal(extraResults('D1')[0].href, last)
    assert.equal(extraResults('üze')[0].href, '#/line/orkhon/above/p2')
    assert.equal(extraResults('D3')[0].href, '#/line/orkhon-e3/idi')
    assert.equal(works().find((w) => w.id === 'orkhon').href, last)
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  }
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
