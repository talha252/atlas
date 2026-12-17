import type { Text } from './data'

export const skills = {
  direction: { tr: 'Yön', en: 'Direction' },
  sound: { tr: 'Sesler', en: 'Sounds' },
  grammar: { tr: 'Sözcük yapısı', en: 'Word structure' },
  comparison: { tr: 'Karşılaştırma', en: 'Comparison' },
  meaning: { tr: 'Anlam', en: 'Meaning' },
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
  cite: 'grammar' | 'edition' | 'paper' | 'pair' | 'dictionary'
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
    title: t('ŋ için tek işaret', 'One sign for ŋ'),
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

// A pair of normalized words from KT E14, outside the photographed exercise strip.
export const spellings = [
  { after: 'Tabgaç', glyph: '𐰉𐰆𐰑𐰣', reading: 'bod(u)n' },
  { after: 'Tokuz Oğuz', glyph: '𐰉𐰆𐰑𐰆𐰣', reading: 'bodun' },
]
export const comparisons = {
  grammar: {
    label: 'Tekin · Orhon Türkçesi Grameri (2003) · §§294–295, 373',
    url: 'https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20T%C3%BCrkcesi%20Grameri%202003.pdf#page=136',
  },
  dictionary: {
    label: 'Wilkens · Handwörterbuch des Altuigurischen (2021) · 170, ¹bilgä',
    url: 'https://univerlag.uni-goettingen.de/bitstream/handle/3/isbn-978-3-86395-481-9/Wilkens_handwoerterbuch.pdf?sequence=4#page=189',
  },
  pair: {
    label: 'Türk Bitig · KT-D-14',
    url: 'https://www.turkbitig.com/kultigin.html#:~:text=KT-D-14',
  },
}
export const continuation: Step[] = [
  {
    id: 'supply-g',
    skill: 'comparison',
    kind: 'choice',
    target: 'orkhon-e3/wise',
    cite: 'edition',
    title: t('Taşta ne görünüyor?', 'What can you see on the plate?'),
    question: t(
      'Tekin’in bil⟨g⟩e okumasında köşeli ayraçlar neyi anlatıyor?',
      'What do the angle brackets mark in the reading bil⟨g⟩e?',
    ),
    hint: t(
      'Levhayı incele. 𐰏 için ayrı bir iz seçebiliyor musun?',
      'Look closely at the plate. Can you distinguish a separate 𐰏?',
    ),
    options: [
      t('İki kez yazılan sesi', 'A sound written twice'),
      t('Yayımcının tamamladığı ünsüzü', 'A consonant restored by the editor'),
      t('Sözcük sınırını', 'A word boundary'),
    ],
    correct: 1,
    reason: t(
      'Tekin g sesini tamamlar. Türk Bitig dizgisinde 𐰏 var. Levhada bu konumda ayrı bir iz seçilemiyor.',
      'Tekin restores g. Türk Bitig prints 𐰏 here. A separate trace is hard to distinguish at this position on the plate.',
    ),
  },
  {
    id: 'bodun',
    skill: 'comparison',
    kind: 'choice',
    target: 'KT-E14',
    cite: 'pair',
    title: t('Bir sözcük, iki yazım', 'One word, two spellings'),
    question: t(
      'İki örneği de bodun diye oku. Hangisinde d ile n arasındaki ünlü yazılmış?',
      'Read both groups as bodun. Which writes the vowel between d and n?',
    ),
    hint: t(
      'Sağdan başla. 𐰑 ile 𐰣 arasında 𐰆 ara.',
      'Start on the right. Look for 𐰆 between 𐰑 and 𐰣.',
    ),
    options: [
      t('Yalnızca Tabgaç’tan sonra', 'Only after Tabgaç'),
      t('Her ikisinde', 'In both'),
      t('Yalnızca Tokuz Oğuz’dan sonra', 'Only after Tokuz Oğuz'),
    ],
    correct: 2,
    reason: t(
      'D14’te Tabgaç’tan sonra bod(u)n, Tokuz Oğuz’dan sonra bodun yazılır. İkisi de “halk” demektir. Yazım farkı tek başına telaffuz farkı göstermez.',
      'E14 has bod(u)n after Tabgaç and bodun after Tokuz Oğuz. Both mean “people”. The extra vowel sign alone tells us little about differences in pronunciation.',
    ),
  },
  {
    id: 'ruler',
    skill: 'sound',
    kind: 'type',
    target: 'orkhon-e3/ruler-1',
    pair: 'orkhon-e3/ruler-2',
    cite: 'edition',
    title: t('Yinelenen unvan', 'A repeated title'),
    question: t(
      'D3’te iki kez geçen bu unvanı ünlüleriyle yaz.',
      'Supply the vowels and type the title that occurs twice in E3.',
    ),
    hint: t(
      'k · ğ · n dizisindeki iki boşluğu da a ile doldur.',
      'Fill both gaps in k · ğ · n with a.',
    ),
    reason: t(
      'k(a)ğ(a)n okurken iki a ekleriz. D3’te bu unvanın önüne önce bil⟨g⟩e, sonra alp gelir.',
      'Read k(a)ğ(a)n with two supplied vowels. In E3 the title follows bil⟨g⟩e the first time and alp the second time.',
    ),
  },
  {
    id: 'mourners',
    skill: 'grammar',
    kind: 'choice',
    target: 'orkhon-e4/mourner',
    pair: 'orkhon-e4/lamenter',
    cite: 'grammar',
    title: t('Cenazede iki görev', 'Two roles at a funeral'),
    question: t(
      'yoğçı ile sığıtçı sözcüklerinde kişiyi belirten ortak ek hangisi?',
      'Which ending identifies a person in both yoğçı and sığıtçı?',
    ),
    options: [same('-çı'), same('-mış'), same('-da')],
    correct: 0,
    hint: t(
      'Sözcüklerin sol ucundaki son iki işareti karşılaştır.',
      'Compare the final two signs at the left of each group.',
    ),
    reason: t(
      'Yoğ bir cenaze töreni, sığıt ise ağıttır. -çı eki bu işlere katılan kişileri belirtir. İkinci sözcükte ç izi belirsiz, dizgi Türk Bitig’i izler.',
      'Yoğ is a funeral rite and sığıt a lament. The ending -çı names people who take part. The ç in the second group is unclear on the plate. Its typesetting follows Türk Bitig.',
    ),
  },
  {
    id: 'sons',
    skill: 'grammar',
    kind: 'choice',
    target: 'orkhon/son',
    pair: 'orkhon-e5/sons',
    cite: 'edition',
    title: t('Sözcük nerede uzuyor?', 'Where does the word grow?'),
    question: t(
      'D1’deki oğlı dizisinin ardından D5’te hangi iki sesi okuyorsun?',
      'Which two sounds follow the E1 sequence oğlı in the E5 word?',
    ),
    hint: t(
      'Daha uzun grubun sol ucundan ikinci işaretle başla.',
      'Start with the second sign from the left in the longer group.',
    ),
    options: [same('ıt'), same('tı'), same('çı')],
    correct: 1,
    reason: t(
      'D5’te 𐱃 ve 𐰃 sağdan sola tı okunur. Tekin oğlıtı sözcüğünü “oğulları” diye çevirir.',
      'In E5 read 𐱃 and 𐰃 from right to left as tı. Tekin translates the full form oğlıtı as “their sons”.',
    ),
  },
  {
    id: 'wise',
    skill: 'meaning',
    kind: 'choice',
    target: 'orkhon-e3/wise',
    pair: 'orkhon-e3/brave',
    cite: 'dictionary',
    title: t('Kağanı nasıl anlatıyor?', 'How is the ruler described?'),
    question: t(
      'bil⟨g⟩e kağan ile alp kağan ifadelerinde sıfatları sırayla seç.',
      'Choose the adjectives in order for bil⟨g⟩e kağan and alp kağan.',
    ),
    hint: t(
      'Eski Uygurca sözlükteki ¹bilgä maddesi akıl ve bilgeliğe işaret eder.',
      'Think of the adjective in the Old Uyghur dictionary entry ¹bilgä. It describes wisdom.',
    ),
    options: [
      t('Cesur, bilge', 'Brave, wise'),
      t('Yaşlı, genç', 'Old, young'),
      t('Bilge, cesur', 'Wise, brave'),
    ],
    correct: 2,
    reason: t(
      'Tekin D3’te ilk sıfatı “akıllı” anlamında okur. Wilkens’in Eski Uygurca sözlüğündeki ¹bilgä de bu anlamı taşır. Sözlük anlamı karşılaştırmaya yarar. Levhadaki g yine tamamlamadır.',
      'In E3 the two adjectives mean “wise” and “brave”. Wilkens records a parallel adjective ¹bilgä “wise” in Old Uyghur. The dictionary supports the meaning. The g on this plate remains an editorial restoration.',
    ),
  },
  {
    id: 'phrase',
    skill: 'meaning',
    kind: 'choice',
    target: 'orkhon-e4/became',
    pair: 'orkhon-e5/became',
    cite: 'edition',
    title: t('Fiilden önceki sözcük', 'The word before the verb'),
    question: t(
      'D4’te kergek bolmış, D5’te kağan bolmış geçiyor. Hangisi ölümden söz ediyor?',
      'E4 has kergek bolmış and E5 has kağan bolmış. Which refers to death?',
    ),
    hint: t(
      'Yoğçı ve sığıtçı hangi satırda yer alıyordu?',
      'Which line also mentions the mourner and the lamenter?',
    ),
    options: [same('kergek bolmış'), same('kağan bolmış'), t('İkisi de', 'Both')],
    correct: 0,
    reason: t(
      'Kergek bol- “vefat etmek” anlamında bir kalıptır. Kağan bol- ise “kağan olmak” demektir. İki yerde de bolmış aynı okunur.',
      'Kergek bol- is an expression for passing away. Kağan bol- means to become khagan. The verb bolmış reads the same way in both places.',
    ),
  },
]
