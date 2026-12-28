# Yazı Atlası

Read a historical text alongside its source image. Select a word to locate it on the page, inspect the written signs, compare readings and follow related forms. Turkish opens by default. **EN** switches the interface to English.

[Developer guide](docs/development.md) · [Handover](docs/handover.md) · [Android launcher](android/README.md) · [Roadmap](ROADMAP.md) · [Türkçe okuma rehberi](docs/okuma.md) · [English reader guide](docs/reading.md)

> **Build 29 · Public source edition.** Includes Kül Tigin D1–D8, the dictionary, suffix studies, Rosetta Stone research views and a compact sample catalogue. The hosted study edition stays private. Access control belongs to the host.

## Four small apps

Each app does one thing and has its own page, name and icon. One main action is always in view, and everything else is one tap deeper. All four share the same bottom tabs, settings (language, light or dark, text size) and transitions, and open without a connection after the first visit. On a deployed site, open one on a phone and add it to the home screen.

| App | Address | What it does |
| --- | --- | --- |
| Yazı Oku | [`/oku/`](http://127.0.0.1:5173/oku/) | Read Kül Tigin D1–D8 from a list of parts. Tap a word for its meaning, its grammar and the other places it occurs, and save it for later. |
| Yazı Öğren | [`/ogren/`](http://127.0.0.1:5173/ogren/) | A path of 30 lessons, four words each. Three kinds of question, and a review of the words you missed. |
| Yazı Müzesi | [`/muze/`](http://127.0.0.1:5173/muze/) | Six objects and their stories in time order. Look closer to explore the marked details of each one. |
| Yazı Çevir | [`/cevir/`](http://127.0.0.1:5173/cevir/) | Turn a photo of a printed Ottoman page into Latin letters, line by line, with uncertain words marked. Correct a line by tapping it. |

`src/apps/shared.tsx` holds what they have in common: saved state, screens and transitions, settings, word details and the stone image. `public/sw.js` serves the copy each app keeps for offline use. Texts, readings and images come from the same `content/` and `public/` files as the full atlas, so a corrected reading reaches all of them. An app adds one `.tsx` and one `.css` file in `src/apps/`, a page folder and a manifest in `public/apps/`. The museum texts are in `content/gallery.json`. `npm run portable -- oku.html oku` exports one app as a single file.

Yazı Çevir needs a Claude or Gemini API key, which the reader pastes into the app. The browser calls the model directly, so there is no server. The key and the pages stay in that browser: the key goes only to the chosen company, and a page image goes there when the reader taps **Bu sayfayı oku**. The prompt, the reply format and the model names are in `src/apps/ocr.ts`. Published as a Claude artifact, the same page asks Claude through the viewer's subscription instead, for testing without a key. Reading quality has not been measured yet, so check every page against its image.

## Read Anabasis

[Open the mapped passage](http://127.0.0.1:5173/#/anabasis/2/5) or [start Book I](http://127.0.0.1:5173/#/anabasis/1). All 205 sections are available in ancient Greek and English. The interactive map and evidence notes cover 1.2.5–6; the exact Maeander crossing is not plotted. [Source editions and map credits](research/ANABASIS.md).

## Learn the controls

Home opens straight to your text. The [four-step tour](http://127.0.0.1:5173/#/tutorial) starts only when you ask for it. Try a word on Kül Tigin, toggle reading aids, inspect a region of the Rosetta Stone and try a temporary bookmark. Skip at any point. Open **?** for [nine reading and study topics](http://127.0.0.1:5173/#/guide) and the replay control. Links from the guide open the real reader.

## Taking over the project

Use the [developer handover](docs/handover.md) to set up a fresh checkout and protect existing notebooks. Review [known issues](docs/quality.md), the [release register](STATUS.md) and the [five-step phone check](docs/owner.md) before sign-off.

**Maintenance checkpoint, 18 December 2026.** Build 29 remains the user-facing release. The hosting revision may advance when only the guides change. Build 30 is still planned. Keep the Build 29 recovery point available because Build 28 cannot load journals containing D8 events.

## Run the project

Use the locked npm dependencies with Node.js 24 and Python 3.12 to match CI. In an isolated Python environment, run these commands individually from the project root.

| Command | Result |
| --- | --- |
| `npm ci` | Install the JavaScript dependencies from the lockfile. |
| `python -m pip install -r tools/requirements.txt` | Install the pinned Python validator dependency. |
| `npm run dev -- --host 127.0.0.1` | Start the local server. The reader links in this repository use [the default address](http://127.0.0.1:5173/#/start). If Vite selects another port, use its printed address with the same path. |
| `npm run check` | Validate the data, run the tests, verify assets, type-check, build and verify the release manifest. |
| `npm run quality` | Include byte-for-byte handbook comparison with Pandoc 3.1.11.1 and print the three diagnostic probes. |
| `npm run review -- --strict` | Exit nonzero if any tracked search, exposure or spelling ambiguity remains. |
| `npm run preview -- --host 127.0.0.1` | Inspect the current production build on loopback. |

The app uses React, TypeScript and Vite. It needs no application API key or database server. Serve the complete `dist/` directory at the origin root. The [handbook](http://127.0.0.1:5173/docs/index.html) opens on the same server. Its links adapt to the deployed site.

GitHub Actions runs `npm run check` and a [Chrome regression suite](tests/reader_browser.py) on pushes to main and pull requests. The [developer guide](docs/development.md) covers local browser testing, `npm run portable` and the additional handbook check. The [Android project](android/README.md) uses an example HTTPS destination. Configure the launcher, route test and build script together before building for a real host.

## What this checkout includes

| Material | Public edition |
| --- | --- |
| Kül Tigin and Rosetta Stone | Local plate images, a Greek detail photograph and word frames. The colour photograph of the whole stone loads from Wikimedia only when selected. Consult the [source credits](research/FACSIMILES.md) for image transformations and uncertain readings. |
| Other manuscripts and objects | *Irk Bitig* uses a small preview and source link. The two Birmingham readings use edited text and catalogue links. Gudea and remote leaf photographs load only on request. See the [media register](research/MEDIA.md). |
| Books and archives | [46 book records](research/BOOKS.md) and [101 text samples](research/CORPUS.md). Keep full text databases, PDFs, page indexes and restricted scans outside Git. |
| Local data | The browser stores study data. Keep notebook exports, signing material, deployment settings and release artifacts outside this repository. |

## Architecture at a glance

The browser joins a stable passage and word ID to a plate region and a dictionary entry. For example, `orkhon-e2/quarters` selects D2 group 9, *buluŋdakı*. The plate coordinates and reading come from `content/east.json`. The grammatical analysis comes from `content/lexicon.json`. The [worked example](docs/development.md#trace-one-word) follows the complete path.

| Change | Start here |
| --- | --- |
| Route, home page or search | `src/main.tsx`, `src/ReadingRoom.tsx`, `src/LivePassage.tsx`, `src/library.ts` |
| Reader order or source alignment | `src/linePractice.ts`, `src/facsimiles.ts`, `src/inscription.ts` |
| Interactive suffixes and roles | `src/morphology.ts`, `src/SuffixStudy.tsx`, `tests/morphology.test.mjs` |
| Word analysis and links | `src/lexicon.ts`, `src/Dictionary.tsx`, `src/connections.ts`, `src/Connections.tsx` |
| Optional research view | `src/Research.tsx`, `src/researchData.ts`, `src/PlateViewer.tsx`, `src/plateGeometry.ts` |
| Rosetta excerpts and analytical notes | `src/leaves.ts`, `content/rosetta.json`, `content/technical-gloss.json` |
| Reading aids | `src/readingAids.ts`, `src/ReadingAids.tsx` |
| Practice and prior exposure | `src/courseSession.ts`, `src/independentSession.ts`, `src/firstReading.ts`, `src/exposure.ts` |
| Learning history and word review | `src/learningEvents.ts`, `src/useLearning.ts`, `src/learning.ts`, `src/Progress.tsx` |
| D6–D8 text and word analyses | `content/d6.json`, `content/d7.json`, `content/d8.json`, `content/lexicon.json`, `src/lexicon.ts` |
| Backup compatibility | `src/journal.ts`, `src/legacy.ts`, `content/legacy-v1.json` |

## Try Build 29

In [Practice](http://127.0.0.1:5173/#/read), open **Read the stone** and choose any of the eight lines of Kül Tigin. Tap a word in the excerpt to see how it is built, then open the same group in the reader. **Continue reading** on Home keeps your place in the last document.

Try the ungraded reading on D8 **before** opening the full line. Read groups 2–6 from the image alone, write your first reading and compare it with the edition. This browser records prior exposure, the first response, hint use and the explanation separately. Your four reading preferences and the D2/D6 exercise schedule stay intact.

[Start D8](http://127.0.0.1:5173/#/line/orkhon-e8/submitted) with the verb that completes D7. Compare [*kağanka* on D7](http://127.0.0.1:5173/#/line/orkhon-e7/to-khagan) with [*kağanka teği* on D8](http://127.0.0.1:5173/#/line/orkhon-e8/eastern-khagan). Then search `D8 birmiş` in the dictionary. In which of the four examples does the verb itself mean “gave”?

## Explore the suffix studies

Open [D5 group 19](http://127.0.0.1:5173/#/line/orkhon-e5/unwise-rulers). With **Transliteration** and **Grammar** enabled, tap **+siz** under the signs. Read the explanation, then choose **Compare** and open group 29. The same adjective now functions as a predicate with a supplied verb. **Return to start** restores the original sign. **Try a question** is optional and ungraded.

**Practice** lists all four studies. Try [two successive endings](http://127.0.0.1:5173/#/line/orkhon-e2/quarters), [agreement and its absence](http://127.0.0.1:5173/#/line/orkhon-e3/accord) and [eight uses of bodun](http://127.0.0.1:5173/#/line/orkhon-e1b/people). The 14 examples keep their existing source addresses. See the [developer notes](docs/development.md) for the data model and verification steps.

## Read D7

[Read Kül Tigin D7](http://127.0.0.1:5173/#/line/orkhon-e7/enthroned) from group 189 to 216. Compare *oğlın* at 9 and 14 in the dictionary. The same reading has a written vowel in one place and a supplied vowel in the other. **Cümleyi çöz / Try the sentence** compares the last four groups of D6 with the first four of D7. Opening it records D6 exposure and leaves the seven-day practice schedule intact.

## Research view

Open the [Rosetta Stone reader](http://127.0.0.1:5173/#/leaf/rosetta/1). The reader opens first. The six Greek excerpts on G1, G2, G3, G4, G7 and G10 contain 20 selectable words. Compare *βασιλείαν* in G1 and G10. The spelling stays the same, but its grammatical role changes.

1. Choose **Araştır / Research** to see the [whole surviving stone](http://127.0.0.1:5173/#/research/rosetta). Switch between the colour photograph and high-contrast plate. Focus on the hieroglyphic, Demotic or Greek region.
2. Compare [Ptolemy’s name and title](http://127.0.0.1:5173/#/research/rosetta/compare/3) across the three scripts, then inspect [the closing instruction](http://127.0.0.1:5173/#/research/rosetta/compare/4). For word-level analysis, try [*ἐνάτου* on G4](http://127.0.0.1:5173/#/research/rosetta/greek/12).
3. On [Radloff XVIII](http://127.0.0.1:5173/#/research/orkhon), locate all eight Kül Tigin lines on the full plate. The 244 mapped groups use the same reading order as the dictionary. In the Greek and Latin Gospels, dinar, Ottoman print and tughra, research view adds 23 notes on words, lines and calligraphic forms.

Pinch to zoom and drag to pan. With the image focused, use **+** or **−** to zoom, the arrow keys to pan and **0** to fit the whole image.

## Review your learning history

Open [My progress](http://127.0.0.1:5173/#/progress) (**İlerlemem**). Compare [the history for *teŋri*](http://127.0.0.1:5173/#/progress/orkhon/sky) with [its source](http://127.0.0.1:5173/#/line/orkhon/sky). A selection or dictionary lookup records interest. To test yourself, try [the single-word exercise](http://127.0.0.1:5173/#/recall/1/3) from the plate. The history separates first answers, hints and retries. Seeing the transcription just beforehand affects whether the answer counts toward mastery.

## Read Kül Tigin

1. Open [Kül Tigin D1](http://127.0.0.1:5173/#/line/orkhon/above) and move **left** along the plate. The Latin transcription reads left to right. The first sentence ends at group 12. Continue to group 13 on the next crop of the same line.
2. Compare [*buluŋ*](http://127.0.0.1:5173/#/line/orkhon-e2/direction) with [*buluŋdakı*](http://127.0.0.1:5173/#/line/orkhon-e2/quarters). Select **Sözlük / Dictionary**, then the other occurrence. The dictionary explains what **+da** and **+kı** do in this sentence.
3. Open [Kül Tigin D3](http://127.0.0.1:5173/#/line/orkhon-e3/idi). Read the 39 groups as one continuous passage. Tap *⟨iti⟩* to inspect Tekin’s suggested addition after *türük*. In the dictionary, search `D3 ermiş` to compare six occurrences on the same line.
4. Cross from [D4’s final *kağan*](http://127.0.0.1:5173/#/line/orkhon-e4/successor-title) to [D5’s opening *bolmış*](http://127.0.0.1:5173/#/line/orkhon-e5/became-first). Read the succession passage with translation hidden. Near the end, compare the editor’s *⟨ermiş⟩* after group 29 with [the written form at group 32](http://127.0.0.1:5173/#/line/orkhon-e5/were-end).
5. Open [*teŋri*](http://127.0.0.1:5173/#/line/orkhon/sky) and follow its link to *Irk Bitig*. The source stays visible. You can switch original script, transliteration, translation and grammar on or off independently. This browser remembers your choices across documents.
6. Return to **Oku / Read**. **Okumaya devam et / Continue reading** remembers the last document in this browser. Practice has its own resume control.

The English interface uses E for the east face and Turkish uses D for *doğu*. All eight lines, D1–D8, are available from the start. The sentence beginning with *ekin ara* at the end of D2 continues into D3. D3’s closing words, *özi ança*, lead into *kergek bolmış* on D4.

| East face | Groups | Place in the reader | Coverage |
| --- | ---: | ---: | --- |
| D1 / E1 | 31 | 1–31 | Opening sentence and first khagans, on two crops |
| D2 / E2 | 29 | 32–60 | Four directions, ending at the physical line break |
| D3 / E3 | 39 | 61–99 | Rulers, officials, people and customary law |
| D4 / E4 | 31 | 100–130 | Mourners, visiting peoples and the succession |
| D5 / E5 | 33 | 131–163 | Successors, their fathers and their officials |
| D6 / E6 | 25 | 164–188 | Loss of the state. The sentence continues into D7. |
| D7 / E7 | 28 | 189–216 | Loss of the khagan, enslavement and changes of title. The last clause continues into D8. |
| D8 / E8 | 28 | 217–244 | Fifty years of service, the eastern and western campaigns and the beginning of a sentence that continues into D9. |

**Try D6.** Open [D6 group 1](http://127.0.0.1:5173/#/line/orkhon-e6/lords) and step left twice. Compare the third group with [*tüz* in D3](http://127.0.0.1:5173/#/line/orkhon-e3/accord). The dictionary shows how **+süz** expresses the absence of the accord described in D3.

**Prior exposure.** [Reading practice](http://127.0.0.1:5173/#/independent) schedules the second exercise 168 hours after the first D2 submission. The reader, dictionary and search include D6 immediately. Opening any D6 group in the reader, research view or word practice, or seeing its text in a transcription or dictionary result, marks exposure in this browser. Seeing the tab alone has no effect. The app records exposure before or during a new attempt and preserves earlier submissions.

The dictionary covers **244 occurrences, 148 displayed forms, 146 normalized forms and 113 headwords**. One written group can include several lexical words, as in *temir kapığka*. The [six-word exercise](http://127.0.0.1:5173/#/practice/orkhon-e3) still covers D3 groups 8–13. The four-group drills retain D4 groups 1–4 and D5 groups 3–6, including earlier progress. Independent review of the readings and frames remains open.

## Find a feature

| Task | Open in the app | What to expect |
| --- | --- | --- |
| Browse works | [Collection](http://127.0.0.1:5173/#/collection) | 33 works, with filters for period and medium |
| Search catalogues | [Books](http://127.0.0.1:5173/#/discover/books) or [Text archive](http://127.0.0.1:5173/#/discover/archive) | 46 book records and 101 archive samples. Full reading coverage varies by record. |
| Inspect a sign | [*teŋri* on XVII](http://127.0.0.1:5173/#/item/orkhon/sky/p2/s4) or [*Irk Bitig*](http://127.0.0.1:5173/#/focus/irk/sky/1) | Compare normalized signs with their locations in the image |
| Practise a passage | [Practice](http://127.0.0.1:5173/#/read) | Two courses of 9 and 7 steps, four line drills, sign practice and a two-passage reading activity |
| Study a word family | [Roots](http://127.0.0.1:5173/#/words/mektep) or [Text studies](http://127.0.0.1:5173/#/texts) | Compare forms, sources and competing interpretations across four studies |
| Transfer notes | [Notebook](http://127.0.0.1:5173/#/notes) | Download a JSON backup, review an import and merge it |
| Verify script support | [Device check](http://127.0.0.1:5173/#/check) | Copy and paste an Old Turkic sign and an Arabic word with its vowel marks |

## Rulers and people

Open **Kağanlar ve halk / Rulers and people** at `#/course/continuation`. Seven exercises use the photographed E3–E5 excerpts, a comparison to E1 and one typeset E14 pair. The two lessons keep separate positions and reviews under `ya.course.stone-paper.v1` and `ya.course.continuation.v1`. Check **Practice** for the current step in each.

- For the two spellings of *bodun*, compare [Türk Bitig, KT-D-14](https://www.turkbitig.com/kultigin.html) after *Tabgaç* and *Tokuz Oğuz* with [Tekin 2003, §§294–295](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20T%C3%BCrkcesi%20Grameri%202003.pdf#page=136). Both readings give the same word. E14 has no image alignment in this lesson.
- For the E3 adjective, compare [Tekin 2003, §373](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20T%C3%BCrkcesi%20Grameri%202003.pdf#page=158) with [Wilkens 2021, p. 170, ¹bilgä](https://univerlag.uni-goettingen.de/bitstream/handle/3/isbn-978-3-86395-481-9/Wilkens_handwoerterbuch.pdf?sequence=4#page=189). The Old Uyghur parallel concerns meaning. The supplied *g* in *bil⟨g⟩e* remains an editorial decision in the [E3 reading](research/KT-E3.md).

## Read independently

Start [Independent reading](http://127.0.0.1:5173/#/independent) in a fresh browser profile. Locate the first word, enter the reading, choose the meaning and explain a supplied vowel. An optional hint and previous exposure are recorded separately. Compare the first submission with the latest retry.

The first D2 submission starts the 168-hour interval for D6. Reading D6 early can flag exposure. Retry dates do not restart the interval. Submitted word responses enter learning history, while drafts and the original schedule stay in the browser. The separate downloadable passage report is for inspection only.

## Keep your work

Notebook v2 transfers learning history alongside notes, bookmarks and compatible attempts. Earlier v1 backups still import. The **separate passage report** preserves the first and latest submissions for inspection. Active course and drill sessions, drafts, reading positions, preferences, the D2 and D6 exposure flags, the D8 trial record and the exercise timer stay in the browser. See [backup and recovery](docs/reading.md#backup) before switching devices or clearing site data.

## Maintain the edition

- [Architecture and checks](docs/development.md) explains routes, evidence rules, backup migration, plate alignment and release checks.
- [Reading notes and source images](research/FACSIMILES.md) documents the plates, coordinate transforms, uncertainty and image credits. The [opening alignment](research/KT-E1-alignment.json) records the original pixel boxes.
- [Roadmap](ROADMAP.md) sets the order for Builds 30–31. Expand the Rosetta reading and use the Old Turkic examples for adaptive review. [The research notebook](research/atlas.ipynb) explores the text studies and the word network.

**Documentation baseline** · 18 December 2026 · Build 29 reader and roadmap · app package `0.4.0-rc.1`. Hosting revision, reader build, package version, content editions and backup schema advance independently.
