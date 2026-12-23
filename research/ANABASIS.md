# Anabasis I: parallel text and map

The reader provides all 205 sections of Book I, in 10 chapters. Only sections 1.2.5–6 currently have linked place and evidence annotations. No complete route has been inferred for the other passages. The Turkish interface provides Turkish editorial explanations of the mapped passage, not a full Turkish translation.

## Text credits and license

Xenophon, *Xenophontis Opera Omnia*, vol. 3, ed. Edgar Cardew Marchant (Oxford: Clarendon Press, 1904; reprint 1961); Xenophon, *Xenophon in Seven Volumes*, trans. Carleton L. Brownson (Cambridge, MA: Harvard University Press; London: William Heinemann, 1921–22). Digital source: [Perseus Digital Library](https://www.perseus.tufts.edu/), Trustees of Tufts University.

The extracted text in `content/anabasis-book1.json` remains under the source's Creative Commons Attribution-ShareAlike license (CC BY-SA). Both source XML files identify this license in their publication statements. Source revision 7d430e754771db61a4ae6dc3e79965bf937623e9:

- [Greek TEI](https://github.com/PerseusDL/canonical-greekLit/blob/7d430e754771db61a4ae6dc3e79965bf937623e9/data/tlg0032/tlg006/tlg0032.tlg006.perseus-grc2.xml)
- [English TEI](https://github.com/PerseusDL/canonical-greekLit/blob/7d430e754771db61a4ae6dc3e79965bf937623e9/data/tlg0032/tlg006/tlg0032.tlg006.perseus-eng2.xml)

Run `python tools/import_anabasis.py greek.xml english.xml` from the repository root to reproduce the section-aligned text. Whitespace is normalized, footnotes omitted (see the linked edition), the TEI corrected reading is displayed where supplied, additions use angle brackets and deletions square brackets. This is an edition, not a transcription from a new manuscript. No corrections to Perseus were made.

## Map and interpretation

The *Tracking the Ten Thousand* project by Cian Colgan and Chiara Palladino inspired this reader: [original reading and commentary](https://ciancolgan.com/ten/thousand.html). The application links to it rather than copying its map or commentary. The short source/interpretation notes are original summaries.

Representative city coordinates from Pleiades and associated public gazetteers, CC BY 3.0:
- [Sardis](https://pleiades.stoa.org/places/550867), [SILVER](https://silver.kbr.be/Sardis).
- [Colossae](https://pleiades.stoa.org/places/638811), [ISAW Pliny database](https://isaw.nyu.edu/research/pliny-the-elder/pliny_database_ver_2).

The Maeander crossing has no point geometry. The basemap retains the existing Natural Earth attribution. Modern borders and representative city coordinates are not ancient territorial boundaries; no road or exact river crossing is drawn.
