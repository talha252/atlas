import assert from 'node:assert/strict'
import test from 'node:test'
import { aidOrder, readAids, toggleAid } from '../src/readingAids.ts'
import { findObject, readingUrl } from '../src/facsimiles.ts'
import { connections, destination, hasConnection, saveOrigin } from '../src/connections.ts'
import { preference, remember, readingPlace } from '../src/readingPlace.ts'
import { stripPlace } from '../src/inscription.ts'
import { readCursor } from '../src/focusWords.ts'

function storage(t) {
  const saved = new Map()
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => saved.get(key), setItem: (key, value) => saved.set(key, value),
    removeItem: (key) => saved.delete(key),
  } })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  })
  return saved
}

test('all 16 reading settings survive a fresh read independently of the practice and place keys', (t) => {
  const store = storage(t)
  assert.deepEqual(readAids(), { script: true, latin: true, translation: true, grammar: true })
  remember('strip.translation', 'off')
  store.set('ya.line.orkhon-e5.v1', 'saved')
  remember('document', '#/line/orkhon-e4/renowned')
  let state = readAids()
  assert.equal(state.translation, false)
  for (let i = 0; i < 16; i++) {
    const expected = Object.fromEntries(aidOrder.map((key, n) => [key, !!(i & (1 << n))]))
    for (const key of aidOrder) if (state[key] !== expected[key]) state = toggleAid(state, key)
    assert.deepEqual(readAids(), expected)
  }
  assert.equal(store.get('ya.line.orkhon-e5.v1'), 'saved')
  assert.equal(preference('document'), '#/line/orkhon-e4/renowned')
  assert.equal(store.size, 6)
})

test('all curated connections have a real target frame and a reverse path', (t) => {
  storage(t)
  const objects = ['orkhon', 'orkhon-e1b', 'orkhon-e2', 'orkhon-e4', 'orkhon-e7', 'orkhon-e8', 'irk', 'birmingham', 'taha', 'kitab', 'katib', 'mektub', 'redhouse']
  let count = 0
  for (const id of objects) {
    const o = findObject(id)
    for (const r of o.regions) {
      for (const target of connections(o, r)) {
        count++
        assert.notEqual(r, target.r)
        if (o === target.o) assert.equal(target.kind, 'editorial')
        assert.ok(target.note.tr && target.note.en)
        assert.equal(target.r.boxes[0].length, 4)
        assert.ok(hasConnection(target.o, target.r, o, r))
        const { href } = destination(o, r, readingUrl(o, r), target)
        const line = stripPlace(href)
        const region = line ? line.line.words[line.index].r : readingPlace(target.o, href)?.r
        assert.equal(region, target.r)
      }
    }
  }
  assert.equal(count, 30)
})

test('the same spelling carries a selected sign round-trip, never a forged stored address', (t) => {
  storage(t)
  const source = findObject('orkhon')
  const word = source.regions.find((r) => r.id === 'sky')
  const [other] = connections(source, word)
  const [reverse] = connections(other.o, other.r)
  for (const origin of ['#/line/orkhon/sky/p2/s4', '#/item/orkhon/sky/p2/s4', '#/focus/orkhon/sky/4']) {
    assert.ok(stripPlace(origin) || readingPlace(source, origin) || readCursor(origin))
    const { href } = destination(source, word, origin, other)
    assert.equal(href, '#/item/irk/sky/p1/s4')
    saveOrigin(other, origin)
    assert.deepEqual(destination(other.o, other.r, href, reverse), { href: origin, back: true })
    for (const bad of ['javascript:alert(1)', '#/line/orkhon/above', '#/line/orkhon/sky/p1/s7', '#/item/irk/sky']) {
      saveOrigin(other, bad)
      assert.deepEqual(destination(other.o, other.r, href, reverse), { href: '#/line/orkhon/sky/p1/s4', back: false })
    }
  }
  const line = stripPlace('#/line/orkhon-e4/renowned/p1/s3')
  const r = line.line.words[line.index].r
  const [horse] = connections(line.line.o, r)
  assert.equal(destination(line.line.o, r, line.href, horse).href, '#/item/irk/horse')
})

test('E8 connections preserve the exact origin but do not project signs across grammatical comparisons', (t) => {
  storage(t)
  for (const [from, to] of [
    ['orkhon-e7/to-khagan', 'orkhon-e8/eastern-khagan'],
    ['orkhon-e2/mountains', 'orkhon-e8/eastern-khagan'],
    ['orkhon-e8/gave', 'orkhon-e8/served-east'],
    ['orkhon-e1b/governed', 'orkhon-e8/gave'],
  ]) {
    const origin = '#/line/' + from + '/p1/s2'
    const { line, index } = stripPlace(origin)
    const r = line.words[index].r
    const target = connections(line.o, r).find((h) => h.o.id + '/' + h.r.id === to)
    assert.equal(target.kind, from.includes('mountains') ? 'suffix' : 'editorial')
    const { href } = destination(line.o, r, origin, target)
    assert.equal(href, '#/line/' + to)
    saveOrigin(target, origin)
    const reverse = connections(target.o, target.r).find((h) => h.r === r)
    assert.deepEqual(destination(target.o, target.r, href, reverse), { href: origin, back: true })
  }
})
