// Split the readings in content/ into words, store them in SQLite and trace one.
//   npm run words                 build the database and print its contents
//   npm run words -- kağan        trace a spelling, headword, root or meaning
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { occurrences } from '../src/lexicon.ts'
import { normalize } from '../src/search.ts'
import { fold, groupOf, radicals, romanize, similarity } from '../src/wordForms.ts'

const load = (name) => JSON.parse(readFileSync(new URL('../content/' + name + '.json', import.meta.url), 'utf8'))
const languages = {
  'Old Turkic': 'otk', 'Ottoman Turkish': 'ota', Sumerian: 'sux', Arabic: 'ar', Latin: 'la',
  'Ancient Greek': 'grc', 'Koine Greek': 'grc',
}
// The dictionary cuts words at living suffixes. These stems hide an older root or a variant stem.
const stems = { 'biliğ+': 'bil-', 'oğlıt+': 'oğl+', ekin: 'eki', 'bun+': 'bu', 'an+': 'ol' }
function turkicRoot(parse) {
  const first = /^[^-+\s]+[-+]?/.exec(parse)[0]
  return (stems[first] ?? first).replace('+', '').toLocaleLowerCase('tr')
}

// Editorial marks are kept in the surface form and removed before folding.
export function tokenize(text, source) {
  let s = text.replace(/⟦[^⟧]*⟧/g, ' ')
  if (source === 'CDLI') s = s.replace(/^\d+'?\.\s/gm, ' ').replace(/_/g, '')
  return s.replace(/\[?(?:…|\.\.\.)\]?/g, ' ').split(/[\s·־—]+/u)
    .filter((w) => /\p{L}/u.test(w) && !(source === 'CDLI' && /^[[(]*(?:\d|x[#?)\]]*$|N\])/i.test(w)))
    .map((w) => w.replace(/^[,.;:]+|[,.;:]+$/g, ''))
}
const damaged = (surface) => /[[\]⸢⸣⟨⟩#?]/.test(surface) ? 1 : 0

function script(text, fallback) {
  if (/[\u2c80-\u2cff]/.test(text)) return 'cop'
  if (/\p{Script=Greek}/u.test(text)) return 'grc'
  return fallback
}

function* readings() {
  const lines = Map.groupBy(occurrences, (o) => o.line)
  for (const [line, words] of lines) yield {
    source: 'Kül Tigin', ref: line.reference, title: line.title.en, lang: 'otk', date: '732',
    translation: line.translation.en,
    words: words.map((o) => ({
      surface: o.form, form: o.word.r.latin, glyph: o.word.r.glyph, lemma: o.entry.lemma, root: turkicRoot(o.entry.parse),
      parse: o.entry.parse, modern: o.entry.modern, gloss: o.word.r.gloss, href: '#/line/' + o.id,
    })),
  }
  for (const o of load('facsimiles').objects) {
    // The whole Kül Tigin text comes from the dictionary above. The other two label shapes.
    if (['orkhon', 'grain', 'tugra'].includes(o.id)) continue
    const lang = languages[o.language.en]
    yield {
      source: o.title.en, ref: o.ref, title: o.title.en, lang, date: o.period.en,
      words: o.regions.filter((r) => r.glyph).flatMap((r) => {
        const glyphs = r.glyph.split(' '), latin = r.latin.split(' ')
        // A phrase is stored word by word. Its translation belongs to the phrase.
        return (lang === 'ar' ? glyphs : [r.glyph]).map((glyph, i, all) => ({
          surface: all.length > 1 ? latin[i] ?? glyph : r.latin, glyph, gloss: r.gloss, href: '#/item/' + o.id + '/' + r.id,
        }))
      }),
    }
  }
  const notes = load('technical-gloss')
  const leaves = load('leaves')
  for (const leaf of leaves.filter((l) => l.id !== 'rosetta')) {
    const lang = languages[leaf.language.en]
    yield {
      source: leaf.title.en, ref: leaf.location.en, title: leaf.title.en, lang, date: leaf.date.en,
      translation: leaf.meaning.en,
      words: leaf.words.flatMap((w, i) => {
        const glyphs = w.glyph.split(' '), latin = w.latin.split(' ')
        return glyphs.map((glyph, n) => ({
          surface: latin[n], glyph, gloss: w, href: '#/leaf/' + leaf.id + '/' + (i + 1),
          lemma: glyphs.length === 1 ? notes[leaf.id]?.items[i]?.lemma : '',
        }))
      }),
    }
  }
  let position = 0
  const stone = leaves.find((l) => l.id === 'rosetta')
  for (const row of load('rosetta')) yield {
    source: stone.title.en, ref: 'Greek line ' + row.line, title: stone.title.en, lang: 'grc', date: stone.date.en,
    translation: row.meaning.en,
    words: row.words.map((w) => ({
      surface: w.latin, glyph: w.glyph, lemma: w.lemma, gloss: w, href: '#/leaf/rosetta/' + ++position,
    })),
  }
  const cone = load('gudea')
  yield {
    source: 'Gudea cone', ref: cone.pid, title: 'Gudea cone', lang: 'sux', date: 'c. 2100 BCE',
    words: cone.words.map((w) => ({ surface: w.latin, glyph: w.glyph, gloss: w, href: cone.source })),
  }
  for (const c of load('drehem')) yield {
    source: 'Drehem tablets', ref: c.pid, title: c.title.en, lang: 'sux', date: 'c. ' + c.year + ' BCE',
    translation: c.meaning.en,
    words: c.words.filter((w) => !/^\d/.test(w.latin)).map((w) => ({
      surface: w.latin, glyph: w.glyph, gloss: w, href: 'https://cdli.earth/artifacts/' + Number(c.pid.slice(1)),
    })),
  }
  for (const row of load('anabasis-book1')) {
    const [, chapter, section] = row.ref.split('.')
    yield {
      source: 'Anabasis', ref: row.ref, title: 'Xenophon · Anabasis', lang: 'grc', date: '4th century BCE',
      translation: row.english,
      words: tokenize(row.greek).map((surface) => ({ surface, href: '#/anabasis/' + chapter + '/' + section })),
    }
  }
  const shelf = { arc: 'arc', heb: 'he', mix: 'cuneiform' }
  for (const group of load('shelf').groups) for (const r of group.sample) {
    const base = shelf[group.key] ?? (/^[a-z]{2,3}$/.test(r.lang) ? r.lang : r.source === 'CDLI' ? group.key : r.lang)
    yield {
      source: r.source, ref: r.ref, title: r.title || r.ref, lang: base, date: r.period, translation: r.translation,
      words: tokenize(r.reading, r.source).map((surface) => ({
        surface, lang: r.source === 'CDLI' || r.source === 'OSHB' ? base : script(surface, base), href: r.url,
      })),
    }
  }
}

export function build(path = ':memory:') {
  const db = new DatabaseSync(path)
  db.exec(`
    CREATE TABLE texts (id INTEGER PRIMARY KEY, source TEXT, ref TEXT, title TEXT, lang TEXT, date TEXT, translation TEXT);
    CREATE TABLE words (
      id INTEGER PRIMARY KEY, text_id INTEGER REFERENCES texts, position INTEGER,
      surface TEXT, glyph TEXT, form TEXT, latin TEXT, lang TEXT, family TEXT,
      lemma TEXT, lemma_form TEXT, parse TEXT, root TEXT, root_basis TEXT, modern TEXT,
      gloss_tr TEXT, gloss_en TEXT, damaged INTEGER, href TEXT);
    BEGIN`)
  const text = db.prepare('INSERT INTO texts VALUES (NULL,?,?,?,?,?,?)')
  const word = db.prepare('INSERT INTO words VALUES (NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  for (const t of readings()) {
    const { lastInsertRowid } = text.run(t.source, t.ref, t.title, t.lang, t.date ?? '', t.translation ?? '')
    t.words.forEach((w, i) => {
      const lang = w.lang ?? t.lang
      const semitic = groupOf(lang) === 'semitic'
      const spelled = lang === 'grc' || semitic || lang === 'ota' ? w.glyph || w.surface : w.surface
      const form = fold(lang === 'ota' ? w.surface : w.form ?? spelled, lang)
      if (!form) return
      const lemma = w.lemma ?? ''
      // Ottoman lemmas in the content are Turkish words. The dictionary pages list Arabic loans.
      const guess = semitic || (lang === 'ota' && !lemma) ? radicals(fold(w.glyph || w.surface, 'ar')) : ''
      const root = w.root || guess
      word.run(lastInsertRowid, i + 1, w.surface, w.glyph ?? '', form,
        semitic && w.glyph ? fold(w.surface, lang) : romanize(form), lang, groupOf(lang),
        lemma, fold(lemma, lang), w.parse ?? '', root, w.root ? 'dictionary' : root ? 'consonants' : '', w.modern ?? '',
        w.gloss?.tr ?? '', w.gloss?.en ?? '', damaged(w.surface), w.href ?? '')
    })
  }
  db.exec(`COMMIT;
    CREATE INDEX words_form ON words(family, form);
    CREATE INDEX words_root ON words(root);
    CREATE INDEX words_text ON words(text_id, position)`)
  return db
}

const select = `SELECT w.*, t.source, t.ref, t.title, t.date FROM words w JOIN texts t ON t.id = w.text_id`

// Seeds match the query itself. Relatives share a seed's root. Lookalikes share only letters.
export function trace(db, input) {
  db.function('similarity', { deterministic: true }, similarity)
  const q = fold(input, ''), greek = fold(input, 'grc'), turkic = fold(input, 'otk'), latin = fold(input, 'la')
  const upsilon = q.replace(/y/g, 'u') // “dynamis” and “dunamis” both find δύναμις.
  if (!q) return { seeds: [], relatives: [], lookalikes: [] }
  const consonants = /^[a-z]+$/.test(q) ? q.replace(/[aeiouwy]/g, '') : ''
  let seeds = db.prepare(`${select} WHERE form IN (?, ?, ?, ?) OR latin IN (?, ?) OR lemma_form IN (?, ?)
    ORDER BY w.id`).all(q, greek, turkic, latin, q, upsilon, q, greek)
  if (!seeds.length) {
    const rows = db.prepare(`${select} WHERE root <> '' OR modern <> '' OR gloss_en <> '' ORDER BY w.id`).all()
    const means = (gloss) => gloss.split(/[^\p{L}\p{M}’-]+/u).some((w) => normalize(w) === q)
    seeds = rows.filter((w) => fold(w.modern, '') === q || means(w.gloss_en) || means(w.gloss_tr) ||
      fold(w.root, '') === (w.root_basis === 'consonants' && consonants.length === 3 ? consonants : q))
  }
  const seen = new Set(seeds.map((w) => w.id))
  const fresh = (rows) => rows.filter((w) => !seen.has(w.id) && seen.add(w.id))
  const roots = new Map(seeds.filter((w) => w.root).map((w) => [w.family + w.root, w]))
  const relatives = fresh([...roots.values()].flatMap((w) =>
    db.prepare(`${select} WHERE root = ? AND (family = ? OR root_basis = 'consonants') ORDER BY w.id`).all(w.root, w.family)))
  const forms = new Map(seeds.map((w) => [w.family + w.form, w]))
  // An unknown word is compared with every language.
  const probes = forms.size ? [...forms.values()] : [...new Set([q, upsilon])].map((form) => ({ family: null, form }))
  const lookalikes = fresh(probes.flatMap(({ family, form }) => db.prepare(`
    SELECT *, similarity(${family ? 'form' : 'latin'}, ?) AS score FROM (${select})
    WHERE score >= 0.5 AND family = coalesce(?, family) ORDER BY score DESC, id`).all(form, family)))
    .sort((a, b) => b.score - a.score || a.id - b.id)
  return { seeds, relatives, lookalikes }
}

export function context(db, word, reach = 3) {
  return db.prepare('SELECT id, surface FROM words WHERE text_id = ? AND position BETWEEN ? AND ? ORDER BY position')
    .all(word.text_id, word.position - reach, word.position + reach)
    .map((w) => (w.id === word.id ? '«' + w.surface + '»' : w.surface)).join(' ')
}

function print(db, label, rows) {
  const forms = Map.groupBy(rows, (w) => w.lang + ' ' + w.form + w.glyph)
  console.log(`\n${label}: ${rows.length} words, ${forms.size} forms`)
  for (const words of [...forms.values()].slice(0, 25)) {
    const [w] = words
    const notes = [w.lang, w.root && `root ${w.root}${w.root_basis === 'consonants' ? ' (by consonants)' : ''}`, w.gloss_en]
    console.log(`  ${w.surface} ${w.glyph}  ${notes.filter(Boolean).join(' · ')}`)
    for (const x of words.slice(0, 3)) console.log(`      ${x.source} ${x.ref}: ${context(db, x)}`)
    if (words.length > 3) console.log(`      and ${words.length - 3} more`)
  }
  if (forms.size > 25) console.log(`  and ${forms.size - 25} more forms`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Rebuilding takes about a second, so the file always matches content/.
  const file = fileURLToPath(new URL('../.artifacts/words.sqlite', import.meta.url))
  mkdirSync(new URL('../.artifacts/', import.meta.url), { recursive: true })
  rmSync(file, { force: true })
  const db = build(file)
  const query = process.argv.slice(2).join(' ')
  if (query) {
    const { seeds, relatives, lookalikes } = trace(db, query)
    print(db, 'Matches', seeds)
    print(db, 'Same root', relatives)
    print(db, 'Similar spelling', lookalikes)
  } else {
    console.table(db.prepare(`SELECT lang, count(DISTINCT text_id) AS texts, count(*) AS words,
      count(DISTINCT form) AS forms, sum(root <> '') AS rooted FROM words GROUP BY lang ORDER BY words DESC`).all())
    console.log(file)
  }
  db.close()
}
