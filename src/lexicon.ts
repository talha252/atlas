import annotations from '../content/lexicon.json' with { type: 'json' }
import { readingLines, type Word } from './linePractice.ts'
import { normalize } from './search.ts'

type Annotation = (typeof annotations)[keyof typeof annotations]
const records: Record<string, Annotation> = annotations

// Syllable breaks are reading aids for the normalized transcription, independent
// of both the written signs and the boundaries between grammatical morphemes.
const readings = new Map(
  `ü·ze kök teŋ·ri as·ra ya·ğız yer kı·lın·tuk·da e·kin a·ra ki·şi oğ·lı kı·lın·mış
   oğ·lın·ta e·çüm a·pam bu·mın ka·ğan iş·te·mi o·lur·mış o·lu·ru·pan tü·rük bo·du·nıŋ
   i·lin tö·rü·sin tu·ta bir·miş i·ti tört bu·luŋ kop ya·ğı er·miş sü sü·le·pen
   bu·luŋ·da·kı bo·du·nuğ al·mış baz kıl·mış baş·lı·ğığ yü·kün·tür·miş tiz·li·ğiğ
   sö·kür·miş il·ge·rü ka·dır·kan yış·ka te·ği ki·rü te·mir/ka·pığ·ka kon·tur·mış
   bil·ge alp ker·gek bol·mış yoğ·çı sı·ğıt·çı oğ·lı·tı e·rinç
   i·di ok·suz an·ça o·lu·rur buy·ru·kı ye·me beğ·le·ri bo·du·nı tüz a·nı
   ü·çün i·liğ tut·mış tu·tup tö·rüğ it·miş ö·zi
   öŋ·re kün tuğ·sık·da bük·li çöl·lüğ/el tab·gaç tü·püt a·par pu·rum kır·kız
   üç/ku·rı·kan o·tuz/ta·tar kı·tañ ta·ta·bı bun·ça bo·dun ke·li·pen sığ·ta·mış
   yoğ·la·mış an·tağ kü·lüğ an·ta kis·re i·ni·si e·çi·sin teğ kı·lın·ma·duk
   ka·ŋın bi·liğ·siz yab·lak
   tüz·süz teb·li·ğin kür·lü·ğin ar·mak·çı·sın i·ni·li e·çi·li kik·şür·tü·kin
   beğ·li bo·dun·lığ yo·ŋa·şur·tu·kın il·le·dük ıç·gı·nu ıd·mış
   ka·ğan·la·duk ka·ğa·nın yi·tü·rü bo·dun·ka beğ·lik u·rı oğ·lın kul bol·tı e·şi·lik kız küŋ
   beğ·ler a·tın ıt·tı tab·gaç·gı tu·tu·pan ka·ğan·ka
   kör·miş e·liğ yıl i·şiğ kü·çüğ sü·le·yü ku·rı·ğa·ru a·lı ka·ra ka·mağ`.split(/\s+/).map((s) => [
    s.replace(/·/g, '').replace('/', ' '), s.replace('/', ' '),
  ]),
)

const offsets = new Map<string, number>()
export const occurrences = readingLines.flatMap((line) => {
  const offset = offsets.get(line.reference) ?? 0
  offsets.set(line.reference, offset + line.words.length)
  const row = /^KT D(\d+)/.exec(line.reference)?.[1]
  return line.words.map((word, index) => {
    const id = line.id + '/' + word.id
    const entry = records[id]
    const { latin, glyph, gloss } = word.r
    const terms = [latin, glyph, entry.lemma, entry.modern, word.variant, gloss.tr, gloss.en, entry.parse]
      .filter((x): x is string => !!x)
    return {
      id, line, row, index, word, entry, terms,
      form: word.editorial ?? latin,
      pronunciation: readings.get(latin)!,
      number: offset + index + 1,
    }
  })
})
export type Occurrence = (typeof occurrences)[number]
const index = new Map(occurrences.map((r) => [r.word, r]))
export const lookup = (word: Word) => index.get(word)!
export const keywords = (word: Word) => lookup(word).terms
export const headwords = new Map<string, Occurrence[]>()
for (const item of occurrences) {
  const key = item.entry.lemma
  const forms = headwords.get(key) ?? []
  forms.push(item)
  headwords.set(key, forms)
}

// Compare attested spellings only. One written 𐰃 may be absent in the
// corresponding word. The shorter instance never gets a synthetic sign.
export function vowelPair(item: Occurrence) {
  for (const peer of headwords.get(item.entry.lemma) ?? []) {
    if (peer === item || peer.row !== item.row || peer.form !== item.form) continue
    const [long, short] = item.word.chunks.length > peer.word.chunks.length ? [item, peer] : [peer, item]
    const signs = Array.from(long.word.r.glyph)
    const index = signs.findIndex((glyph, i) =>
      glyph === '𐰃' && signs.filter((_, n) => n !== i).join('') === short.word.r.glyph)
    if (index >= 0) return { long, short, index }
  }
}

// A line reference can stand alone or narrow a query such as “E3 ermiş”.
export function splitQuery(input: string) {
  const ref = /^(?:KT\s*)?[DE](\d+)\b\s*/i.exec(input.trim())
  return { row: ref?.[1] ?? '', term: input.trim().slice(ref?.[0].length ?? 0) }
}
export function searchWords(input: string, selectedRow = '') {
  const { row: typedRow, term } = splitQuery(input)
  const row = typedRow || selectedRow
  const pool = row ? occurrences.filter((hit) => hit.row === row) : occurrences
  if (!term) return pool
  const q = normalize(term)
  if (!q) return []
  return pool
    .map((item) => {
      const fields = item.terms.map(normalize)
      const score = fields.slice(0, 2).includes(q) ? 4 : fields.includes(q) ? 3
        : fields.some((f) => f.startsWith(q)) ? 2 : fields.some((f) => f.includes(q)) ? 1 : 0
      return { item, score }
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.item)
}

// Short concordance for repeated forms. Respect sentence stops and the
// boundary of the five-word E2 exercise when showing neighbouring words.
export function contextOf(hit: Occurrence) {
  const { line, index } = hit
  const stops = [...(line.stops ?? []), ...(line.clauseBreaks ?? []), ...line.breaks]
  const start = Math.max(0, index - 2, ...stops.filter((n) => n <= index))
  const phrase = (from: number, to: number) => line.words.slice(from, to).flatMap((w) => {
    const text = w.editorial ?? w.r.latin
    return line.supply?.after === w.id ? [text, line.supply.form] : [text]
  }).join(' ')
  return {
    before: phrase(start, index),
    after: [
      line.supply?.after === hit.word.id ? line.supply.form : '',
      stops.includes(index + 1) ? '' : phrase(index + 1, index + 2),
    ].filter(Boolean).join(' '),
  }
}
