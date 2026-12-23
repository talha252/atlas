import { test } from 'node:test'
import assert from 'node:assert/strict'
import { anabasis, anabasisRoute, anabasisPassages, chapters, placeNotes, placeParts, routeExample } from '../src/anabasis.ts'
import { works, savedDocument, selectWorks } from '../src/library.ts'

test('Book I contains the complete aligned ten chapters and canonical routes', () => {
  assert.equal(anabasis.length, 205)
  assert.equal(new Set(anabasis.map(p=>p.ref)).size, 205)
  assert.deepEqual(chapters, Array.from({length:10},(_,i)=>String(i+1)))
  assert.deepEqual(chapters.map(c=>anabasisPassages(c).length), [11,27,21,19,17,11,20,29,31,19])
  for (const p of anabasis) {
    assert.ok(p.greek.trim() && p.english.trim())
    const [,chapter,section] = p.ref.split('.')
    assert.equal(anabasisRoute(chapter,section), '#/anabasis/'+chapter+'/'+section)
  }
  assert.equal(anabasisRoute('2','999'), undefined)
  assert.equal(anabasisRoute('11'), undefined)
  assert.equal(anabasisRoute('2','5'),routeExample)
})

test('mapped words match original and translated text; no invented crossing pin', () => {
  const p = anabasis.find(p=>p.ref==='1.2.5')
  assert.ok(p.greek.includes('Σάρδεων') && p.greek.includes('Μαίανδρον'))
  assert.deepEqual(placeParts(p.greek,p.ref).flatMap(p=>p.place?[p.place]:[]), ['sardis','maeander'])
  assert.deepEqual(placeParts(p.english,p.ref).flatMap(p=>p.place?[p.place]:[]), ['sardis','maeander'])
  assert.equal(placeNotes.maeander.coordinate,null)
  assert.deepEqual(placeParts('Sardis','1.1.1'),[{text:'Sardis',place:undefined}])
  const q=anabasis.find(p=>p.ref==='1.2.6')
  assert.deepEqual(placeParts(q.greek,q.ref).flatMap(p=>p.place?[p.place]:[]), ['colossae'])
  assert.ok(placeParts(q.english,q.ref).some(p=>p.place==='colossae'))
})

test('the book is searchable in the collection and resume validates its route', () => {
  const all=works()
  assert.equal(selectWorks(all,'book','ancient','Ksenophon')[0].href, routeExample)
  assert.equal(savedDocument(all,'#/anabasis/8/10').href,'#/anabasis/8/10')
  assert.equal(savedDocument(all,'#/anabasis/8/999'),undefined)
})
