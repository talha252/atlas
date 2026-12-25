# Taking over Yazı Atlası

**18 December 2026 · Build 29**. This checkout contains the web reader, compact data, source review, validation tools and Android launcher. Full research datasets and restricted images belong to a separate private installation.

[Developer guide](development.md) · [Test results and known issues](quality.md) · [Phone checklist](owner.md) · [Roadmap](../ROADMAP.md)

## First working session

1. Start from [talha252/atlas](https://github.com/talha252/atlas). Check the current revision and working tree. Preserve local changes. The web project is at the repository root and Vite writes to `dist/`. The Android project has its own build instructions under `android/`.
2. Use Node 24 and Python 3.12 in a virtual environment. Run `npm ci` for the locked frontend packages and `python -m pip install -r tools/requirements.txt` for the validator. Pandoc 3.1.11.1 reproduces the handbook. No app credentials or personal notebooks are needed for local tests.
3. Run `npm run quality` to compare the rendered guides, check source and data, run tests, build, verify the release and print the open review items. Without Pandoc, run `npm run check` and `npm run review` separately. Record the missing document comparison.
4. Use `npm run dev -- --host 127.0.0.1` in a local checkout. The links in Markdown assume port 5173. Use a disposable browser profile, since simply reading a test passage can mark it as previously seen.
5. In Practice, open **Read the stone** and select **D8 → süleyü**. Open the plate and verify printed row 33, group 13. Return to the reader, compare [D8 group 11](http://127.0.0.1:5173/#/line/orkhon-e8/eastern-khagan) with D7 group 28 and return to position 227/244. If the counts differ, check the revision before changing fixtures.

## Where a change belongs

| Task | Trace the behavior | Protect |
| --- | --- | --- |
| Add an inscription line | `content/d8.json` → `src/facsimiles.ts` → `src/linePractice.ts` → `src/lexicon.ts` → `src/Inscription.tsx` | Existing word IDs, one-based links, layer and sign selection, drill order and revision. Keep a source frame and both languages for each new group. |
| Edit a definition or ending | `content/lexicon.json`, `src/Dictionary.tsx`, `src/morphology.ts`, `src/SuffixStudy.tsx` | Separate the normalized reading, supplied letters, alternate spelling, analysis and uncertainty. Some groups contain multiple lexical words. |
| Change the Read the stone exercise | `src/LivePassage.tsx`, `src/PassageCrop.tsx`, `src/FirstReading.tsx`, `src/firstReading.ts`, `src/exposure.ts` | The preview covers D8 groups 10–14. Groups 2–6 open without aids. Revealing a solution creates display events. Preserve the first response and leave D2/D6 timing alone. |
| Work on Rosetta | `content/rosetta.json`, `src/leaves.ts`, `src/LeafReader.tsx`, `src/Research.tsx`, `src/researchData.ts` | All 20 existing word links and saved positions. Keep detail-photo coordinates separate from whole-stone comparison regions. |
| Change navigation or discovery | `src/main.tsx`, `src/ReadingRoom.tsx`, `src/library.ts`, `src/connections.ts` | Check header search, Collection, direct links, browser back, reload and return to a sign separately. |
| Change recorded progress | `src/journal.ts`, `src/learningEvents.ts`, `src/learning.ts`, `src/independentSession.ts`, `src/Notebook.tsx` | Both notebook formats, unknown dates, exposure and first submissions. A view must never confer mastery. |
| Change a guide or test | `tools/render_docs.py`, `docs/template.html`, `tests/documentation.test.mjs`, `tools/check_source.py` | Edit Markdown, regenerate the pages and compare the diff. Only reviewed assets belong in the public inventory. |

For source rights and uncertain placements read the [editorial notes](../research/FACSIMILES.md). The [architecture guide](development.md) covers the catalogues, guided courses, diagrams, practice and storage keys.

## Recovery before release

**Keep a working Build 29 copy available.** A synthetic two-event notebook containing one D7 and one D8 visit loaded under Build 29. Build 28 rejected it as an invalid learning record. A D7-only control loaded under both. A downgrade can make an existing notebook appear empty even when the data is still present.

1. Before a migration, export the current notebook. Verify that a synthetic v2 notebook with D8 history imports in the candidate and in the proposed recovery build. Exercise reimport in a disposable profile. Do not test recovery on the owner’s profile.
2. If records seem missing, preserve the original browser profile and site data. Check the origin, browser profile and installed version first. Download any unsaved in-memory work separately before closing the tab. Avoid merging a partial export over the original.
3. For a documentation-only failure, restore the previous private Build 29 artifact on the same origin. Verify D8, the notebook and the reading position. For later data changes, prefer a compatible forward correction when the older parser rejects a new event.
4. For a mistaken import, preserve both exports. The pre-merge snapshot in IndexedDB can be downloaded from Notebook. Import merges records and does not remove extra records. Validate a clean restore in another profile before deciding how to recover.

The notebook transfers notes, bookmarks, supported attempts and learning events. Browser preferences, active drafts, scheduled sessions and the D8 exercise record stay local. The separate passage report is for inspection only. See the [phone checklist](owner.md) before moving devices.

## Publishing and Android

- Keep the private deployment owner-only. The static app relies on the host for access control. Keep private scans, full datasets, build artifacts, personal backups and signing credentials out of this repository.
- Build from a clean checkout with the locked dependencies. Guide hashes enter the bundle through `src/leafPhotos.ts`. A handbook update can therefore change generated JavaScript filenames even when the app source is unchanged. Check `dist/release.json` against that output with `npm run check:release`. Record the source commit, host revision, manifest digest, app build label and audience separately. The manifest’s `compatibleSource` identifies a historical compatibility baseline.
- The [GitHub workflow](https://github.com/talha252/atlas/actions) validates the compact edition. Deployment is separate. Check the intended audience and origin before deploying and verify the live result. A handbook update can advance the hosting revision while the visible feature label stays **Build 29**. Keep the recovery artifact until the owner’s checks pass.
- **Android Live 1.0.0** opens a hosted reader in a browser. The [Android instructions](../android/README.md) explain how to replace the sample HTTPS host in all three places. For a native upgrade preserve package `dev.yaziatlasi.reader`, raise the version code above 1, verify the original signing identity and perform an upgrade test. Never place the private key in a handover.
- From `android/` run `python3 build.py` to produce an unsigned APK. The build script clears its output folder and relies on Python assertions. Use normal Python 3.10+, JDK 21, platform 35 and Build Tools 35.0.0. Verify the signed APK and alignment independently before an install.

## First task after the pause

Start with the address model for Rosetta. At present a public number is derived from array position. Insertions ahead of G4 could silently move a saved selection. Introduce stable external numbers, preserve old links and saved positions, then map those numbers to the new reading order. Use the frozen [address fixture](../tests/fixtures/rosetta-addresses.json) as independent evidence.

Test [G4 word 12](http://127.0.0.1:5173/#/leaf/rosetta/12) and [its research selection](http://127.0.0.1:5173/#/research/rosetta/greek/12). Both must still select *ἐνάτου*. Check both instances of *βασιλείαν*, search, reload and return. Only then insert new Greek material. Review exposure and scoring policy before adaptive review. The [roadmap](../ROADMAP.md) keeps both features pending.
