import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { manifest, verifyOutput } from '../tools/manifest.mjs'

function isolated(t) {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-fixture-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('the public media register accounts for every pinned file exactly once', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const pinned = JSON.parse(read('../content/public-files.json'))
  const listed = [...read('../research/MEDIA.md').matchAll(/`([^`]+\.(?:webp|svg|png|webmanifest|txt|html|css|js))`/g)]
  assert.deepEqual(listed.map((m) => m[1].replace(/^public\//, '')).sort(), Object.keys(pinned).sort())
})

test('a changed output invalidates a previously verified build', (t) => {
  const dir = isolated(t)
  cpSync(new URL('../public/', import.meta.url), dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), '<title>A</title>')
  const initial = manifest(dir)
  verifyOutput(initial, manifest(dir))
  writeFileSync(join(dir, 'index.html'), '<title>B</title>')
  assert.throws(() => verifyOutput(initial, manifest(dir)), /manifests differ/)
})

test('the media guard rejects unlisted, changed, nested, missing and linked assets in isolation', (t) => {
  const root = isolated(t)
  for (const d of ['tools', 'public', 'content']) mkdirSync(join(root, d))
  const script = join(root, 'tools', 'check-media.mjs')
  copyFileSync(new URL('../tools/check-media.mjs', import.meta.url), script)
  const pic = join(root, 'public', 'sample.webp')
  const digest = createHash('sha256').update('sample').digest('hex')
  writeFileSync(join(root, 'content', 'public-files.json'), JSON.stringify({ 'sample.webp': digest }))
  const check = (failure) => {
    const result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' })
    if (!failure) return assert.equal(result.status, 0, result.stderr)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, failure)
  }
  check(/Missing files/)
  writeFileSync(pic, 'sample')
  check()
  // Simulate an accidental allowlist update using only dummy bytes.
  for (const file of ['irk.webp', 'Birmingham.webp', 'taha-sm.webp', 'licenses/irk.webp']) {
    const dest = join(root, 'public', file)
    mkdirSync(join(dest, '..'), { recursive: true })
    writeFileSync(dest, 'sample')
    writeFileSync(
      join(root, 'content', 'public-files.json'),
      JSON.stringify({ 'sample.webp': digest, [file]: digest }),
    )
    check(/Unapproved file/)
    rmSync(dest)
  }
  writeFileSync(join(root, 'content', 'public-files.json'), JSON.stringify({ 'sample.webp': digest }))
  check()
  for (const file of ['extra.webp', 'licenses/extra.webp']) {
    const dest = join(root, 'public', file)
    mkdirSync(join(dest, '..'), { recursive: true })
    writeFileSync(dest, 'sample')
    check(/Unapproved file/)
    rmSync(dest)
  }
  writeFileSync(pic, 'modified')
  check(/Review changed media/)
  rmSync(pic)
  const sibling = join(root, 'outside.webp')
  writeFileSync(sibling, 'sample')
  symlinkSync(sibling, pic)
  check(/Unapproved file/)
})
