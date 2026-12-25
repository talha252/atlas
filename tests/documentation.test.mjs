import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { cases } from '../src/data.ts'
import { findObject, regionOf, urlOf } from '../src/facsimiles.ts'
import { readCursor } from '../src/focusWords.ts'
import { stripPlace } from '../src/inscription.ts'
import { leafById, leafUrl, wordIndex } from '../src/leaves.ts'
import { lines, lineUrl } from '../src/linePractice.ts'
import { readingPlace } from '../src/readingPlace.ts'
import { validTarget } from '../src/roots.ts'

const assets = new URL('../public/', import.meta.url)
const pages = readdirSync(new URL('docs/', assets)).filter((file) => file.endsWith('.html'))
  .map((file) => file.slice(0, -5))
const page = (name) => readFileSync(new URL('docs/' + name + '.html', assets), 'utf8')
const links = (html) => [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1])
const appLinks = (name) => new Set(links(page(name)).filter((url) => url.startsWith('/#/')))

test('the handbook links to available assets, sections and canonical reader positions', () => {
  for (const name of pages) {
    const html = page(name)
    for (const link of links(html)) {
      if (link.startsWith('https://')) continue
      if (link.startsWith('#')) {
        assert.ok(html.includes('id="' + link.slice(1) + '"'), name + link)
        continue
      }
      if (!link.startsWith('/#/')) {
        assert.ok(existsSync(new URL(link.slice(1), assets)), link)
        continue
      }
      const hash = link.slice(1)
      const [, route, id, word] = hash.split('/')
      if (route === 'line') assert.equal(stripPlace(hash)?.href, hash)
      else if (route === 'focus') assert.equal(readCursor(hash)?.href, hash)
      else if (route === 'item') assert.equal(readingPlace(findObject(id), hash)?.href, hash)
      else if (route === 'test') {
        const object = findObject(id)
        assert.equal(urlOf(object, regionOf(object, word), true), hash)
      } else if (route === 'practice') assert.ok(lines.some((line) => lineUrl(line) === hash), link)
      else if (route === 'leaf' || route === 'research') {
        if (hash === '#/research/rosetta' || hash === '#/research/orkhon') continue
        const leaf = leafById(id)
        assert.ok(leaf, link)
        const position = route === 'leaf' ? word : hash.split('/')[4]
        const canonical = leafUrl(leaf, wordIndex(leaf, position))
        assert.equal(hash, route === 'leaf' ? canonical :
          canonical.replace('#/leaf/rosetta/', '#/research/rosetta/greek/'), link)
      }
      else if (route === 'read' && id) assert.ok(cases.some((entry) => entry.id === id), link)
      else if (route === 'words') assert.ok(validTarget(id), link)
      else assert.match(hash, /^#\/(start|read|tutorial|guide|notes|check|collection|course(\/continuation)?|independent|discover\/(books|archive))$/)
    }
  }
})

test('both reading guides cover the same destinations and use the same plate as the reader', () => {
  assert.deepEqual(appLinks('okuma'), appLinks('reading'))
  for (const name of ['okuma', 'reading', 'index']) {
    const html = page(name)
    const selection = name === 'index' ? 'orkhon-e2/quarters' : 'orkhon/sky'
    const { line, index, layer } = stripPlace('#/line/' + selection)
    const image = line.o.pages[layer].image
    assert.ok(html.includes('<image href="/' + image + '.webp"'), name)
    assert.ok(html.includes('/#/line/' + selection + '" aria-current="true">' + line.words[index].r.latin + '</a>'), name)
  }
})

test('each guide is reachable from every page and marks only its own chapter as current', () => {
  const expected = ['index', 'handover', 'owner', 'quality', 'okuma', 'reading', 'roadmap', 'sources'].sort()
  assert.deepEqual(pages.toSorted(), expected)
  for (const name of pages) {
    const html = page(name)
    const nav = html.match(/<nav class="wrap chapters"[^>]*>([\s\S]+?)<\/nav>/)?.[1]
    assert.ok(nav, name)
    assert.deepEqual(links(nav).sort(), expected.map((n) => '/docs/' + n + '.html'))
    const here = [...nav.matchAll(/href="([^"]+)"[^>]*aria-current="page"/g)]
    assert.deepEqual(here.map((m) => m[1]), ['/docs/' + name + '.html'])
  }
})
