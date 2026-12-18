import { tr, type Lang } from './data'
import type { Artifact, Region } from './facsimiles'
import { lookup } from './lexicon'
import { readingLines } from './linePractice'
import type { Aids } from './readingAids'

// Keep the category independent of the spelling and its translation. The
// manuscript's VATEC and Quranic Arabic Corpus links are in the source tab.
const noun: [string, string] = ['Ad', 'Noun']
const plural: [string, string] = ['Çoğul ad', 'Plural noun']
const adjective: [string, string] = ['Sıfat', 'Adjective']
const negative: [string, string] = ['Olumsuzluk edatı', 'Negative particle']
const address: [string, string] = ['Edat + ikinci tekil kişi zamiri', 'Preposition + second-person singular pronoun']
const labels: Record<string, Record<string, [string, string]>> = {
  irk: {
    title: ['Ad · unvan', 'Noun · title'],
    self: ['Birinci tekil kişi zamiri', 'First-person singular pronoun'],
    dawn: ['Zaman zarfı', 'Adverb of time'],
    evening: noun,
    gold: adjective,
    good: adjective,
    ol: ['İşaret zamiri', 'Demonstrative pronoun'],
    ala: adjective,
    horse: ['Addan türemiş sıfat', 'Adjective derived from a noun'],
    sky: noun,
  },
  birmingham: {
    recite: ['Bağlaç + ikinci tekil kişi emir kipi', 'Conjunction + second-person singular imperative'],
    what: ['İlgi zamiri', 'Relative pronoun'],
    reveal: ['Edilgen fiil · geçmiş zaman', 'Passive perfect verb'],
    to: address,
    from: ['Edat', 'Preposition'],
    book: ['Ad · mecrur', 'Noun · genitive'],
    lord: ['Mecrur ad + iyelik zamiri', 'Genitive noun + possessive pronoun'],
    no: negative,
    change: ['İsm-i fâil · mansup', 'Active participle · accusative'],
    words: ['Edat + çoğul ad + iyelik zamiri', 'Preposition + plural noun + possessive pronoun'],
  },
  taha: {
    bism: ['Kalıp söz', 'Formula'],
    two: ['Hurûf-ı mukattaa', 'Qur’anic initials'],
    negative,
    sent: ['Geçmiş zaman · birinci çoğul kişi', 'Perfect verb · first-person plural'],
    upon: address,
    quran: ['Özel ad · mansup', 'Proper noun · accusative'],
    purpose: ['Amaç edatı + mansup fiil', 'Purpose particle + subjunctive verb'],
  },
  redhouse: { head: noun, plural, children: plural, second: noun },
  kitab: { head: noun, kutub: plural, kuttab: plural, katib: noun },
  katib: { head: noun, katibe: ['Dişil ad', 'Feminine noun'], kuttab: plural, katiblik: noun },
  mektub: { head: adjective, mektup: noun, mekatib: plural, mektuplasmak: ['Mastar', 'Infinitive'] },
}

export default function ReadingNote({ o, r, aids, lang }: {
  o: Artifact
  r: Region
  aids: Aids
  lang: Lang
}) {
  if (!aids.grammar) return null
  const t = tr(lang)
  const word = readingLines.find((l) => l.o === o)?.words.find((w) => w.r === r)
  const entry = word && lookup(word).entry
  const label = labels[o.id]?.[r.id]
  const category = entry?.pos[lang] ?? (label && t(...label))
  const parse = entry?.parse ?? (o.id === 'irk' && r.id === 'horse' ? 'at+lıg' : '')
  // Free prose can quote the form and the meaning even with those layers
  // hidden. Keep grammatical categories available in every combination.
  const visible = (s: string) => aids.latin && aids.translation &&
    (aids.script || !/[\p{Script=Old_Turkic}\p{Script=Arabic}\p{Script=Cuneiform}]/u.test(s))
  const notes = [entry?.grammar[lang], r.explain[lang]].filter((s) => s && visible(s))
  if (!category && !notes.length) return null
  return (
    <div className="reading-note">
      {category && <span>{category}{aids.latin && parse && <> · <bdi>{parse}</bdi></>}</span>}
      {!!notes.length && (
        <details key={o.id + '/' + r.id}>
          <summary>{t('Okuma notu', 'Reading note')}</summary>
          {notes.map((note, i) => <p key={i}>{note}</p>)}
        </details>
      )}
    </div>
  )
}
