import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import gallery from '../content/gallery.json' with { type: 'json' }
import inventory from '../content/public-files.json' with { type: 'json' }
import { lessons, choices, plan, review, size } from '../src/apps/lessons.ts'
import { findObject } from '../src/facsimiles.ts'
import { leafById } from '../src/leaves.ts'

test('each lesson teaches four new words with three clearly different meanings', () => {
  assert.equal(lessons.length, 30)
  const words = lessons.flat()
  assert.equal(new Set(words.map((w) => w.form)).size, words.length)
  assert.ok(lessons.every((lesson) => lesson.length === size))
  for (const word of words) {
    const options = choices(word)
    assert.equal(options.filter((o) => o === word).length, 1)
    for (const lang of ['tr', 'en'])
      assert.equal(new Set(options.map((o) => o.word.r.gloss[lang])).size, 3, word.id)
  }
})

test('a lesson meets each word before asking it in two ways, and a review asks only missed words', () => {
  for (const lesson of lessons) {
    const steps = plan(lesson)
    for (const word of lesson) {
      const own = steps.filter((s) => s.word === word).map((s) => s.ask)
      assert.equal(own[0], undefined)
      assert.equal(new Set(own).size, 3)
    }
  }
  const missed = lessons.flat().slice(0, 10).map((w) => w.id)
  assert.deepEqual(review(missed).map((s) => s.word.id), missed.slice(0, 8))
  assert.deepEqual(review(['gone']), [])
})

test('museum objects use approved local images and known records', () => {
  assert.equal(new Set(gallery.map((g) => g.id)).size, gallery.length)
  for (const { id, image } of gallery) {
    assert.ok(Object.hasOwn(inventory, image), image)
    assert.ok(findObject(id) ?? leafById(id), id)
  }
})

test('each app installs from its own address with its own icon', () => {
  for (const id of ['oku', 'ogren', 'muze', 'cevir']) {
    const manifest = JSON.parse(readFileSync(new URL(`../public/apps/${id}.webmanifest`, import.meta.url), 'utf8'))
    assert.equal(manifest.start_url, `/${id}/`)
    assert.equal(manifest.scope, `/${id}/`)
    assert.ok(manifest.icons.every((icon) => Object.hasOwn(inventory, icon.src.slice(1))))
  }
})
