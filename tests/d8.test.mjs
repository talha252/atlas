import test from 'node:test'
import assert from 'node:assert/strict'
import { contextOf, searchWords } from '../src/lexicon.ts'
import { compareReading, lines } from '../src/linePractice.ts'
import { documentPosition, plateStrip, stripPlace, stripUrl } from '../src/inscription.ts'
import { extraResults, savedDocument, selectWorks, works } from '../src/library.ts'
import { eastRows } from '../src/researchData.ts'
import { inspectSigns } from '../src/signReading.ts'
import { eventSource, formKey, fromPosition, recallUrl, uncertain } from '../src/learning.ts'
import { parseLearning } from '../src/learningEvents.ts'

const row = searchWords('KT E8')
const first = '#/line/orkhon-e8/submitted'
const last = '#/line/orkhon-e8/all'

test('E8 completes the E7 sentence and leaves the next one open without inventing an E9 target', () => {
  const start = documentPosition(stripPlace(first))
  const end = documentPosition(stripPlace(last))
  assert.equal(start.previous.href, '#/line/orkhon-e7/to-khagan')
  assert.equal(start.previous.crossing, true)
  assert.equal(start.number, 217)
  assert.equal(end.number, 244)
  assert.equal(end.next, undefined)
  assert.equal(row[0].line.trailing, '…')
  assert.equal(contextOf(row[0]).after, '')
  assert.equal(contextOf(row[1]).before, '')
  assert.equal(contextOf(row[5]).after, '')
  assert.equal(contextOf(row[19]).before, '')
  assert.equal(contextOf(row[25]).before, '')
  assert.equal(lines.some((line) => line.id === 'orkhon-e8'), false)
})

test('the 28 E8 groups retain their identities in the dictionary, catalogue, plate and history', () => {
  assert.equal(row.length, 28)
  assert.deepEqual(searchWords('D8'), row)
  assert.equal(new Set(row.map((h) => h.entry.lemma)).size, 22)
  assert.equal(extraResults('D8')[0].href, first)
  const catalogue = works()
  assert.equal(selectWorks(catalogue, 'all', 'all', 'E8 kurigaru')[0].href, '#/line/orkhon-e8/west')
  const plate = eastRows[7]
  assert.equal(plate.plate, 33)
  assert.equal(plate.words.length, 28)
  assert.deepEqual(plate.words[0].box.map(Math.round), [8668, 4583, 319, 110])
  assert.deepEqual(plate.words.at(-1).box.map(Math.round), [1302, 4694, 229, 119])
  const line = row[0].line
  assert.equal(new URL(line.source.url).hash, '#page=22')
  assert.equal(line.other.label, 'Türk Bitig · D8')
  const { boxes, page } = plateStrip(line, 0)
  assert.equal(page.image, 'orkhon-east')
  assert.ok(boxes.flatMap((b) => b.signs).every((s) => !s.bounds))
  for (const [i, hit] of row.entries()) {
    assert.equal(plate.words[i].hit, hit)
    assert.equal(fromPosition('8', String(i + 1)), hit)
    assert.equal(recallUrl(hit), '#/recall/8/' + (i + 1))
    const sign = hit.word.chunks.length - 1
    const href = stripUrl(line, hit.word.r, 0, sign)
    assert.equal(savedDocument(catalogue, href).href, href)
    const event = parseLearning({ kind: 'read', id: hit.id, uid: 'e8-' + i, at: i + 1, layer: 0, sign, mask: 15 })
    assert.equal(eventSource(event), href)
  }
  for (const n of [1, 2, 3, 4, 5, 12, 14, 16, 25, 26, 27, 28]) assert.ok(uncertain(row[n - 1], 0))
})

test('one written group for the Iron Gate preserves the distinct r signs in E2 and E8', () => {
  const older = searchWords('D2 temir kapığ')[0]
  const later = row[15]
  assert.equal(formKey(older), formKey(later))
  assert.equal(later.form, 'temir kapığka')
  const signs = [older, later].map((hit) => inspectSigns(hit.word.r, hit.line))
  assert.deepEqual(signs.map((s) => [s[2].glyph, s[2].value]), [['𐰺', 'r¹'], ['𐰼', 'r²']])
  assert.equal(signs[1].length, 8)
  assert.equal(stripPlace('#/line/orkhon-e8/iron-gate/p1/s9'), undefined)
  assert.equal(compareReading('temirkapıgka', later.word), 'variant')
  assert.equal(compareReading('temir kapigka', later.word), 'keyboard')
  assert.equal(compareReading('temir kapığka', later.word), 'exact')
})

test('the same written birmiş distinguishes giving from three auxiliary uses', () => {
  const giving = searchWords('E8 birmiş')
  assert.deepEqual(giving.map((hit) => hit.number), [6, 14, 19, 25])
  assert.deepEqual(giving.map((hit) => contextOf(hit).before), ['işiğ küçüğ', 'teği süleyü', 'teği süleyü', 'törüsin alı'])
  assert.deepEqual([...new Set(giving.map(formKey))], ['bir-/birmiş'])
  assert.deepEqual(searchWords('D8 𐰋𐰃𐰼𐰢𐰾'), giving)
  for (const lang of ['tr', 'en']) {
    for (const aux of giving.slice(1)) {
      assert.notEqual(giving[0].entry.pos[lang], aux.entry.pos[lang])
      assert.notEqual(giving[0].entry.grammar[lang], aux.entry.grammar[lang])
    }
  }
  assert.deepEqual(searchWords('D8 kağanka').map((hit) => contextOf(hit).after), ['teği', 'ilin'])
})
