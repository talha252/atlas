import assert from 'node:assert/strict'
import test from 'node:test'
import { stripPlace, stripUrl } from '../src/inscription.ts'
import { emptyJournal, parseBackup, stageBackup } from '../src/journal.ts'
import { eventSource, learningReport } from '../src/learning.ts'
import { occurrences } from '../src/lexicon.ts'

const at = Date.UTC(2026, 11, 18)
const backup = (learning) => ({ ...emptyJournal(), version: 2, learning })

test('v2 preserves read and display events at every plate and sign without awarding recall', () => {
  const events = []
  const addresses = new Set()
  for (const { line, word, id } of occurrences) {
    for (const layer of line.plates.keys()) {
      // Sign -1 selects the whole word. Turning on transliteration there
      // must preserve the same address as selecting an individual sign does.
      for (let sign = -1; sign < word.chunks.length; sign++) {
        addresses.add(stripUrl(line, word.r, layer, sign))
        for (const kind of ['read', 'display']) {
          events.push({
            kind, id, layer, sign, mask: kind === 'read' ? 1 : 3,
            at: at + events.length, uid: 'visit-' + events.length,
          })
        }
      }
    }
  }
  assert.equal(addresses.size, 1313)
  assert.equal(events.length, addresses.size * 2)
  const original = backup(events)
  const restored = parseBackup(JSON.parse(JSON.stringify(original)))
  assert.deepEqual(restored, original)
  const first = stageBackup(emptyJournal(), restored)
  assert.equal(first.added.learning, events.length)
  const repeat = stageBackup(first.after, restored)
  assert.deepEqual(repeat.added, { marks: 0, notes: 0, attempts: 0, learning: 0 })
  assert.deepEqual(repeat.after, original)
  const report = learningReport(repeat.after.learning)
  assert.equal(report.events.length, events.length)
  assert.equal(report.visits.length, addresses.size)
  assert.equal(report.viewed, 244)
  assert.equal(report.independent, 0)
  assert.equal(report.successes, 0)
  assert.ok(report.forms.every((row) => row.stage === 'seen' && !row.attempts.length))
  for (const event of report.events) {
    const href = eventSource(event)
    assert.ok(addresses.has(href), href)
    const place = stripPlace(href)
    assert.ok(place, href)
    assert.equal(place.line.id + '/' + place.line.words[place.index].id, event.id)
    assert.equal(place.layer, event.layer)
    assert.equal(place.sign, event.sign)
  }
})

test('one unknown E8 group rejects the entire merge and preserves the existing journal', () => {
  const visit = { uid: 'saved', kind: 'read', id: 'orkhon-e8/gave', at, layer: 0, sign: -1, mask: 15 }
  const current = parseBackup(backup([visit]))
  const before = structuredClone(current)
  const incoming = backup([
    { ...visit, uid: 'valid', id: 'orkhon-e8/served-east' },
    { ...visit, uid: 'unknown', id: 'orkhon-e8/unknown-group' },
  ])
  assert.throws(() => stageBackup(current, incoming), /Invalid learning record/)
  assert.deepEqual(current, before)
})
