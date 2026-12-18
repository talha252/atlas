import test from 'node:test'
import assert from 'node:assert/strict'
import { lines, readingLines, progressKey, restoreProgress } from '../src/linePractice.ts'
import { contextOf, headwords, lookup, searchWords } from '../src/lexicon.ts'
import { documentPosition, plateStrip, stripPlace, stripUrl, transcription } from '../src/inscription.ts'
import { findObject, signBounds, turkicSigns } from '../src/facsimiles.ts'
import { readingPlace } from '../src/readingPlace.ts'

const id = 'orkhon-e3'
const line = readingLines.find((l) => l.id === id)
const drill = lines.find((l) => l.id === id)
const oldOrder = ['wise', 'ruler-1', 'were-1', 'brave', 'ruler-2', 'were-2']

test('E3 runs in a single block between the exact last word of E2 and first word of E4', () => {
  assert.equal(readingLines.filter((l) => l.reference === line.reference).length, 1)
  assert.equal(findObject(id), line.o)
  const row = searchWords('E3')
  const addresses = ['#/line/orkhon-e2/between', ...row.map((r) => '#/line/' + r.id), '#/line/orkhon-e4/kergek']
  assert.equal(row.length, 39)
  for (const [i, hit] of row.entries()) {
    assert.equal(hit.number, i + 1)
    assert.equal(hit.word, line.words[i])
    const pos = documentPosition(stripPlace(addresses[i + 1]))
    assert.equal(pos.number, 61 + i)
    assert.equal(pos.next.href, addresses[i + 2])
    assert.equal(pos.previous.href, addresses[i])
    assert.equal(pos.next.crossing, i === 38)
    assert.equal(pos.previous.crossing, i === 0)
  }
  assert.equal(row[0].form, 'idi')
  assert.equal(row.at(-1).id, 'orkhon-e3/thus-end')
  assert.equal(documentPosition(stripPlace(addresses[0])).next.href, addresses[1])
  assert.equal(documentPosition(stripPlace(addresses.at(-1))).previous.href, addresses.at(-2))
})

test('the old six-word session and every E3 deep link still select the same traces on XVIII', () => {
  assert.equal(progressKey(drill), 'ya.line.orkhon-e3.v1')
  const saved = { order: oldOrder, position: 1, hints: 0, sign: -1, plate: 0, draft: 'kağ',
    attempts: [{ id: 'wise', input: 'bilge', hints: 0, plate: 0 }], first: [] }
  assert.deepEqual(restoreProgress(JSON.stringify(saved), drill), saved)
  assert.deepEqual(drill.words.map((w) => w.id), oldOrder)
  const old = plateStrip(drill, 0)
  const wide = plateStrip(line, 0)
  assert.equal(old.page.image, 'orkhon')
  assert.equal(wide.page.image, 'orkhon-east')
  for (const [i, box] of old.boxes.entries()) {
    const full = wide.boxes[i + 7]
    assert.equal(full.word.id, box.word.id)
    assert.ok(Math.abs(full.x + 1100 - box.x - 6090) < 0.001)
    assert.equal(full.y, box.y)
    assert.ok(Math.abs(full.width - box.width) < 0.001)
    assert.equal(full.height, box.height)
    for (const sign of box.signs) {
      const url = stripUrl(drill, box.word.r, 0, sign.index)
      assert.equal(stripPlace(url).index, i + 7)
      assert.equal(readingPlace(line.o, url.replace('/line/', '/item/')).r, full.word.r)
      assert.deepEqual(sign.bounds, signBounds(wide.page.image, full.word.r, sign.index))
    }
  }
})

test('editorial additions never create a written position or an extra dictionary occurrence', () => {
  const parts = transcription(line)
  assert.deepEqual(parts.flatMap((w, i) => w.supply ? [i + 1] : []), [4])
  assert.equal(parts[3].supply.form, '⟨iti⟩')
  assert.equal(searchWords('iti')[0].id, parts[3].supply.compare)
  assert.equal(stripPlace('#/line/orkhon-e3/iti'), undefined)
  assert.equal(parts[7].text, 'bil⟨g⟩e')
  assert.equal(parts[15].text, 'bilge')
  assert.equal(turkicSigns(parts[7].word.r).length, 4)
  assert.equal(turkicSigns(parts[15].word.r).length, 5)
  assert.equal(turkicSigns(parts[0].word.r)[1].code, 'U+10C13')
  assert.deepEqual(plateStrip(line, 0).boxes.flatMap((b, i) => b.worn ? [i + 1] : []), [13, 17, 25, 32, 37, 38])
})

test('line filtering isolates each context, including normalized forms and repeated auxiliaries', () => {
  const ermis = searchWords('D3 ermiş')
  assert.deepEqual(searchWords('KT E3 ermis'), ermis)
  assert.deepEqual(searchWords('ermis', '3'), ermis)
  assert.deepEqual(searchWords('E3 ermiş', '1'), ermis)
  assert.equal(searchWords('', '3').length, 39)
  assert.deepEqual(ermis.map((hit) => hit.number), [7, 10, 13, 17, 20, 27])
  assert.equal(new Set(ermis.map((hit) => contextOf(hit).before)).size, 6)
  assert.deepEqual(contextOf(ermis[1]), { before: 'bil⟨g⟩e kağan', after: '' })
  assert.deepEqual(contextOf(ermis[4]), { before: 'alp', after: 'erinç' })
  assert.equal(searchWords('D1').length, 31)
  assert.equal(searchWords('E2').length, 29)
  assert.equal(searchWords('D6').length, 25)
  assert.equal(searchWords('d3 yime').filter((r) => r.form === 'yeme').length, 3)
  assert.equal(searchWords('D3 tutıp')[0].form, 'tutup')
  assert.equal(searchWords('E3 𐰉𐰆𐰖𐰺𐰸𐰃')[0].number, 14)
  assert.deepEqual(headwords.get('bodun').map((hit) => hit.form), [
    'bodunıŋ', 'bodunuğ', 'bodunı', 'bodun', 'bodunı', 'bodun', 'bodunlığ', 'bodun', 'bodunka',
  ])
  assert.equal(lookup(line.words[35]).entry.parse, 'törü+ğ')
  assert.equal(contextOf(searchWords('D2')[5]).before, '')
})
