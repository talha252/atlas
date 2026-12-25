# Setup and architecture

Yazı Atlası is a Turkish-first React application for reading historical documents. The browser connects a selected word to the source image, its grammatical analysis and other uses. Vite builds a static site. The host controls access and the browser stores study history.

[Developer handover](handover.md) · [Quality checks and open issues](quality.md) · [Phone checklist](owner.md)

## Guided introduction

The [interactive tour](http://127.0.0.1:5173/#/tutorial) and [help index](http://127.0.0.1:5173/#/guide) share a native dialog in `src/AtlasGuide.tsx`. The header button opens help over the current page without replacing its route. Press **?** outside text fields and dialogs to do the same. Use `src/tutorialTopics.ts` for bilingual instructions and canonical links. Check the links with `tests/tutorial.test.mjs`.

The tour opens only on request, from the header button, the link at the foot of Home or its own address. It stores nothing. An old `ya.guide.v1` value in a browser is ignored. Each example uses local component state. Keep journal, exposure, scoring and reading preference writers out of this dialog. Verify replay on a populated notebook and a fresh direct link in `tests/reader_browser.py`.

## Local setup

Use **Node.js 24**, npm and **Python 3.12** to match CI. The package declares Node.js 22.14 or later. Start in the project root with an isolated Python environment active. No application API key or database server is required.

1. `npm ci` installs the dependency versions in `package-lock.json`.
2. `python -m pip install -r tools/requirements.txt` installs the pinned data validator.
3. `npm run dev -- --host 127.0.0.1` starts Vite on loopback. Open the URL it prints. Markdown reader links use port 5173. The generated HTML uses the current origin.
4. In another terminal with the same environment, run `npm run check`. The build prints the SHA-256 digest of `dist/release.json`. A read-only check then verifies the recorded output and local links.

**First smoke test.** Append `#/line/orkhon-e2/quarters` to the local root URL. The selected word should be *buluŋdakı*, D2 group 9, position **40/244**. Expand **Sözlük**. The entry should show *buluŋ+da+kı*. Follow *buluŋ* to group 2. Reload, visit **Oku** and check the resume link.

> Use a disposable browser profile for tests. Displaying D2’s opening or any part of D6 can flag prior exposure for that passage. The local development origin and hosted origin have separate histories.

## Architecture

Start with the type of change you want to make. Paths below are relative to the repository root.

| Area | Entry points | Responsibility |
| --- | --- | --- |
| Navigation | `src/main.tsx`, `src/ReadingRoom.tsx`, `src/library.ts` | Parse hash routes, select the active view, search the collection and recover the last document. |
| Source images | `src/facsimiles.ts`, `src/Facsimile.tsx`, `src/signReading.ts` | Resolve stable objects, temporary study views, normalized regions and sign readings. |
| Research view | `src/Research.tsx`, `src/researchData.ts`, `src/PlateViewer.tsx`, `src/plateGeometry.ts` | Resolve script regions, comparisons and readings. Project the selected source rectangle into a movable, zoomable viewport. |
| Read the stone and D8 practice | `src/LivePassage.tsx`, `src/PassageCrop.tsx`, `src/FirstReading.tsx`, `src/firstReading.ts` | Reuse the reader’s frames for eight excerpts. Reserve D8 groups 2–6 for a separate ungraded response. |
| Continuous text | `src/linePractice.ts`, `src/inscription.ts`, `src/Inscription.tsx` | Assemble the reading order, calculate adjacent positions and keep the source crop aligned with the transcription. |
| Dictionary | `src/lexicon.ts`, `src/Dictionary.tsx`, `src/search.ts` | Join occurrence IDs to annotations, group by lemma and rank search results. |
| Reading aids | `src/readingAids.ts`, `src/ReadingAids.tsx` | Recall four per-browser display choices across documents while keeping the source image available. |
| Document links | `src/connections.ts`, `src/Connections.tsx` | Connect selected word regions with their counterparts in other documents and explain the relationship. |
| Practice | `src/Practice.tsx`, `src/courseSession.ts`, `src/independentSession.ts`, `src/exposure.ts` | Manage separate line drills, courses, delayed readings and exposure signals. |
| Learning history | `src/useLearning.ts`, `src/learningEvents.ts`, `src/learning.ts`, `src/Progress.tsx` | Record selections, lookups and answers, then derive form histories, review priorities and practice links. |
| Other readers | `src/LeafReader.tsx`, `src/Explore.tsx`, `src/Books.tsx`, `src/Archive.tsx` | Display manuscript leaves, clay objects, books and archive records. |
| Evidence | `src/Reader.tsx`, `src/Words.tsx`, `src/Atlas.tsx`, `src/evidence.tsx` | Connect the four text studies to sources, claims, filters and maps. |
| Persistence | `src/journal.ts`, `src/legacy.ts`, `src/readingPlace.ts`, `src/Notebook.tsx` | Validate saved positions and maintain the versioned notebook and its merge history. |

The **32 collection cards** are a curated entry point. The underlying facsimile register has 11 base objects, 14 page views and 68 regions. The public edition includes 46 book records and 101 source samples. The separate full catalogues cover 78,518 titles and 224,366 records. These counts overlap.

See [books and tablets](../research/BOOKS.md), the [archive import guide](../research/CORPUS.md) and the [media register](../research/MEDIA.md). The public build has local Kül Tigin and Rosetta Stone plates. It uses a preview for *Irk Bitig* and edited text for the two Birmingham folios. Keep the full databases, PDFs and restricted scans outside Git.

## Trace one word

[Open *buluŋdakı* in the local reader](http://127.0.0.1:5173/#/line/orkhon-e2/quarters). The stable key is `orkhon-e2/quarters`. It identifies this occurrence even when the same headword appears elsewhere.

<!-- plate-quarters -->

1. **Route.** `stripPlace()` resolves the line and checks the canonical word, plate and sign through `readingPlace()`. The reader URL uses `#/line/`. The [full viewer](http://127.0.0.1:5173/#/item/orkhon-e2/quarters) uses `#/item/` for the same selection.
2. **Record.** In `content/east.json`, find the passage `orkhon-e2` and word `quarters`. It stores the spelling, the alternative *boluŋdakı*, seven reading units, bilingual glosses and a normalized rectangle for the plate.
3. **Image.** `src/facsimiles.ts` constructs a study view under the parent `orkhon`. The page is `public/orkhon-east.webp`, 8100 × 1680 pixels. `plateStrip()` converts fractions to pixels. `stripViewport()` follows the slope as the reader pans. The D2 frame locates the group as a whole.
4. **Analysis.** The same key in `content/lexicon.json` gives lemma *buluŋ*, analysis *buluŋ+da+kı* and the grammatical explanation. `src/lexicon.ts` supplies the reading aid *bu·luŋ·da·kı*. Sign units, syllables and suffixes answer different questions.
5. **Navigation.** `headwords` joins this occurrence to [D2 group 2](http://127.0.0.1:5173/#/line/orkhon-e2/direction). `parallels()` is stricter and requires matching signs and Latin spelling. `documentPosition()` moves through the entire selection in order.

**Position convention.** Route suffixes are one-based. In `#/line/orkhon/sky/p2/s4`, `p2` selects the second available image, plate XVII, and `s4` selects the fourth written sign. The corresponding internal indices are 1 and 3. Count Unicode code points in reading order, omitting word spaces. A missing sign boundary falls back to the word frame.

## Trace an ending in context

1. **Address.** Open [D5 group 19](http://127.0.0.1:5173/#/line/orkhon-e5/unwise-rulers). The reader resolves the address to the same occurrence used by the dictionary. `src/morphology.ts` attaches ordered parts to 14 occurrence IDs in four studies. The entry on the Practice page opens the same frame.
2. **Segmentation.** Tapping **+siz** selects a segment of the normalized reading. Each part carries a form, label, explanation, source and certainty. The sentence role and question belong to the occurrence. The excerpt uses the existing transcription and group numbers, with the supplied *⟨ermiş⟩* outside the count. No suffix creates a sign target.
3. **Comparison.** In `src/SuffixStudy.tsx`, **Compare** reads the other occurrences in this study. Try D5 group 29. **Return to start** restores the original address, including plate and sign, and selected segment during that comparison. The eight *bodun* examples can be sorted by ending or role. The two analyses of [D6 group 17](http://127.0.0.1:5173/#/line/orkhon-e6/people-paired) use the same source and history record.
4. **Visibility and credit.** Both Grammar and Transliteration must be enabled. A visible comparison records a display for the other form and follows the D2 and D6 exposure rules. Questions use local component state and never submit a recall or move a deadline. The corpus, script positions and notebook schema are unchanged.
5. **Checks.** `tests/morphology.test.mjs` verifies addresses, phrases, source links, parts, questions, sorting, uncertain forms and all 16 reading aid combinations. After editing an example, check the active segment in both languages at phone width, switch the reading aids off and back on, then compare and return with a sign selected.

## Trace a research selection

Ordinary document links open the reader. **Araştır / Research** opens a separate hash route. The router in `src/main.tsx` loads `src/Research.tsx` on demand. The identifiers below are relative to the app root.

| Address | Check |
| --- | --- |
| `#/leaf/rosetta/1` through `#/leaf/rosetta/20` | The six Greek excerpts preserve the original first three addresses. G1, G2, G3, G4, G7 and G10 begin at positions 1, 4, 6, 11, 13 and 17. |
| `#/research/rosetta` | Fit the complete surviving stone. Select a script region and compare its position on the photograph and the high-contrast plate. Each image has its own frames. |
| `#/research/rosetta/compare/3` and `#/research/rosetta/compare/4` | Compare Ptolemy’s title and the closing instruction. The number selects a comparison. The line numbers in each script are independent. |
| `#/research/rosetta/greek/12` | Inspect *ἐνάτου*, the second word in the G4 excerpt. Its reader address ends in `/12`. |
| `#/research/orkhon` | Inspect all of Radloff XVIII. Verify that D1 spans both reader crops and D8 falls on printed row 33. |
| `#/research/greek`, `#/research/latin`, `#/research/dinar`, `#/research/ottoman`, `#/research/tugra` | Check 5 Greek words, 4 Latin words, 3 coin legend lines, 7 words in Ottoman print and 4 calligraphic regions. |

**Word selection.** In `src/leaves.ts`, `rosettaRows` assigns a zero-based start to each excerpt. `wordIndex()` converts the one-based address to an index. For position 12, `greekRowAt(11)` returns G4 with start 10. Subtract 10 to select local index 1 in `passageAt()`. The same word has a frame on Gary Todd’s detail photograph, a lemma and a grammatical note in each interface language.

**Image coordinates.** `src/researchData.ts` defines a coordinate space for each image. Use the dimensions in the sheet definition when computing overlays. A preview and its larger file share that space. The full colour photo, historical plate and Greek close-up require separate alignments. For Kül Tigin, `eastRows` converts the first image of each occurrence back into the original XVIII scan coordinates. See [the source notes](../research/FACSIMILES.md) for the crop origins.

**Viewer checks.** Pinch around a visible mark, pan to an edge and resize the window. Verify that the overview stays inside the sheet and the same frame stays on the same source feature. With the image focused, test **+**, **−**, the arrow keys and **0**. Toggle frames, refocus the selection and check both languages. Check that **Read from here** opens the selected word and **Back to reader** returns to the saved position.

## Content model

| Source | Purpose | Stability rule |
| --- | --- | --- |
| `content/facsimiles.json` and `content/passages.json` | Original objects, the D1 opening, sign notes and alignment | Preserve existing region IDs, labels and prompt identity. |
| `content/east.json` | D1 continuation and full D2 | Keep order, plate selection, units, uncertainty and restoration indices explicit. |
| `content/d3.json` | Seven opening groups, 26 following groups and metadata for the full third line | Insert the six original groups between them and preserve their IDs. |
| `content/d4.json`, `content/d5.json` | Complete the fourth and fifth lines around the four-group exercises | Keep D4 groups 1–4 and D5 groups 3–6 tied to the existing exercise records. |
| `content/d6.json` | All 25 groups of D6 on Radloff XVIII, row 35 | Match the four original delayed prompts to the wider crop. Keep the delayed session separate. |
| `content/d7.json` | All 28 groups of D7 on printed row 34 | Keep the two spellings of *oğlın* distinct. Preserve the 21st group’s clause break. |
| `content/d8.json` | All 28 groups of D8 on printed row 33 | Complete D7 with group 1. Treat groups 2–6 as a separate ungraded exercise. Keep *temir kapığka* in one frame at group 16. |
| `content/excerpts.json` | Original D3–D5 exercises | Preserve drill order, IDs and revisions when adding adjacent text. |
| `content/leaves.json`, `content/rosetta.json` | Leaf metadata and Greek excerpts with bilingual grammatical notes | Preserve one-based global word addresses. Store new Greek frames in the 2160 × 1440 detail image. |
| `content/technical-gloss.json` | 23 bilingual notes with references | Match each array to the exact order of its leaf. The tughra takes its region order from `content/facsimiles.json`. |
| `content/lexicon.json` | One annotation per occurrence | Reuse the exact lemma for related forms. Keep the part of speech and explanation specific to each use. |
| `content/collection.json`, `content/characters.json`, `content/roots.json` | Text studies, Unicode metadata and sourced relations | Match bilingual text, source families and evidence filters. |
| `content/legacy-v1.json` | Frozen notebook prompt identities | Existing backup ordinals refer to this register. Changes need a deliberate migration. |
| `content/public-files.json` | SHA-256 inventory of files served from `public/` | Review the origin and permitted use of each addition. Update only its intended digest. |

The reader spans eight physical lines. D1 uses two crops under a single tab. `readingLines` contains all nine segments from the start. The separate `lines` array still drives four drills of 12, 6, 4 and 4 groups. The drill order is part of saved state.

| Passage | Groups | Typeset signs | Source ID |
| --- | ---: | ---: | --- |
| D1 opening | 12 | 44 | `orkhon` |
| D1 continuation | 19 | 81 | `orkhon-e1b` |
| D2 | 29 | 124 | `orkhon-e2` |
| D3 | 39 | 129 | `orkhon-e3` |
| D4 | 31 | 139 | `orkhon-e4` |
| D5 | 33 | 127 | `orkhon-e5` |
| D6 | 25 | 127 | `orkhon-e6` |
| D7 | 28 | 118 | `orkhon-e7` |
| D8 | 28 | 124 | `orkhon-e8` |

The selection has **244 groups**, **1,013 typeset sign positions**, **146 normalized forms**, **148 displayed forms** and **113 headwords**. Count each sign position once, even if it has a second image. *Bil⟨g⟩e* and *bilge* share a normalized form, as do D1 *tör[üs]in* and D8 *törüsin*.

## Build full lines around existing exercises

The [third line](http://127.0.0.1:5173/#/line/orkhon-e3/idi) occupies positions 61–99. One transcription covers all 39 groups. The reader starts with *idi* after D2’s *ekin ara* and carries the ending *özi ança* into D4’s *kergek bolmış*.

1. **Reuse the existing six groups.** `src/facsimiles.ts` combines the D3 opening, original groups 8–13 and the continuation on the wide plate. The original exercise uses its smaller image. Both crops share a right edge and vertical origin. See the [source notes](../research/FACSIMILES.md) for the coordinate conversion.
2. **Keep the two counts separate.** The [existing address](http://127.0.0.1:5173/#/line/orkhon-e3/wise) for *bil⟨g⟩e* is still `orkhon-e3/wise`. It opens group 8 at position 68. The [exercise](http://127.0.0.1:5173/#/practice/orkhon-e3) still starts with that same word. Its six answers remain in their original order under `ya.line.orkhon-e3.v1`.
3. **Keep the supplement outside the counter.** Tekin supplies *⟨iti⟩* after group 4. Readers can inspect it without creating an extra sign, frame or occurrence. Moving one step from group 4 should reach group 5.
4. **Check the dictionary.** Search for `D3` or `E3` to isolate 39 occurrences, then `D3 ermiş` to compare groups 7, 10, 13, 17, 20 and 27. Each result should return to the corresponding position in the same line.

### Check D4 and D5

D4 appends 27 groups to the original four. D5 inserts two groups before its drill and 27 after it. The full lines occupy positions **100–130** and **131–163**. To check the joins, open [D4 group 31](http://127.0.0.1:5173/#/line/orkhon-e4/successor-title) and move left to [D5 group 1](http://127.0.0.1:5173/#/line/orkhon-e5/became-first), then right to return. The [old D5 link](http://127.0.0.1:5173/#/line/orkhon-e5/sons) now opens group 3 at position **133**. The [four-group drill](http://127.0.0.1:5173/#/practice/orkhon-e5) still starts with that word.

D5 supplies *⟨ermiş⟩* after group 29. Its comparison opens the [written form at group 32](http://127.0.0.1:5173/#/line/orkhon-e5/were-end). Check that word navigation goes directly from group 29 to 30.

### Check D6 and prior exposure

1. In a fresh profile, confirm that the D6 tab is visible without marking the passage as seen. Move left from the final D5 group to [D6 group 1](http://127.0.0.1:5173/#/line/orkhon-e6/lords) at 164/244. Check the direct link before starting either passage exercise.
2. Search `D6` for 25 groups. Compare [group 3](http://127.0.0.1:5173/#/line/orkhon-e6/disobedient) with [D3 group 26](http://127.0.0.1:5173/#/line/orkhon-e3/accord). The lemma is *tüz* in both entries. The D6 analysis adds **+süz**. Verify the supplement at group 8, the alternative reading at 14 and the gap at 24.
3. In separate profiles, check that selecting **any** D6 word in the reader, research view or recall, or seeing a D6 word in a dictionary result or transcription, flags exposure. Include a group beyond the four exercise prompts. Test reading before the exercise and while an attempt is in progress.
4. The first D2 submission starts a **168-hour** wait for the second exercise in [Reading practice](http://127.0.0.1:5173/#/independent). Compare a fresh attempt with an exposed one. Check that a later visit can flag a retry without changing a submitted first attempt. Search and reading stay available throughout.

### Check D7 and its two spellings

1. [Open D7](http://127.0.0.1:5173/#/line/orkhon-e7/enthroned) at 189/244. Move back to D6 group 25 and forward again. The line ends at *kağanka* with the verb still to come on D8. In Research, select D7 on printed row 34 and verify all 28 targets. The overview derives its range and total from the available rows.
2. Search `E7 oğlın`. With original script, transliteration and grammar active, compare groups 9 and 14. `vowelPair()` matches the same form on the same line only when removing one written 𐰃 makes the two sequences identical. Check D5 groups 19 and 29 as a second example.
3. **Try the sentence** uses groups 22–25 on D6 and 1–4 on D7. The comparison marks D6 exposure when opened. Displaying the Latin readings records display events to protect the recall interval. It never writes a scored answer. Check D6 group 23 and D7 group 2, then follow the second explanation to the dictionary at 190/244.

### Check D8 from Practice

1. Start in a fresh browser at [Practice](http://127.0.0.1:5173/#/read) and open **Read the stone**. Tap a group on the D8 plate and a different one in the transcription. Check that the frame, analysis and link to the full reader agree. Change lines and confirm that previewing a word preserves the existing **Continue reading** destination.
2. Before opening D8 in full, try groups 2–6. Check that the image opens without reading aids. Enter a response, inspect the explanation and retry. The first response should survive a reload. In separate profiles, try a hint before answering and read [D8 group 2](http://127.0.0.1:5173/#/line/orkhon-e8/fifty) before starting. Verify that prior exposure and help are distinguishable and that the D2/D6 timer and reader preferences stay unchanged.
3. Move left from [D7 group 28](http://127.0.0.1:5173/#/line/orkhon-e7/to-khagan) to [D8 group 1](http://127.0.0.1:5173/#/line/orkhon-e8/submitted) at 217/244. Check all 28 groups on printed row 33 in Research. The last group is *kamağ*, at 244/244. Its sentence continues on D9.
4. In each language, follow the comparison from D7 group 28 to [D8 group 11](http://127.0.0.1:5173/#/line/orkhon-e8/eastern-khagan) and back. Search `E8 birmiş` and check four results. Compare [group 6](http://127.0.0.1:5173/#/line/orkhon-e8/gave) with [group 14](http://127.0.0.1:5173/#/line/orkhon-e8/served-east) and [D1 group 29](http://127.0.0.1:5173/#/line/orkhon-e1b/governed). Return to the original group after each comparison.

### Check shared reading settings and links

Open [D1 on plate XVII, sign 4](http://127.0.0.1:5173/#/line/orkhon/sky/p2/s4). Turn off translation and grammar. Leave the original script and transliteration visible. Follow the word to *Irk Bitig* and reload. Confirm the same choices, then return and verify the selected sign and plate. Switch all four aids off and confirm that the source is still accessible. Restore the settings and reopen a saved drill. Check its own hints and attempts independently.

## Trace learning history

Open `#/progress` (**İlerlemem / My progress**). The detail view at `#/progress/orkhon/sky` uses the same occurrence key as [D1 group 3](http://127.0.0.1:5173/#/line/orkhon/sky). The single-word exercise at `#/recall/1/3` uses the physical line and group number, keeping the spelling out of the address.

1. **Observe.** `useVisit()` records the selected region, plate, sign and four reading aids. Panning, changing language or toggling an aid in place adds no visit. Enabling transliteration records a separate display event. A dictionary lookup records interest. Neither earns recall credit.
2. **Record.** `learningEvents.ts` validates events and keeps the original input, activity, date, hints, retry flag and passage exposure where known. `eventSource()` rebuilds the route to the source. The log keeps guided responses and individual passage readings separate from line drills and single-word recall.
3. **Group.** `learningReport()` sorts observations and groups them by lemma plus normalized Latin form. *Buluŋ* and *buluŋdakı* have separate evidence under one headword. A 30-minute gap starts a new session. The review list prioritizes unresolved forms by mistake count and recency.
4. **Assess.** Only a dated, unaided first response in line practice or single-word recall can count. A lookup, a visible transcription or an answer for the same form in the preceding 30 minutes disqualifies the check. Recall also checks recent answers displayed in history. Eligible checks must be at least 24 hours apart. Accepted keyboard equivalents count. Uncertain, restored or editorially supplemented forms, alternative readings and undated answers receive no independent credit.
5. **Recompute.** A form progresses from unseen to seen, learning, familiar and mastered. Mastery requires three qualifying successes spanning at least seven days. A dated miss, reveal or hint on a clear line or recall prompt breaks the run. A retry cannot add a success. Guided and passage errors can suggest review, while their successes stay outside the mastery calculation.

Test the distinction with a fresh profile. Open the dictionary, try the same form immediately and check the reason in its history. In a separate fixture use unassisted answers on days 0, 1 and 7. Confirm that one day alone cannot establish mastery. In History, compare performance with and without hints. The sign-location exercise keeps its own review intervals.

## Browser data and recovery

| Location | Contents | Transfer |
| --- | --- | --- |
| IndexedDB · `keyval-store` / `keyval` | `yazi-atlasi/journal/v1` plus its `/rollback` snapshot | The key stays fixed. Notebook v2 merges bookmarks, notes, attempts and learning history. The snapshot is separately downloadable. |
| Local storage · `ya.place.0.3.0.*` | Reading positions, display preferences, exposure flags and the D8 exercise record | Browser-local. The URL can carry a selected word, image and sign. |
| Local storage · `ya.line.<id>.v<revision>` | Per-drill drafts and history | Browser-local. Preserve the revision and order for compatible edits. |
| Local storage · `ya.course.stone-paper.v1` and `ya.course.continuation.v1` | Two independent course sessions | Browser-local. Starting a new round replaces that round’s progress. |
| Local storage · `ya.independent.v1` | D2 and delayed D6 attempts, hints, drafts and exercise schedule | Submitted word responses also enter learning history. The separate `atlas-reading-record.json` report has no importer. |
| Session storage | Guided study selections and evidence filters | Save any comparison you need later to a note. |

**Reader preferences.** Under the existing `ya.place.0.3.0.` prefix, `reading.script`, `reading.latin` and `reading.grammar` store the three new choices. `strip.translation` keeps the earlier translation choice. Each setting defaults to visible and changes independently. Only `off` hides the corresponding aid. A document without a certain layer leaves that control out. A dictionary search is an explicit lookup and can show the full forms. Ordinary navigation does not reset the four preferences.

**D8 practice.** Under the same prefix, `d8.2-6.seen` records exposure. The record at `d8.2-6.first.v1` keeps the first response with the exposure, hint and reveal flags at submission. Subsequent help updates the separate help flags. `alignReading()` compares tokens only when all five groups can be aligned. The response stays outside the notebook and the scheduled reading session.

**Connected texts.** The pairs in `src/connections.ts` distinguish shared words, senses, spellings, roots and suffixes from editorial comparisons. Each direction opens a real region. The return path under `connection.<object>/<region>` must resolve to the expected region in the continuous reader, full viewer or close-up. Only the four matching signs of *teŋri* and *täŋri* share their positions. For the shared suffix in [*külüğ*](http://127.0.0.1:5173/#/line/orkhon-e4/renowned) and [*atlıg*](http://127.0.0.1:5173/#/item/irk/horse), compare [Tekin, §167](https://altaica.ru/LIBRARY/Tekin%20Talat/Tekin_Orhon%20T%C3%BCrkcesi%20Grameri%202003.pdf#page=84).

**Migration.** A v1 journal moves to v2 when learning events are added. `importEarlier()` recovers available line and course answers once, leaving unknown dates null. Earlier passage submissions retain their timestamps. Drafts stay local. Existing exercise IDs and the frozen v1 collection remain valid.

**Merge behavior.** `parseBackup()` accepts v1 and v2 notebooks. `stageBackup()` previews the additions. A commit rechecks the preview, then writes the merged journal and previous snapshot together. Identical events merge by UID. Conflicting UIDs or incompatible records reject the import. Distinct note versions remain available. The app derives progress from validated events. Legacy prompts without a unique current match remain exportable and are excluded from current progress.

**Downgrade risk.** Build 28 rejects learning events for D8. Preserve the original profile and choose a compatible recovery version before changing the site. See the [tested example](handover.md).

**Exposure behavior.** `src/exposure.ts` tracks the D2 opening and the whole of D6 separately. The keys `seen.KT-E2.1-5` and `seen.KT-E6.1-4` identify the exercise prompts. The latter can be set by any D6 group. The research overview has no active occurrence. Selecting a row opens its first group and calls `recordOpening()` for that occurrence, as does selecting a group directly. `src/independentSession.ts` carries prior exposure into unfinished work and retries while preserving earlier submissions. In the report, `seenInAtlas: null` means tracking was unavailable. `familiar` is the first attempt’s self-report. The exercise schedule uses the first D2 submission and the device clock.

## Testing and release

| Check | What it verifies |
| --- | --- |
| `python -B tools/verify.py` | Collection schema, Unicode records, source and word-network fixtures. |
| `node --experimental-strip-types --test tests/inscription.test.mjs tests/lexicon.test.mjs tests/d3.test.mjs tests/d6.test.mjs tests/learning.test.mjs` | Check reading order, frame geometry, URL round trips, dictionary coverage and restored D3 sessions. |
| `node --experimental-strip-types --test tests/rosetta.test.mjs tests/plateGeometry.test.mjs` | Verify Rosetta selections and the image viewer’s coordinate calculations. |
| `npm test` | All Node tests, including notebook recovery, course state, independent readings, catalogues and media data. |
| `npm run build` | Check the public inventory, run TypeScript and Vite, verify outputs and write `dist/release.json`. |
| `npm run check` | Run the source scanner and its negative tests, Python validator, Node suite, production build and output verification. |
| `npm run quality` | First compare all eight generated guides using Pandoc 3.1.11.1. Run the full check, then print the diagnostic review. |
| `npm run review` | Reproduce the open search, legacy exposure and alternate-spelling cases with synthetic inputs. Add `-- --strict` to fail while findings remain. |
| `npm run check:release` | Recheck the existing output and local HTML targets without rewriting the release manifest. |
| `npm run preview -- --host 127.0.0.1` | Inspect the production output locally after the build. |

The reader has **1,313 canonical addresses** across D1–D8, including sign and plate variants. `tests/documentation.test.mjs` verifies local links and checks that the two reader guides point to the same destinations. It also compares each illustrated example with the selected word and plate in the app. Historical readings still need independent editorial review.

### Optional browser regression

With a current build, use `python -m pip install -r tools/browser-requirements.txt` to install the pinned Playwright package. Use `python -m playwright install chromium` to install its browser, or point `CHROME_BIN` to an installed Chromium executable. Run `python tests/reader_browser.py` on a local development machine. It serves `dist/` on loopback and opens fresh profiles at 360 and 1366 pixels. The script also exercises narrower reader controls. It includes the home plate, first D8 response and retry, D2 isolation and comparison return paths. See [verification status](quality.md) for what has actually run.

Use [Device check](http://127.0.0.1:5173/#/check) on a physical phone for script copying. Check text enlargement, screen reader navigation and return after rotation separately. A simulated clock can verify the delay calculation. Only a real delayed reading can provide follow-up evidence.

### Packaging and versions

Serve all of `dist/` at the origin root, including `leaves/`, `plates/` and `docs/`. Opening the generated index as a local file breaks origin-root resources. The compact edition omits the full press and shelf directories. The optional `npm run portable` export writes a standalone HTML file under `.artifacts/`. For full plate, handbook and catalogue coverage use the served build.

| Identifier | Current meaning |
| --- | --- |
| Build 29 | Select a group under **Read the stone** in Practice, read D8, compare *+ka* and *bir-* in context and try five groups without aids. |
| Build 28 | Explore 14 occurrences in four bilingual studies with optional, ungraded questions. |
| Build 27 | Complete D7, compare two spellings and follow the D6–D7 sentence on the plate. |
| Build 26 | [Roadmap for Builds 27–31](../ROADMAP.md). This documentation release leaves the reader, the corpus, scoring and notebook format unchanged. |
| Build 25 | Optional research view, whole-object images, six Greek excerpts from the Rosetta Stone and 23 analytical notes on five other objects. |
| Build 24 | Learning history, single-word recall, D1–D6 reading and dictionary coverage, and separate D2 and D6 exposure flags. |
| `0.4.0-rc.1` | App package in `package.json` |
| `0.3.0` | Facsimile edition and reading preference namespace |
| `0.2.0` | Word network edition |
| `0.1.0` | Curriculum and v1 notebook collection |
| `2` | Notebook format with learning history. v1 imports remain supported. The release manifest has its own schema field. |

Record the source commit and the printed manifest digest separately. The manifest’s `compatibleSource` is a fixed compatibility baseline. Its `notebook.version` is 1 in this release and describes the legacy registry. A notebook export has its own version field and may be v2. Track the hosting revision separately from the Build 29 label. The CI workflow in `.github/workflows/ci.yml` installs dependencies and runs `npm run check` and the Chrome regression suite on pushes to main and on pull requests. Handbook regeneration, diagnostic review and deployment are separate steps.

## Maintain the guides

Edit the Markdown sources in `docs/`, `ROADMAP.md` and `research/FACSIMILES.md`. Use `docs/template.html` for shared navigation and `public/docs/guide.css` for the screen and print layout. With Pandoc 3.1.11.1 available, run `python tools/render_docs.py` to render the guide pages and record their digests. Run `python tools/render_docs.py --check` to detect stale pages, then `npm run quality` before a documentation release. Ordinary app builds use the checked-in HTML and need no Pandoc installation.

Before release, open the developer landing page, switch between the two reader guides, follow a link to a selected word and check the narrow layout. Preserve the access settings for private installations. [See the roadmap](../ROADMAP.md) for the morphology pilot, subsequent builds and outstanding checks.
