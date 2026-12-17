import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

test('corpus import separates apparatus, readings, language, source IDs, and gaps', () => {
  const run = spawnSync(
    'python3',
    [
      '-B',
      '-c',
      `
import sys
sys.path.insert(0, 'tools')
from corpus import accession, blocks, display, ET
from reading_shelf import group
assert accession('11.217.03') == '11.217.3'
assert accession('11.217.3 ?') is None
assert accession('MMA 11.217.3') is None
assert accession('11.217.3a') is None
assert group('OSHB','Hebrew/Aramaic') == 'arc'
assert group('CDLI','undetermined') == 'mix'
assert group('DDbDP','ar') == 'ar'
assert group('ISicily','la') == 'sic'
assert len(list(blocks(['&P001234 = A','1. a','& blank space','& P007890 = B']))) == 2
xml='<ab xmlns="urn:test"><lb/>a<supplied>b</supplied><gap/><unclear>c</unclear><note>note</note><choice><reg>new</reg><orig>old</orig></choice></ab>'
assert display(ET.fromstring(xml)).strip() == 'a[b][…]⸢c⸣old'
`,
    ],
    { encoding: 'utf8' },
  )
  assert.equal(run.status, 0, run.stderr)
})
