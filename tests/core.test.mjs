import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { families, matches, normalize } from '../src/search.ts'

const { cases, sources } = JSON.parse(
  readFileSync(new URL('../content/collection.json', import.meta.url), 'utf8'),
)
const get = (id) => cases.find((c) => c.id === id)
const find = (query) => matches(cases, query).map((c) => c.id)

test('each pilot case has a stable ID, source locators and assessed examples', () => {
  assert.equal(new Set(cases.map((c) => c.id)).size, cases.length)
  for (const id of ['aga', 'tengri', 'kitabi', 'mektep']) assert.ok(get(id), id)
  for (const c of cases) {
    assert.ok(c.tokens.length > 0 && c.checks.length > 0, c.id)
    for (const key of c.refs) {
      assert.equal(new URL(sources[key].url).protocol, 'https:')
      assert.ok(sources[key].locator.trim() && sources[key].family.trim(), key)
    }
    for (const item of [...c.tokens, ...c.checks]) {
      assert.ok(c.refs.includes(item.ref), c.id + ' missing reference ' + item.ref)
    }
    for (const check of c.checks) {
      assert.ok(
        Number.isInteger(check.correct) && check.correct >= 0 && check.correct < check.choices.length,
        c.id,
      )
      assert.ok(check.choices.length >= 2)
      for (const lang of ['tr', 'en']) {
        const answers = check.choices.map((choice) => choice[lang].trim())
        assert.ok(answers.every(Boolean))
        assert.equal(new Set(answers).size, answers.length)
        assert.ok(check.question[lang].trim() && check.explanation[lang].trim())
      }
    }
  }
})

test('search folds diacritics and punctuation without modifying source forms', () => {
  const original = structuredClone(cases)
  assert.equal(normalize(' İSTANBUL '), normalize('Istanbul'))
  assert.equal(normalize('tanrı'), normalize('TANRI'))
  assert.equal(normalize('kiš'), normalize('kis\u030c'))
  assert.equal(normalize('مَكْتَب'), normalize('مكتب'))
  assert.equal(normalize('K–T–B'), 'ktb')
  assert.equal(normalize('teŋri'), 'tengri')
  for (const [query, id] of [
    ['gilgamesh', 'aga'],
    ['GILGAMIŞ', 'aga'],
    ['U+121A0', 'aga'],
    ['𐱅𐰭𐰼𐰃', 'tengri'],
    ['u+10c03', 'tengri'],
    ['KÜL TİGİN', 'tengri'],
    ['18:27:6', 'kitabi'],
    ['كِتَابِ', 'kitabi'],
    ['Redhouse', 'mektep'],
    ['مكتب', 'mektep'],
  ])
    assert.equal(find(query)[0], id, query)
  assert.deepEqual(new Set(find('K-T-B')), new Set(['mektep', 'kitabi']))
  assert.deepEqual(cases, original)
})

test('empty input preserves order and invalid terms do not select a fallback', () => {
  assert.deepEqual(
    find('   '),
    cases.map((c) => c.id),
  )
  for (const q of ['---', 'U+110000', 'no-such-passage']) assert.deepEqual(find(q), [])
})

test('a direct match ranks ahead of a prefix and an interior match', () => {
  const entries = ['xzztest', 'zztestx', 'zztest'].map((key) => ({ ...get('aga'), keywords: [key] }))
  assert.deepEqual(matches(entries, 'zztest'), [entries[2], entries[1], entries[0]])
})

test('the last Orkhon sign has code point range [3,4) and UTF-16 range [6,8)', () => {
  const signs = get('tengri').tokens.map((token) => token.glyph)
  assert.deepEqual(signs, Array.from('𐱅𐰭𐰼𐰃'))
  const word = signs.join('')
  assert.equal(Array.from(word).length, 4)
  assert.equal(word.length, 8)
  assert.equal(word.slice(6, 8), signs[3])
  assert.equal(signs[3].codePointAt(0), 0x10c03)
  assert.deepEqual(new TextDecoder().decode(new TextEncoder().encode(word)), word)
})

test('the publication cutoff is inclusive and a mirror adds no independent evidence', () => {
  const refs = get('mektep').refs.map((id) => sources[id])
  const redhouse = 'REDHOUSE-1890'
  const withMirror = [...refs, { ...sources.redhouse, label: 'Mirror' }]
  assert.deepEqual(families(refs, 1800), [])
  assert.deepEqual(families(refs, 1889), [])
  assert.deepEqual(families(refs, 1890), [redhouse])
  assert.deepEqual(families(withMirror, 1890), [redhouse])
  assert.deepEqual(families(withMirror, 1890, [redhouse]), [])
  assert.deepEqual(families([sources.tdk], 1890), [])
  assert.ok(refs.includes(sources.tdk) && sources.tdk.family !== redhouse)
  assert.deepEqual(get('mektep').places, ['istanbul'])
})
