import test from 'node:test'
import assert from 'node:assert/strict'
import { lines } from '../src/linePractice.ts'
import { readingUrl } from '../src/facsimiles.ts'
import {
  plateStrip,
  stripPlace,
  stripViewport,
  stripUrl,
  parallels,
  transcription,
  resumeStrip,
} from '../src/inscription.ts'

test('all four transcripts retain restorations, stops and incomplete endings', () => {
  assert.deepEqual(
    lines.map((line) =>
      transcription(line)
        .map(({ text, mark }) => text + mark)
        .join(' '),
    ),
    [
      'üze kök teŋri asra yağız yer kılıntukda, ekin ara kişi oğlı kılınmış.',
      'bil⟨g⟩e kağan ermiş, alp kağan ermiş.',
      'kergek bolmış. yoğçı sığıtçı…',
      'oğlıtı kağan bolmış erinç.',
    ],
  )
  for (const l of lines) assert.ok(l.translation.tr && l.translation.en)
})

test('each strip preserves the original pixels and bounded right-to-left targets', () => {
  const totals = []
  for (const line of lines)
    for (const layer of line.plates.keys()) {
      const { page, x, y, width, height, boxes } = plateStrip(line, layer)
      assert.ok(x >= 0 && y >= 0 && x + width <= page.width && y + height <= page.height)
      let right = x + width
      for (const b of boxes) {
        assert.ok(b.x >= x && b.x + b.width <= right + 0.001)
        assert.ok(b.y >= y && b.y + b.height <= y + height)
        right = b.x
        for (const [key, offset, dim, pixel] of [
          ['left', x, width, b.x],
          ['top', y, height, b.y],
          ['width', 0, width, b.width],
          ['height', 0, height, b.height],
        ]) {
          assert.ok(Math.abs(offset + (parseFloat(b.style[key]) * dim) / 100 - pixel) < 0.001)
        }
        if (b.word.editorial || b.word.caution)
          assert.ok(b.signs.every((s) => s.bounds === undefined))
        if (b.word.caution) assert.ok(b.worn)
      }
      const signs = boxes.flatMap((b) => b.signs)
      totals.push([boxes.length, signs.length, signs.filter((s) => s.bounds).length])
    }
  assert.deepEqual(totals, [
    [12, 44, 44],
    [12, 44, 4],
    [6, 18, 11],
    [4, 20, 14],
    [4, 16, 16],
  ])
})

test('each word and sign round-trips through the matching plate and full viewer', () => {
  const routes = new Set()
  for (const line of lines)
    for (const layer of line.plates.keys()) {
      for (const [index, word] of line.words.entries()) {
        for (let sign = -1; sign < word.chunks.length; sign++) {
          const href = stripUrl(line, word.r, layer, sign)
          assert.equal(href.replace('#/line/', '#/item/'), readingUrl(line.o, word.r, layer, sign))
          assert.deepEqual(stripPlace(href), { line, index, layer, sign, href })
          routes.add(href)
        }
      }
    }
  assert.equal(routes.size, 180)
  for (const broken of [
    '#/line/orkhon-e3/wise/p1/s5',
    '#/line/orkhon-e3/wise/p2/s1',
    '#/line/orkhon/sky/p1',
    '#/line/irk/sky',
    '#/line/orkhon/sky/p2/s0',
    '#/line/orkhon/fake',
    '#/line/orkhon/sky/../',
    'https://example.com/',
  ])
    assert.equal(stripPlace(broken), undefined)
  assert.equal(resumeStrip(), '#/line/orkhon/above')
})

test('repeated words keep separate occurrences and never match a partial spelling', () => {
  const [first, third, fourth, fifth] = lines
  const matches = (word) => parallels(word).map((x) => x.line.id + '/' + x.word.id)
  assert.deepEqual(matches(first.words[10]), [])
  assert.deepEqual(matches(third.words[1]), ['orkhon-e3/ruler-2', 'orkhon-e5/ruler'])
  assert.deepEqual(matches(third.words[5]), ['orkhon-e3/were-1'])
  assert.deepEqual(matches(fourth.words[1]), ['orkhon-e5/became'])
  assert.deepEqual(matches(fifth.words[2]), ['orkhon-e4/became'])
})

test('narrow and wide viewports fit every word and zoom to each attested sign boundary', () => {
  for (const line of lines)
    for (const layer of line.plates.keys()) {
      const strip = plateStrip(line, layer)
      for (const available of [252, 280, 294, 317, 331, 359, 510, 740, 921, 1080])
        for (const [index, b] of strip.boxes.entries()) {
          const fit = stripViewport(strip, index, -1, available, false)
          assert.ok((b.x - strip.x) * fit.scale >= fit.left - 0.01)
          assert.ok((b.x - strip.x + b.width) * fit.scale <= fit.left + available + 0.01)
          for (const part of b.signs) {
            const v = stripViewport(strip, index, part.index, available, true)
            assert.ok(v.scale > fit.scale && v.left >= 0 && v.left + available <= v.width + 0.01)
            const relative = (b.x - strip.x) * v.scale - v.left
            assert.ok((b.y - strip.y) * v.scale >= v.top - 0.01)
            assert.ok((b.y - strip.y + b.height) * v.scale <= v.top + v.height + 0.01)
            assert.ok(v.anchor - v.left >= 0 && v.anchor - v.left <= available)
            if (!part.bounds) {
              assert.equal(v.left, stripViewport(strip, index, -1, available, true).left)
            } else {
              const a = relative + ((b.width * parseFloat(part.bounds.left)) / 100) * v.scale
              const z = a + ((b.width * parseFloat(part.bounds.width)) / 100) * v.scale
              assert.ok(a >= -0.01 && z <= available + 0.01)
            }
          }
        }
    }
})
