import assert from 'node:assert/strict'
import test from 'node:test'
import { centerOn, hitArea, magnify, maxScale, origin, union, viewport } from '../src/plateGeometry.ts'

const stone = { width: 960, height: 1173 }
const plate = { width: 9757, height: 6717 }
const phone = { width: 355, height: 484 }
const desktop = { width: 842, height: 580 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b)
const pixelAt = (v, p) => [v.left + p.x / v.ratio, v.top + p.y / v.ratio]

test('fit includes all four edges of the stone and plate after rotation, with centred margins', () => {
  for (const sheet of [stone, plate]) {
    for (const size of [phone, desktop, { width: 740, height: 300 }]) {
      const v = viewport(size, sheet, { x: 0, y: 1, z: .04 })
      assert.equal(v.z, 1)
      assert.ok(v.width >= sheet.width - 1e-8 && v.height >= sheet.height - 1e-8)
      close(Math.min(v.width - sheet.width, v.height - sheet.height), 0)
      close(-v.left, v.left + v.width - sheet.width)
      close(-v.top, v.top + v.height - sheet.height)
      assert.deepEqual(v.box.split(' ').map(Number), [v.left, v.top, v.width, v.height])
      v.mini.forEach((n, i) => close(n, [0, 0, sheet.width, sheet.height][i]))
    }
  }
})

test('extreme drags keep the overview rectangle on the source and allow every corner to be reached', () => {
  for (const sheet of [plate, stone]) {
    for (const size of [phone, desktop]) {
      for (const z of [1.1, 3, maxScale]) {
        for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
          const end = magnify(size, sheet, { ...origin, z }, { x: 0, y: 0 }, { x: dx * 1e6, y: dy * 1e6 }, 1)
          const v = viewport(size, sheet, end)
          const [x, y, w, h] = v.mini
          close(x, dx > 0 ? 0 : sheet.width - w)
          close(y, dy > 0 ? 0 : sheet.height - h)
          close(w, Math.min(sheet.width, v.width))
          close(h, Math.min(sheet.height, v.height))
          if (w === sheet.width) close(v.x, .5)
          if (h === sheet.height) close(v.y, .5)
        }
      }
    }
  }
})

test('a pointer zoom or moving pinch keeps the same inscription detail under the fingers', () => {
  const before = { x: 103, y: 206 }
  const initial = viewport(phone, stone, { x: .56, y: .61, z: 4 })
  const [x, y] = pixelAt(initial, before)
  for (const after of [before, { x: 172, y: 152 }]) {
    for (const factor of [1, 1.9, 500]) {
      const lens = magnify(phone, stone, initial, before, after, factor)
      const v = viewport(phone, stone, lens)
      const [newX, newY] = pixelAt(v, after)
      close(x, newX)
      close(y, newY)
      close(v.z, Math.min(initial.z * factor, maxScale))
      const reset = magnify(phone, stone, v, after, before, .001)
      assert.deepEqual([reset.x, reset.y, reset.z], [.5, .5, 1])
    }
  }
})

test('a passage fits its combined word boxes, and a much smaller target respects the zoom cap', () => {
  const phrase = union([[200, 400, 30, 20], [151, 397, 46, 27], [236, 402, 27, 16]])
  assert.deepEqual(phrase, [151, 397, 112, 27])
  const focused = viewport(phone, stone, centerOn(phone, stone, phrase))
  close(focused.x * stone.width, 207)
  close(focused.y * stone.height, 410.5)
  assert.ok(focused.width > phrase[2] && focused.height > phrase[3] && focused.z > 1)
  assert.equal(centerOn(desktop, plate, [9200, 5500, 1, 1], 1, 10).z, 10)
  assert.equal(centerOn(phone, stone, [0, 0, 960, 320], 2).z, 2)
})

test('word hits use source coordinates after zoom, including edges and gaps', () => {
  const areas = [[150, 400, 46, 24], [200, 403, 30, 22]]
  const v = viewport(phone, stone, centerOn(phone, stone, areas[1]))
  assert.equal(hitArea(areas, ...pixelAt(v, { x: phone.width / 2, y: phone.height / 2 })), 1)
  assert.equal(hitArea(areas, 150, 400), 0)
  assert.equal(hitArea(areas, 196, 424), 0)
  assert.equal(hitArea(areas, 197, 412), -1)
  assert.equal(hitArea(areas, 210, 426), -1)
  assert.equal(hitArea([], 210, 412), -1)
})
