# Reading a sign in context

The close-ups use 12 groups from Kül Tigin D1 and 10 from *Irk Bitig*. Select a written sign to see how it contributes to the word. The value below it follows the Atlas teaching convention, where ¹ marks the back-vowel series and ² the front-vowel series. The code and name identify the encoded character. A supplied vowel in parentheses shares its neighbour’s frame.

| Passage | Position in reading order | Reading here | Sign value | Code |
| --- | --- | --- | --- | --- |
| D1 · teŋri | 1 | t(e) | t² | U+10C45 |
| Irk 02 · täŋri | 1 | t(ä) | t² | U+10C45 |
| D1 · üze | 3 | e | ä | U+10C00 |
| Irk 01 · kečä | 2 | e | i | U+10C03 |

The first pair illustrates different transcription conventions. The difference in spelling alone cannot establish a historical sound change. The last pair shows why a Latin reading of *e* alone is insufficient for matching written signs.

## Evidence

- For D1, read [Tekin, Orhon Yazıtları, 1998, pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) alongside [Radloff, 1892, plate XVIII](https://digitalcollections.library.upenn.edu/items/8052f996-9a4a-43e2-8c23-129e05ba43bb), printed row 40. The close-up uses this plate. A separate alignment on plate XVII is available for *teŋri* in the full viewer.
- For British Library Or.8212/161, opening 06, see [VATEC, Irk 01–02](https://altaica.c4.starlingdb.org/LIBRARY/runic/Irk_Bitig.htm), right page lines 2, 3, 4 and 9, left page lines 2 and 3. The [manuscript alignment](../content/irk-signs.json) preserves the reading used for each group.
- Compare normalized signs in Türk Bitig’s [inscription](https://www.turkbitig.com/kultigin.html) and [manuscript](https://www.turkbitig.com/irkbitig/metin.html). The [Unicode chart](https://www.unicode.org/charts/PDF/U10C00.pdf) gives names and code points. See also the [comparison table](https://www.unicode.org/L2/L2007/07325-n3357.pdf#page=5) for different transliteration conventions.

## Image alignment and practice

The reader frames 44 stone and 32 manuscript positions. The original four *täŋri* frames are retained. The other 28 manuscript intervals are percentages from the left edge of the word box, listed in right-to-left reading order. The red separator inside *tänsi* falls between hit areas. Frames are approximate. Use the source link to inspect the original, especially with the public 260 × 198 preview.

Matching compares encoded characters and prefers the other source. Any occurrence of the selected character in the target group is valid. Of 76 positions representing 27 distinct signs, 68 have an example elsewhere and 62 have one in the other source. The two selections share 16 distinct signs. The exercise leaves notebook scores unchanged.

[Alignment tests](../tests/focus.test.mjs) check all 76 links, word reconstruction, boundaries, the separator and repeated signs. [Browser checks](../tests/reader_browser.py) exercise image taps, retry, resume, invalid links and missing fonts. A human review of the frames and physical Android testing remain open.
