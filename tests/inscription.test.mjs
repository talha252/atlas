import test from 'node:test'
import assert from 'node:assert/strict'
import { readingLines as lines } from '../src/linePractice.ts'
import { readingUrl } from '../src/facsimiles.ts'
import { remember } from '../src/readingPlace.ts'
import {
  documentPosition,
  lastPlateForWord,
  plateStrip,
  stripPlace,
  stripViewport,
  stripUrl,
  parallels,
  transcription,
  resumeStrip,
  resumeTab,
} from '../src/inscription.ts'

test('each of the 244 word groups has a reversible step, with explicit transitions and no wrap', () => {
  const expected = lines.flatMap((l) => l.words.map((w) => stripUrl(l, w.r)))
  assert.equal(expected.length, 244)
  for (const [i, url] of expected.entries()) {
    const place = stripPlace(url)
    const entry = stripPlace(stripUrl(place.line, place.line.words[place.index].r, 0, 0))
    const { number, total, next, previous } = documentPosition(entry)
    assert.equal(number, i + 1)
    assert.equal(total, 244)
    assert.equal(next?.href, expected[i + 1])
    assert.equal(previous?.href, expected[i - 1])
    assert.equal(!!next?.crossing, [12, 31, 60, 99, 130, 163, 188, 216].includes(number))
    assert.equal(!!previous?.crossing, [13, 32, 61, 100, 131, 164, 189, 217].includes(number))
  }
})

test('steps ignore stale word offsets but restore the available plate on return', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map()
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) },
    })
    remember('strip.orkhon', '#/line/orkhon/sky/p2/s4')
    remember('strip.orkhon-e3', '#/line/orkhon-e3/ruler-2/p1/s2')
    assert.equal(lastPlateForWord(lines[0], 'sky'), 1)
    assert.equal(lastPlateForWord(lines[0], 'blue'), 0)
    const end = '#/line/orkhon/created/p2'
    const start = '#/line/orkhon-e1b/human'
    assert.equal(documentPosition(stripPlace(end)).next.href, start)
    assert.equal(documentPosition(stripPlace(start)).previous.href, end)
    assert.equal(resumeStrip(lines[3]), '#/line/orkhon-e3/ruler-2/p1/s2')
    const tabKey = 'strip.tab.' + lines[0].reference
    remember(tabKey, '#/line/orkhon-e1b/ordered')
    assert.equal(resumeTab(lines[0]), '#/line/orkhon-e1b/ordered')
    remember(tabKey, '#/line/orkhon-e2/four')
    assert.equal(resumeTab(lines[0]), '#/line/orkhon/sky/p2/s4')
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  }
})

test('eight complete lines retain editorial supplements, stops and cross-line sentences', () => {
  assert.deepEqual(
    lines.map((line) =>
      transcription(line)
        .map(({ text, mark, supply }) => text + mark + (supply ? ' ' + supply.form : ''))
        .join(' '),
    ),
    [
      'üze kök teŋri asra yağız yer kılıntukda, ekin ara kişi oğlı kılınmış.',
      'kişi oğlınta üze eçüm apam bumın kağan, iştemi kağan olurmış. olurupan, türük bodunıŋ ilin tör[üs]in tuta birmiş, iti birmiş.',
      'tört buluŋ kop yağı ermiş. sü sülepen tört buluŋdakı bodunuğ kop almış, kop baz kılmış. başlığığ yüküntürmiş, tizliğiğ sökürmiş. ilgerü kadırkan yışka teği, kirü temir kapığka teği konturmış. ekin ara…',
      'idi oksuz kök türük ⟨iti⟩ ança olurur ermiş. bil⟨g⟩e kağan ermiş, alp kağan ermiş. buyrukı yeme bilge ermiş erinç, alp ermiş erinç. beğleri yeme bodunı yeme tüz ermiş. anı üçün iliğ ança tutmış erinç, iliğ tutup törüğ itmiş. özi ança…',
      'kergek bolmış. yoğçı sığıtçı öŋre, kün tuğsıkda bükli çöllüğ el, tabgaç, tüpüt, apar, purum, kırkız, üç kurıkan, otuz tatar, kıtañ, tatabı, bunça bodun kelipen sığtamış, yoğlamış. antağ külüğ kağan ermiş. anta kisre, inisi kağan…',
      'bolmış erinç, oğlıtı kağan bolmış erinç. anta kisre inisi eçisin teğ kılınmaduk erinç, oğlı kaŋın teğ kılınmaduk erinç. biliğsiz kağan olurmış erinç, yablak kağan olurmış erinç. buyrukı yeme biliğsiz ⟨ermiş⟩ erinç, yablak ermiş erinç.',
      'beğleri bodunı tüzsüz üçün, tabgaç bodun tebliğin kürlüğ⟨in⟩ üçün, armakçısın üçün, inili eçili kikşürtükin üçün, beğli bodunlığ yoŋaşurtukın üçün, türük bodun, illedük ilin ıçgınu ıdmış…',
      'kağanladuk kağanın yitürü ıdmış. tabgaç bodunka, beğlik urı oğlın kul boltı, eşilik kız oğlın küŋ boltı. türük beğler türük atın ıttı; tabgaçgı beğler, tabgaç atın tutupan tabgaç kağanka…',
      'körmiş. eliğ yıl işiğ küçüğ birmiş. ilgerü, kün tuğsıkda bükli kağanka teği süleyü birmiş, kurığaru temir kapığka teği süleyü birmiş; tabgaç kağanka ilin törüsin alı birmiş. türük kara kamağ…',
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
    [19, 81, 0],
    [29, 124, 0],
    [39, 129, 11],
    [31, 139, 14],
    [33, 127, 16],
    [25, 127, 0],
    [28, 118, 0],
    [28, 124, 0],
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
  assert.equal(routes.size, 1313)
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
  const [first, , , third, fourth, fifth] = lines
  const matches = (word) => parallels(word).map((x) => x.line.id + '/' + x.word.id)
  assert.deepEqual(matches(first.words[10]), ['orkhon-e5/offspring'])
  assert.deepEqual(matches(third.words[8]), [
    'orkhon-e1b/first-khagan', 'orkhon-e1b/second-khagan', 'orkhon-e3/ruler-2',
    'orkhon-e4/rulers', 'orkhon-e4/successor-title', 'orkhon-e5/ruler',
    'orkhon-e5/khagans-unwise', 'orkhon-e5/khagans-bad',
  ])
  assert.deepEqual(matches(third.words[12]), [
    'orkhon-e2/was', 'orkhon-e3/were-opening', 'orkhon-e3/were-1',
    'orkhon-e3/were-wise', 'orkhon-e3/were-brave', 'orkhon-e3/were-united',
    'orkhon-e4/were', 'orkhon-e5/were-end',
  ])
  assert.deepEqual(matches(fourth.words[1]), ['orkhon-e5/became-first', 'orkhon-e5/became'])
  assert.deepEqual(matches(fifth.words[4]), ['orkhon-e4/became', 'orkhon-e5/became-first'])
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
