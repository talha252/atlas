// Reproduce known issues on synthetic inputs. A new result needs human review.
// Run with --strict for a nonzero exit when any of these issues still occurs.
import assert from 'node:assert/strict'
import { begin, update, restore, evidence } from '../src/independentSession.ts'
import { leafResults } from '../src/leaves.ts'
import { works, selectWorks } from '../src/library.ts'
import { occurrences } from '../src/lexicon.ts'
import { compareReading } from '../src/linePractice.ts'

const risks = []
function report(id, message) {
  risks.push(id)
  console.log('REVIEW ' + id + ' — ' + message)
}
const catalogue = works()
const search = []
for (const query of ['G10', 'ἐνάτου']) {
  const header = leafResults(query).find((r) => r.d.id === 'rosetta')?.href
  assert.ok(header, 'Header search lost ' + query)
  const collection = selectWorks(catalogue, 'all', 'all', query).find((r) => r.id === 'rosetta')?.href
  if (collection !== header) search.push(query + ' → ' + header + ' vs ' + (collection ?? 'no result'))
}
if (search.length) report('Q1', search.join(', '))

const draft = [{ type: 'start', index: 0 }, { type: 'seal' }, { type: 'sense', choice: 0 }]
  .reduce(update, begin())
delete draft.rounds[0].draft.seenInAtlas
const submitted = update(restore(JSON.stringify(draft)),
  { type: 'finish', choice: 1, now: Date.UTC(2026, 11, 18) })
const legacy = evidence(submitted).passages[0].first
assert.equal(legacy.seenInAtlas, null)
if (legacy.unaidedFirst) report('Q2', 'Unknown exposure coexists with unaidedFirst=true in a legacy report.')

const results = new Map()
for (const { word } of occurrences) {
  if (!word.variant) continue
  const kind = compareReading(word.variant, word)
  results.set(kind, (results.get(kind) ?? 0) + 1)
}
assert.ok(results.size)
if (results.has('keyboard') || results.has('surface')) report('Q3',
  'Exact alternate spellings classified as ' + [...results].map(([k, n]) => k + ' ' + n).join(', '))
console.log(risks.length + ' open review items. See docs/quality.md for interpretation and manual checks.')
if (process.argv.includes('--strict') && risks.length) process.exitCode = 1
