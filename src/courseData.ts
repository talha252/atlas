import type { Text } from './data'

export const skills = {
  direction: { tr: 'Yön', en: 'Direction' },
  sound: { tr: 'Sesler', en: 'Sounds' },
  grammar: { tr: 'Sözcük yapısı', en: 'Word structure' },
  comparison: { tr: 'Karşılaştırma', en: 'Comparison' },
} as const
export type Skill = keyof typeof skills
type Prompt = {
  id: string
  skill: Skill
  title: Text
  target: string
  pair?: string
  question: Text
  hint: Text
  reason: Text
  cite: 'grammar' | 'edition' | 'paper'
}
export type Step = Prompt &
  (
    | { kind: 'sign'; correct: number }
    | { kind: 'choice'; options: Text[]; correct: number }
    | { kind: 'type' }
    | { kind: 'assemble'; blocks: string[]; order: number[] }
  )
const t = (tr: string, en: string): Text => ({ tr, en })
const same = (label: string) => t(label, label)
export const steps: Step[] = [
  {
    id: 'start',
    skill: 'direction',
    kind: 'sign',
    target: 'orkhon/sky',
    correct: 0,
    title: t('Okumaya nereden başlanır?', 'Where does reading begin?'),
    question: t(
      'Bu sözcükte ilk okuyacağın işarete dokun.',
      'Tap the sign you would read first in this word.',
    ),
    hint: t(
      'Bu levhada ilk işaret sağ uçta. Soldaki işaret sözcüğü bitirir.',
      'On this plate the first sign is at the right edge. The leftmost sign ends the word.',
    ),
    reason: t(
      'Sağdan sola ilerle. Sağ uçtaki 𐱅 ile başla, sol uçtaki 𐰃 ile bitir. Burada son işaret i okunur.',
      'Read from right to left. Start with 𐱅 on the right and finish with 𐰃 on the left. The last sign here reads i.',
    ),
    cite: 'edition',
  },
  {
    id: 'nasal',
    skill: 'sound',
    kind: 'sign',
    target: 'orkhon/sky',
    correct: 1,
    title: t('Tek işaret, tek ses', 'One sign, one sound'),
    question: t(
      'teŋri sözcüğünde ŋ sesini hangi işaret gösterir?',
      'Which sign represents ŋ in teŋri?',
    ),
    hint: t(
      'Sağdaki t işaretinden bir adım sola ilerle.',
      'Move one place left from the t at the right edge.',
    ),
    reason: t(
      '𐰭 işareti ŋ sesini gösterir. Klavyede ng yazabilirsin. Taşta bu ses için tek işaret var.',
      'The sign 𐰭 represents ŋ, like the last sound of sing. You can type ng on a keyboard. A single sign carries it on the stone.',
    ),
    cite: 'edition',
  },
  {
    id: 'supply',
    skill: 'sound',
    kind: 'type',
    target: 'orkhon/sky',
    title: t('Yazılmayan ünlü', 'The unwritten vowel'),
    question: t(
      'Dört işareti Latin harfleriyle oku. Eksik ünlüyü ekle.',
      'Read the four signs in Latin letters. Supply the missing vowel.',
    ),
    hint: t(
      't · ŋ · r · i dizisinde ilk ünsüzden sonra bir e duyulur.',
      'In the sequence t · ŋ · r · i, supply e after the first consonant.',
    ),
    reason: t(
      't(e)ŋri biçiminde parantez, okurken eklenen e sesini gösterir. Son i içinse ayrı bir işaret vardır.',
      'In t(e)ŋri the parentheses mark the supplied e. The final i has its own written sign.',
    ),
    cite: 'edition',
  },
  {
    id: 'harmony',
    skill: 'sound',
    kind: 'choice',
    target: 'orkhon/below',
    pair: 'orkhon/sky',
    correct: 1,
    title: t('İki farklı r', 'Two ways to write r'),
    question: t(
      'asra ve teŋri sözcüklerini karşılaştır. Arka ünlülü asra sözcüğündeki r hangisi?',
      'Compare asra and teŋri. Which r occurs in asra, the word with back vowels?',
    ),
    options: [same('𐰼  r²'), same('𐰺  r¹'), same('𐰭  ŋ')],
    hint: t(
      'İlk sözcüğün ortasındaki işareti bul. İkinci sözcükte soldan ikinci işarete bak.',
      'Look at the middle of the first word. Then look one sign in from the left of the second.',
    ),
    reason: t(
      'asra içindeki a arka ünlüdür ve burada 𐰺 (r¹) kullanılır. teŋri içindeki e ve i ön ünlüdür ve 𐰼 (r²) ile eşleşir. Bu ayrım, yazılmayan ünlüleri okurken ipucu verir.',
      'The back vowel a in asra goes with 𐰺 (r¹). The front vowels e and i in teŋri go with 𐰼 (r²). These consonant pairs give clues about unwritten vowels.',
    ),
    cite: 'grammar',
  },
  {
    id: 'repeat',
    skill: 'grammar',
    kind: 'choice',
    target: 'orkhon/when',
    pair: 'orkhon/created',
    correct: 2,
    title: t('Ortak fiili bul', 'Find the common verb'),
    question: t(
      'kılıntukda ve kılınmış okumalarının ortak fiil gövdesi nedir?',
      'What is the shared verb stem in kılıntukda and kılınmış?',
    ),
    options: [same('tukda'), same('mış'), same('kılın-')],
    hint: t(
      'Her iki okumada da eklerden önceki ortak kısmı ara.',
      'Look at the beginning of both readings, before the endings.',
    ),
    reason: t(
      'kılın- burada “yaratılmak” anlamındadır. İlk sözcükte n ile sonraki t tek bir 𐰦 işaretinde birleşir. Yazıdaki işaret sınırları her zaman ek sınırlarıyla örtüşmez.',
      'Here kılın- means “to be created”. In the first word 𐰦 writes the n and the following t together. One sign can straddle a boundary between the stem and an ending.',
    ),
    cite: 'grammar',
  },
  {
    id: 'assemble',
    skill: 'grammar',
    kind: 'assemble',
    target: 'orkhon/when',
    blocks: ['da', 'kılın', 'tuk'],
    order: [1, 2, 0],
    title: t('Sözcüğü kur', 'Build the word'),
    question: t(
      '“Yaratıldığında” anlamını veren parçaları Latin yazım sırasıyla birleştir.',
      'Join the pieces in Latin reading order to express “when created”.',
    ),
    hint: t('Fiille başla, -da ile bitir.', 'Start with the verb and finish with -da.'),
    reason: t(
      'kılın-tuk-da. Fiil gövdesine -tuk, ardından bulunma eki -da gelir. Bu cümlede birlikte “yaratıldığında” anlamını verirler.',
      'In kılın-tuk-da, the verb stem takes -tuk, then the locative -da. Together they place the event in time, “when created”.',
    ),
    cite: 'grammar',
  },
  {
    id: 'time',
    skill: 'grammar',
    kind: 'choice',
    target: 'orkhon/when',
    pair: 'orkhon/created',
    correct: 0,
    title: t('Cümlenin zamanını çöz', 'Read the time relationship'),
    question: t(
      'kılıntukda cümlede hangi soruyu yanıtlar?',
      'Which question does kılıntukda answer in this sentence?',
    ),
    options: [t('Ne zaman?', 'When?'), t('Kim?', 'Who?'), t('Nerede?', 'Where?')],
    hint: t(
      'Gök ve yerin yaratılması, insanın yaratılması için zaman çerçevesi kurar.',
      'The creation of sky and earth sets the time for the creation of humankind.',
    ),
    reason: t(
      'kılıntukda “yaratıldığında” diyerek zamanı bildirir. Sondaki kılınmış ise insanın yaratıldığını anlatır.',
      'kılıntukda sets the time, “when created”. The final kılınmış tells what happened to humankind.',
    ),
    cite: 'edition',
  },
  {
    id: 'witness',
    skill: 'comparison',
    kind: 'choice',
    target: 'orkhon/sky',
    pair: 'irk/sky',
    correct: 1,
    title: t('Taştan kâğıda', 'From stone to paper'),
    question: t(
      'Tekin’de teŋri, VATEC’te täŋri görüyorsun. İlk ünlüdeki farkı bu iki örnekte nerede görürsün?',
      'Tekin prints teŋri and VATEC prints täŋri. Where can you see that first-vowel difference in these examples?',
    ),
    options: [
      t('Son işarette', 'In the final sign'),
      t('Latin harfli okumada', 'In the Latin transcription'),
      t('Ayrı bir ünlü işaretinde', 'In an extra vowel sign'),
    ],
    hint: t(
      'Her iki örnekte de sağdan ilk iki işaret t ve ŋ. Aralarında ayrı bir ünlü işareti ara.',
      'Both examples start with signs for t and ŋ. Look between them for a separate vowel sign.',
    ),
    reason: t(
      'İki örnekte de standartlaştırılmış dizi 𐱅𐰭𐰼𐰃. İlk ünlü ayrı yazılmamış. e ve ä bu yayınların okuma tercihleridir. Tek başına bu fark bir ses değişmesini kanıtlamaz.',
      'Both normalize to 𐱅𐰭𐰼𐰃. The first vowel is unwritten. The editions use e and ä in transcription. This difference alone cannot establish a historical sound change.',
    ),
    cite: 'paper',
  },
  {
    id: 'context',
    skill: 'comparison',
    kind: 'choice',
    target: 'irk/sky',
    pair: 'orkhon/sky',
    correct: 2,
    title: t('Anlamı bağlamdan çıkar', 'Use the context'),
    question: t(
      'İlk örnekte konuşan, alaca atlı bir yol tanrısı. İkinci örnekte kök teŋri, yağız yer ile karşı karşıya. Hangi anlam sırası uyuyor?',
      'The first speaker is a road god on a dappled horse. In the second text kök teŋri is paired with the dark earth. Which meanings fit, in order?',
    ),
    options: [
      t('Gök · tanrı', 'Sky · deity'),
      t('Gök · gök', 'Sky · sky'),
      t('Tanrı · gök', 'Deity · sky'),
    ],
    hint: t(
      'İlkinde konuşan bir varlık var. İkincisinde yukarı ve aşağı karşılaştırılıyor.',
      'A being speaks in the first passage. Above and below are paired in the second.',
    ),
    reason: t(
      'Irk Bitig’in ikinci falında täŋri bir tanrıyı anlatır. Kül Tigin D1’de kök teŋri “mavi gök” olarak okunur. Aynı işaret dizisini bağlamla yorumladın.',
      'In the second omen of Irk Bitig, täŋri refers to a deity. At Kül Tigin E1, kök teŋri means “blue sky”. The surrounding words guide the interpretation.',
    ),
    cite: 'paper',
  },
]
