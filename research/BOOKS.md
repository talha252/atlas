# Books and tablets · 17 December 2026

## Book records and downloadable editions

The [offline catalogues](https://www.gutenberg.org/ebooks/offline_catalogs) provide public metadata. The CSV snapshot contains 78,518 distinct Text records with a title. A join to the RDF snapshot found 557 of those records with at least one PDF file and the US public-domain label. Some listings have supplements or part files. The “early works to 1800” filter selects 991 records by the corresponding catalogue subject phrase. It includes recent editions of older works. Gutenberg release dates never stand in for publication dates.

The compact reader carries 46 metadata records and links to canonical landing pages. The larger installation includes the compressed catalogue and 11 complete unmodified PDFs with their embedded notices. PDF files and full-text indexes stay outside Git. The [linking policy](https://www.gutenberg.org/policy/linking.html), [access instructions](https://www.gutenberg.org/policy/robot_access.html) and [terms](https://www.gutenberg.org/policy/license.html) apply independently from the other archives. The US label alone does not determine reuse in other countries.

The reading shelf uses the dates on source title or copyright pages. The PDFs re-typeset these editions. For instance, Newton's title page has 1687 and Descartes' Paris edition has 1886. Some PDFs reproduce hand copies of ancient signs. Their editorial readings and introductory essays can be outdated. Check language and edition before quoting.

- [Langdon, 1919](https://www.gutenberg.org/ebooks/31935), PDF page 193, begins the hand copies. [Stearns, 1914](https://www.gutenberg.org/ebooks/39292), page 7, compares Greek letterforms.
- [Amarna](https://www.gutenberg.org/ebooks/26145), [Egyptian Literature](https://www.gutenberg.org/ebooks/28282), [Hebrew Literature](https://www.gutenberg.org/ebooks/28369), [Sayce](https://www.gutenberg.org/ebooks/32883) and [Müller](https://www.gutenberg.org/ebooks/32856) are historical scholarship and translations.
- [Newton](https://www.gutenberg.org/ebooks/28233), [Descartes](https://www.gutenberg.org/ebooks/26400), [Euclid with Casey](https://www.gutenberg.org/ebooks/21076) and [Archimedes](https://www.gutenberg.org/ebooks/7825) cover Latin, French and English print. English translations of Greek authors are labelled by their edition.
- [A Treatyse of Fysshynge wyth an Angle](https://www.gutenberg.org/ebooks/57943) has a separate facsimile exercise. The heading and adjacent woodcut on page 1 of the 1880 Elliot Stock reproduction preserve a line printed by Wynkyn de Worde in 1496. Its HTML transcription supplies the word division. The opening pilcrow is grouped with Here. The exercise reads nine words and ignores punctuation. The electronic record has no PDF flag in this snapshot.

## Reproduction and controls

Keep inputs outside the repository. SHA-256 digests for the two feeds and eleven PDFs are pinned in `content/books.json`. Run `python tools/gutenberg.py pg.csv.gz rdf.tar.bz2 out` on copies of pg_catalog.csv.gz and rdf-files.tar.bz2 from the official feeds. The importer streams member text without extracting archive paths. Compare counts and hashes before upgrading a feed. The script does not download books.

Acquire any permitted local editions separately through a [mirror](https://www.gutenberg.org/dirs/MIRRORS.ALL). Use `python tools/page_index.py input out` with PyMuPDF 1.26.6 for the page indexes. The input naming convention is NUMBER-pdf.pdf. Each gzip file holds a JSON array in physical PDF order, including end matter. Whitespace and Unicode compatibility forms are normalized for search. A blank text layer still counts as a page. Handwriting, formulas and typography need visual checks against the PDF. Page fragments depend on the device's PDF viewer.

Full builds use public/press for reviewed assets, with each exact digest included in content/public-files.json. The default build uses source links and never fetches a third-party scan automatically. The 2,597 pages and the book catalogue are separate from the 224,366 archive entries. The page bookmark and last location are browser preferences. No journal events are generated.

## Drehem accounts

The [Met Open Access collection](https://www.metmuseum.org/hubs/open-access) supplies the five CC0 images. The source catalogue links, file URLs, CDLI references, and links to Sigrist’s CTMMA I are in [drehem.json](../content/drehem.json).

| Record | Museum | Edition | Reading aid |
| --- | --- | --- | --- |
| [P108698](https://cdli.earth/artifacts/108698) | [11.217.12](https://www.metmuseum.org/art/collection/search/322456) | no. 14, PDF 74 | 4 regions on clay and drawing |
| [P108702](https://cdli.earth/artifacts/108702) | [11.217.19](https://www.metmuseum.org/art/collection/search/322463) | no. 18, PDF 81 | 3 regions on clay and drawing |
| [P108704](https://cdli.earth/artifacts/108704) | [11.217.18](https://www.metmuseum.org/art/collection/search/322462) | no. 20, PDF 82 | 4 regions on the line drawing |

Regions are approximate. The last object uses the clearer drawing. Search links use source spellings such as gu4. The search returns spelling matches, which may include different contexts and meanings.

## Comparing signs

The Kül Tigin exercise currently compares occurrences on one reproduction of a single monument. The 85 framed signs correspond to 23 word positions with usable detail. The word mode hides the sign outline while the learner types. The five Turkish comparisons link to dictionary entries and show contextual glosses separately. The new readings have had technical checks and source comparisons. Human editorial and physical Android review remain open.
