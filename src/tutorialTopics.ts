import type { Text } from './data.ts'

const t = (tr: string, en: string): Text => ({ tr, en })

export type TutorialTopic = {
  id: string
  title: Text
  steps: Text[]
  links: { href: string; label: Text }[]
}

export const topics: TutorialTopic[] = [
  {
    id: 'library',
    title: t('Bir metin bul ve kaldığın yere dön', 'Find a text and pick up where you left off'),
    steps: [
      t('Oku bölümünde üstteki düğme Kül Tigin’i veya son okuduğun metni açar.',
        'On the Read tab, the top button opens Kül Tigin or the last text you read.'),
      t('Koleksiyon’da dönemi ve belge türünü seç. Aramayı genişletmek için Tümünü göster’e dokun.',
        'In Collection, choose a period and document type. Tap Show all to clear the filters.'),
      t('Üstteki büyüteçle “Rosetta” ara. TR ve EN ile arayüz dilini değiştirebilirsin.',
        'Use the magnifier at the top to search for “Rosetta”. Switch the interface language with TR and EN.'),
      t('Son açtığın belgeye dönmek için Oku sekmesinde Okumaya devam et’e dokun.',
        'Go back to Read and tap Continue reading to reopen your last document.'),
    ],
    links: [
      { href: '#/start', label: t('Oku', 'Read') },
      { href: '#/collection', label: t('Koleksiyon', 'Collection') },
    ],
  },
  {
    id: 'reader',
    title: t('Kül Tigin’i sağdan sola oku', 'Read Kül Tigin from right to left'),
    steps: [
      t('D1’de sağdaki üze ile başla. Sol oka iki kez dokun. Çerçeve önce kök, sonra teŋri üzerine gelir.',
        'Start at üze on the right of E1. Tap the left arrow twice. The frame moves to kök and then teŋri.'),
      t('teŋri’nin dört işaretinden birini seç. XVII ve XVIII arasında geçiş yapıp aynı işareti iki levhada karşılaştır.',
        'Select one of the four signs in teŋri. Switch between XVII and XVIII to compare that sign on both plates.'),
      t('Yakınlaştır ile çizgilere bak. Çerçeveler’i kapatıp işaretin sınırlarını kendin bul.',
        'Use Zoom in to inspect the strokes. Switch off Frames and find the edges of the sign yourself.'),
    ],
    links: [
      { href: '#/line/orkhon/above', label: t('Kül Tigin · D1', 'Kül Tigin · E1') },
      { href: '#/line/orkhon/sky', label: t('D1 · teŋri', 'E1 · teŋri') },
      { href: '#/research/orkhon', label: t('Araştır · XVIII. levhanın tamamı', 'Research · Complete plate XVIII') },
    ],
  },
  {
    id: 'analysis',
    title: t('Sözcüğü ve eklerini incele', 'Explore a word and its endings'),
    steps: [
      t('Özgün yazı, Çevriyazı, Çeviri ve Dil bilgisi ayrı ayrı açılır. Bu tarayıcı seçimlerini diğer belgelere de uygular.',
        'Toggle Original script, Transliteration, Translation and Grammar separately. This browser remembers your choices across documents.'),
      t('Çevriyazı ve Dil bilgisi açıkken D5’te biliğsiz sözcüğünü bul. Sözcük yapısı altında +siz’e dokun.',
        'Turn on Transliteration and Grammar. Open biliğsiz on E5 and tap +siz under Word structure.'),
      t('Karşılaştır ile 29. gruba geç. Başlangıca dön ile ilk örneğe dön. Kendini dene sorusu puansızdır.',
        'Choose Compare and open group 29. Return to start brings you back. Try a question is optional and ungraded.'),
      t('Sözlük’ü açıp Diğer kullanımlar’a bak. Sözlüğün yanındaki Ara ile “tengri” yazmayı dene.',
        'Expand Dictionary and check Other occurrences. Tap Search next to Dictionary and try “tengri”.'),
    ],
    links: [
      { href: '#/line/orkhon-e5/unwise-rulers', label: t('D5 · biliğsiz', 'E5 · biliğsiz') },
      { href: '#/line/orkhon/sky', label: t('D1 · teŋri', 'E1 · teŋri') },
    ],
  },
  {
    id: 'research',
    title: t('Rosetta Taşı’nda bir bölümü bul', 'Locate a passage on the Rosetta Stone'),
    steps: [
      t('Okuyucuda Araştır’a dokun. Taşın tamamı görünümünde bir yazı bölgesi seç. İki parmakla yakınlaştır, sürükleyerek gezin.',
        'Tap Research in the reader. In Whole stone, select a script region. Pinch to zoom and drag to move.'),
      t('Seçime odaklan ile işaretlediğin bölgeye dön. Tümünü göster ile taşı yeniden bütünüyle gör.',
        'Use Focus selection to return to the highlighted area. Fit whole image shows the entire stone again.'),
      t('Karşılaştır ile aynı bölümün üç yazıdaki yerini incele. Çerçeveler metin parçalarının yaklaşık sınırlarını gösterir.',
        'Open Compare to locate a passage in three scripts. The frames show the approximate boundaries of each passage.'),
      t('Yunanca’da G4’ü aç ve ἐνάτου sözcüğünü seç. Buradan oku bu sözcüğü, Okuyucuya dön önceki okuma konumunu açar.',
        'In Greek text, open G4 and select ἐνάτου. Read from here opens this word. Back to reader restores your earlier position.'),
    ],
    links: [
      { href: '#/leaf/rosetta/1', label: t('Rosetta Taşı · G1', 'Rosetta Stone · G1') },
      { href: '#/research/rosetta', label: t('Taşın tamamını incele', 'Inspect the whole stone') },
      { href: '#/research/rosetta/greek/12', label: t('G4 · ἐνάτου', 'G4 · ἐνάτου') },
    ],
  },
  {
    id: 'practice',
    title: t('Bir alıştırma seç', 'Choose a way to practise'),
    steps: [
      t('Alıştırma’da Taştan kâğıda ile rehberli derse başla. Tek tek işaretlerle çalışmak için İşareti bul’u seç.',
        'In Practice, choose From stone to paper for a guided lesson. Choose Spot a sign to practise individual signs.'),
      t('D8’i ilk kez yardımsız okumak istiyorsan tam satırı açmadan önce Alıştırma’da Kül Tigin’den satırlar altındaki D8 · Yardımsız dene’ye dokun.',
        'For a first attempt at E8 without help, tap E8 · Try unaided under Lines from Kül Tigin in Practice before opening the full line.'),
      t('Okuma alıştırması için D2’nin ilk beş grubunu veya D6’nın herhangi bir bölümünü önceden görmek kayda geçer. Yedi günlük süre ve önceki yanıtların değişmez.',
        'Reading practice records prior exposure to the first five groups of E2 or any part of E6. Earlier answers and the seven-day schedule stay intact.'),
    ],
    links: [
      { href: '#/read', label: t('Alıştırma', 'Practice') },
      { href: '#/discover/signs', label: t('İşareti bul', 'Spot a sign') },
      { href: '#/course', label: t('Taştan kâğıda', 'From stone to paper') },
      { href: '#/independent', label: t('Okuma alıştırması', 'Reading practice') },
    ],
  },
  {
    id: 'progress',
    title: t('Hangi sözcükleri tekrar etmelisin?', 'Which words should you revisit?'),
    steps: [
      t('İlerlemem’de Tekrar’ı aç. Zorlandığın bir biçim varsa yanıtına bakmadan levhadan okumayı dene.',
        'Open Review in My progress. If a form is due, try reading it from the plate before looking at your answer.'),
      t('Sözcükler’de bir sözcük, kök veya satır ara. Bir biçime dokunup geçmişini incele.',
        'In Vocabulary, search by word, stem or line. Tap a form to inspect its history.'),
      t('Geçmiş’te denemelerini karşılaştır. İpucu aldıysan veya yanıtı son 30 dakikada gördüysen o deneme bağımsız okuma sayılmaz.',
        'Compare attempts in History. A hint or an answer seen in the last 30 minutes keeps an attempt from counting as independent reading.'),
    ],
    links: [
      { href: '#/progress', label: t('İlerlemem', 'My progress') },
    ],
  },
  {
    id: 'notes',
    title: t('Not al ve defterini yedekle', 'Save a note and back up your notebook'),
    steps: [
      t('teŋri’nin tam görünümünde Deftere kaydet’e dokun. Not al ile gözlemini yazıp Kaydet’e bas. Not düğmesi olmayan yerler için bağlantıyı kopyala.',
        'In the full viewer for teŋri, tap Bookmark. Choose Add note, write an observation and tap Save. For positions without notes, copy the link.'),
      t('Defter’de Yedeği indir ile JSON dosyanı sakla. Yazdığın yanıtlar da dosyada yer alır. Dosyayı gizli tut.',
        'In Notebook, tap Download backup and keep the JSON file private. It includes your typed answers.'),
      t('Yeni tarayıcıda Yedek yükle ile dosyayı seç. Önizlemeyi kontrol edip Birleştir’e dokun.',
        'In the new browser, choose Import backup, select the file, check the preview and tap Merge.'),
      t('Okuma alıştırması sonuçlarından tamamlanan okumaları ayrıca indir. Okuma konumu, destekler ve alıştırma süresi eski tarayıcıda kalır.',
        'Download completed readings separately from Reading practice results. Your reading position, aids and exercise timer stay in the original browser.'),
    ],
    links: [
      { href: '#/item/orkhon/sky', label: t('Kül Tigin · teŋri', 'Kül Tigin · teŋri') },
      { href: '#/notes', label: t('Defter', 'Notebook') },
      { href: '#/independent', label: t('Okuma alıştırması', 'Reading practice') },
    ],
  },
  {
    id: 'explore',
    title: t('Yerleri, kökleri ve kaynakları keşfet', 'Explore places, roots and sources'),
    steps: [
      t('Koleksiyon’dan Harita’yı aç. Bir konuma dokun ve ilgili metni başlığından aç.',
        'Open Map from Collection. Tap a location, then select the text title to start reading.'),
      t('Kökler’de mektep sözcüğünü bul. Bir bağlantı seçip dayandığı kaynakları incele. Telefonda Liste görünümünü de dene.',
        'Find mektep in Roots. Select a connection to see its sources. On a phone, try List view too.'),
      t('Kitaplar’da başlık ara. Tek tek belge kayıtları için Metin arşivi’ni aç ve bir koleksiyon seç.',
        'Search titles in Books. For individual records, open Text archive and select a collection.'),
    ],
    links: [
      { href: '#/atlas', label: t('Harita', 'Map') },
      { href: '#/words/mektep', label: t('Kökler', 'Roots') },
      { href: '#/discover/books', label: t('Kitaplar', 'Books') },
      { href: '#/discover/archive', label: t('Metin arşivi', 'Text archive') },
    ],
  },
  {
    id: 'device',
    title: t('İşaretleri ve harekeleri kontrol et', 'Check signs and vowel marks'),
    steps: [
      t('Defter’de Cihaz kontrolü’nü aç. Kül Tigin · teŋri başlığına dokun. Örnek yeni sekmede açılır.',
        'Open Device check in Notebook. Tap Kül Tigin · teŋri to open the example in a new tab.'),
      t('İkinci görüntüye geç, dili değiştir ve sayfayı yenile. Dördüncü işaret seçili kaldıysa yalnız onu kopyala.',
        'Switch to the second image, change language and reload. If the fourth sign stays selected, copy that sign alone.'),
      t('Kontrol sekmesine dönüp işareti yapıştır. Birmingham · kitābi için sözcüğü harekeleriyle kopyala. Her iki örnekte de “Birebir eşleşti” sonucunu ara.',
        'Paste it back on the check tab. For Birmingham · kitābi, copy the word with all its vowel marks. Look for “Exact match” on both samples.'),
    ],
    links: [
      { href: '#/check', label: t('Cihaz kontrolü', 'Device check') },
    ],
  },
]
