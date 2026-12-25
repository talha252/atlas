import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import gallery from '../content/gallery.json' with { type: 'json' }
import inventory from '../content/public-files.json' with { type: 'json' }
import { lessons, choices, size } from '../src/apps/lessons.ts'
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

test('museum objects use approved local images and known records', () => {
  assert.equal(new Set(gallery.map((g) => g.id)).size, gallery.length)
  for (const { id, image } of gallery) {
    assert.ok(Object.hasOwn(inventory, image), image)
    assert.ok(findObject(id) ?? leafById(id), id)
  }
})

test('each app installs from its own address with its own icon', () => {
  for (const id of ['oku', 'ogren', 'muze']) {
    const manifest = JSON.parse(readFileSync(new URL(`../public/apps/${id}.webmanifest`, import.meta.url), 'utf8'))
    assert.equal(manifest.start_url, `/${id}/`)
    assert.equal(manifest.scope, `/${id}/`)
    assert.ok(manifest.icons.every((icon) => Object.hasOwn(inventory, icon.src.slice(1))))
  }
})
