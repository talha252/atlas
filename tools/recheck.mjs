import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { build } from 'vite'
import { manifest, verifyOutput } from './manifest.mjs'

// Compare two independent builds. Never overwrite the first candidate.
const expected = JSON.parse(readFileSync('dist/release.json', 'utf8'))
const temp = mkdtempSync(join(tmpdir(), 'atlas-build-'))
try {
  await build({ logLevel: 'error', build: { outDir: temp, emptyOutDir: true } })
  verifyOutput(expected, manifest(temp))
  console.log('Matched two builds across ' + Object.keys(expected.output).length + ' output files.')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
