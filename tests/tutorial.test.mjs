import test from 'node:test'
import assert from 'node:assert/strict'
import { initialGuide, nearbyTopic, hasSeenTour, recordTour } from '../src/tutorial.ts'
import { topics } from '../src/tutorialTopics.ts'
import { occurrences } from '../src/lexicon.ts'
import { stripPlace } from '../src/inscription.ts'
import { leafById, leafUrl, wordIndex } from '../src/leaves.ts'
import { validTarget } from '../src/roots.ts'
import { findObject } from '../src/facsimiles.ts'
import { readingPlace } from '../src/readingPlace.ts'

test('first launch is limited to Home and explicit tour links stay replayable', () => {
  assert.equal(initialGuide('start',false), 'tour')
  assert.equal(initialGuide('start',true), undefined)
  for (const seen of [false,true]) {
    for (const route of ['line','research','leaf','notes','independent','read','course','progress'])
      assert.equal(initialGuide(route,seen), undefined)
    assert.equal(initialGuide('tutorial',seen), 'tour')
    assert.equal(initialGuide('guide',seen), 'index')
  }
})

test('skip and finish write only the tutorial flag and survive partial storage failures', () => {
  const before = Object.getOwnPropertyDescriptor(globalThis,'window')
  const failing = { getItem() { throw Error('blocked') }, setItem() { throw Error('quota') } }
  const data = new Map([['ya.lang','tr'],['ya.lastView','#/line/orkhon/sky']])
  const storage = { getItem: key => data.get(key), setItem: (key,value) => data.set(key,value) }
  try {
    for (const mode of ['done','skipped']) {
      for (const local of [storage,failing]) {
        data.delete('ya.guide.v1')
        globalThis.window = {localStorage:local,sessionStorage:local === failing ? storage : failing}
        assert.equal(hasSeenTour(),false)
        recordTour(mode)
        assert.equal(hasSeenTour(),true)
        assert.deepEqual([...data], [['ya.lang','tr'],['ya.lastView','#/line/orkhon/sky'],['ya.guide.v1',mode]])
      }
    }
    globalThis.window = {localStorage:failing, sessionStorage:failing}
    assert.doesNotThrow(() => recordTour('skipped'))
    assert.equal(hasSeenTour(),false)
  } finally {
    if (before) Object.defineProperty(globalThis, 'window', before)
    else delete globalThis.window
  }
})

test('contextual help has bilingual steps and valid reader destinations', () => {
  const ids = new Set(topics.map(t => t.id))
  assert.equal(ids.size,9)
  for (const [page,id] of [['collection'],['line'],['item'],['research'],['progress'],['notes'],['read'],['discover','books'],['check']])
    assert.ok(ids.has(nearbyTopic(page,id)))
  assert.equal(nearbyTopic('discover','signs'),'practice')
  for (const topic of topics) {
    assert.ok(topic.links.length && topic.steps.length)
    for (const item of [topic.title,...topic.steps,...topic.links.map(l=>l.label)])
      assert.ok(item.tr.trim() && item.en.trim())
    for (const {href} of topic.links) {
      const [,route,id,word,n] = href.split('/')
      assert.ok(href.startsWith('#/'))
      if (route === 'line') assert.equal(stripPlace(href)?.href, href)
      else if (route === 'item') assert.equal(readingPlace(findObject(id),href)?.href,href)
      else if (route === 'words') assert.ok(validTarget(id))
      else if (route === 'leaf' || (route === 'research' && word)) {
        const leaf = leafById(id)
        assert.ok(leaf)
        const url = leafUrl(leaf,wordIndex(leaf,n ?? word))
        assert.equal(route === 'leaf' ? url : url.replace('#/leaf/rosetta/','#/research/rosetta/greek/'),href)
      } else assert.match(href,/^#\/(start|collection|notes|check|read|course|independent|atlas|progress|research\/(rosetta|orkhon)|discover\/(archive|books|signs))$/)
    }
  }
})

test('samples stay on E1 and E5, away from the three first-reading exercises', () => {
  const first = occurrences.filter(h => h.row === '1' && h.number <= 3)
  assert.deepEqual(first.map(h=>h.form),['üze','kök','teŋri'])
  assert.equal(occurrences.find(h=>h.id==='orkhon-e5/unwise-rulers')?.entry.parse,'biliğ+siz')
})
