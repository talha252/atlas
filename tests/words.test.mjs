import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { occurrences } from '../src/lexicon.ts'
import { radicals, similarity } from '../src/wordForms.ts'
import { build, context, tokenize, trace } from '../tools/words.mjs'

const db = build()
after(() => db.close())
const surfaces = (rows) => new Set(rows.map((w) => w.surface))

test('tokenizing keeps editorial marks on words and drops numbers, line labels and gaps', () => {
  assert.deepEqual(tokenize("1'. 2(disz) a#-na [...] _lugal_", 'CDLI'), ['a#-na', 'lugal'])
  assert.deepEqual(tokenize('τὴν ⟦δὲ⟧ δύνα[μιν], […] ὡς.', 'DDbDP'), ['τὴν', 'δύνα[μιν]', 'ὡς'])
  assert.deepEqual(tokenize('כָּל־מֶלֶךְ', 'OSHB').length, 2)
})

test('every dictionary occurrence is stored once with a root and a link to its place', () => {
  const rows = db.prepare("SELECT * FROM words WHERE root_basis = 'dictionary'").all()
  assert.deepEqual(rows.map((w) => w.href), occurrences.map((o) => '#/line/' + o.id))
  assert.ok(rows.every((w) => w.root))
  assert.equal(db.prepare('SELECT count(*) AS n FROM words WHERE form = \'\'').get().n, 0)
})

test('roots join different words and stay separate from lookalikes', () => {
  const wise = trace(db, 'bilge')
  assert.deepEqual(surfaces(wise.relatives), new Set(['biliğsiz']))
  assert.ok(surfaces(wise.lookalikes).has('ilgerü'))
  const written = trace(db, 'kitab')
  for (const word of ['kitābi', 'mekteb', 'kâtib', 'mektûb', 'وكتب']) assert.ok(surfaces(written.relatives).has(word), word)
  const sky = trace(db, 'teŋri')
  assert.ok(surfaces([...sky.seeds, ...sky.lookalikes]).has('täŋri'))
})

test('a word can be found by meaning, headword or Latin letters', () => {
  assert.ok(surfaces(trace(db, 'sky').seeds).has('teŋri'))
  assert.ok(surfaces(trace(db, 'halk').seeds).has('bodun'))
  const king = trace(db, 'basileus')
  assert.ok(king.seeds.length > 20 && king.seeds.every((w) => w.lang === 'grc'))
  assert.ok(surfaces(king.lookalikes).has('βασιλέως'))
  assert.ok(surfaces(trace(db, 'dynamis').lookalikes).has('δύναμιν'))
  assert.deepEqual(trace(db, '...').seeds, [])
  assert.match(context(db, king.seeds[0]), /«βασιλεὺς»/)
})

test('consonant roots and spelling scores follow their limits', () => {
  for (const [form, root] of [['مكتوب', 'k-t-b'], ['كاتبه', 'k-t-b'], ['מלכה', 'm-l-k'], ['למלך', 'm-l-k'], ['الله', ''], ['ما', '']])
    assert.equal(radicals(form), root, form)
  assert.equal(similarity('kağan', 'kağan'), 1)
  assert.equal(similarity('ol', 'olur'), 0)
  assert.ok(similarity('στρατηγοσ', 'στρατιωτησ') >= 0.5)
})
