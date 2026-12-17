import gudea from '../content/gudea.json' with { type: 'json' }
import tablets from '../content/drehem.json' with { type: 'json' }

type Tablet = Omit<(typeof tablets)[number], 'names'> & {
  names: Record<string, string | undefined>
}
export const clay: Tablet[] = [
  {
    ...gudea,
    id: 'gudea',
    title: { tr: 'Gudea konisi', en: 'Gudea’s cone' },
    year: 2090,
    accession: '45.90',
    textNo: 104,
    lines: 2,
    view: '502 1030 1710 795',
    reading: 'ᵈnin-ĝir₂-su　/　ur-saĝ kalag-ga',
    meaning: {
      tr: 'Ninĝirsu, güçlü savaşçı. İlk satır bir tanrı adıyla başlıyor. İkinci satırda önce savaşçıyı, sonra onun niteliğini okuyorsun.',
      en: 'Ninĝirsu, the mighty warrior. The first line names the god. The second gives the noun “warrior” followed by its modifier “mighty”.',
    },
    note: {
      tr: 'CDLI kaydında ikinci satır ur-sag kal-ga biçiminde. Burada Sigrist’in okumasıyla kalag-ga gösteriliyor. CDLI fotoğraf notu ilk satırları eksik sayar. Bu görüntüde ilk iki satır seçiliyor. Buluntu yeri belirsiz.',
      en: 'CDLI gives ur-sag kal-ga on line two. Here we follow Sigrist’s kalag-ga. The CDLI photograph note reports missing lines. The first two can be seen in this view. The findspot is uncertain.',
    },
  },
  ...tablets,
]
export const clayUrl = (item: Tablet) =>
  item.id === 'gudea' ? '#/discover' : '#/discover/clay/' + item.id
// Always use the spelling indexed by the source. Subscript numbers belong to the sign value.
export const sourceTerms: Record<string, string> = {
  'gu₄': 'gu4',
  'ab₂': 'ab2',
  'sila₄': 'sila4',
  'ĝir₂': 'gir2',
  nin: '{d}nin-gir2-su',
  'ur-saĝ': 'ur-sag',
  'kalag-ga': 'kal-ga',
}
