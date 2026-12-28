import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join, resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
function list(folder) {
  return readdirSync(resolve(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(resolve(root, folder).length + 1)
        .replaceAll('\\', '/'),
    )
    .sort()
}
const read = (path) => readFileSync(resolve(root, path))
const json = (path) => JSON.parse(read(path).toString())
const hash = (path) => createHash('sha256').update(read(path)).digest('hex')
const hashes = (folder, names) =>
  Object.fromEntries(names.map((name) => [name, hash(join(folder, name))]))

export function verifyOutput(expected, actual) {
  if (JSON.stringify(expected) !== JSON.stringify(actual)) throw new Error('Build manifests differ')
}
export function manifest(folder = 'dist') {
  const registry = json('content/legacy-v1.json')
  const files = list(folder).filter((name) => name !== 'release.json')
  const assets = json('content/public-files.json')
  const output = hashes(folder, files)
  for (const [name, digest] of Object.entries(assets)) {
    if (output[name] !== digest) throw new Error('Unexpected or missing asset in build: ' + name)
  }
  for (const name of files) {
    if (
      !Object.hasOwn(assets, name) &&
      !/^((oku|ogren|muze|cevir)\/)?index\.html$/.test(name) &&
      !/^assets\/[\w.-]+\.(js|css|woff2?)$/.test(name)
    )
      throw new Error('Unclassified build file: ' + name)
  }
  return {
    schema: 1,
    app: json('package.json').version,
    notebook: {
      version: 1,
      collection: registry.collection,
      edition: registry.edition,
      legacyKeys: hash('content/legacy-v1.json'),
    },
    curriculum: json('content/collection.json').version,
    evidence: {
      roots: json('content/roots.json').version,
      facsimiles: json('content/facsimiles.json').edition,
    },
    compatibleSource: '0a8d435fc62250636bf935fd648528748d54c2ca',
    lock: hash('package-lock.json'),
    content: hashes('content', list('content')),
    output,
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = JSON.stringify(manifest(), null, 2) + '\n'
  writeFileSync(join(root, 'dist/release.json'), result)
  console.log('Release manifest SHA-256', createHash('sha256').update(result).digest('hex'))
}
