# Kül Tigin D3 / E3 · two parallel clauses

Guided, ungraded excerpt from the middle of the third line on the east face. Word numbers below are local to this excerpt. D1 remains the first guided reading. No independent reading answers or unlock rules change.

## Witnesses and editorial choices

- [Radloff, 1892, Penn Libraries](https://digitalcollections.library.upenn.edu/items/8052f996-9a4a-43e2-8c23-129e05ba43bb), plate XVIII, printed row 38. [The atlas commentary](https://dsr.nii.ac.jp/toyobunko/Lc-22/V-1/page/0179.html.en) describes retouching. Only the existing enhanced view is used. No coordinates have been inferred for XVII.
- [Talat Tekin, Orhon Yazıtları, 1998, pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) supplies the g in the first adjective. The two adjectives describe earlier rulers. The Turkish and English glosses are study translations.
- [Türk Bitig, KT-D-3](https://www.turkbitig.com/kultigin.html) supplies a normalized sign comparison. It includes 𐰏 in the first word. Our four typeset positions omit that restoration. Latin ⟨g⟩ marks the insertion, parentheses mark unwritten vowels. Typeset signs are interpretations, especially the weak final vowel of the first word and the last verb under a horizontal line.
- The source crop and readings were cross-checked separately by a second AI reviewer before entry. Human epigraphic review remains open. The comparison supports study only.

| Position | Reading | Plate XVIII x, y, width, height in pixels | Available targets |
| --- | --- | --- | --- |
| 1 | bil⟨g⟩e | 1176, 600, 229, 98 | Word only. Accept bile as a reading without the insertion |
| 2 | kağan | 958, 605, 176, 98 | Three approximate sign positions |
| 3 | ermiş | 750, 622, 192, 101 | Three approximate sign positions. U+10C3E reads ş here |
| 4 | alp | 634, 634, 85, 93 | Two approximate sign positions |
| 5 | kağan | 469, 631, 160, 92 | Three approximate sign positions |
| 6 | ermiş | 296, 623, 173, 103 | Estimated whole word. Compare with the edition without automatic retry |

Coordinate origin is the upper left of the 3110 × 1680 image. Percent boundaries are measured from the left of a region. Sign indexes follow logical reading order from the right. All 18 typeset positions are selectable. Only 11 positions have individual image targets. The repeated words have separate IDs and comparison links.

## Data-only build comparison

The original reader assumed one passage per object. This change first generalized passage loading and navigation. With that shared reader held fixed, the trial changed only `content/excerpts.json` from an empty array to the E3 record. No passage-specific route, component, crop function or application dependency was added.

| Public production build | Empty extension | With E3 |
| --- | ---: | ---: |
| Runtime files | 81 | 81 |
| Runtime bytes | 14,275,629 | 14,281,129 |
| Main JavaScript bytes | 465,803 | 471,303 |
| All JavaScript bytes, gzip level 9 per file | 202,474 | 204,372 |

77 files are byte-identical. The entry HTML and the Atlas and Words imports follow the new main chunk filename. Only the main JavaScript grows. Both builds use the same notebook registry, fonts, images and CSS. Sizes exclude the generated release manifest.

Reproduce in two clean working copies with the same toolchain. Set the excerpt file in the first copy to `[]` followed by a newline and leave the second unchanged. Run `npm run build` in each and compare the output hashes in `dist/release.json`. The full test suite requires E3.

- Empty-extension manifest SHA-256 `11438108158e01c4dad4e6a4a1ad6d3c6fee1328c9763972c468a66b7a589f29`
- E3 manifest SHA-256 `5acf7d60d356497168f3e0dd8a743f19b80d855bd697976454d4b48d881b67c8`
