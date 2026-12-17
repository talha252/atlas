import type { Text } from './data'
import { compareLatin } from './linePractice.ts'

const t = (tr: string, en: string): Text => ({ tr, en })
// Positions in the existing 3110 × 1680 crop of Penn's plate XVIII.
// Each frame covers a group. Normalized signs are never positioned as traced strokes.
function word(
  left: number,
  right: number,
  glyph: string,
  units: string,
  meaning: Text,
  variant?: string,
) {
  return { left, right, glyph, units, latin: units.replace(/[ ()]/g, ''), meaning, variant }
}
export type ReadingWord = ReturnType<typeof word>
export const verdict = (input: string, w: ReadingWord) => compareLatin(input, w.latin, w.variant)
export const samples = [
  {
    id: 'KT-E2.1-5',
    revision: 1,
    line: 2,
    row: 39,
    top: 696,
    height: 101,
    page: 21,
    words: [
      word(2641, 2874, '𐱅𐰇𐰼𐱅', 't ö r t', t('dört', 'four')),
      word(2432, 2615, '𐰉𐰆𐰞𐰭', 'b u l(u) ŋ', t('yön, bucak', 'direction, quarter'), 'bolıŋ'),
      word(2223, 2397, '𐰴𐰆𐰯', 'k o p', t('hep, tümü', 'all')),
      word(2041, 2203, '𐰖𐰍𐰃', 'y(a) ğ ı', t('düşman', 'enemy')),
      word(1866, 2039, '𐰼𐰢𐰾', '(e)r m(i) ş', t('imiş', 'reportedly was')),
    ],
    translation: t(
      'Dört yandaki halkların hepsi düşmanmış.',
      'The peoples in all four directions were said to be enemies.',
    ),
    note: t(
      'İkinci sözcüğün son işareti bu kopyada belirsiz. Tekin buluŋ, Türk Bitig bolıŋ okur. Her ikisini de karşılaştırabilirsin.',
      'The last sign of word two is unclear in this reproduction. Tekin reads buluŋ and Türk Bitig reads bolıŋ. Both readings are recognized.',
    ),
    sense: {
      revision: 1,
      prompt: t('Bu cümle ne bildiriyor?', 'What does this sentence report?'),
      options: [
        t('Her yandaki halklar düşmanmış.', 'The peoples on every side were enemies.'),
        t('Düşmanlar yalnızca bir yönden gelmiş.', 'Enemies came from just one direction.'),
        t('Dört halk bir anlaşma yapmış.', 'Four peoples made an agreement.'),
      ],
      correct: 0,
      reason: t(
        'Tört buluŋ dört yönü, kop ise bütününü anlatır. Yağı, bu halkları düşman olarak niteler.',
        'Tört buluŋ sets the scope to all four directions. Kop includes everyone in that scope. Yağı identifies them as enemies.',
      ),
    },
    focus: 3,
    question: t(
      'Dördüncü sözcüğü okurken hangi ünlüyü eklersin?',
      'Which vowel does the reader supply in word four?',
    ),
    choices: [
      t('Son ı, çünkü yalnızca a yazılmış.', 'The final ı, because only a is written.'),
      t(
        'İlk a, çünkü son ı için ayrı bir işaret var.',
        'The first a, because the final ı has its own sign.',
      ),
      t(
        'İkisini de, çünkü yalnızca ünsüzler yazılmış.',
        'Both, because only consonants are written.',
      ),
    ],
    correct: 1,
    reason: t(
      'y(a)ğı sözcüğünde 𐰖 ile 𐰍 arasında a işareti yok. Soldaki 𐰃 ise son ı sesini gösterir.',
      'In y(a)ğı there is no sign for a between 𐰖 and 𐰍. The leftmost 𐰃 writes the final ı.',
    ),
  },
  {
    id: 'KT-E6.1-4',
    revision: 1,
    line: 6,
    row: 35,
    top: 294,
    height: 100,
    page: 22,
    words: [
      word(2556, 2890, '𐰋𐰏𐰠𐰼𐰃', 'b(e) ğ l(e) r i', t('beyleri', 'their lords'), 'begleri'),
      word(2236, 2518, '𐰉𐰆𐰑𐰣𐰃', 'b o d(u) n ı', t('halkı', 'their people')),
      word(1905, 2215, '𐱅𐰇𐰔𐰾𐰔', 't ü z s(ü) z', t('itaatsiz, uyumsuz', 'disobedient, at odds')),
      word(1738, 1879, '𐰇𐰲𐰇𐰤', 'ü ç ü n', t('için, çünkü', 'because')),
    ],
    translation: t(
      'Beyleri ve halkı itaat etmediği için…',
      'Because their lords and their people were disobedient…',
    ),
    note: t(
      'Bu bir yan cümle. Son sözcüğün bütün işaretleri bu kopyada ayrı ayrı seçilemiyor. Dizgi, Türk Bitig’in normalleştirilmiş metnini izler.',
      'This is a dependent clause. The individual strokes of the final word are hard to separate here. The typeset sequence follows the normalized text in Türk Bitig.',
    ),
    sense: {
      revision: 1,
      prompt: t('Bu sözler neyi açıklıyor?', 'What does this clause explain?'),
      options: [
        t('Beylerin verdiği bir buyruğu', 'An order given by the lords'),
        t('Halkın göç ettiği yönü', 'The direction the people moved in'),
        t(
          'Beylerin ve halkın itaatsizliğini bir neden olarak',
          'The disobedience of the lords and people as a cause',
        ),
      ],
      correct: 2,
      reason: t(
        'Tüzsüz hem beyleri hem halkı niteler. Üçün bütün bu durumu bir nedene bağlar. Sonucu öğrenmek için devamını okumak gerekir.',
        'Tüzsüz describes both groups. Üçün makes their disobedience the reason for what follows. The result lies beyond this excerpt.',
      ),
    },
    focus: 2,
    question: t(
      'Üçüncü sözcükte iki ü ünlüsü nasıl yazılmış?',
      'How are the two ü vowels represented in word three?',
    ),
    choices: [
      t(
        'İlki yazılmış, ikincisi eki okurken tamamlanır.',
        'The first is written. The second is supplied when reading the suffix.',
      ),
      t('Yalnızca ikinci ü için işaret var.', 'Only the second ü has a sign.'),
      t('İki ayrı 𐰇 işareti var.', 'There are two separate 𐰇 signs.'),
    ],
    correct: 0,
    reason: t(
      'tüz-s(ü)z içinde 𐰇 kökün ünlüsüdür. Ekteki 𐰾 ve 𐰔 arasına ü ekleyerek -süz okuruz.',
      'In tüz-s(ü)z the sign 𐰇 belongs to the stem. Supply ü between 𐰾 and 𐰔 to read the suffix -süz.',
    ),
  },
]
export type Sample = (typeof samples)[number]
