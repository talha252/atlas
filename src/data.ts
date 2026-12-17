import collection from '../content/collection.json' with { type: 'json' }
import graph from '../content/roots.json' with { type: 'json' }
export const cases = collection.cases
export type Entry = (typeof cases)[number]
export type Lang = 'tr' | 'en'
export type Text = Record<Lang, string>
export const sources: Record<
  string,
  { label: string; url: string; locator: string; family: string; year?: number }
> = { ...collection.sources, ...graph.sources }
export const getCase = (id: string) => cases.find((e) => e.id === id) ?? cases[0]
export const byPlace = (id: string) => cases.find((e) => e.places.includes(id)) ?? cases[0]
export const tr = (lang: Lang) => (turkish: string, english: string) =>
  lang === 'tr' ? turkish : english
export const placeInfo: Record<string, { label: Text; role: Text; fact: Text; source: string }> = {
  kish: {
    label: { tr: 'Kiş', en: 'Kish' },
    role: { tr: 'Anlatıdaki çıkış', en: 'Story origin' },
    fact: {
      tr: 'Aga’nın elçilerinin yola çıktığı kent. Nokta, kentin yaklaşık konumunu gösterir.',
      en: 'The envoys depart from this city in the poem. The marker shows the approximate site.',
    },
    source: 'english',
  },
  uruk: {
    label: { tr: 'Uruk', en: 'Uruk' },
    role: { tr: 'Anlatıdaki varış', en: 'Story destination' },
    fact: {
      tr: 'Şiirde elçiler Uruk’a varır. Kesikli bağlantı öyküdeki yönü belirtir. Gerçek yol bilinmiyor.',
      en: 'In the poem, the envoys reach Uruk. The dotted link shows direction in the narrative. The actual road is unknown.',
    },
    source: 'english',
  },
  orkhon: {
    label: { tr: 'Orhon Vadisi', en: 'Orkhon Valley' },
    role: { tr: 'Anıt alanı', en: 'Monument site' },
    fact: {
      tr: 'Bugünkü Moğolistan’da bulunan Kül Tigin anıtı 732’de dikildi. Bu tarih yazıtta anlatılan olaylardan farklıdır.',
      en: 'The Kül Tigin monument in present-day Mongolia was erected in 732. Earlier events are described on the stone.',
    },
    source: 'royal',
  },
  birmingham: {
    label: { tr: 'Birmingham', en: 'Birmingham' },
    role: { tr: 'Bugünkü koleksiyon', en: 'Current collection' },
    fact: {
      tr: 'Mingana 1572a bugün Birmingham Üniversitesinde korunuyor. Harita, yazmanın üretildiği şehri göstermez.',
      en: 'Birmingham University holds Mingana 1572a today. Where the text was written is a separate question.',
    },
    source: 'parchment',
  },
  istanbul: {
    label: { tr: 'İstanbul', en: 'İstanbul' },
    role: { tr: 'Yayım yeri', en: 'Publication city' },
    fact: {
      tr: '1890’da sözlüğün basıldığı şehir. Kelimenin buraya ne zaman ve hangi yoldan geldiği bu kayıttan anlaşılamaz.',
      en: 'The lexicon was printed here in 1890. Its entry leaves the year and route of borrowing open.',
    },
    source: 'redhouse',
  },
}
