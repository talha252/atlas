import test from 'node:test'
import assert from 'node:assert/strict'
import { studies, studyFor, orderedUses } from '../src/morphology.ts'
import { stripPlace, stripUrl, plateStrip } from '../src/inscription.ts'
import { searchWords, occurrences } from '../src/lexicon.ts'
import { learningReport, uncertain, formKey } from '../src/learning.ts'
import { parseLearning } from '../src/learningEvents.ts'

const aids = { script: true, latin: true, grammar: true, translation: true }
const all = studies.flatMap(group => group.members)
const refs = list => list.map(({hit}) => hit.row + '/' + hit.number)
const group = name => studies.find(g => g.study === name).members

test('the four studies resolve only the intended 14 occurrences on their actual plates', () => {
  assert.equal(occurrences.length, 244)
  assert.deepEqual(refs(group('wisdom')), ['5/19','5/29'])
  assert.deepEqual(refs(group('place')), ['2/2','2/9'])
  assert.deepEqual(refs(group('agreement')), ['3/26','6/3'])
  assert.deepEqual(refs(group('people')), ['1/25','2/10','3/24','4/20','6/2','6/6','6/17','6/21'])
  for (const {hit, href, phrase, span} of all) {
    const place = stripPlace(href)
    assert.equal(plateStrip(place.line, place.layer).boxes[place.index].word, hit.word)
    assert.equal(phrase.filter(w => w.word === hit.word).length, 1)
    assert.equal(phrase.length, span[1] - span[0] + 1)
    assert.equal(phrase[hit.number - span[0]].word, hit.word)
    for (let i = 0; i < hit.word.chunks.length; i++) {
      const signUrl = stripUrl(place.line, hit.word.r, place.layer, i)
      const start = stripPlace(signUrl)
      assert.equal(start.sign, i)
      assert.equal(start.href, signUrl)
    }
  }
  assert.equal(studyFor(searchWords('D7 bodunka')[0], aids), undefined)
})

test('ordered parts reproduce the dictionary parse and normalized reading independently of sign count', () => {
  for (const item of all) {
    assert.equal(item.segments.map(s => s.form).join(''), item.hit.entry.parse)
    for (const parts of [item.segments, item.alternative].filter(Boolean)) {
      assert.equal(parts.map(s => s.form).join('').replaceAll('+',''), item.hit.form)
      for (const [i, s] of parts.entries()) {
        assert.equal(s.form.startsWith('+'), i !== 0)
        assert.equal(s.certainty === 'disputed', !!item.alternative && i > 0)
        assert.match(s.source.url, /^https:.*#page=\d+$/)
        assert.ok(s.source.name)
      }
    }
  }
  const [ruler, official] = group('wisdom')
  assert.deepEqual(ruler.segments, official.segments)
  assert.equal(ruler.role, 'modifier')
  assert.equal(official.role, 'predicate')
  assert.equal(ruler.hit.word.chunks.length, official.hit.word.chunks.length + 1)
  assert.deepEqual(official.phrase.filter(p => p.supply).map(p => [p.word.id,p.supply]), [['unwise-commanders','⟨ermiş⟩']])
  assert.equal(official.phrase.filter(p => p.text === 'ermiş').length, 1)
  assert.equal(official.segments.length, 2)
  assert.equal(group('place')[1].segments[1].form, '+da')
  assert.equal(group('place')[1].segments[2].form, '+kı')
  assert.deepEqual(group('agreement').map(m => m.ending), ['', '+süz'])
})

test('each example has a bilingual explanation, independent optional question and worked solution', () => {
  const prompts = new Set()
  for (const {name, members, start} of studies) {
    assert.ok(members.includes(start))
    for (const item of members) {
      const {prompt, choices, answer, why} = item.question
      prompts.add(prompt.tr)
      for (const lang of ['tr', 'en']) {
        assert.notEqual(choices[0][lang], choices[1][lang])
        assert.ok(choices[answer][lang])
        for (const text of [name, prompt, ...choices, why, item.note, item.roleName,
          ...[...item.segments, ...(item.alternative || [])].flatMap(s => [s.label, s.function])]) {
          assert.ok(text[lang].trim().length)
        }
      }
    }
  }
  assert.equal(prompts.size, 14)
})

test('sorting the eight examples preserves the source order and keeps distinct homographs', () => {
  const [first] = group('people')
  const original = refs(group('people'))
  for (const lang of ['tr','en']) {
    for (const order of ['ending','role']) {
      const sorted = orderedUses(first, order, lang)
      const keys = sorted.map(item => order === 'ending' ? item.ending : item.roleName[lang])
      assert.deepEqual(keys, [...keys].sort((a,b) => a.localeCompare(b, lang)))
      assert.deepEqual(refs(sorted).sort(), [...original].sort())
    }
    assert.deepEqual(refs(orderedUses(first, 'line', lang)), original)
  }
  assert.deepEqual(refs(group('people').filter(i => !i.ending)), ['4/20','6/6','6/21'])
  assert.deepEqual(refs(group('people').filter(i => i.ending === '+ı')), ['3/24','6/2'])
})

test('switching analyses cannot create a new form or turn disputed or worn evidence into mastery', () => {
  const item = group('people')[6]
  assert.equal(item.ending,'+lı+ğ')
  assert.equal(item.alternative[1].form,'+lığ')
  assert.equal(item.alternative[1].source.url, item.hit.entry.reference)
  assert.deepEqual(refs(all.filter(a => uncertain(a.hit, 0))), ['2/2','6/6','6/17'])
  const {hit} = item
  const log = [1,2,9].map(at => parseLearning({ kind: 'recall', id: hit.id, uid: 'paired-' + at, at: at*86400000,
    layer: 0, input: hit.form, hints: 0, retry: false, prior: null, step: '' }))
  const status = learningReport(log).byForm.get(formKey(hit))
  assert.equal(status.successes, 0)
  assert.deepEqual([...status.evidence.values()], ['uncertain','uncertain','uncertain'])
})

test('grammar and transliteration control every study without changing script or translation preferences', () => {
  for (let mask = 0; mask < 16; mask++) {
    const state = Object.freeze({script: !!(mask&1), latin: !!(mask&2), translation: !!(mask&4), grammar: !!(mask&8)})
    const visible = occurrences.map(h => studyFor(h, state)).filter(Boolean)
    assert.equal(visible.length, state.latin && state.grammar ? 14 : 0)
    for (const item of visible) assert.ok(all.includes(item))
  }
})
