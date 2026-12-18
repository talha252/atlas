import type { Lang, Text } from './data.ts'
import { occurrences, type Occurrence } from './lexicon.ts'
import { stripUrl, transcription } from './inscription.ts'
import type { Aids } from './readingAids.ts'

const t = (tr: string, en: string): Text => ({ tr, en })
type Citation = { name: string; url: string }
const tekin = (page: number): Citation => ({
  name: 'Tekin 1965 · ' + page,
  url: 'https://altaica.ru/LIBRARY/runic/Tekin_A%20Grammar%20of%20Orkhon%20Turkic_1965.pdf#page=' + (page + 13),
})
const yucel: Citation = {
  name: 'Yücel 2021 · 669',
  url: 'https://tdk.gov.tr/wp-content/uploads/2019/12/H-Zulfikar-Armagani-e-KITAP-.pdf#page=671',
}

// These are linguistic boundaries in the normalized reading. A segment is
// never a sign address or a claim about the number of letters on the plate.
type Segment = {
  form: string
  label: Text
  function: Text
  source: Citation
  certainty: 'standard' | 'disputed'
}
function part(form: string, label: Text, explanation: Text, source: number | Citation, disputed = false): Segment {
  return { form, label, function: explanation, source: typeof source === 'number' ? tekin(source) : source,
    certainty: disputed ? 'disputed' : 'standard' }
}
const noun = t('Ad tabanı', 'Noun stem')
const privative = t('Yokluk eki', 'Privative suffix')
const wisdom = part('biliğ', noun, t('Bil- fiilinden türeyen biliğ, +siz ekinin bağlandığı addır.',
  'Biliğ is a noun derived from the verb bil-. It is the base to which +siz attaches.'), 125)
const siz = part('+siz', privative, t('Biliğ adına eklenerek akıl veya bilgiden yoksun olmayı anlatan bir sıfat yapar. Sıfatın görevini cümle belirler.',
  'It turns biliğ into an adjective expressing a lack of wisdom. The surrounding words determine the adjective’s role.'), 121)
const quarter = part('buluŋ', noun, t('Tört sayısı buluŋ adını belirler. Sayıdan sonra çoğul eki gelmez.',
  'The numeral tört qualifies buluŋ. The noun takes no plural ending after the numeral.'), 188)
const accord = part('tüz', t('Sıfat tabanı', 'Adjective stem'), t('Tüz, beylerle halk arasındaki ilişkiyi anlatır.',
  'Tüz describes the relationship between the lords and the people.'), 123)
const folk = part('bodun', noun, t('Bodun tek bir adla bütün bir topluluğu belirtir. Çoğul eki taşımaz.',
  'Bodun denotes a whole community. It carries no plural ending.'), 177)
const possessive = part('+ı', t('Üçüncü kişi iyelik eki', 'Third-person possessive'), t(
  'Bodun’daki +ı ile beğleri’nin sonundaki +i aynı iyelik ekinin iki biçimidir.',
  'The +ı in bodunı and the final +i in beğleri are two forms of the same possessive ending.'), 143)
const paired = part('+lı', t('Eşleme eki', 'Pairing suffix'), t(
  'Tekin, beğ+li ve bodun+lı sözlerindeki eklerin iki adı birbirine bağladığını düşünür.',
  'In Tekin’s analysis, the endings on beğ+li and bodun+lı join the two nouns into a pair.'), 144, true)
const object = part('+ğ', t('Belirtme eki', 'Accusative suffix'), t(
  'Tekin son +ğ’yi ayırır. Bu ek beğli bodunlı öbeğinin tamamını nesne olarak işaretler.',
  'Tekin separates the final +ğ. It marks the entire pair beğli bodunlı as the object.'), 151, true)
const whole = part('+lığ', t('Tek ek yorumu', 'Single-suffix reading'), t(
  'Yücel bu örneği +lIg ve +lI biçimlerini karşılaştırırken ele alır. Bu yorumda +lığ bir bütün olarak okunur.',
  'Yücel discusses the example alongside the variants +lIg and +lI. This reading treats +lığ as one ending.'), yucel, true)

export const studyNames = {
  wisdom: t('Bir sıfat, iki görev', 'One adjective, two roles'),
  place: t('Yer adından niteleyiciye', 'From location to modifier'),
  agreement: t('Yokluk eki', 'Expressing absence'),
  people: t('Bodun sözcüğünün sekiz kullanımı', 'Eight uses of bodun'),
}
export type Study = keyof typeof studyNames
export type Order = 'line' | 'ending' | 'role'
const roles = {
  modifier: t('Niteleyici', 'Modifier'),
  predicate: t('Yüklemin parçası', 'Part of the predicate'),
  possessor: t('Tamlayan', 'Possessor'),
  subject: t('Özne', 'Subject'),
  object: t('Nesne', 'Object'),
}
type Question = { prompt: Text; choices: [Text, Text]; answer: 0 | 1; why: Text }
function ask(prompt: Text, first: Text, second: Text, answer: 0 | 1, why: Text): Question {
  return { prompt, choices: [first, second], answer, why }
}
const literal = (word: string) => t(word, word)
type Example = {
  study: Study
  segments: Segment[]
  alternative?: Segment[]
  span: [number, number]
  role: keyof typeof roles
  note: Text
  source: Citation
  question: Question
}
const examples: Record<string, Example> = {
  'orkhon-e5/unwise-rulers': {
    study: 'wisdom', segments: [wisdom, siz], span: [19, 22], role: 'modifier', source: tekin(208),
    note: t('Biliğsiz hemen ardından gelen kağan’ı niteler. Cümlenin yüklemi olurmış’tır.',
      'Biliğsiz modifies the noun kağan that follows it. Olurmış supplies the predicate.'),
    question: ask(t('Biliğsiz kağan öbeğinin başı hangi sözcüktür?', 'Which word heads the phrase biliğsiz kağan?'),
      literal('biliğsiz'), literal('kağan'), 1, t('Kağan, olurmış eyleminin öznesi olan öbeğin başıdır. Biliğsiz o kağanın niteliğini bildirir.',
        'Kağan heads the subject of olurmış. Biliğsiz describes that ruler.')),
  },
  'orkhon-e5/unwise-commanders': {
    study: 'wisdom', segments: [wisdom, siz], span: [27, 33], role: 'predicate', source: tekin(208),
    note: t('Biliğsiz, buyrukı hakkında bir yargı bildirir. Tekin’in eklediği ⟨ermiş⟩ levhada yok. Hemen sonraki yablak ermiş sözünde fiil yazılıdır.',
      'Biliğsiz describes the subject buyrukı. Tekin supplies the unwritten verb ⟨ermiş⟩. The next phrase, yablak ermiş, writes the verb out.'),
    question: ask(t('Hangi sıfattan sonra ermiş levhada yazılıdır?', 'After which adjective is ermiş actually written?'),
      literal('yablak'), literal('biliğsiz'), 0, t('32. gruptaki ermiş, yablak’tan sonra gelir. 29. gruptan sonraki açılı ayraçlar editörün tamamlamasını gösterir.',
        'Group 32 writes ermiş after yablak. The angle brackets following group 29 mark the editor’s supplement.')),
  },
  'orkhon-e2/direction': {
    study: 'place', segments: [quarter], span: [1, 5], role: 'subject', source: tekin(188),
    note: t('Tört buluŋ, yağı ermiş yükleminin öznesidir. Buluŋ burada yalın durumdadır.',
      'Tört buluŋ is the subject of yağı ermiş. Buluŋ has no case ending here.'),
    question: ask(t('Buluŋ sözcüğüne yalnız +da eklersek hangi soruyu yanıtlar?', 'Which question would buluŋ answer with just +da?'),
      t('Nerede?', 'Where?'), t('Kimin?', 'Whose?'), 0, t('Bulunma eki +da bir yer bildirir. 9. grupta bunun ardından +kı da gelir.',
        'The locative +da expresses location. Group 9 adds +kı after it.')),
  },
  'orkhon-e2/quarters': {
    study: 'place', segments: [quarter,
      part('+da', t('Bulunma eki', 'Locative suffix'), t('Buluŋ+da “nerede?” sorusuna yanıt verir. Bir sonraki ek bu yer ifadesine bağlanır.',
        'Buluŋ+da answers “where?”. The following suffix attaches to this expression of place.'), 155),
      part('+kı', t('Sıfat yapan ek', 'Attributive suffix'), t('Tört buluŋda yer bildirir. +kı bu öbeği “hangi halkları?” sorusuna yanıt verecek biçime sokar.',
        'Tört buluŋda gives a location. Adding +kı lets the phrase answer “which peoples?”.'), 118),
    ], span: [8, 12], role: 'modifier', source: tekin(188),
    note: t('Buluŋdakı, ardından gelen bodunuğ adını niteler. Nesneyi gösteren +uğ ise bodun’a bağlanır.',
      'Buluŋdakı modifies the following bodunuğ. It is bodun that takes the object marker +uğ.'),
    question: ask(t('Hangi ek yer bildiren sözü bir adı niteleyecek hâle getirir?', 'Which suffix makes the location modify a noun?'),
      literal('+da'), literal('+kı'), 1, t('Önce +da ile yer belirtilir. Sonra +kı bu yer bilgisini bodunuğ sözüne bağlar.',
        'First +da establishes a location. Then +kı connects that location to bodunuğ.')),
  },
  'orkhon-e3/accord': {
    study: 'agreement', segments: [accord], span: [22, 27], role: 'predicate', source: tekin(242),
    note: t('İki yeme, beğleri ile bodunı sözlerini eşler. Tüz ermiş her ikisi hakkında da uyum bildirir.',
      'The two occurrences of yeme link beğleri and bodunı. Tüz ermiş describes them as being in accord.'),
    question: ask(t('Tüz ermiş kimler için söylenmiş?', 'Who is described by tüz ermiş?'),
      t('Yalnız beyler', 'The lords alone'), t('Beyler ve halk', 'The lords and the people'), 1,
      t('Yeme her iki addan sonra da gelir. İkisi aynı yüklemi paylaşır.',
        'Yeme follows each noun. The two nouns share a predicate.')),
  },
  'orkhon-e6/disobedient': {
    study: 'agreement', segments: [accord, part('+süz', privative, t(
      'Biliğsiz’deki +siz ile aynı ektir. Yuvarlak ünlülü tüz’den sonra +süz biçimini alır ve uyumun yokluğunu bildirir.',
      'This is the same ending as +siz in biliğsiz. After the rounded vowel in tüz it takes the form +süz and signals a lack of harmony.'), 121)],
    span: [1, 4], role: 'predicate', source: tekin(198),
    note: t('Tüzsüz hem beğleri hem bodunı için söylenir. Tekin bu uyumsuzluğu itaatsizlik olarak yorumlar. Üçün, bu durumu bir gerekçeye dönüştürür.',
      'Tüzsüz applies to both beğleri and bodunı. Tekin interprets the discord as disobedience. Üçün makes it a reason for what follows.'),
    question: ask(t('Gerekçeyi hangi sözcük kurar?', 'Which word introduces the causal relation?'),
      literal('üçün'), literal('tüzsüz'), 0, t('Tüzsüz ilişkinin nasıl olduğunu anlatır. Ardından gelen üçün bu yargıyı ana cümleye neden olarak bağlar.',
        'Tüzsüz describes the relationship. The following üçün ties this statement to the main clause as a cause.')),
  },
  'orkhon-e1b/people': {
    study: 'people', segments: [folk, part('+ıŋ', t('İlgi eki', 'Genitive suffix'), t(
      'Bu ek, arkasından gelen iyelik ekli adların kime ait olduğunu gösterir.',
      'It marks the possessor of the following nouns, which carry possessive endings.'), 146)],
    span: [24, 27], role: 'possessor', source: tekin(147),
    note: t('Türük bodunıŋ, hem ilin hem de tör[üs]in sözünün tamlayanıdır. İki ad da aynı halka bağlanır.',
      'Türük bodunıŋ identifies the possessor of both ilin and tör[üs]in. Both belong to the same people.'),
    question: ask(t('Bodunıŋ hangi adlara bağlanır?', 'Which nouns share the possessor bodunıŋ?'),
      t('Yalnız ilin', 'Only ilin'), t('İlin ve tör[üs]in', 'Both ilin and tör[üs]in'), 1,
      t('İki addaki iyelik ekleri aynı tamlayana gönderme yapar. İkinci adın önünde bodunıŋ yinelenmez.',
        'Both possessive endings point back to one possessor. Bodunıŋ need not be repeated.')),
  },
  'orkhon-e2/peoples': {
    study: 'people', segments: [folk, part('+uğ', t('Belirtme eki', 'Accusative suffix'), t(
      'Bu ek bodun adını geçişli fiilin nesnesi olarak işaretler.', 'This ending marks bodun as the direct object of a transitive verb.'), 148)],
    span: [8, 15], role: 'object', source: tekin(221),
    note: t('Almış ile baz kılmış aynı nesneyi paylaşır. Buluŋdakı hangi halklardan söz edildiğini belirtir.',
      'Almış and baz kılmış share an object. Buluŋdakı specifies which peoples are involved.'),
    question: ask(t('Baz kılmış sözünün nesnesi nerede?', 'Where is the object of baz kılmış?'),
      literal('bodunuğ'), literal('kop'), 0, t('Bodunuğ iki eylemin de nesnesidir. İkinci kop’tan sonra ad tekrarlanmaz.',
        'Bodunuğ serves both verbs. The text does not repeat it after the second kop.')),
  },
  'orkhon-e3/people': {
    study: 'people', segments: [folk, possessive], span: [22, 27], role: 'subject', source: tekin(242),
    note: t('Beğleri yeme bodunı yeme sözünde iki ad aynı yüklemi paylaşır. İyelik eki alan bodunı öznenin bir parçasıdır.',
      'The two nouns in beğleri yeme bodunı yeme share a predicate. The possessive form bodunı is part of the subject.'),
    question: ask(t('Bodunı’daki +ı neyi gösterir?', 'What does +ı mark in bodunı?'),
      t('İyelik', 'Possession'), t('Belirtme durumu', 'Accusative case'), 0,
      t('Bodunı ile beğleri birlikte özne kurar. Her ikisinde de üçüncü kişi iyelik eki vardır.',
        'Bodunı and beğleri form the subject together. Each carries a third-person possessive.')),
  },
  'orkhon-e4/peoples': {
    study: 'people', segments: [folk], span: [19, 23], role: 'subject', source: tekin(177),
    note: t('Bunça bodun, kelipen ile başlayan ve sığtamış, yoğlamış diye süren eylemlerin ortak öznesidir.',
      'Bunça bodun is the shared subject of the sequence kelipen, sığtamış and yoğlamış.'),
    question: ask(t('Toplulukların çokluğunu burada ne gösterir?', 'What signals the number of communities here?'),
      t('Bir çoğul eki', 'A plural ending'), t('Öndeki bunça', 'The preceding bunça'), 1,
      t('Bunça miktarı belirtir. Bodun bu söz öbeğinde eksizdir.', 'Bunça expresses quantity. Bodun has no ending here.')),
  },
  'orkhon-e6/people': {
    study: 'people', segments: [folk, possessive], span: [1, 4], role: 'subject', source: tekin(206),
    note: t('Beğleri ile bodunı birlikte tüzsüz yargısının öznesidir. Üçün bu yargıyı bir gerekçeye bağlar.',
      'Beğleri and bodunı together form the subject of tüzsüz. Üçün makes the statement a reason.'),
    question: ask(t('Beğleri ile bodunı hangi özelliği paylaşır?', 'Which feature do beğleri and bodunı share?'),
      t('Çoğul eki', 'A plural ending'), t('İyelik eki', 'A possessive ending'), 1,
      t('Beğler+i ve bodun+ı biçimlerinin sonunda iyelik eki var. Çoğul eki yalnız beğler’de görülür.',
        'Beğler+i and bodun+ı both end in possessives. Only beğler has a plural ending.')),
  },
  'orkhon-e6/chinese-people': {
    study: 'people', segments: [folk], span: [5, 9], role: 'subject', source: tekin(198),
    note: t('Tabgaç bodun, anlatıcının sıraladığı nedenlerde eylemleri yapan topluluktur. Burada bodun iyelik eki almaz.',
      'Tabgaç bodun names the people acting in the reasons the narrator lists. Bodun has no possessive ending here.'),
    question: ask(t('Hangi topluluğun anlatıldığını nasıl anlarız?', 'What identifies the community here?'),
      t('Önündeki tabgaç', 'The preceding tabgaç'), t('Sondaki +ı', 'A final +ı'), 0,
      t('Bodun yalındır. Tabgaç bu adı belirler. 21. grupta aynı görevde türük vardır.',
        'Bodun stands bare. Tabgaç identifies the group, just as türük does at group 21.')),
  },
  'orkhon-e6/people-paired': {
    study: 'people', segments: [folk, paired, object], alternative: [folk, whole],
    span: [16, 19], role: 'object', source: tekin(151),
    note: t('Beğli bodunlığ, birbirine karşı kışkırtılan iki tarafı gösterir. Tartışma, son ekin nerede başladığıyla ilgilidir.',
      'Beğli bodunlığ names the two parties set against one another. The point of dispute is where the final suffix begins.'),
    question: ask(t('İki çözümleme hangi konuda ayrılır?', 'Where do the two analyses differ?'),
      t('Son +ğ’nin ayrı bir ek sayılmasında', 'Whether final +ğ is a separate suffix'),
      t('Levhada kaç grup olduğunda', 'How many groups the plate contains'), 0,
      t('Tekin +lı ve +ğ’yi ayırır. Yücel’in tartıştığı öteki bölümleme +lığ’ı birlikte ele alır. İkisinde de okunan biçim bodunlığ’dır.',
        'Tekin separates +lı and +ğ. The alternative discussed by Yücel groups +lığ together. Both analyses read bodunlığ.')),
  },
  'orkhon-e6/turkic-people': {
    study: 'people', segments: [folk], span: [20, 25], role: 'subject', source: tekin(215),
    note: t('Türük bodun ana cümlenin öznesidir. İlk kayıp bu satırda, ikincisi sonraki satırın başında anlatılır.',
      'Türük bodun is the subject of the main clause. One loss is described here and another at the beginning of the next line.'),
    question: ask(t('İlin sözcüğünün belirttiği devleti kim yitiriyor?', 'Who loses the state referred to by ilin?'),
      literal('tabgaç bodun'), literal('türük bodun'), 1,
      t('Tabgaç bodun önceki gerekçelerde yer alır. Yeni özne türük bodun, ıçgınu ıdmış yüklemine bağlanır.',
        'Tabgaç bodun belongs to the earlier reasons. The new subject türük bodun goes with ıçgınu ıdmış.')),
  },
}

function analysisFor(hit: Occurrence) {
  const data = examples[hit.id]
  if (!data) return
  const [start, end] = data.span
  const phrase = transcription(hit.line).flatMap(({ word, text, supply }, i) => {
    const n = hit.number - hit.index + i
    return n >= start && n <= end ? [{ word, text, supply: supply?.form }] : []
  })
  const ending = data.segments.slice(1).map(s => s.form).join('')
  return { ...data, hit, phrase, ending, roleName: roles[data.role], href: stripUrl(hit.line, hit.word.r) }
}
export type Analysis = NonNullable<ReturnType<typeof analysisFor>>
export const studies = Object.keys(studyNames).map(key => {
  const study = key as Study
  const members = occurrences.flatMap(hit => {
    const data = analysisFor(hit)
    return data?.study === study ? [data] : []
  })
  const start = members.find(m => m.segments.length > 1 && m.hit.row !== '6') ?? members[0]
  return { study, name: studyNames[study], members, start }
})
const index = new Map(studies.flatMap(group => group.members.map(m => [m.hit.id, m] as const)))
export function studyFor(hit: Occurrence, aids: Aids) {
  return aids.grammar && aids.latin ? index.get(hit.id) : undefined
}
export function orderedUses(current: Analysis, order: Order, lang: Lang) {
  const list = studies.find(group => group.study === current.study)!.members
  if (order === 'line') return list
  const key = (a: Analysis) => order === 'ending' ? a.ending : a.roleName[lang]
  return [...list].sort((a,b) => key(a).localeCompare(key(b), lang))
}
