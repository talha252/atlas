# Image sources and reading notes

Reader baseline · Build 29, 18 December 2026 · facsimile data edition `0.3.0`

[Developer guide](../docs/development.md) · [Türkçe okuma rehberi](../docs/okuma.md) · [English reader guide](../docs/reading.md)

## Private study and distribution

The Cadbury Research Library, University of Birmingham holds Mingana Islamic Arabic 1572a. The images for [folio 1v](https://commons.wikimedia.org/wiki/File:Birmingham_Quran_manuscript_folio_1_verso.jpg) and [folio 2r](https://commons.wikimedia.org/wiki/File:Birmingham_Quran_manuscript_folio_2_recto.jpg) carry PD-Art labels on Wikimedia Commons. The [university’s FAQ](https://www.birmingham.ac.uk/facilities/cadbury/birmingham-quran-mingana-collection/birmingham-quran/faqs) requires permission for publication. This source edition omits the Birmingham images and their thumbnails. It provides an edited text and external catalogue links. Earlier private-study packages contain these images and must stay private.

The public reader uses a 260 × 198 preview for *Irk Bitig* and links to the original record. The full scan stays outside Git. Other externally served images, including the Gudea cone, require an explicit request from the reader. Kül Tigin and Rosetta Stone include local research plates. See the [media register](MEDIA.md) and the object credits below.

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

## Rosetta Stone · British Museum EA24

The [British Museum catalogue](https://www.britishmuseum.org/collection/object/Y_EA24) identifies the surviving stone. Its three scripts record two languages. The hieroglyphic and Demotic texts are Egyptian and run from right to left here. The Greek runs from left to right. The top is broken. **H x+1** counts from the first surviving hieroglyphic line. **D** on this stone means Demotic. On Kül Tigin it means *doğu*, the east face.

### Photographs and credits

| Image | Source and reuse | Coordinate space |
| --- | --- | --- |
| Colour photograph, on request | [Rosetta Stone](https://commons.wikimedia.org/wiki/File:Rosetta_Stone.JPG), © Hans Hillewaert, 21 November 2007, via Wikimedia Commons. The public reader starts with the high-contrast plate. Selecting Photo requests this image from Wikimedia under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). | The viewer uses 960 × 1123 units for the 3665 × 4288 photograph. |
| High-contrast plate, `public/plates/ea24.webp` | Donald Macbeth, photograph in [*The Rosetta Stone*](https://archive.org/details/rosettastone00budgrich/page/n5/mode/2up), British Museum, 1922. [Wikimedia Commons version](https://commons.wikimedia.org/wiki/File:The_Rosetta_Stone.jpg) by Jonas Lönborg, 2022, with page masking, enlargement, greyscale conversion and contrast enhancement. [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/). | The viewer uses 960 × 1173 units for the 4911 × 6000 plate. |
| Greek detail, `public/leaves/rosetta.webp` | Gary Todd, [*Greek Script from Rosetta Stone*](https://commons.wikimedia.org/wiki/File:Greek_Script_from_Rosetta_Stone_%2836140199340%29.jpg), 2017, via Wikimedia Commons. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). | Word frames use the local 2160 × 1440 image. Multiply all coordinates by 2.4 to recover positions on the 5184 × 3456 original. |

Each rectangle records the left edge, top edge, width and height. To convert to full image pixels, multiply horizontal values by the width ratio and vertical values by the height ratio. The camera angles differ. Measure a new frame on each image separately. Hillewaert’s photograph and Macbeth’s plate have independent guides to the three script regions. Passage comparisons use Macbeth’s plate. Individual Greek word frames use Todd’s detail.

The [Rosetta address fixture](../tests/fixtures/rosetta-addresses.json) records the 20 published word positions before expansion. Keep existing numbers stable when extending the text. An editorial correction to a box or reading needs its own evidence.

### Six readings and four comparisons

The [Greek excerpts](../content/rosetta.json) follow [PHI · OGIS 90,A](https://epigraphy.packhum.org/text/219002) for line numbers and edited text. Compare [C. Andrews’ English translation](https://www.attalus.org/egypt/rosettastone.html) for the context. G1, G2, G3, G4, G7 and G10 contribute 3, 2, 5, 2, 4 and 4 words. The stone has continuous lettering. Word divisions, accents and lowercase forms are editorial. The glosses and grammar notes explain the selected phrases in context. G3 begins partway through a royal title.

| Passage | Surviving lines | What the frames support |
| --- | --- | --- |
| [Succession](https://ugarit.ialigner.com/text.php?id=25686) | D1 · G1 | Compare the throne of the father with the Greek participle describing the transfer of kingship. The upper parallel is lost. |
| [Royal epithets](https://ugarit.ialigner.com/text.php?id=25690) | D2 · G3–4 | The king’s name and epithets cross the Greek line break. The upper parallel is lost. |
| [Protector of Egypt](https://ugarit.ialigner.com/text.php?id=25720) | H x+6 · D23 · G39 | The text concerns the royal statue. Compare the repeated name groups and Greek genitive *Πτολεμαίου*. |
| [Naming the scripts](https://ugarit.ialigner.com/text.php?id=25731) | H x+14 · D32 · G54 | The names of the scripts survive. Parts of the instruction to inscribe the decree are editorial restorations. |

The comparison frames locate related passages. The versions differ in wording and the Egyptian transcriptions use normalized spacing. For the repeated names and the variation at the end, see [Daniel Harbour, pp. 203–206, figs. 3–4](https://www.fluxus-editions.fr/gla9-harb.pdf#page=13). Record a missing passage as missing. Avoid assigning a sign location to restored text.

## Research notes on other objects

The [23 analytical notes](../content/technical-gloss.json) follow the order of the [leaf records](../content/leaves.json) and the four tughra regions. Each reference serves a specific comparison.

| Selection | Image and reading |
| --- | --- |
| Greek John · 5 words | [Stiftsbibliothek St. Gallen, Cod. Sang. 48, p. 318](https://commons.wikimedia.org/wiki/File:Codex_Sangallensis_48_318.jpg). Compare the capitals and final lunate sigma with [the grammatical analysis of John 1.1](https://biblehub.com/text/john/1-1.htm). |
| Latin John · 4 words | [British Library, Add MS 89000, f. 1r](https://searcharchives.bl.uk/catalog/032-002226193). The [Nova Vulgata](https://www.vatican.va/archive/bible/nova_vulgata/documents/nova-vulgata_nt_evang-ioannem_lt.html) provides a comparison text. Use the manuscript to check letter forms. |
| Dinar · 3 lines | The [photograph](https://commons.wikimedia.org/wiki/File:Gold_dinar_of_Sulayman_ibn_Abd_al-Malik.jpg) shows American Numismatic Society 1971.49.292. [Ashmolean HCR10023](https://hcr.ashmus.ox.ac.uk/coin/hcr10023) is a separate coin with a comparable legend. |
| Ottoman print · 7 words | Compare [*Cerîde-i Resmiye*, no. 7](https://commons.wikimedia.org/wiki/File:%C4%B0stikl%C3%A2l_Mar%C5%9F%C4%B1_%28Cer%C3%AEde-i_Resmiye%29_matbu.png) with the [Turkish Language Association text](https://tdk.gov.tr/genel/istiklal-marsi-ve-genclige-hitabe/). Observe how the same letter و represents four vowels. |
| Tughra · 4 regions | Compare the Met image above with [M. Uğur Derman on tughra structure](https://islamansiklopedisi.org.tr/tugra). The regions identify the base, loops, uprights and arms. |

## Kül Tigin east face, lines 1–8

The [source checks](../tests/evidenceBaseline.test.mjs) compare 44 sign identities and 24 original word frames in the D1 opening. They test pixel transformations. Independent reading of the historical source remains necessary. See the [quality review](../docs/quality.md) for evidence and gaps.

### D1 opening sentence

[Passage records](../content/passages.json) use the first sentence of D1, also called E1. The reference reading follows [Talat Tekin, 1998, pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21), with ŋ for the nasal. The normalized Old Turkic sign sequence follows [Türk Bitig, KT-D-1](https://www.turkbitig.com/kultigin.html). That resource also supplies the comparison readings *kılındukda* and *ikin* where the reference here has *kılıntukda* and *ekin*. A keyboard form like *tengri* belongs to the input interface.

Each space-delimited unit in the data describes the reading of one written sign in this word. Parentheses mark a supplied vowel. A single sign can correspond to a sequence such as *nt* or *uk*. Spacing on the summary screen separates teaching units and does not reconstruct punctuation on the stone.

The sign boundaries are provisional hand estimates from the cropped plates. Percentages increase from the left edge of each word box, while logical sign positions count from the right. XVIII has boundaries for the twelve words. XVII has them only for *teŋri*. The locations of *üze*, *kişi* and *oğlı* on XVII are especially uncertain. The learning history excludes uncertain readings from independent recall. Editorial review is pending.

### Plate coordinates

[Penn Libraries · Radloff, 1892](https://digitalcollections.library.upenn.edu/items/8052f996-9a4a-43e2-8c23-129e05ba43bb). Provided by the University of Pennsylvania Libraries. Printed row 40 corresponds to KT E1 (Turkish D1). Plate XVIII enhances the impression. Both views represent the same monument. The draft alignment follows [Talat Tekin · Orhon Yazıtları, 1998, s. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) for the reading and [Türk Bitig · D1](https://www.turkbitig.com/kultigin.html) for normalized runes. Placement on XVII is especially uncertain for *üze*, *kişi* and *oğlı*.

The [alignment file](KT-E1-alignment.json) gives the IIIF source URLs, SHA-256 hashes and 12 word boxes in original pixels. Coordinates start at the upper left. Apply the crop before rotating.

| App asset | Plate | Crop width × height | Crop origin (x, y) | Rotation |
| --- | --- | --- | --- | --- |
| `public/orkhon.webp` | [XVIII · Penn p. 78](https://iiif-images.library.upenn.edu/iiif/3/8b6c8e65-e69d-4853-b39b-4bac78fba7b1/full/!2400,2400/0/default.jpg) | 3110 × 1680 | 6090, 4490 | None |
| `public/orkhon-east.webp` | XVIII · same source, rows 40–33 | 8100 × 1680 | 1100, 4490 | None |
| `public/orkhon-ink.webp` | [XVII · Penn p. 77](https://iiif-images.library.upenn.edu/iiif/3/857d9aa6-b91d-4b16-a5bd-fc2ce133deca/full/!2400,2400/0/default.jpg) | 1350 × 2400 | 4140, 2650 | 90° clockwise |

**Full XVIII.** Research view uses `public/plates/xviii.webp`, a 5000 × 3442 reduction of Penn’s 9757 × 6717 scan. The viewer keeps the original coordinate space. To locate any of the 244 groups on the full sheet, multiply its XVIII fractions by the dimensions of its reader crop and add that crop’s origin to the top left. The first twelve groups use the narrower crop. The other 232 use the wider crop. The eight mapped rows are 40 through 33. Plate XVII has its own geometry.

Subtract the crop origin from each source box’s top left. For XVII, convert crop-relative `(x, y, w, h)` to `(2400 − y − h, x, h, w)`. Divide horizontal values by the displayed image width and vertical values by its height to recover the catalogue’s fractional coordinates.

## Guided comparison

The lesson uses Tekin’s D1 reading above. For paired consonants, the combined *nt* sign and the temporal construction, see [Tekin, A Grammar of Orkhon Turkic (1968)](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_A%20Grammar%20of%20Orkhon%20Turkic%201968.pdf). The division *kılın-tuk-da* is a teaching aid. The combined sign (U+10C26) spans the stem and ending in one frame.

Compare D1 word 3 with [VATEC, Irk 02, 06(l):03](https://altaica.c4.starlingdb.org/LIBRARY/runic/Irk_Bitig.htm). VATEC prints *t(ä)ŋri* in the road deity’s speech. The comparison uses two normalized sign sequences. The first vowel is supplied in both readings, so the contrast between *e* and *ä* alone cannot prove a change in pronunciation. Use the linked original to check the pen strokes. All nine prompts remain provisional and ungraded.

## Continuation and dictionary

[East face data](../content/east.json) cover groups 13–31 on printed row 40 and 1–29 on row 39. The full-resolution source is the same p. 78 image recorded in the alignment file. To recover the original pixel box, multiply x and width by 8100, y and height by 1680, round, and add the crop origin to x and y. These are approximate positions of word groups. The traces do not support precise individual sign boundaries here. Only the opening of D1 has the additional plate XVII.

Tekin (1998), pp. 38–39, supplies the reference reading. The two interface languages use our own teaching translations. Typeset sequences and the alternative readings use [Türk Bitig, KT-D-1 and KT-D-2](https://www.turkbitig.com/kultigin.html). In *tör[üs]in* the supplied signs at offsets 3 and 4 count from zero in the normalized sequence. The final sign in D2.2 is indistinct. D2.16 is worn. D2.25 includes both parts of *Temir Kapığka* in one written group. The final four groups are crowded near the edge, particularly *ara*. Read the closing *ekin ara* with *idi oksuz* at the start of D3.

[Dictionary notes](../content/lexicon.json) use stable passage and occurrence IDs so that different uses of the same lemma can have distinct analyses. The additional bibliography is attached to individual notes. The syllables follow the normalized reading for practice. Sound values, proposed relationships with present-day words, translations and grammatical analyses remain subject to scholarly review.

**Build 29 coverage.** D1–D8 contain 244 groups and 1,013 normalized sign positions. The dictionary groups 148 displayed forms under 113 headwords. Normalization gives 146 forms. The reader has 1,313 word, plate and sign addresses because the first twelve groups also have a second plate.

## D3–D8 on the wide plate

D3 uses printed row 38 of plate XVIII. [The full line](http://127.0.0.1:5173/#/line/orkhon-e3/idi) has 39 written groups. The [D3 data](../content/d3.json) supply the opening seven groups and the 26 after the original exercise. The [exercise records](../content/excerpts.json) supply groups 8–13. Their IDs, right-to-left order and exercise numbering stay fixed.

**Coordinates.** To move a box from the 3110-pixel exercise image to the 8100-pixel reader image, use `x′ = (4990 + 3110 × x) / 8100` and `width′ = 3110 × width / 8100`. The vertical fractions remain unchanged. The sign boundaries are percentages within the word box. The new groups have whole-word frames only.

**Reading.** The translation follows [Tekin, pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) for the disputed opening. Tekin supplies *⟨iti⟩* after *Kök Türük*. Compare the normalized [Türk Bitig D3](https://www.turkbitig.com/kultigin.html) sequence, which moves straight to *ança*. At group 8 the app retains the four-sign display *bil⟨g⟩e* from the exercise. At group 16 *bilge* has five typeset positions. This distinction affects sign numbering and the link for each selection.

**Comparison.** [Osman Mert’s parallel texts](https://www.xn--tdktrkdnyas-whbd06e.gov.tr/tam-metin-pdf/692/tur#page=3) show *iti* in Bilge Kağan E4. For competing interpretations of *idi oksuz*, see [Kenan Azılı, 2021, p. 1003](https://dergipark.org.tr/en/download/article-file/2279837#page=3). The first entry for *bilge* and the supplement use separate editorial decisions.

**Uncertain areas.** A horizontal stroke obscures part of group 13. Check the abrasion at group 17, the crack beside 25 and the lower edge of 32 against the reproduction. The boundary between *itmiş* (37) and *özi* (38) is provisional.

**Continuity.** The last two D3 groups, *özi ança*, lead directly to D4’s *kergek bolmış*. The [D4 records](../content/d4.json) continue after the four groups in the mourning exercise. Read D4’s final *inisi kağan* across the break with [D5’s opening *bolmış erinç*](http://127.0.0.1:5173/#/line/orkhon-e5/became-first). The [D5 records](../content/d5.json) place the succession exercise at groups 3–6. The dictionary counts from the start of each line. The exercises retain their own numbers.

| Passage | Printed row on XVIII | Selection | Individual sign frames |
| --- | ---: | --- | ---: |
| D3 | 38 | Full line. Groups 9–12 have individual sign boundaries. | 11 of 129 |
| D4 | 37 | 31 groups. Groups 1–3 have sign boundaries. The drill omits uncertain *sığıtçı* from automatic retries. | 14 of 139 |
| D5 | 36 | 33 groups. Groups 3–6 have individual sign boundaries. | 16 of 127 |
| D6 | 35 | 25 groups. The opening four reproduce the delayed exercise frames on the wider plate. | 0 of 127 |
| D7 | 34 | All 28 groups. Each frame locates a whole group. | 0 of 118 |
| D8 | 33 | All 28 groups. The last three frames have uncertain boundaries. | 0 of 124 |

For D3 and D4 see [Tekin, pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21). D5–D8 use [pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22). Frame counts refer to typeset positions for this edition. None establishes that a particular trace is certain.

### Editorial decisions in D4 and D5

Use [Türk Bitig, KT-D-4 and KT-D-5](https://www.turkbitig.com/kultigin.html) for comparison. In four places our normalized signs follow the apparent shape on Radloff XVIII. These readings are provisional. Compare the reproduction with the edition before relying on a single trace.

| Position | Reading in the app | Encoded sign in Türk Bitig |
| --- | --- | --- |
| D4 · 5 and 7 | Final 𐰀 | 𐰃 |
| D4 · 8 | Fourth sign 𐰠 | 𐰲 |
| D5 · 27 | Fourth sign 𐰺 | 𐰴 |

**D4.** Üç Kurıkan and Otuz Tatar occupy one written group each, at positions 15 and 16. The boundary between 13 and 14 is abraded. A vertical split crosses 19 and the interior of 23 is worn. At the left end, the boundary between 30 and 31 remains approximate.

**D5.** Compare groups 19 and 29. Only the first writes 𐰃 before the last sign. Tekin supplies *⟨ermiş⟩* after 29. [Group 32](http://127.0.0.1:5173/#/line/orkhon-e5/were-end) provides a written example. The joins at 12–13 and 17–18 are close. Check the interrupted strokes at 14 and 17, the partial sign at 21, the thin line at 22 and wear along the lower edge of 32–33.

### D6 on printed row 35

The 25 groups in `content/d6.json` run right to left from [D6 group 1](http://127.0.0.1:5173/#/line/orkhon-e6/lords). The original Penn image measures 9757 × 6717 pixels. For a full-page rectangle `(x, y, w, h)`, store `((x − 1100) / 8100, (y − 4490) / 1680, w / 8100, h / 1680)`. The first four groups align with the smaller exercise crop by the same conversion as D3. Each frame covers a whole group.

Read [Tekin, pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22) alongside the [Türk Bitig sequence](https://www.turkbitig.com/kultigin.html). The translation attributes the political accusations to the narrator. The last group ends at a divider before the printed row number. The sentence continues into D7.

| Groups | What to verify |
| --- | --- |
| 4–6 | The strokes crowd together in 4. The frames at 5 and 6 meet near full-page x = 7566. A divider is difficult to establish there. |
| 7–8 | Dividers flank group 8. Tekin’s *⟨in⟩* completes the reading of that group without adding written positions. |
| 13–14 | The first sign in 13 has an unusual loop. Compare the third sign in 14 with group 18. The raised arm resembles 𐰭. The entry keeps Tekin’s *kikşürtükin* alongside *kiŋşürtükin*. |
| 17–18 | Inspect the broken lower stroke at the end of 17 and the faint divider beyond 18. |
| 23–24 | A vowel sign in 23 is indistinct. The frame at 24 spans a gap. The normalized middle signs 𐰲𐰍 come from the transcription. The gap supplies no independent stroke evidence. |

### D7 on printed row 34

The [D7 records](../content/d7.json) cover positions 189–216 on the same wide crop as D6. [Group 1](http://127.0.0.1:5173/#/line/orkhon-e7/enthroned) starts at (8632, 4691) on Penn’s full scan. Group 28 starts at (1489, 4809). The row slopes down to the left. Follow the sign groups rather than a horizontal guide.

Compare [Tekin, 1998, pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22) with [Türk Bitig, KT-D-7](https://www.turkbitig.com/kultigin.html). The two losses share the subject *Türük bodun* in D6. The first clause ends at D6 group 25 and the second at D7 group 4. D7 ends with *Tabgaç kağanka*. The following verb *körmiş* belongs to D8.

| Groups | What to verify |
| --- | --- |
| 1, 8–9, 12–13, 15–16, 27 | Speckling or unclear dividers make these frames approximate. The divisions at 8–9 and 15–16 follow the edition. Compare the clearer *Tabgaç* at 24 with 27. |
| 9 and 14 | Compare [five signs](http://127.0.0.1:5173/#/line/orkhon-e7/male-child) with [four](http://127.0.0.1:5173/#/line/orkhon-e7/female-child) for *oğlın*. See [Tekin, 1965, p. 64](https://altaica.ru/LIBRARY/runic/Tekin_A%20Grammar%20of%20Orkhon%20Turkic_1965.pdf#page=77). His [early analysis](https://altaica.ru/LIBRARY/runic/Tekin_A%20Grammar%20of%20Orkhon%20Turkic_1965.pdf#page=163) treats *+n* as accusative. His 1998 translation makes the children the subjects of the two clauses. The dictionary flags the uncertainty. |
| 11, 12 and 16 | A single 𐰡 represents *lt* in *boltı* at 11 and 16. Türk Bitig reads *boldı* and gives *işilik* for Tekin’s *eşilik* at 12. |
| 20–22 and 25 | Tekin marks a long vowel in *ātın*, “title”. The reader displays *atın*. One 𐱃 represents the double consonant in [*ıttı*](https://altaica.ru/LIBRARY/runic/Tekin_A%20Grammar%20of%20Orkhon%20Turkic_1965.pdf#page=124). At 22 Tekin interprets *Tabgaçgı* as referring to service in China. Türk Bitig supplies a comparison with Chinese lords. |

### D8 on printed row 33

The [D8 records](../content/d8.json) cover positions 217–244. The first frame starts at (8668, 4583) and the last at (1302, 4694) in Penn’s scan. [Tekin, 1998, pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22) supplies the reading. The 124 normalized signs follow [Türk Bitig, KT-D-8](https://www.turkbitig.com/kultigin.html). The two editions represent the same inscription. The frames locate groups only. They do not establish the position of each sign.

| Groups | What to verify |
| --- | --- |
| 1–6 | The worn [*körmiş*](http://127.0.0.1:5173/#/line/orkhon-e8/submitted) completes D7. The five-group reading exercise follows. The boundaries between 2 and 3 and between 4 and 5 follow the edition where the plate lacks a clear divider. |
| 6, 14, 19 and 25 | Compare the main verb [*bir-* at 6](https://altaica.ru/LIBRARY/runic/Tekin_A%20Grammar%20of%20Orkhon%20Turkic_1965.pdf#page=166) with the [auxiliary](https://altaica.ru/LIBRARY/runic/Tekin_A%20Grammar%20of%20Orkhon%20Turkic_1965.pdf#page=150) after *süleyü* or *alı*. The plate is especially mottled at 14. The frame at 25 is approximate. |
| 10–12 and 16–17 | The identity of Bükli is disputed. Read *kağanka* with the worn *teği* at 12. In the western parallel, [*temir kapığka*](http://127.0.0.1:5173/#/line/orkhon-e8/iron-gate) occupies a single frame. Compare the final sign of *temir* with D2 group 25. |
| 26–28 | All three frames are approximate. A possible divider falls inside 26. At 28 the terminal trace differs from the normalized sign. Read *türük kara kamağ* with *bodun* on D9. The latter word falls outside this selection. |

### Reading the notation

| Example | Interpretation | Effect on sign positions |
| --- | --- | --- |
| *t(e) ŋ r i* | A vowel is supplied in the reading. | Four signs. The first unit includes the supplied vowel. |
| *tör[üs]in* | Tekin restores the damaged middle. | Seven normalized positions. The fourth and fifth are marked as restored, with no inferred stroke boxes. |
| *bil⟨g⟩e* | The editor supplies a consonant where this reproduction yields no separate trace. | Four normalized positions in this selection. The supplied *g* has no sign position. |
| *⟨iti⟩* and *⟨ermiş⟩* | Tekin supplies words after D3 group 4 and D5 group 29. | Neither addition has its own group, sign position or frame. |
| *buluŋ+da+kı* | A teaching analysis separates the noun and two suffixes. | These boundaries describe grammar. The dictionary also offers the syllables *bu·luŋ·da·kı*. |

To review an entry, record the inscription face and line, the phrase, edition page, plate and printed row, then the observed trace and the proposed interpretation separately. Link to the occurrence in the app. Report any uncertain boundary or competing reading explicitly.

## Reading practice and prior exposure

The two practice passages use the smaller `orkhon.webp` crop of XVIII at origin (6090, 4490). The D2 and D6 reader views use the wider crop at (1100, 4490). Keep the two coordinate systems separate. Practice frames identify whole groups. The Radloff reproduction and the normalized signs differ in legibility. Sign counts in the typeset version follow [Türk Bitig, KT-D-2 and KT-D-6](https://www.turkbitig.com/kultigin.html). The Latin readings and translations follow Tekin, *Orhon Yazıtları* (1998), [pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) and [pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22). The exercise distinguishes an edition variant from a keyboard substitution.

| Occurrence | Printed row | Limits |
| --- | --- | --- |
| KT E2, groups 1–5 | 39 | Final sign of group 2 indistinct in the reproduction. Compare both vocalizations. |
| KT E6, groups 1–4 | 35 | Opening clause only. Do not infer each stroke of group 4 from the typeset version. |

Both lines are open for reading and search. The E2 exercise uses five opening groups. The E6 exercise uses four, but its exposure flag covers all 25 groups. Opening any E6 group in the reader, research view or recall activity, or seeing its text in a dictionary result or transcription, can set the flag. The tab label alone has no effect.

The first E2 submission starts the 168-hour delay for the second exercise. Exposure before or during an attempt is recorded separately from self-reported familiarity. Earlier submissions retain their evidence. A null exposure value means tracking was unavailable. Both exercises contribute to history without earning mastery credit. Independent review, a real seven-day follow-up and physical Android testing remain outstanding.
