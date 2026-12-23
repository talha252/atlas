import book from '../content/anabasis-book1.json' with { type: 'json' }

export const anabasis = book
export { chapters, routeExample, anabasisRoute } from './anabasisRoute.ts'
export function anabasisPassages(chapter: string) {
  return book.filter(p => p.ref.startsWith('1.' + chapter + '.'))
}
export const sourceRepo = 'https://github.com/PerseusDL/canonical-greekLit/tree/7d430e754771db61a4ae6dc3e79965bf937623e9/data/tlg0032/tlg006'
export const sourceText = 'https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0032.tlg006.perseus-grc2/section%3A'
export const sourceEnglish = 'https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0032.tlg006.perseus-eng2/section%3A'
export const inspiration = 'https://ciancolgan.com/ten/thousand.html'
export type PlaceId = 'sardis' | 'maeander' | 'colossae'
export const placeNotes = {
  sardis: {
    name: { tr: 'Sardes', en: 'Sardis' },
    text: { tr: 'Ksenophon, Kyros’un Sardes’ten yola çıktığını yazar (§1.2.5).', en: 'Xenophon names Sardis as Cyrus’ departure point (§1.2.5).' },
    interpretation: { tr: 'Bugünkü Sart yakınındaki antik yerleşim. Haritadaki işaret temsilî bir konumdur; yürüyüşün başladığı kesin nokta değildir.', en: 'The archaeological site near modern Sart. The marker is a representative location, not the exact departure point.' },
    ref: '1.2.5', coordinate: [28.040286, 38.488314] as const,
    source: 'https://pleiades.stoa.org/places/550867',
  },
  maeander: {
    name: { tr: 'Büyük Menderes', en: 'Maeander' },
    text: { tr: 'Metin, Lidya üzerinden nehre ulaşıldığını, bir köprü olduğunu ve ardından nehrin geçildiğini bildirir (§1.2.5–6).', en: 'The text describes reaching the river through Lydia, a bridge, and the subsequent crossing (§1.2.5–6).' },
    interpretation: { tr: 'Nehir belirli, geçiş noktası belirsiz. Colgan ve Palladino’nun projesi mesafelerden hareketle bir güzergâh önerir; burada doğrulanmamış noktayı iğneyle göstermiyoruz.', en: 'The river is identifiable, the crossing point is uncertain. Colgan and Palladino’s project proposes a reconstruction using reported distances; no unverified crossing pin is shown here.' },
    ref: '1.2.5', coordinate: null,
    source: inspiration,
  },
  colossae: {
    name: { tr: 'Kolossai', en: 'Colossae' },
    text: { tr: 'Nehri geçtikten sonra Frigya üzerinden Kolossai’ye varıldığını yazar (§1.2.6).', en: 'The text names Colossae as the next stop after crossing the river (§1.2.6).' },
    interpretation: { tr: 'Denizli, Honaz yakınındaki antik yerleşim. İşaret kentin temsilî konumudur; antik yolun kesin çizgisi değildir.', en: 'The archaeological site near Honaz, Denizli. The marker is a representative city location, not the precise ancient road.' },
    ref: '1.2.6', coordinate: [29.2598, 37.78671] as const,
    source: 'https://pleiades.stoa.org/places/638811',
  },
} satisfies Record<PlaceId, { name: {tr: string; en: string}; text: {tr: string; en: string}; interpretation: {tr: string; en: string}; ref: string; coordinate: readonly [number, number] | null; source: string }>

const placeWords: Record<string, PlaceId> = { 'Σάρδεων': 'sardis', 'Sardis': 'sardis', 'Μαίανδρον': 'maeander', 'Maeander': 'maeander', 'Κολοσσάς': 'colossae', 'Colossae': 'colossae' }
export function placeParts(text: string, ref: string) {
  if (ref !== '1.2.5' && ref !== '1.2.6') return [{text, place: undefined}]
  return text.split(/(Σάρδεων|Sardis|Μαίανδρον|Maeander|Κολοσσάς|Colossae)/g)
    .filter(Boolean).map(text => ({text, place: placeWords[text]}))
}
