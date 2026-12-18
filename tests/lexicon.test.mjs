import test from 'node:test'
import assert from 'node:assert/strict'
import lexicon from '../content/lexicon.json' with { type: 'json' }
import { headwords, occurrences, lookup, searchWords } from '../src/lexicon.ts'
import { lines, readingLines } from '../src/linePractice.ts'
import { extraResults, works, savedDocument } from '../src/library.ts'
import { inspectSigns } from '../src/signReading.ts'
import { stripUrl } from '../src/inscription.ts'

test('all 244 contexts have bilingual notes, sign values, sources and matched syllables', () => {
  assert.deepEqual(lines.map((l) => l.words.length), [12, 6, 4, 4])
  assert.deepEqual(readingLines.map((l) => l.words.length), [12, 19, 29, 39, 31, 33, 25, 28, 28])
  assert.equal(occurrences.length, 244)
  assert.equal(headwords.size, 113)
  assert.equal(new Set(occurrences.map((hit) => hit.form)).size, 148)
  assert.equal(new Set(occurrences.map((hit) => hit.word.r.latin)).size, 146)
  assert.deepEqual(occurrences.map((r) => r.id).sort(), Object.keys(lexicon).sort())
  let signCount = 0
  for (const hit of occurrences) {
    const { line, word, id, entry, pronunciation } = hit
    assert.equal(lookup(word), hit)
    assert.ok(headwords.get(entry.lemma).includes(hit))
    assert.ok(entry.parse && line.source.url && line.other.url, id)
    if (entry.reference) assert.equal(new URL(entry.reference).protocol, 'https:')
    for (const key of ['tr', 'en']) {
      for (const field of [entry.pos, entry.grammar, word.r.gloss, word.r.explain, line.translation])
        assert.ok(field[key].trim().length, id)
    }
    assert.equal(pronunciation.replaceAll('·', ''), word.r.latin, id)
    const signs = inspectSigns(word.r, line)
    signCount += signs.length
    assert.equal(signs.length, word.chunks.length, id)
    assert.ok(signs.every((s) => s.name && s.value && s.reading), id)
    const reading = word.editorial?.replace(/⟨[^⟩]+⟩/g, '').replace(/[\[\]]/g, '') ?? word.r.latin
    assert.equal(word.units.replace(/[ ()]/g, ''), reading.replaceAll(' ', ''), id)
    assert.equal(savedDocument(works(), stripUrl(line, word.r)).href, stripUrl(line, word.r))
  }
  assert.equal(signCount, 1013)
})

test('related inflections share a headword and retain context, surface and physical position', () => {
  const forms = (key) => headwords.get(key).map(({form, number}) => [form, number])
  assert.deepEqual(forms('buluŋ'), [['buluŋ', 2], ['buluŋdakı', 9]])
  assert.deepEqual(forms('oğul'), [['oğlı', 11], ['oğlınta', 14], ['oğlıtı', 3], ['oğlı', 14], ['oğlın', 9], ['oğlın', 14]])
  const [first, second] = headwords.get('üze')
  assert.notEqual(first.entry.pos.tr, second.entry.pos.tr)
  assert.notEqual(first.entry.grammar.en, second.entry.grammar.en)
  assert.equal(headwords.get('törü')[0].form, 'tör[üs]in')
})

test('dictionary accepts normalized input, variant readings, script and meanings', () => {
  for (const [q, form] of [
    ['TENGRI','teŋri'], ['𐰉𐰆𐰞𐰭','buluŋ'], ['boling','buluŋ'], ['BULUNGDAKI','buluŋdakı'],
    ['quarter','buluŋ'], ['bucak','buluŋ'], ['töre','tör[üs]in'], ['temir kapığ','temir kapığka'],
    ['tör[üs]in','tör[üs]in'], ['kıl-','kılmış'],
  ]) assert.equal(searchWords(q)[0].form, form, q)
  assert.equal(searchWords('xyzzy').length, 0)
  assert.equal(searchWords('...').length, 0)
  assert.equal(searchWords('').length, 244)
  assert.equal(extraResults('D2')[0].href, '#/line/orkhon-e2/four')
  assert.equal(extraResults('bolıŋ')[0].href, '#/line/orkhon-e2/direction')
  assert.equal(extraResults('buluŋdakı')[0].href, '#/line/orkhon-e2/quarters')
})
