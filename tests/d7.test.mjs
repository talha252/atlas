import test from 'node:test'
import assert from 'node:assert/strict'
import { searchWords, contextOf, vowelPair } from '../src/lexicon.ts'
import { documentPosition, stripPlace, stripUrl, plateStrip } from '../src/inscription.ts'
import { uncertain, formKey, recallUrl, fromPosition, learningReport, eventSource } from '../src/learning.ts'
import { parseLearning } from '../src/learningEvents.ts'
import { lines, compareReading } from '../src/linePractice.ts'
import { extraResults, savedDocument, selectWorks, works } from '../src/library.ts'
import { eastRows } from '../src/researchData.ts'
import { inspectSigns } from '../src/signReading.ts'

const row = searchWords('D7')
const first = '#/line/orkhon-e7/enthroned'
const previous = '#/line/orkhon-e6/let-go'
const last = '#/line/orkhon-e7/to-khagan'

test('the sentence continues across 188/189 and stops four groups into E7', () => {
  assert.equal(documentPosition(stripPlace(previous)).next.href, first)
  assert.equal(documentPosition(stripPlace(first)).previous.href, previous)
  assert.equal(documentPosition(stripPlace(first)).number, 189)
  assert.equal(documentPosition(stripPlace(last)).number, 216)
  assert.equal(documentPosition(stripPlace(last)).next.href, '#/line/orkhon-e8/submitted')
  assert.equal(row[0].line.trailing, '…')
  assert.deepEqual(row[0].line.stops, [4, 16])
  assert.deepEqual(row[0].line.clauseBreaks, [21])
  assert.equal(contextOf(row[3]).after, '')
  assert.equal(contextOf(row[4]).before, '')
  assert.equal(contextOf(row[21]).before, '')
  assert.equal(row[3].word.r.glyph, stripPlace(previous).line.words.at(-1).r.glyph)
  assert.equal(lines.some((l) => l.id === 'orkhon-e7'), false)
})

test('E7 agrees across the transcription, catalogue, dictionary, reader, plate and word history', () => {
  assert.equal(row.length, 28)
  assert.deepEqual(searchWords('KT E7'), row)
  assert.equal(new Set(row.map((h) => h.entry.lemma)).size, 17)
  assert.equal(extraResults('D7')[0].href, first)
  assert.equal(selectWorks(works(), 'all', 'all', 'E7 yituru')[0].href, '#/line/orkhon-e7/losing-ruler')
  const plate = eastRows[6]
  assert.equal(plate.row, 7)
  assert.equal(plate.plate, 34)
  assert.equal(plate.words.length, 28)
  assert.equal(plateStrip(row[0].line, 0).page.image, 'orkhon-east')
  assert.equal(new URL(row[0].line.source.url).hash, '#page=22')
  assert.equal(row[0].line.other.label, 'Türk Bitig · D7')
  const catalogue = works()
  for (const [i, hit] of row.entries()) {
    assert.equal(plate.words[i].hit, hit)
    assert.equal(fromPosition('7', String(i+1)), hit)
    assert.equal(recallUrl(hit), '#/recall/7/' + (i+1))
    const href = stripUrl(hit.line, hit.word.r)
    assert.equal(savedDocument(catalogue, href).href, href)
    assert.equal(documentPosition(stripPlace(href)).number, i+189)
    const event = parseLearning({ kind: 'read', id: hit.id, uid: 'e7-' + i, at: i+1, layer: 0, sign: -1, mask: 15 })
    assert.equal(eventSource(event), href)
    assert.ok(hit.entry.reference.startsWith('https://'))
  }
})

test('one spoken form can have two spellings without creating a phantom sign', () => {
  const children = searchWords('D7 oğlın')
  assert.deepEqual(children.map((h) => h.number), [9, 14])
  assert.equal(formKey(children[0]), formKey(children[1]))
  for (const h of children) {
    const pair = vowelPair(h)
    assert.equal(pair.index, 3)
    assert.equal(pair.long, row[8])
    assert.equal(pair.short, row[13])
    assert.equal(Array.from(pair.long.word.r.glyph)[pair.index], '𐰃')
    assert.ok(uncertain(h, 0))
  }
  assert.equal(row[8].word.chunks.length, 5)
  assert.equal(row[13].word.chunks.length, 4)
  assert.equal(stripPlace('#/line/orkhon-e7/female-child/p1/s5'), undefined)
  assert.equal(vowelPair(row[3]), undefined)
  assert.equal(vowelPair(searchWords('D5')[18]).short.number, 29)
  assert.deepEqual(searchWords('E7 𐰆𐰍𐰞𐰃𐰤').map((h) => h.number), [9])
})

test('E7 variants, combined letters and disputed readings retain their written limits', () => {
  for (const [i, variant] of [[11, 'boldı'], [12, 'işilik'], [16, 'boldı'], [17, 'türk'], [21, 'ıtı']]) {
    assert.equal(compareReading(variant, row[i-1].word), 'variant')
  }
  const elt = inspectSigns(row[10].word.r, row[10].line)[2]
  assert.equal(elt.name, 'OLD TURKIC LETTER ORKHON ELT')
  assert.equal(elt.reading, 'lt')
  assert.equal(row[20].word.chunks.length, 3)
  assert.equal(row[20].word.units, 'ı t(t) ı')
  for (const i of [1, 8, 9, 12, 13, 14, 15, 16, 21, 22, 27]) assert.ok(uncertain(row[i-1], 0))
  const logs = [9,14,21,22].map((i) => parseLearning({kind:'recall',uid:'read-'+i,id:row[i-1].id,at:i*86400000,
    layer:0,input:row[i-1].form,hints:0,retry:false,prior:null,step:''}))
  const report = learningReport(logs)
  for (const event of logs) {
    const form = report.byForm.get(formKey(row.find((h) => h.id === event.id)))
    assert.equal(form.evidence.get(event.uid), 'uncertain')
    assert.equal(form.successes, 0)
  }
})
