# Yazı Atlası

A Turkish-first atlas of historical writing. Switch to English with **EN**. The home screen at `#/start` rotates the featured object on each visit. **Devam et / Continue** returns to the last object or exercise on this device. Old links to the detailed viewer at `#/home` still work.

**v0.4.0-rc.1** is the current candidate. Open **Defter → Cihaz kontrolü / Notebook → Device check** at `#/check` to compare a pasted sign and a vocalized Arabic word. Each title opens the full viewer in a new tab. The check compares exact text locally and discards it. Results disappear on reload. See the [two checks required for acceptance](STATUS.md).

## Follow the inscription

Choose **Alıştırma → Yazıtı oku / Practice → Read the inscription**. The full transcription and translation appear with the plate. Tap a word in either place to bring it into view. Scroll the image horizontally to inspect its neighbours. In a selected word, tap a framed sign or the corresponding character below for its reading, value and Unicode name. The frame control hides the guides.

The first link in Practice shows a crop of the last selected word. It reopens the same plate and sign. Use the magnifier for a closer view. If you pan past the selection, tap the word that appears at the edge to return. The left chevron advances in reading order. The right chevron goes back. With a sign key focused, Left and Right move between signs. Where only the word is mapped, magnification stays on the group.

- `#/line/orkhon/above` opens the twelve-word sentence on D1. Switch between XVIII and XVII while keeping the selected sign.
- `#/line/orkhon-e3/wise` opens D3. The two occurrences of *kağan* have separate frames. **Aynı sözcük / Same word** also links to D5. The supplied *g* in *bil⟨g⟩e* has no sign position.
- `#/line/orkhon-e4/kergek` opens D4. Its final ellipsis marks where the excerpt ends. Compare *bolmış* with the occurrence on D5.
- `#/line/orkhon-e5/sons` opens D5. Use the reading note to compare *oğlıtı* with *oğlı* on D1.

The four passages use the existing [plate alignments](research/CORPUS.md). D1 on XVII has individual targets only for *teŋri*. Whole-word frames on XVIII stay at word level where the edition lacks sign coordinates. The home screen resumes the plate, word and sign. Practice attempts stay separate.

## Reading with images

Choose a period on the home screen or open **Koleksiyon / Collection** for all 32 readings, earliest first. The timeline combines 20 illustrated entries, a blackletter heading and 11 featured editions. Dates follow each object's label or source edition. The two Birmingham entries carry the date range of the parchment. The 1496 heading is shown through an 1880 facsimile.

Use the medium filter and search together. For example, open `#/collection/all/ancient` for early clay and stone, `#/collection/ms/first` for manuscripts from the first millennium CE, or `#/collection/book/early/Newton` for the 1687 edition of the Principia. Back returns to the selected period and query.

**Kitaplar / Books** and **Metin arşivi / Text archive** are accessible from both home and collection. Their counts represent catalogue titles and individual source records available in each build. Dates in these datasets vary in scope and completeness, so they remain separately searchable. Both links carry an active query from the collection or global search. Selecting a text collection loads its first page and offers more records where available.

The map, word network and text studies remain accessible from the collection. **Alıştırma / Practice** groups the Old Turkic course, independent reading, sign exercises and four passages. **Defter / Notebook** keeps its original 68 selections and backup format.

Tap the image or a text button in **İncele / Study**. **Bul / Find** tests recognition without recording a grade. The five new readings add 22 targets. See [the reading records](content/leaves.json) for the photographs, reference editions, source notes and coordinates. The public build includes the text and asks before loading images from Wikimedia. It makes no image request to Wikimedia on startup.

| Link | Scope |
| --- | --- |
| `#/leaf/tugra/1` | Four parts of Süleyman’s tughra. Use the full viewer for notes. |
| `#/leaf/rosetta/1` | Three words in the first Greek line of the Rosetta Stone decree. |
| `#/leaf/greek/5` and `#/leaf/latin/4` | John 1:1 in Cod. Sang. 48 and the St Cuthbert Gospel. Compare *logos* and *verbum*. The Greek article has no separate Latin token. |
| `#/leaf/dinar/1` | Three lines on the obverse of ANS 1971.49.292. The Oxford record documents another coin of the same year. |
| `#/leaf/ottoman/1` | Seven words of the opening line printed in Cerîde-i Resmiye on 21 March 1921. |

## More readings

Open **Koleksiyon / Collection** and select the Gudea cone, or visit `#/discover` to study six regions on the Gudea cone. Select a sign in the museum photograph or choose **Görselde bul / Find on the cone**. The public build requests the museum image only after you choose to load it. The text remains readable offline.

**İşareti tanı / Recognize signs** at `#/discover/signs` uses 85 approximate image positions from Kül Tigin D1, D3, D4 and D5. Identify a sign, inspect its Unicode name, then follow it into the full inscription. The reading room also includes two short passages on mourning and succession.

**Kitaplar / Books** at `#/discover/books` adds a 1496 heading and a catalogue with eleven featured PDF editions. See [Books and tablets](research/BOOKS.md) for sources, access and page indexing. The clay reader now covers three Drehem accounts alongside the cone. Whole-word practice and the sign comparison strip are also ungraded.

**Metin arşivi / Text archive** at `#/discover/archive` searches 101 source samples in the compact build. See [the corpus guide](research/CORPUS.md) for the six pinned inputs, how to build the 224,366-record collection and how to interpret the evidence.

## Read a single sign

Start at `#/focus/orkhon/sky/1`. Select a mark on the image or a button below it. The first sign in *teŋri* reads **t(e)** here. Its sign value **t²**, code **U+10C45** and Unicode name appear below. Choose **Aynısını bul / Find a match** and look for the same sign in *Irk Bitig*. There it reads **t(ä)**. Parentheses mark a supplied vowel.

Try `#/focus/irk/evening/2` for the second sign of *kečä*. **Tam görünüm / Full viewer** opens the same sign on the page. **Devam et / Continue** on the home screen resumes the last view in this browser. Matching is ungraded. See [sources, conventions and image limits](research/FOCUS.md).

## From stone to paper

Open **Alıştırma / Practice** and choose **Taştan kâğıda / From stone to paper** at `#/course`. Nine ungraded exercises connect Kül Tigin D1 to *Irk Bitig* 02. Select a sign on a plate or use the typeset buttons, try a Latin reading, compare two forms of *r* and assemble a verb. Finally, compare two spellings and decide what the word means in each passage.

After each attempt, select the Latin reading below the image to inspect the original in context. Return to the lesson to resume. The summary keeps first-round results by skill. Review repeats only missed or assisted questions. Switch between first and latest answers in the summary to compare your spelling with the reading. Starting a new round clears these results. Progress lives in the current browser, separately from the notebook and the twelve-word exercise.

## Rulers and people

Open **Kağanlar ve halk / Rulers and people** at `#/course/continuation`. Seven exercises use the photographed E3–E5 excerpts, a comparison to E1 and one typeset E14 pair. The two lessons keep separate positions and reviews under `ya.course.stone-paper.v1` and `ya.course.continuation.v1`. Check **Practice** for the current step in each.

- For the two spellings of *bodun*, compare [Türk Bitig, KT-D-14](https://www.turkbitig.com/kultigin.html) after *Tabgaç* and *Tokuz Oğuz* with [Tekin 2003, §§294–295](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20T%C3%BCrkcesi%20Grameri%202003.pdf#page=136). Both readings give the same word. E14 has no image alignment in this lesson.
- For the E3 adjective, compare [Tekin 2003, §373](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20T%C3%BCrkcesi%20Grameri%202003.pdf#page=158) with [Wilkens 2021, p. 170, ¹bilgä](https://univerlag.uni-goettingen.de/bitstream/handle/3/isbn-978-3-86395-481-9/Wilkens_handwoerterbuch.pdf?sequence=4#page=189). The Old Uyghur parallel concerns meaning. The supplied *g* in *bil⟨g⟩e* remains an editorial decision in the [E3 reading](research/KT-E3.md).

## Read independently

Choose **Bağımsız okuma** or **Independent reading** on the course page, or open `#/independent`. Find the first word of a fresh passage on the plate, enter a reading for each group, choose the meaning of the clause and explain a supplied vowel. Select a frame to magnify a word. The typeset hint records help. Blank fields count as skipped. After submission, expand a word to compare your input, transcription, gloss and Unicode sign names.

The first attempt stays available alongside the latest retry. A second passage unlocks 168 hours after the first submission, using the device clock. The same browser remembers both passages, hints and local dates under `ya.independent.v1`. Clearing browser storage removes this history. It is separate from notebook exports and the image recognition schedule. Both readings remain ungraded. This is a local study exercise and its sources are visible in the code.

Each skill that needs work opens a short practice question in place. Closing it returns to the same result without changing either lesson or the independent record. Practice resumes unfinished readings before opening a newly available second passage.

The results page can download a local JSON record of submitted responses. It includes typed answers, skill comparisons, passage and revision IDs, help flags, retries and device timestamps in milliseconds. The extra meaning question has its own revision. Older answers show “Not asked” and keep the original retest date. Drafts and unattempted passages stay out of the export. This record is for review only. A clean first attempt means the learner reported no prior exposure and did not use the typeset hint. It cannot certify prior knowledge or elapsed time.

## Compare two descriptions of earlier rulers

Open **Alıştırma / Practice** and choose **Kül Tigin · İki niteleme / Two descriptions**, or go to `#/practice/orkhon-e3`. The comparison accepts both *bil⟨g⟩e* and *bilge*. Entering *bile* or *BILE* identifies just the visible traces. Read six words on plate XVIII, then compare the two occurrences of *kağan* and *ermiş*. Select a sign in the first *kağan* and follow **Aynı işaret / Same sign** to its counterpart.

The brackets in *bil⟨g⟩e* mark a restored letter. Enter either *bile* or *bilge* to see the distinction. No sign frame is assigned to the supplied g. The last verb is uncertain on the plate and excluded from automatic retries. See [the alignment and source notes](research/KT-E3.md).

Use the east-face line selector in the reader or practice to switch between D1 and D3. Each remembers its own position in the current browser. The additional excerpt leaves the original 68 notebook selections unchanged.

## Read the opening sentence

Choose **Cümleyi oku** or **Read the line** for the twelve words of Kül Tigin D1. You can also reach the exercise from **Alıştırma / Practice**, or visit `#/practice/orkhon`.

1. Read the framed word from right to left. Use the zoom control to see its surroundings. Compare the enhanced reproduction on XVIII with the impression on XVII. A dashed frame warns of a worn area.
2. Type a reading in Latin letters. The first hint shows the normalized signs. The second adds the meaning. Choose **Yanıtı göster** or **Reveal** to study a word before retrying it.
3. Compare the answer with Tekin’s reading. Common keyboard substitutions, including *tengri* for *teŋri*, are displayed alongside it. An alternative from another edition is labeled separately. A vowel in parentheses has no separate sign. Select a sign to locate it, then open the reader to inspect its Unicode name.
4. At the end, hide the reading and reread the whole sentence. The review round repeats words with hints, revealed answers, unmatched readings and attempts on heavily worn areas. The first round stays available until a new full reading begins.

This is ungraded practice. The current word, draft, hints, plate, selected sign and attempts are stored locally in this browser. They are separate from the notebook backup and image recognition schedule. A browser that blocks local storage will show a warning. See [the reading notes](research/FACSIMILES.md) for editorial choices.

## Try one sign

The *Irk Bitig* viewer uses a low-resolution preview. Open the full manuscript from the link under the image to inspect the ink.

Open `#/item/orkhon/sky/p2/s4` in the running app. The final sign of *teŋri* is 𐰃 (U+10C03), at the left of the word. Copy the sign, switch between plates XVII and XVIII, then reload. Follow **Aynı işaret** or **Same sign** to see its counterpart on paper in *Irk Bitig*. The back button returns to the selected plate.

**Resume a document.** Select the button next to the title in the detailed viewer. The **Devam et** or **Resume** label shows the last region and selected sign for each document. Returning from image practice restores the reading view. The collection filter, plate, manual pan and zoom, and hidden readings stay in this browser. They are separate from notebook backups. Opening another bookmark takes you to the requested word.

**Read a column.** Open *teŋri* and choose **Dikey** or **Column**. The four rows follow reading order. The first row reads *t(e)*, where the parentheses mark a supplied vowel. Tap row four to inspect U+10C03, copy just that sign or compare it with the manuscript. Switching layouts leaves the plate and selection intact. The column is a study aid. Consult the image for the original arrangement. In *Irk Bitig* the rows give sign values from the catalogue.

**Hide the reading.** Check yourself before revealing the Latin text. If the Old Turkic font fails to load, Unicode codes keep the positions selectable in the reader. Copying still uses the original character.

All 22 Old Turkic selections support character inspection. Positions count written signs from the right. Plate XVIII has approximate frames for all 44 sign occurrences in the opening sentence. The *Irk Bitig* close-ups have approximate frames for all 32 positions. On plate XVII only *teŋri* has individual frames. The other frames on that plate mark whole words.

**Source edition.** Nine records include local images. The two Birmingham records use edited Arabic text with links to the originals. All 68 selections keep their original IDs, including 17 text-only selections. See [image sources](research/FACSIMILES.md) and [the public media register](research/MEDIA.md). Never commit private-study originals, personal journals or an old release archive.

## Development cycle

One developer selects the smallest ready task, runs the focused test immediately and uses `npm run check` at each checkpoint after installing the dependencies below. This checks the data, media inventory, tests and production build. Stop on failure. Keep independent review for assessed historical readings, permissions, migrations and release decisions.

See the [release targets](ROADMAP.md). Validation runs on pull requests and pushes to main when GitHub Actions is enabled. A new push on the same branch cancels its superseded run. No workflow publishes the app.

## Reading images in v0.3

1. Open **Koleksiyon** and choose Kül Tigin, or go to `#/item/orkhon/sky`. Zoom in on *teŋri*. Read the four signs from the right and compare the two plates. Use **Karşılaştır** to find the same signs in *Irk Bitig*.
2. Select **Kaynaklar** for the image credit, edition and limits of the reading. The boxes are hand-placed guides. Typeset signs and vowel marks reflect editorial choices.
3. Choose **Bul** or open `#/test/orkhon/sky`. Select a frame or its number. An unassisted correct answer schedules review in 1, 7, then 30 days. Early practice does not advance the schedule. A miss or hint makes the region due immediately.
4. Bookmark a region or add a note. Reopen the image from **Defter**, export Markdown for reading or save a JSON backup for transfer.

## Word network

Open **Kökler** or the route `#/words/mektep`. Select **Ek getir** to compare mektep → mektebi, kitap → kitabı, kâtip → kâtibi and mektup → mektubu. Select a word to see its immediate neighbours, or an arrow to inspect the claim and its citations. The list button presents the same 15 relationships as rows.

1. Follow mektep → maktab → K–T–B → kitāb. The diagram distinguishes Arabic word formation from borrowing into Turkish.
2. Select **Sami dilleri** to compare kitāb with Hebrew kəṯāḇ and Aramaic kəṯāḇā. Dotted lines indicate shared root consonants. A comparison alone leaves the direction of transmission open. Expand **Harfler ve Unicode** to inspect consonants and vowel marks.
3. Select **Belgeler** to open the word in Al-Kahf 18:27 or inspect the Redhouse entry. The graph, reading and map share the publication filter. The İstanbul pin locates the lexicon’s publication.
4. Search for مكتب to see Arabic and Ottoman entries side by side. Save an explanation to the notebook and use **Ağda aç** to reopen its evidence. **Kendini dene** offers four questions with source feedback. Its score lasts for one round.

## Guided readings

Choose **Gılgamış ve Aga**, select the Uruk phrase and look for the raised ᵏⁱ. Visit the map, then return to the same selection. Search for **U+10C03** to find the Orkhon reading. In **Mektebin izinde**, change the cutoff from 1800 to 1890 and then exclude Redhouse. Save either result to a note and export a JSON backup from **Defter**. Switch to English with **EN**.

| Reading | What is being compared | Evidence boundary |
| --- | --- | --- |
| Gilgamesh and Aga | Two Sumerian phrases from line 2 and a comparison with line 8 | ETCSL composite text in transliteration. KI is a typeset sign. The map traces a story. |
| Al-Kahf 18:27 | The vocalized form kitābi and the K–T–B root | The catalogue identifies the Birmingham witness. The radiocarbon interval dates the parchment. The reading comes from a separate corpus. |
| Kül Tigin, east face, line 1 | Four right-to-left Old Turkic characters and the omitted vowel | The guided lesson is ungraded. Compare Tekin’s 1998 reading with two Radloff plates of the same line in **Koleksiyon**. |
| Maktab, mekteb, mektep | Arabic derivation, borrowing and the 1890 Ottoman dictionary | İstanbul locates a publication. The source set cannot reconstruct a travel route or date the borrowing. |

## Development

Use Node.js 24, npm, and Python 3.12. No application API key, database or paid service is needed. Run each command from the project root.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the exact dependencies in the lockfile. |
| `npm run dev -- --host 127.0.0.1` | Run the Vite development server on the local machine. |
| `npm test` | Test Unicode, search, provenance filtering and backup recovery. |
| `python -m pip install -r tools/requirements.txt` | Install the schema validator in your Python environment. |
| `python -B tools/verify.py` | Validate the collection, Unicode names and publication fixtures. |
| `npm run check` | Run the data checks, tests, media verification and production build together. |
| `npm run build` | Type-check the app and produce the static site in `dist/`. |
| `npm run preview` | Serve the production build for a local check. |
| `npm run portable` | Create a self-contained HTML copy under `.artifacts/` with embedded fonts, images, map, and notices. |
| `python -m pip install -r tools/browser-requirements.txt` | Install the optional Playwright driver for the browser check. |
| `python -m playwright install chromium` | Install the test browser, or set `CHROME_BIN` to a local Chrome or Chromium executable. |
| `python tests/reader_browser.py` | Test the built app on a temporary loopback server with fresh profiles at 360 and 1366 pixels. |

The HTML file can be opened in a browser with JavaScript enabled. If a mobile file viewer disables scripts or storage, use the hosted version. Source links need a connection.

## Content and privacy

- `content/collection.json` holds the bilingual text, prompts, source IDs, source families and links. Its version stays at 0.1.0 for notebook compatibility. Lesson IDs and graded question indices are unchanged. For new tokens, update `content/characters.json` with the official Unicode names.
- `content/facsimiles.json` links each image to its sources, readings and normalized region boxes. Notebook entries use stable IDs such as `ms/orkhon/sky`. Existing lesson backups remain compatible. See [the alignment record](research/KT-E1-alignment.json) for the full-plate coordinates.
- `content/roots.json` is versioned separately. It contains 19 display nodes, including repeated forms for the three views, 15 claims and 11 additional sources. A claim ID in a note such as `[#/words/C-031]` resolves inside the app. Only known IDs become links.
- `research/atlas.ipynb` checks the lesson collection and word network. The release script tests structural invariants. Independent editorial review is still needed for historical interpretation.
- `src/Geo.tsx` contains simplified modern geography from Natural Earth 1:50m, with representative coordinates. The site loads no external map tiles. AI-generated lesson illustrations are teaching artwork. The image reader uses documented scans and photographs. Runtime license notices are in `public/licenses/`.
- Notes, bookmarks and answer history use IndexedDB. The last reading and language use local storage. The current selection and filters use session storage. The JSON backup includes notes, bookmarks and recorded attempts for this collection version. Save comparison settings to a note before moving devices. Markdown is for reading. Re-importing the same backup does not duplicate attempts.
- The source edition has no authentication. Use appropriate host access controls for private installations. Keep personal notebook backups outside this repository.
- Remaining pilot checks include physical Android copy and paste, text zoom, screen reader testing, interrupted writes, source review and fresh transfer questions. The checks run locally and support continuous integration. Deployment is separate.
