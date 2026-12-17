# Image sources and reading notes · v0.3

## Private study and distribution

The Cadbury Research Library, University of Birmingham holds Mingana Islamic Arabic 1572a. The images for [folio 1v](https://commons.wikimedia.org/wiki/File:Birmingham_Quran_manuscript_folio_1_verso.jpg) and [folio 2r](https://commons.wikimedia.org/wiki/File:Birmingham_Quran_manuscript_folio_2_recto.jpg) carry PD-Art labels on Wikimedia Commons. The [university’s FAQ](https://www.birmingham.ac.uk/facilities/cadbury/birmingham-quran-mingana-collection/birmingham-quran/faqs) requires permission for publication. This source edition omits the Birmingham images and their thumbnails. It provides an edited text and external catalogue links. Earlier private-study packages contain these images and must stay private.

## Reading the evidence

The [image catalogue](../content/facsimiles.json) records each asset’s credit, rights label, source links and reading notes. A frame marks a hand-selected study area. The institutions supplying images do not certify these boundaries. The displayed text normalizes letter shapes and sometimes supplies vowels. Check the image and cited edition before quoting a reading. Scores measure recognition of the selected area.

| Material | Image and interpretation |
| --- | --- |
| *Irk Bitig* | British Library Or.8212/161, opening 06, via [Wikimedia Commons · Irk bitig 06](https://commons.wikimedia.org/wiki/File:Irk_bitig_06.jpg). Compare [British Library · International Dunhuang Programme](https://idp.bl.uk/collection/0EB6E2F74517416E9C8C2A63B67BD21D/) with [VATEC · Irk 01–02, 06(r) / 06(l)](https://altaica.c4.starlingdb.org/LIBRARY/runic/Irk_Bitig.htm). VATEC counts the pips as the first line. |
| Brick of Ur-Nammu | [The Met · 59.41.86](https://www.metmuseum.org/art/collection/search/324915). The stamped brick and the interpretive hand copy document one object. Compare [M. Sigrist · CTMMA I, 116, p. 159](https://cdn.sanity.io/files/cctd4ker/production/e8dd1c5c2856349be1ff7231b455a37c9202f55d.pdf#page=214). |
| Grain account | [The Met · 1988.433.2](https://www.metmuseum.org/art/collection/search/327384). Compare [CDLI · P005390, obv. i–ii](https://cdli.earth/artifacts/5390) for sign labels. The drawing’s obverse is turned 90° anticlockwise relative to the photograph. |
| Birmingham folios | Pointing and vowels follow [Quranic Arabic Corpus · 18:27](https://corpus.quran.com/wordbyword.jsp?chapter=18&verse=27) and [Quranic Arabic Corpus · 20:1](https://corpus.quran.com/wordbyword.jsp?chapter=20&verse=1). The 568–645 radiocarbon range dates the parchment. The ink has no independent date here. |
| Süleyman’s tughra | [The Met · 38.149.1](https://www.metmuseum.org/art/collection/search/449533). The frames mark calligraphic structures. A single word may cross them. See [The Met · The Tughra in Ottoman Art](https://www.metmuseum.org/it/perspectives/tughra-in-ottoman-art). |
| Redhouse | The scans show the 1987 Beirut reprint of the 1890 İstanbul edition. See [Internet Archive · p. 1513](https://archive.org/details/ATurkishAndEnglishLexicon/page/n1529/mode/1up), [Internet Archive · p. 1523](https://archive.org/details/ATurkishAndEnglishLexicon/page/n1539/mode/1up), [Internet Archive · p. 1953 / n1969](https://archive.org/details/ATurkishAndEnglishLexicon/page/n1969/mode/1up) and [Internet Archive · p. 1954](https://archive.org/details/ATurkishAndEnglishLexicon/page/n1970/mode/1up). These are page numbers. Latin spellings are simplified. Count the editions as one source family. |

The Met records identify the museum’s open-access images. The [Met’s CC0 policy](https://www.metmuseum.org/hubs/open-access) applies to qualifying images. Check each source separately for reuse.

## Kül Tigin east face, line 1

### Reading practice

[Passage records](../content/passages.json) use the first sentence of D1, also called E1. The reference reading follows [Talat Tekin, 1998, pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21), with ŋ for the nasal. The normalized Old Turkic sign sequence follows [Türk Bitig, KT-D-1](https://www.turkbitig.com/kultigin.html). That resource also supplies the comparison readings *kılındukda* and *ikin* where the reference here has *kılıntukda* and *ekin*. A keyboard form like *tengri* belongs to the input interface.

Each space-delimited unit in the data describes the reading of one written sign in this word. Parentheses mark a supplied vowel. A single sign can correspond to a sequence such as *nt* or *uk*. Spacing on the summary screen separates teaching units and does not reconstruct punctuation on the stone.

The sign boundaries are provisional hand estimates from the cropped plates. Percentages increase from the left edge of each word box, while logical sign positions count from the right. XVIII has boundaries for the twelve words. XVII has them only for *teŋri*. The locations of *üze*, *kişi* and *oğlı* on XVII are especially uncertain. The exercise awards no independent reading credit. Independent editorial review is pending.

### Plate coordinates

[Penn Libraries · Radloff, 1892](https://digitalcollections.library.upenn.edu/items/8052f996-9a4a-43e2-8c23-129e05ba43bb). Provided by the University of Pennsylvania Libraries. Printed row 40 corresponds to KT E1 (Turkish D1). Plate XVIII enhances the impression. Both views represent the same monument. The draft alignment follows [Talat Tekin · Orhon Yazıtları, 1998, s. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) for the reading and [Türk Bitig · D1](https://www.turkbitig.com/kultigin.html) for normalized runes. Placement on XVII is especially uncertain for *üze*, *kişi* and *oğlı*.

The [alignment file](KT-E1-alignment.json) gives the IIIF source URLs, SHA-256 hashes and 12 word boxes in original pixels. Coordinates start at the upper left. Apply the crop before rotating.

| App asset | Plate | Crop width × height | Crop origin (x, y) | Rotation |
| --- | --- | --- | --- | --- |
| `public/orkhon.webp` | [XVIII · Penn p. 78](https://iiif-images.library.upenn.edu/iiif/3/8b6c8e65-e69d-4853-b39b-4bac78fba7b1/full/!2400,2400/0/default.jpg) | 3110 × 1680 | 6090, 4490 | None |
| `public/orkhon-ink.webp` | [XVII · Penn p. 77](https://iiif-images.library.upenn.edu/iiif/3/857d9aa6-b91d-4b16-a5bd-fc2ce133deca/full/!2400,2400/0/default.jpg) | 1350 × 2400 | 4140, 2650 | 90° clockwise |

Subtract the crop origin from each source box’s top left. For XVII, convert crop-relative `(x, y, w, h)` to `(2400 − y − h, x, h, w)`. Divide horizontal values by the displayed image width and vertical values by its height to recover the catalogue’s fractional coordinates.

## Guided comparison

The lesson uses Tekin’s D1 reading above. For paired consonants, the combined *nt* sign and the temporal construction, see [Tekin, A Grammar of Orkhon Turkic (1968)](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_A%20Grammar%20of%20Orkhon%20Turkic%201968.pdf). The division *kılın-tuk-da* is a teaching aid. The 𐰦 sign spans the stem and ending. The pieces are not separate frames on the plate.

Compare D1 word 3 with [VATEC, Irk 02, 06(l):03](https://altaica.c4.starlingdb.org/LIBRARY/runic/Irk_Bitig.htm). VATEC prints *t(ä)ŋri* in the road deity’s speech. The comparison uses two normalized sign sequences. The first vowel is supplied in both readings, so the contrast between *e* and *ä* alone cannot prove a change in pronunciation. Use the linked original to check the pen strokes. All nine prompts remain provisional and ungraded.

## Independent reading

The two passages use the same Penn Libraries plate XVIII and pixel origin as D1. Frames are local to the crop. They identify word groups only. The Radloff reproduction and the normalized signs differ in legibility. Sign counts in the typeset version follow [Türk Bitig, KT-D-2 and KT-D-6](https://www.turkbitig.com/kultigin.html). The Latin readings and translations follow Tekin, *Orhon Yazıtları* (1998), [pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) and [pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22). The exercise distinguishes an edition variant from a keyboard substitution.

| Occurrence | Printed row | Limits |
| --- | --- | --- |
| KT E2, groups 1–5 | 39 | Final sign of group 2 indistinct in the reproduction. Compare both vocalizations. |
| KT E6, groups 1–4 | 35 | Opening clause only. Do not infer each stroke of group 4 from the typeset version. |

These passages remain outside the collection index, guided practice and recognition queue. The full plate is already available to readers. Prior exposure can be marked before starting. The summary describes matches with the editions, without awarding transfer credit. A named independent reviewer, actual learner follow-up and physical device testing are outstanding.
