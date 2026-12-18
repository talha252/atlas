import test from 'node:test'
import assert from 'node:assert/strict'
import { findObject } from '../src/facsimiles.ts'
import { documentPosition, plateStrip, stripPlace, stripUrl, transcription } from '../src/inscription.ts'
import { contextOf, lookup, searchWords } from '../src/lexicon.ts'
import { lines, progressKey, readingLines, restoreProgress } from '../src/linePractice.ts'
import { readingPlace } from '../src/readingPlace.ts'

const e4 = readingLines.find((line) => line.id === 'orkhon-e4')
const e5 = readingLines.find((line) => line.id === 'orkhon-e5')

test('E4 and E5 preserve the two four-group drills and their exact positions on plate XVIII', () => {
  for (const [line, offset, order] of [
    [e4, 0, ['kergek', 'became', 'mourner', 'lamenter']],
    [e5, 2, ['sons', 'ruler', 'became', 'surely']],
  ]) {
    const drill = lines.find((d) => d.id === line.id)
    assert.equal(progressKey(drill), 'ya.line.' + line.id + '.v1')
    assert.deepEqual(drill.words.map((w) => w.id), order)
    const saved = {
      order, position: 1, hints: 0, sign: -1, plate: 0, draft: line === e4 ? 'bol' : 'kağ',
      attempts: [{ id: order[0], input: drill.words[0].r.latin, hints: 1, plate: 0 }], first: [],
    }
    assert.deepEqual(restoreProgress(JSON.stringify(saved), drill), saved)
    assert.equal(findObject(line.id), line.o)
    const narrow = plateStrip(drill, 0)
    const wide = plateStrip(line, 0)
    assert.equal(narrow.page.image, 'orkhon')
    assert.equal(wide.page.image, 'orkhon-east')
    for (const [i, original] of narrow.boxes.entries()) {
      const full = wide.boxes[offset + i]
      assert.equal(full.word.id, original.word.id)
      assert.equal(lookup(full.word).number, offset + i + 1)
      assert.ok(Math.abs(full.x + 1100 - original.x - 6090) < 0.001)
      assert.ok(Math.abs(full.width - original.width) < 0.001)
      assert.equal(full.y, original.y)
      assert.equal(full.height, original.height)
      for (const sign of original.signs) {
        const route = stripUrl(drill, original.word.r, 0, sign.index)
        assert.equal(stripPlace(route).index, offset + i)
        assert.equal(readingPlace(line.o, route.replace('/line/', '/item/')).r, full.word.r)
        assert.deepEqual(full.signs[sign.index].bounds, sign.bounds)
      }
    }
  }
})

test('E4 carries the succession into E5 and E5 ends at the opening of E6', () => {
  const end = '#/line/orkhon-e4/successor-title'
  const start = '#/line/orkhon-e5/became-first'
  assert.equal(documentPosition(stripPlace(end)).next.href, start)
  assert.equal(documentPosition(stripPlace(start)).previous.href, end)
  assert.equal(documentPosition(stripPlace('#/line/orkhon-e5/surely-end')).next.href, '#/line/orkhon-e6/lords')
  assert.equal(stripPlace('#/line/orkhon-e6/start'), undefined)
  for (const [line, row, page, worn] of [
    [e4, 4, 21, [4, 10, 13, 14, 19, 23, 30, 31]],
    [e5, 5, 22, [14, 17, 21, 22, 32, 33]],
  ]) {
    assert.equal(readingLines.filter((l) => l.reference === line.reference).length, 1)
    assert.equal(new URL(line.source.url).hash, '#page=' + page)
    assert.equal(line.other.label, 'Türk Bitig · D' + row)
    const boxes = plateStrip(line, 0).boxes
    assert.deepEqual(boxes.flatMap((b, i) => b.worn ? [i + 1] : []), worn)
    const hits = searchWords('KT D' + row)
    assert.equal(hits.length, line.words.length)
    for (const [i, hit] of hits.entries()) {
      assert.equal(hit.word, line.words[i])
      assert.equal(hit.number, i + 1)
      assert.equal(hit.word.r.loc.en, 'E' + row + ' · word group ' + (i + 1))
    }
  }
})

test('the four plate readings that differ from Türk Bitig retain a bilingual note and search target', () => {
  for (const [line, n, glyph, variant] of [
    [e4, 5, '𐰇𐰭𐰼𐰀', '𐰃'],
    [e4, 7, '𐱃𐰆𐰍𐰽𐰴𐰑𐰀', '𐰃'],
    [e4, 8, '𐰋𐰇𐰚𐰠𐰃', '𐰲'],
    [e5, 27, '𐰉𐰆𐰖𐰺𐰸𐰃', '𐰴'],
  ]) {
    const word = line.words[n - 1]
    assert.equal(word.r.glyph, glyph)
    assert.equal(searchWords(glyph, lookup(word).row)[0].word, word)
    for (const lang of ['tr', 'en']) {
      assert.match(word.r.explain[lang], /Türk Bitig/)
      assert.ok(word.r.explain[lang].includes(variant))
    }
  }
})

test('multiword groups and repeated forms retain their own edition spellings and contexts', () => {
  for (const [q, n] of [['bokli', 8], ['çöllüğ el', 9], ['uc kurikan', 15], ['otuz tatar', 16]]) {
    assert.equal(searchWords('D4 ' + q)[0].number, n)
  }
  assert.deepEqual(searchWords('D5 erinç').map((h) => h.number), [2, 6, 13, 18, 22, 26, 30, 33])
  const [first, second] = searchWords('E5 biligsiz')
  assert.equal(first.number, 19)
  assert.equal(second.number, 29)
  assert.equal(first.entry.lemma, second.entry.lemma)
  assert.equal(first.word.r.glyph, '𐰋𐰃𐰠𐰏𐰾𐰃𐰔')
  assert.equal(second.word.r.glyph, '𐰋𐰃𐰠𐰏𐰾𐰔')
  const parts = transcription(e5)
  assert.deepEqual(parts.flatMap((p, i) => p.supply ? [i + 1] : []), [29])
  assert.equal(parts[28].supply.form, '⟨ermiş⟩')
  const written = searchWords('E5 ermiş')
  assert.deepEqual(written.map((hit) => hit.number), [32])
  assert.equal(parts[28].supply.compare, written[0].id)
  assert.equal(contextOf(second).after, '⟨ermiş⟩ erinç')
  assert.equal(contextOf(lookup(e5.words[29])).before, 'yeme biliğsiz ⟨ermiş⟩')
})
