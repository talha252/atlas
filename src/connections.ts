import { findObject, readingUrl, type Artifact, type Region } from './facsimiles.ts'
import { readCursor } from './focusWords.ts'
import { stripPlace, stripUrl } from './inscription.ts'
import { readingLines } from './linePractice.ts'
import { preference, readingPlace, remember } from './readingPlace.ts'

// This is an editorial index. Matching a string alone does not establish
// that the word, sense or root is shared between two sources.
export const relationships = {
  editorial: { tr: 'Bağlam karşılaştırması', en: 'Editorial comparison' },
  word: { tr: 'Aynı sözcük', en: 'Same word' },
  sense: { tr: 'Aynı sözcük · Farklı anlam', en: 'Same word · Different senses' },
  suffix: { tr: 'Ortak ek', en: 'Shared suffix' },
  root: { tr: 'Ortak kök', en: 'Shared root' },
  spelling: { tr: 'Aynı yazım', en: 'Same spelling' },
}
const links = [
  ['orkhon-e7/to-khagan', 'orkhon-e8/eastern-khagan', 'editorial',
    'D7’de kağan+ka, sonraki satırdaki körmiş ile birlikte kime boyun eğildiğini gösterir. D8’de aynı biçimden sonra teği gelir. Bu kez seferin nereye kadar uzandığını öğreniriz.',
    'On E7, kağan+ka goes with körmiş on the next line and identifies the ruler they submitted to. On E8, teği follows the same form and marks how far the campaign reached.'],
  ['orkhon-e2/mountains', 'orkhon-e8/eastern-khagan', 'suffix',
    'D2’de yış+ka teği, D8’de kağan+ka teği. Hedef değişir ama +ka ile teği birlikte yine bir sınır çizer.',
    'Compare yış+ka teği on E2 with kağan+ka teği on E8. The destination changes, but +ka followed by teği still sets a limit.'],
  ['orkhon-e8/gave', 'orkhon-e8/served-east', 'editorial',
    'İlk birmiş tek başına yüklem olur. Verilenler emek ve güçtür. Süleyü birmiş sözünde seferi anlatan süleyü, seferin başkası adına yapıldığını belirten ise birmiş’tir.',
    'The first birmiş is a main verb. What they gave was labour and strength. In süleyü birmiş the campaign is expressed by süleyü, while birmiş tells us it was undertaken for someone else.'],
  ['orkhon-e1b/governed', 'orkhon-e8/gave', 'editorial',
    'D1’de tuta birmiş sözünde bir- yardımcı fiildir. D8’de işiğ küçüğ birmiş derken bir- asıl fiildir. Önünde iki nesne bulunur.',
    'On E1, bir- follows a converb in tuta birmiş and works as an auxiliary. On E8, in işiğ küçüğ birmiş, it has two objects and is the main verb.'],
  ['orkhon/sky', 'irk/sky', 'sense',
    'Taşta gökyüzü, el yazmasında bir tanrı. İlk ünlü iki metinde de yazılmamıştır.',
    'The four signs refer to the sky on the stone and a deity in the manuscript. Both readings supply the first vowel.'],
  ['orkhon-e2/head', 'irk/horse', 'suffix',
    'Baş+lığ ve at+lıg aynı ekle kurulur. Yazıtta bu ekten sonra bir de belirtme eki vardır.',
    'Baş+lığ and at+lıg both describe having something. The inscription adds an accusative ending.'],
  ['orkhon-e4/renowned', 'irk/horse', 'suffix',
    'Kü+lüğ “ün sahibi”, at+lıg “at sahibi” demektir. Aynı ek ünlü uyumuna göre değişir.',
    'Kü+lüğ describes someone with renown, at+lıg someone with a horse. Vowel harmony changes the suffix.'],
  ['birmingham/book', 'kitab/head', 'word',
    'El yazmasında kitābi, sözlükte kitâb. Arapça tamlamadaki son -i, Osmanlıca madde başında yer almaz.',
    'Compare Arabic kitābi in the manuscript with Ottoman kitâb in the lexicon. The Arabic genitive ending is absent from the headword.'],
  ['birmingham/what', 'taha/negative', 'spelling',
    'Kehf’te mā “şey” anlamında bir ilgi sözcüğüdür. Tâ Hâ’da aynı yazım fiili olumsuz yapar.',
    'In al-Kahf, mā refers to what was revealed. In Ṭā Hā, the same spelling negates the verb.'],
  ['kitab/head', 'katib/head', 'root',
    'Kitâb yazılan eser, kâtib yazan kişidir. İki biçimde de k–t–b ünsüzlerini izle.',
    'Kitâb names the book and kâtib the writer. Trace the consonants k–t–b in both forms.'],
  ['kitab/head', 'redhouse/head', 'root',
    'Kitâb ve mekteb, k–t–b kökünden gelir. Mekteb burada bir yer adıdır.',
    'Kitâb and mekteb share the root k–t–b. Mekteb names a place, a school.'],
  ['katib/head', 'mektub/head', 'root',
    'Kâtib yazan kişi, mektûb ise yazılmış olandır. İkisinde de k–t–b kökünü bul.',
    'Kâtib is the person who writes. Mektûb describes what is written. Both share k–t–b.'],
  ['mektub/head', 'redhouse/head', 'root',
    'Mektûb ile mekteb sözcüklerinde m köke ait değildir. Kök ünsüzleri k–t–b’dir.',
    'The initial m of mektûb and mekteb lies outside the root. The three root consonants are k–t–b.'],
  ['kitab/katib', 'katib/head', 'word',
    'İlk sayfadaki kâtib örneğini sözlükte kendi madde başında incele.',
    'Compare the example of kâtib with its own entry in the lexicon.'],
  ['kitab/kuttab', 'katib/kuttab', 'word',
    'Her iki sayfada da küttâb, kâtibin çoğuludur. Yazımını kitâb ile karşılaştır.',
    'Both pages give küttâb as the plural of kâtib. Compare its spelling with kitâb.'],
] as const

const key = (o: Artifact, r: Region) => o.id + '/' + r.id
export function connections(o: Artifact, r: Region) {
  const id = key(o, r)
  return links.flatMap(([a, b, kind, tr, en]) => {
    if (a !== id && b !== id) return []
    const [object, word] = (a === id ? b : a).split('/')
    const other = findObject(object)!
    const target = other.regions.find((v) => v.id === word)!
    return [{ o: other, r: target, kind, note: { tr, en } }]
  })
}
type Target = ReturnType<typeof connections>[number]
export function hasConnection(o: Artifact, r: Region, pair: Artifact, compare: Region) {
  return connections(o, r).some((hit) => hit.o === pair && hit.r === compare)
}

// A stored return address must still identify this exact word in a real
// reader. Preserve even the alternate plate, but never project a sign index
// onto a different spelling or a word linked only by root or suffix.
function position(path: string, o: Artifact, r: Region) {
  const line = stripPlace(path)
  if (line && line.line.o === o && line.line.words[line.index].r === r) return line
  const full = readingPlace(o, path)
  if (full?.r === r) return full
  const cursor = readCursor(path)
  if (cursor?.word.o === o && cursor.word.r === r) return { href: cursor.href, sign: cursor.index }
}
export const saveOrigin = (target: Target, path: string) =>
  remember('connection.' + key(target.o, target.r), path)
export function destination(o: Artifact, r: Region, href: string, target: Target) {
  const old = position(preference('connection.' + key(o, r)), target.o, target.r)
  const sign = r.glyph === target.r.glyph && target.kind === 'sense'
    ? position(href, o, r)?.sign ?? -1 : -1
  if (old && (sign < 0 || sign === old.sign)) return { href: old.href, back: true }
  const line = readingLines.find((l) => l.o === target.o)
  return {
    href: line ? stripUrl(line, target.r, 0, sign) : readingUrl(target.o, target.r, 0, sign),
    back: false,
  }
}
