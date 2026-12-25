# Build 29 quality review

**18 December 2026 · Build 29**. The checks cover source consistency, release packaging, navigation and recovery. The public and hosted editions use different assets and test fixtures. A successful run cannot establish historical accuracy or a successful physical-device upgrade.

[Developer handover](handover.md) · [Phone checklist](owner.md) · [Source evidence](../research/FACSIMILES.md)

## Repeat the checks

From the project root with Node 24, Python 3.12, the locked dependencies and Pandoc 3.1.11.1, run **`npm run quality`**. This includes both release checks and a separate report on three open questions. A failing check stops the command. Lines marked **REVIEW** are findings to assess even when the command exits successfully.

| Command | Expected evidence | If it fails |
| --- | --- | --- |
| `npm run check:docs` | Regenerates the eight guide pages in memory, checks their bytes and compares inventory hashes. | Inspect the Markdown, template, stylesheet and Pandoc version. Run `python -B tools/render_docs.py` after reviewing changes. |
| `npm run check:source` | Checks repository text, JSON keys and translations, Python syntax, guide references, negative fixtures, schema and Unicode data. | Fix the named input. A duplicate key can hide the first definition. |
| `npm test` | Runs all Node suites, including the new evidence and journal checks. | Reproduce a single failure with `node --experimental-strip-types --test tests/visitRoundtrip.test.mjs` or substitute the failing file. |
| `npm run build` | Checks every approved public asset, runs strict TypeScript and Vite, then writes the release manifest. | Investigate unexpected files, a missing license or a content hash change before updating the inventory. |
| `npm run check:release` | Recomputes the manifest without writing and checks ordinary output files, HTML references and app entry points. | Compare the build, content and lockfile. Rebuild from source if stale. Do not repair the record by editing hashes. |
| `npm run review` | Prints Q1–Q3 when reproduced. `npm run review -- --strict` returns a nonzero code if any remain. | Compare the output to the findings below. Recheck the relevant screen before closing an issue. |

The [public workflow](https://github.com/talha252/atlas/actions) runs `npm run check` and the Chrome suite on pushes to main and pull requests. The check includes a second independent Vite build via `tools/recheck.mjs`. Compare the exact commit before relying on a run. Pandoc regeneration, `npm run review`, portable export, Android builds and deployment are separate.

## Evidence from the original Build 29 review

The following measurements describe the original study installation before preparing the public source. Its asset totals and test counts differ from a clean public checkout. For current public results use the commands above and the workflow log for your commit.

| Area | Verified result |
| --- | --- |
| Before edits | The existing 167 Node tests passed. All five original guide pages matched their Markdown. |
| After edits | All 173 Node tests and three Python checks passed. All eight guides matched their sources. The original private build had 231 approved assets and 290 output files. Three diagnostic probes reported open findings. |
| Browser sample | Checked all three new pages at 360, 390 and 424 CSS pixels respectively. The desktop handover, Turkish guide link, whole-stone link and both G4 word 12 links opened correctly. |
| Source and data | Scanned 91 files under `src/` and the project’s data, tests, tools and documentation. Checked 1,914 Turkish/English field pairs across 24 content JSON files. A populated pair still needs a human translation check. |
| Kül Tigin | 244 occurrences, 113 headwords, 1,013 written sign positions and 1,313 addressable selections. The opening 44 Unicode sign identities and 24 word frames agree with the original D1 records on both plates. |
| Rosetta | The 20 published Greek word numbers resolve to their frozen lines, frames, glyphs, readings, lemmas and bilingual meanings. The fixture also checks the shared research decoder. Browser navigation is a separate test. |
| Recovery | 2,626 synthetic read/display events across all 1,313 positions survived serialization and repeated merges without gaining recall credit. A mixed import containing an unknown E8 occurrence was rejected without changing the original. |
| Android Live 1.0.0 | All 30 archived source files matched the working sources. Ten route checks and four shortcut targets passed using the existing compiled test. The manifest identifies API 26 minimum, target 35 and no requested permissions. No native rebuild, signer continuity check or physical upgrade was performed. |
| Research notebook | Four code cells ran against the original four-case collection, word graph and Unicode example. The inscription corpus has its own tests. |

The [D1 and Rosetta tests](../tests/evidenceBaseline.test.mjs) protect published identities. Never regenerate the [address fixture](../tests/fixtures/rosetta-addresses.json) merely to clear failures after inserting a word. Record evidence for a correction and review it independently. Keep the [history tests](../tests/visitRoundtrip.test.mjs) separate from the drill and course fixtures.

## Browser observation

A live viewport resize while D1 was open in Chromium 133 produced a ResizeObserver warning. Cold loads at 320, 360 and 390 CSS pixels passed. Recheck orientation changes on a physical device before treating live resizing as verified.

## Findings reproduced on synthetic data

**Q1 · Search destinations differ.** The header returns Rosetta word 17 for `G10` and word 12 for *ἐνάτου*. In a clean profile Collection returns no G10 match and opens word 1 for *ἐνάτου*. Compare `leafResults` in `src/leaves.ts` with `selectWorks` in `src/library.ts`. Use the header or a direct word link today. Before expanding Rosetta, decide whether Collection should deep-link or remain a catalogue. Test both paths with a saved position as well as a fresh one.

**Q2 · An old report can overstate unaided reading.** In `src/independentSession.ts`, a legacy submission with no exposure field, no declared familiarity and no hint yields both `seenInAtlas = null` and `unaidedFirst = true`. Treat these rows as exposure unknown. Exclude them from claims about unseen material. Future reporting should distinguish unknown from a recorded false value and preserve earlier answers.

**Q3 · Alternate spellings overlap keyboard rules.** Of 77 occurrences with an alternate spelling, submitting that exact spelling returned 41 variant, 35 keyboard and one surface match. For example, *yişka* can pass through keyboard matching for *yışka*. Check `compareLatin` in `src/linePractice.ts` and eligibility in `src/learning.ts`. Decide which spelling distinctions matter before adaptive review. Existing scoring stays unchanged.

**Recovery risk · Build 28 cannot read D8 events.** A synthetic D7-only control loaded under both releases. Adding a D8 event made the older parser reject the notebook. Keep the previous Build 29 artifact and use the [recovery procedure](handover.md). Never clear site data as a first response.

## Confirmed browser issue

**Q4 · G1 can keep the wrong word selected.** In the local Chrome preview, open [Rosetta word 1](http://127.0.0.1:5173/#/leaf/rosetta/1), select word 2 (*ΤΗΝ*), then search for `G1` in the header and choose Rosetta. The URL returned to word 1 but the highlight and counter still showed word 2. Reloading restored word 1. This differs from Q1, where the search result itself points to another address.

Reload the page if the counter and URL disagree. Before adding Greek words, check how `src/LeafReader.tsx` replaces the URL and how `src/main.tsx` tracks the active hash. Retest the original selection, browser back and the saved bookmark. This was reproduced manually and is outside the three command-line probes.

## Cases to reproduce in the browser

These are source-review findings. They remain open until someone records a result with a browser version, profile, date and exact steps.

| Priority | Procedure | What to inspect |
| --- | --- | --- |
| Before practice analytics | Open the D8 trial in one tab. Open D8 group 2 in another tab on the same origin, then submit in the first. | `src/FirstReading.tsx` reads the exposure flag on mount. Check whether the first response missed exposure in the second tab. |
| Before adaptive review | View the **Read the stone** transcription in Practice without selecting a group. Immediately recall *süleyü* in the same profile. | `src/LivePassage.tsx` records explicit choices. Verify that a visible answer cannot count as a fresh recall. Avoid counting a passive view as a completed reading. |
| Before phone sign-off | Withhold the plate image in a local test environment. Open the D8 trial. | `src/PassageCrop.tsx` lacks an image-load error state. Verify that a missing image cannot silently produce a meaningless first attempt. |
| Before transfer | Interrupt an IndexedDB write in a disposable profile, reopen, then import a synthetic notebook twice. | Confirm a warning, a readable backup and consistent counts. A pure data round trip cannot establish durable browser writes. |

## Remaining checks

- **Browser regression.** The expanded `tests/reader_browser.py` covers the Build 29 home, exercise, hints, retry, D2 draft isolation, four reading aids and exact comparison links. Verify the browser step in Actions or follow the [developer guide](development.md) locally. A passing Node suite by itself gives no browser result.
- **Owner and editorial sign-off.** Run the [phone checklist](owner.md) on a physical Android device, try the four launcher shortcuts, the widget and return from sign-in. Check TalkBack, large text, rotation and an actual delayed D6 reading. Arrange independent review of D8 groups 2–5 and 26–28, uncertain dividers, supplied vowels and the two grammatical comparisons.
- **Performance.** Vite reports a JavaScript chunk over its 500 kB warning threshold. Record compressed transfer size and cold start on a real device before deciding whether to split the initial bundle.
- **Limits.** No external link availability scan, dependency vulnerability assessment, penetration test or analysis of personal study data was performed. The release check compares files with local hashes. It cannot authenticate an untrusted manifest.

For each unresolved issue record the app build, source revision, device/browser, language, steps, expected result, actual result and evidence. Keep notebook contents and identifying screenshots out of tickets.
