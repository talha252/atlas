import test from 'node:test'
import assert from 'node:assert/strict'
import { samples } from '../src/independentData.ts'
import { documentPosition, parallels, plateStrip, resumeStrip, stripPlace, stripUrl } from '../src/inscription.ts'
import { headwords, searchWords } from '../src/lexicon.ts'
import { extraResults, savedDocument, selectWorks, works } from '../src/library.ts'
import { compareReading, defaultLine } from '../src/linePractice.ts'
import { remember } from '../src/readingPlace.ts'

const last = '#/line/orkhon-e5/surely-end'
const first = '#/line/orkhon-e6/lords'

test('E6 is available in search, related forms and saved links before any assessment', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const sign = first + '/p1/s2'
  const item = 'ms/orkhon-e6/lords/p1/s2'
  remember('strip.last', sign)
  const lords = searchWords('D3 beğleri')[0].word
  const byLine = () => selectWorks(works(), 'all', 'all', 'KT E6 tuzsuz')
  assert.equal(searchWords('tüzsüz')[0].row, '6')
  assert.equal(works().find((w) => w.id === 'orkhon').keywords.includes('tüzsüz'), true)
  assert.equal(searchWords('', '6').length, 25)
  assert.equal(searchWords('KT E6 tuzsuz')[0].entry.parse, 'tüz+süz')
  assert.deepEqual(headwords.get('tüz').map((h) => h.form), ['tüz', 'tüzsüz'])
  assert.deepEqual(parallels(lords).map(({ line, word }) => stripUrl(line, word.r)), [first])
  assert.equal(extraResults('D6')[0].href, first)
  assert.equal(byLine()[0].href, '#/line/orkhon-e6/disobedient')
  assert.equal(savedDocument(works(), sign).href, sign)
  assert.equal(savedDocument(works(), '#/home', item).href, sign.replace('/line/', '/item/'))
  assert.equal(resumeStrip(), sign)
  assert.deepEqual(searchWords('D6 üçün').map((h) => h.number), [4, 9, 11, 15, 19])
})

test('E6 follows the last E5 group, uses one row and continues into E7', () => {
  const row = searchWords('D6')
  const urls = [last, ...row.map((hit) => '#/line/' + hit.id), '#/line/orkhon-e7/enthroned']
  assert.equal(row.length, 25)
  const end = documentPosition(stripPlace(last))
  assert.equal(end.next.href, first)
  assert.equal(end.next.crossing, true)
  for (const [i, hit] of row.entries()) {
    assert.equal(hit.number, i + 1)
    const pos = documentPosition(stripPlace(urls[i + 1]))
    assert.equal(pos.number, 164 + i)
    assert.equal(pos.total, 244)
    assert.equal(pos.previous.href, urls[i])
    assert.equal(pos.previous.crossing, i === 0)
    assert.equal(pos.next?.href, urls[i + 2])
  }
  assert.equal(new URL(row[0].line.source.url).hash, '#page=22')
  assert.equal(row[0].line.other.label, 'Türk Bitig · D6')
})

test('all 25 E6 frames fit the plate and preserve the opening exercise and editorial cautions', () => {
  const line = stripPlace(first).line
  const strip = plateStrip(line, 0)
  const { page, boxes } = strip
  assert.equal(page.image, 'orkhon-east')
  assert.equal(boxes.length, 25)
  assert.equal(boxes.flatMap((b) => b.signs).length, 127)
  const sample = samples[1]
  const offset = page.width - defaultLine.o.pages[0].width
  for (const [i, w] of sample.words.entries()) {
    const b = boxes[i]
    assert.deepEqual([b.word.r.latin, b.word.r.glyph, b.word.units], [w.latin, w.glyph, w.units])
    assert.deepEqual([b.x, b.x + b.width, b.y, b.height].map(Math.round),
      [offset + w.left, offset + w.right, sample.top, sample.height])
  }
  const supplied = boxes[7]
  assert.equal(supplied.word.editorial, 'kürlüğ⟨in⟩')
  assert.equal(compareReading('kürlüğ', supplied.word), 'surface')
  assert.equal(supplied.signs.length, 5)
  assert.equal(stripPlace('#/line/orkhon-e6/cunning/p1/s6'), undefined)
  assert.deepEqual(boxes.flatMap((b, i) => b.word.caution ? [i + 1] : []), [14, 24])
  for (const b of [boxes[13], boxes[23]]) {
    assert.ok(b.worn && b.word.caution.tr && b.word.caution.en)
    assert.ok(b.signs.every((s) => !s.bounds))
  }
  const disputed = boxes[13].signs[2]
  assert.deepEqual([disputed.glyph, disputed.value, disputed.reading], ['𐰭', 'ŋ', 'k'])
  assert.equal(searchWords('E6 kiŋşürtükin')[0].number, 14)
})
