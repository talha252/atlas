import test from 'node:test'
import assert from 'node:assert/strict'
import { findObject, regionOf, dimensions, bounds } from '../src/facsimiles.ts'
import { readingPlace, resumeUrl, packView, unpackView, remember } from '../src/readingPlace.ts'

const stone = findObject('orkhon')
const manuscript = findObject('irk')
const address = '#/item/orkhon/sky/p2/s4'

test('the same sign on different documents has separate, validated return links', () => {
  assert.equal(readingPlace(stone, address).sign, 3)
  assert.equal(readingPlace(stone, address).layer, 1)
  assert.equal(readingPlace(manuscript, address), undefined)
  for (const invalid of [
    'https://example.org',
    '#/item/orkhon/detached',
    '#/test/orkhon/sky',
    '#/item/orkhon/sky/p2/s40',
    '#/item/orkhon/sky/p0',
    address + '/tail',
  ])
    assert.equal(readingPlace(stone, invalid), undefined)
})
test('journal links respect other bookmarks and never use a saved address from another item', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    const data = new Map()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) },
    })
    remember(stone.id, address)
    remember(manuscript.id, '#/item/irk/title/p1/s2')
    assert.equal(resumeUrl(stone), address)
    assert.equal(resumeUrl(stone, regionOf(stone, 'sky')), address)
    assert.equal(resumeUrl(stone, regionOf(stone, 'blue')), '#/item/orkhon/blue')
    assert.equal(resumeUrl(manuscript), '#/item/irk/title/p1/s2')
    globalThis.localStorage.getItem = () => {
      throw Error('Unavailable')
    }
    assert.equal(resumeUrl(stone, regionOf(stone, 'sky')), '#/item/orkhon/sky')
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  }
})
test('manual camera preserves normalized centre after rotation and rejects unrelated or invalid views', () => {
  const portrait = { width: 350, height: 275 },
    landscape = { width: 780, height: 260 }
  const page = stone.pages[1],
    base = dimensions(portrait, page),
    wide = dimensions(landscape, page)
  const camera = bounds(portrait, base, { x: -112, y: 5, z: 8 })
  const raw = packView(address, base, camera)
  const restored = unpackView(raw, address, portrait, base)
  assert.ok(Math.abs(restored.x - camera.x) < 1e-8)
  assert.equal(restored.z, 8)
  const rotated = unpackView(raw, address, landscape, wide)
  assert.ok(Math.abs(rotated.x / wide.width - camera.x / base.width) < 1e-8)
  assert.equal(unpackView(raw, address.replace('p2', 'p1'), portrait, base), undefined)
  for (const bad of [
    'null',
    'corrupt',
    '{}',
    JSON.stringify({ address, cx: -4, cy: 2, z: 3 }),
    JSON.stringify({ address, cx: 0, cy: 0, z: 19 }),
  ])
    assert.equal(unpackView(bad, address, portrait, base), undefined)
})
