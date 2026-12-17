import test from 'node:test'
import assert from 'node:assert/strict'
import graph from '../content/roots.json' with { type: 'json' }
import collection from '../content/collection.json' with { type: 'json' }
import { parseBackup, mergeBackup, emptyJournal } from '../src/journal.ts'
import {
  canDisplay,
  defaultScope,
  explanationFor,
  links,
  linkedNote,
  linksInNote,
  lookup,
  ordering,
  publicationIncluded,
  readingIndex,
  searchWords,
  trace,
  validTarget,
  viewOf,
  word,
  words,
} from '../src/roots.ts'

test('every relationship is drawn once and has bilingual evidence', () => {
  const ids = [...words, ...links].map((w) => w.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(links.length, 15)
  const catalog = { ...collection.sources, ...graph.sources }
  const cases = Object.entries(ordering).flatMap(([view, rows]) =>
    rows.flatMap((row) => row.slice(1).map((to, i) => [view, row[i], to])),
  )
  assert.deepEqual(cases.sort(), links.map((e) => [e.view, e.from, e.to]).sort())
  for (const e of links) {
    assert.match(e.id, /^C-\d{3}$/)
    assert.ok(word(e.from) && word(e.to))
    assert.equal(viewOf(e.from), e.view)
    assert.equal(viewOf(e.to), e.view)
    assert.ok(e.explanation.tr.trim() && e.explanation.en.trim() && e.refs.length)
    for (const id of e.refs) {
      const source = catalog[id]
      assert.ok(source?.locator && source.family, id)
      assert.equal(new URL(source.url).protocol, 'https:')
    }
  }
})
test('borrowings, inflections and comparisons follow separate paths', () => {
  assert.deepEqual(trace('mektep'), ['root', 'maktab', 'mektep'])
  assert.deepEqual(trace('C-027'), ['root', 'kitab', 'kitap'])
  assert.deepEqual(trace('C-034'), ['lemma', 'kitabi', 'kahf'])
  assert.deepEqual(trace('C-035'), ['mekteb', 'redhouse', 'istanbul'])
  assert.deepEqual(trace('ktaba'), ['letters', 'ktaba'])
  assert.equal(lookup('C-033').type, 'inflection')
  assert.deepEqual(
    links.filter((l) => l.view === 'compare').map((e) => e.type),
    Array(3).fill('comparison'),
  )
})
test('records start with the relevant evidence and open the correct reading token', () => {
  assert.equal(explanationFor('mekteb', defaultScope)?.id, 'C-025')
  assert.equal(explanationFor('lemma', defaultScope)?.id, 'C-033')
  assert.equal(explanationFor('C-035', defaultScope)?.id, 'C-035')
  assert.equal(explanationFor('root', defaultScope), undefined)
  assert.equal(readingIndex('kitabi', 'kitabi', 1), 0)
  assert.equal(readingIndex('mektep', 'C-025', 2), 1)
  assert.equal(readingIndex('mektep', '', 2), 2)
})
test('1800 and explicit exclusion remove the two publication links and preserve origin', () => {
  for (const scope of [
    { cut: 1800, exclude: false },
    { cut: 1890, exclude: true },
  ]) {
    assert.equal(publicationIncluded(scope), false)
    assert.deepEqual(
      links
        .filter((e) => !canDisplay(e.id, scope))
        .map((e) => e.id)
        .sort(),
      ['C-025', 'C-035'],
    )
    for (const name of ['mekteb', 'redhouse', 'istanbul']) {
      assert.equal(canDisplay(name, scope), false)
      assert.equal(explanationFor(name, scope), undefined)
    }
    assert.equal(explanationFor('mektep', scope)?.id, 'C-026')
    assert.ok(explanationFor('mektep', scope).refs.includes('tdk'))
  }
  assert.ok(publicationIncluded(defaultScope))
  assert.ok(links.every((l) => canDisplay(l.id, defaultScope)))
})
test('Arabic, Ottoman, pointed and unpointed Hebrew and Aramaic search', () => {
  assert.deepEqual(
    searchWords('مكتب')
      .map((w) => w.id)
      .sort(),
    ['maktab', 'mekteb'],
  )
  for (const [query, id] of [
    ['مَكْتَب', 'maktab'],
    ['כתב', 'ketav'],
    ['כְּתָב', 'ketav'],
    ['כְּתָבָא', 'ktaba'],
    ['כתבא', 'ktaba'],
    ['K–T–B', 'root'],
    ['Ester 4:8', 'ketav'],
    ['kitābi', 'kitabi'],
    ['kitabı', 'kitap'],
  ]) {
    assert.equal(searchWords(query)[0].id, id, query)
  }
  assert.deepEqual(searchWords('   '), [])
})
test('the suffix control uses Turkish inflection for each loan', () => {
  assert.deepEqual(Object.fromEntries(words.filter((w) => w.suffix).map((w) => [w.latin, w.suffix])), {
    kitap: 'kitabı',
    mektep: 'mektebi',
    kâtip: 'kâtibi',
    mektup: 'mektubu',
  })
})
test('word links are constrained to known identifiers in v0.1.0 backups', () => {
  const original = {
    format: 'yazi-atlasi',
    version: 1,
    collection: '0.1.0',
    bookmarks: ['kitabi'],
    notes: [{ id: 'kitabi', text: 'كِتَابِ' }],
    attempts: [
      { uid: 'old01', id: 'kitabi', checkIndex: 0, correct: true, assisted: false, at: 1780000000000 },
    ],
  }
  const recovered = parseBackup(original)
  assert.deepEqual(recovered, original)
  const withGraph = emptyJournal()
  withGraph.notes.push({
    id: linkedNote('C-031'),
    text: '[#/words/C-031] כְּתָב [#/words/C-031] [#/words/unknown] [#/words/../../address] [#/words/kitabi]',
  })
  const merged = mergeBackup(recovered, parseBackup(withGraph))
  assert.deepEqual(mergeBackup(merged, parseBackup(withGraph)), merged)
  assert.deepEqual(linksInNote(merged.notes[1].text), ['C-031', 'kitabi'])
  assert.equal(merged.attempts.length, 1)
  assert.equal(validTarget('constructor'), false)
  assert.equal(linkedNote('C-031'), 'kitabi')
  assert.equal(linkedNote('C-035'), 'mektep')
  assert.throws(() => parseBackup({ ...original, collection: 'unknown' }))
})
