// Verify an existing build without writing a new manifest. Run on the exact
// directory to be released, after Vite and the postbuild step have finished.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { manifest } from './manifest.mjs'

const root = new URL('../dist/', import.meta.url)
const read = (file) => readFileSync(new URL(file, root), 'utf8')
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  assert.ok(entry.isFile() || entry.isDirectory(), 'Unexpected build entry ' + entry.name)
}
const recorded = JSON.parse(read('release.json'))
const actual = manifest()
for (const field of ['content', 'output']) {
  const paths = new Set([...Object.keys(actual[field]), ...Object.keys(recorded[field])])
  for (const path of paths) {
    assert.equal(actual[field][path], recorded[field][path], 'Changed ' + field + '/' + path)
  }
}
assert.deepEqual(actual, recorded, 'Release metadata changed after the build')

const files = Object.keys(actual.output)
const markup = read('index.html')
assert.match(markup, /<div\b[^>]*\bid="root"/)
const entries = [...markup.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map((m) => m[1])
for (const ext of ['.css', '.js']) {
  assert.ok(entries.some((href) => href.endsWith(ext)), 'Missing application ' + ext)
}
for (const file of files.filter((name) => name.endsWith('.html'))) {
  for (const [, href] of read(file).matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (href.startsWith('#') || href.startsWith('/#/') || href.startsWith('https://')) continue
    const [path] = href.split(/[?#]/)
    assert.ok(path.startsWith('/') && Object.hasOwn(actual.output, path.slice(1)),
      'Missing local target ' + file + ' → ' + href)
  }
}
console.log('Verified release metadata, ' + files.length + ' output files and local HTML targets.')
