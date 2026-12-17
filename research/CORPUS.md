# Reading corpus · 17 December 2026

A record is one source unit. A CDLI text block, a verse, an inscription file and a papyrus file count separately. Source identifiers may repeat between editions. No record count measures unique objects, translations or completed lessons.

| Source | Imported units | Details |
| --- | ---: | --- |
| [CDLI](https://cdli.earth) | 133,181 | 133,129 distinct references in the 2022 [bulk snapshot](https://github.com/cdli-gh/data). 5,432 records have tagged translation lines. 2,071 blocks without numbered lines and three malformed identifiers excluded. Text reuse follows [CDLI terms](https://cdli.earth/terms-of-use). No CDLI images. |
| [Open Scriptures Hebrew Bible](https://github.com/openscriptures/morphhb) | 23,213 | Verses with Hebrew or Aramaic morphology. WLC text public domain. OSHB annotations [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original work of the Open Scriptures Hebrew Bible available at https://github.com/openscriptures/morphhb. |
| [I.Sicily](https://github.com/ISicily/ISicily) | 4,359 | Jonathan Prag and collaborators, University of Oxford and Crossreads. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 774 without a usable primary reading and three conflicting internal filename identifiers excluded. |
| [DDbDP](https://papyri.info/docs/ddbdp) | 61,331 | Duke Databank of Documentary Papyri via [Papyri.info](https://github.com/papyri/idp.data), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). 6,651 without readable edition bodies excluded. |
| [DCLP](https://papyri.info/dclp) | 2,282 | Digital Corpus of Literary Papyri and LDAB (Trismegistos) via Papyri.info, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). 2,276 distinct references. 12,567 without usable readings excluded. |

The three databases contain 224,366 records. Numeric accession comparisons with [The Met’s CC0 catalogue](https://www.metmuseum.org/hubs/open-access) yield 115 candidates. Inspect each object and edition before placing a sign frame. The broader dataset does not carry the rights of any one source.

## Reproduce

Use Python 3.11 or later with SQLite FTS5. From a clean checkout use a separate cache and an empty database directory outside the repository. Allow several GB for the source snapshots, indexes and temporary files. The first three commands download missing inputs, verify hashes or Git revisions and build the three databases. The last creates a searchable web selection with compressed blocks.

```text
python3 tools/corpus.py Clay ../atlas-inputs ../atlas-db --fetch
python3 tools/corpus.py Manuscripts ../atlas-inputs ../atlas-db --fetch
python3 tools/corpus.py Papyri ../atlas-inputs ../atlas-db --fetch
python3 tools/reading_shelf.py ../atlas-db ../atlas-output --full
```

Omit the last flag to generate the compact catalogue with 101 samples. The repository ships this selection. To enable all texts in a separate build, use the full catalogue as `content/shelf.json`, copy its sibling shelf directory to `public/shelf` and add the SHA-256 of each reviewed block under its path relative to public in `content/public-files.json`. The build validates that inventory. The discovery test unpacks each installed block and checks its count, filename, links and unique row keys. Keep full datasets outside public Git history.

## Interpreting readings

Source XML edition fragments and ATF remain in the offline source_text column. XML is reserialized. Display text is simplified for search. Square brackets indicate supplies or gaps, parentheses expansions, ⸢ ⸣ uncertainty, ⟦ ⟧ deletion and ⟨ ⟩ addition. Alternatives prefer original forms. Punctuation outside word elements and word segmentation slashes are omitted in the OSHB preview. Check the linked edition for exact wording, damaged signs, variants and scholarly claims. Translations are optional and can be incomplete. The search folds case and diacritics for retrieval. It leaves displayed text unchanged.

## Image readings

- [Gudea cone, The Met 45.90](https://www.metmuseum.org/art/collection/search/324015), Gift of Mrs. E. Parmalee Prentice, 1945, public-domain photograph DP-32865-001. The six boxes in the first two lines use original pixels (4000 × 2912). [CDLI P233915](https://cdli.earth/artifacts/233915) has kal-ga where the study view follows [Sigrist, CTMMA I, text 104](https://cdn.sanity.io/files/cctd4ker/production/e8dd1c5c2856349be1ff7231b455a37c9202f55d.pdf#page=207) with kalag-ga. The CDLI image note and current museum angle differ. The findspot is uncertain. The public reader loads the image on request. A locally inventoried copy takes priority.
- [Kül Tigin D4 and D5](https://www.turkbitig.com/kultigin.html), groups 1–4 and 3–6, use printed rows 37 and 36 of Radloff XVIII respectively. Consult [Tekin 1998 pp. 38–39](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=21) and [pp. 40–41](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20Yazitlari%201998.pdf#page=22). D4 ends mid-clause. Its last word has no individual frames because ç is indistinct. The two additions supply 30 approximate positions.
- 85 framed positions covering 29 distinct signs are available for matching on the existing plate. Repeated signs count as separate opportunities. The other positions stay in the guided reader. The practice is ungraded. AI-assisted text and image checks have not been reviewed by a human specialist.
