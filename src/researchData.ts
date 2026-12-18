import { occurrences } from './lexicon.ts'
import { union, type Rect } from './plateGeometry.ts'
import type { Text } from './data.ts'

const bi = (tr: string, en: string) => ({ tr, en })
export const stonePhoto = { width: 960, height: 1123, src: 'https://upload.wikimedia.org/wikipedia/commons/2/23/Rosetta_Stone.JPG' }
export const stonePrint = { width: 960, height: 1173, src: '/plates/ea24.webp', preview: '/plates/ea24-sm.webp' }
export const radloff = { width: 9757, height: 6717, src: '/plates/xviii.webp', preview: '/plates/xviii-sm.webp' }

// The photographs are not co-registered. These three areas are guides to
// the writing systems, not word boxes or claims about missing stone.
export const zones = [
  { code: 'H', title: bi('Hiyeroglif', 'Hieroglyphic'), count: 14, color: '#ffb36b',
    photo: [290,73,292,205], plate: [301,82,412,208],
    note: bi('Üst kırık, kararnamenin başlangıcını götürmüş. H x+1 ilk korunmuş satırı gösterir. Oval kartuşlar kraliyet adlarını çevreler.',
      'The opening is lost above the break. H x+1 counts from the first surviving line. Oval cartouches surround royal names.') },
  { code: 'D', title: bi('Demotik', 'Demotic'), count: 32, color: '#7dd7c5',
    photo: [132,350,538,280], plate: [102,340,707,332],
    note: bi('Mısır dilinin bu yazımında işaretler birbirine bağlanır. Sağdan başla. D23’te Ptolemaios adının iki kez yazıldığı bölümü karşılaştır.',
      'In this Egyptian script the signs often run together. Start at the right. Compare the two occurrences of Ptolemy’s name in D23.') },
  { code: 'G', title: bi('Eski Yunanca', 'Ancient Greek'), count: 54, color: '#9cbefc',
    photo: [123,739,585,212], plate: [72,701,657,336],
    note: bi('Harf dizisi soldan sağa okunur. Sözcük araları, aksanlar ve küçük harfler modern yayımın okuma tercihlerini yansıtır.',
      'Read from left to right. Word breaks, accents and lowercase letters reflect editorial choices in the modern text.') },
]

type Part = { line: string; form: string; box: Rect }
type Comparison = { title: Text; source: number; setting: Text; parts: [Part | null, Part, Part] }
const part = (line: string, form: string, box: Rect): Part => ({ line, form, box })

// These rectangles locate a passage on Macbeth’s plate. Only the six
// separately aligned close-ups on Todd’s photograph segment Greek words.
export const comparisons: Comparison[] = [
  {
    title: bi('Tahtın devri', 'Succession'), source: 25686,
    setting: bi('Demotik metin genç hükümdarı babasının tahtına oturtur. Yunanca ortaç, krallığın devralınmasını anlatır. Karşılıklar sözcük sözcük eşleşmez.',
      'The Demotic text seats the young ruler on his father’s throne. The Greek participle describes receiving the kingship. The wording differs.'),
    parts: [null, part('D1', 'pꜣ h̠l … pꜣi=f it.ṱ', [67,319,756,26]), part('G1', 'παραλαβόντος τὴν βασιλείαν', [185,696,168,10])],
  },
  {
    title: bi('Kralın unvanları', 'Royal epithets'), source: 25690,
    setting: bi('Ptolemaios’un “sonsuza dek yaşayan, Ptah’ın sevdiği” unvanı Yunancada iki satıra yayılır. Adı G3 sonunda, sıfatları G4 başında ara.',
      'Ptolemy’s epithets mean “ever living, beloved of Ptah”. Greek puts his name at the end of G3 and the epithets at the start of G4.'),
    parts: [null, part('D2', 'Ptlwmys ꜥnḫ ḏ.t mr Ptḥ', [65,331,765,25]), part('G3–4', 'Πτολεμαίου αἰωνοβίου ἠγαπημένου ὑπὸ τοῦ Φθᾶ', [49,712,851,23])],
  },
  {
    title: bi('Mısır’ın koruyucusu', 'Protector of Egypt'), source: 25720,
    setting: bi('Kraliyet heykeliyle ilgili bu bölümde üç metin de Ptolemaios’u Mısır’ın koruyucusu diye anar. G39’da Πτολεμαίου tamlayan biçimindedir. G9’da özne olarak Πτολεμαῖος yazılır.',
      'The royal statue passage names Ptolemy as protector of Egypt. Compare the genitive Πτολεμαίου in G39 with the subject form Πτολεμαῖος in G9.'),
    parts: [part('H x+6', 'Ptwlmys nḏ(.w)-Bꜣq.t', [264,127,295,27]), part('D23', 'Ptlwmyꜣs nḏ Bqy', [660,568,185,16]), part('G39', 'Πτολεμαίου τοῦ ἐπαμύναντος τῆι Αἰγύπτωι', [146,974,202,16])],
  },
  {
    title: bi('Yazıların adları', 'Naming the scripts'), source: 25731,
    setting: bi('Son satır yazıların adını verir. Yunanca üç sıfat da γράμμασιν ile aynı çoğul datif biçimindedir. Yazma emrinin bazı bölümleri editörlerce tamamlanmıştır.',
      'The last line names the scripts. The Greek adjectives agree with γράμμασιν in the dative plural. Editors restore parts of the instruction to inscribe the decree.'),
    parts: [part('H x+14', 'sh̠ n mdw.w-nṯr', [76,295,724,39]), part('D32', 'sh̠ md-nṯr', [57,666,833,29]), part('G54', 'ἱεροῖς καὶ ἐγχωρίοις καὶ Ἑλληνικοῖς γράμμασιν', [132,1085,257,15])],
  },
]

// Absolute coordinates on Penn's full scan. Never project a XVII crop on
// XVIII, even if that was the reader’s last selected reproduction.
export const eastRows = [...new Set(occurrences.map((hit) => Number(hit.row)))].map((row) => {
  const words = occurrences.filter((hit) => Number(hit.row) === row).map((hit) => {
    const page = hit.line.o.pages[0]
    const [x,y,w,h] = hit.word.r.boxes[0]
    const left = page.image === 'orkhon' ? 6090 : 1100
    return { hit, box: [left + x * page.width, 4490 + y * page.height, w * page.width, h * page.height] }
  })
  return { row, plate: 41 - row, words, box: union(words.map((w) => w.box)) }
})
export const eastMarks = eastRows.flatMap((row) => row.words)
export const eastBand = union(eastRows.map((row) => row.box))
