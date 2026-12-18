# Yazı Atlası · release register

**18 December 2026 · Build 29 · package v0.4.0-rc.1**

The public checkout now covers Kül Tigin D1–D8, 244 groups, 113 dictionary headwords, four suffix studies, the Rosetta Stone research viewer and the ungraded D8 first reading. Android Live 1.0.0 has a [separate build](android/README.md) with an example HTTPS destination. The hosted installation, signing material and personal study data remain private.

Start with the [handover](docs/handover.md) and [quality review](docs/quality.md). Check the exact candidate commit in GitHub Actions. Physical Android checks, independent reading review and recovery testing are still needed. Keep a Build 29 recovery copy since Build 28 cannot import D8 journal events. Start [Build 30](ROADMAP.md) by protecting existing Rosetta word numbers.

[Release order](ROADMAP.md) · [Validation runs](https://github.com/talha252/atlas/actions) · [Open changes](https://github.com/talha252/atlas/pulls)

Keep one active change. Fix a failed check on main first. Record evidence with each implementation change. A preview, a scheduled run or a green PR alone cannot close a release.

## Prior pilot records · 17 December 2026

The entries below describe earlier builds. Their asset totals, test results, release decisions and notebook versions apply only to the builds cited. Build 29 adds learning history in notebook v2 and accepts v1 imports.

### v0.4.0-rc.1 · two original checks

Keep this label until both checks pass. Record the build, date, result and any corrections. The second passage remains ungraded.

1. **Physical Android · P02.** On a phone open `#/check` from Notebook. With the last sign of *teŋri* selected, switch to plate XVII, change language and reload. Confirm the same plate, fourth sign and U+10C03 remain. Copy the sign and return to paste it in the first field. Repeat with the Birmingham word **كِتَابِ** and all vowel marks in the second field. Verify two exact matches. Record phone, Android version and browser. The page never records a pass.
2. **Human reading review.** Check the [22 close-up selections](research/FOCUS.md) against the source plates and manuscript, including repeated letters. Verify the [six-word D3 passage](research/KT-E3.md) at `#/line/orkhon-e3/wise` alongside `#/practice/orkhon-e3`, particularly the supplied *g* in *bil⟨g⟩e* and the uncertain final verb. Record any frame or reading that needs correction.

The public and owner builds passed 94 and 89 local tests respectively. Two public builds matched across 89 files and the portable export verified all 26 images. [Browser tests](tests/reader_browser.py) cover both directions on two plates, 76 sign links and clipboard round trips. Browser results cannot establish touch behavior on a physical device or the accuracy of the reading.

### v0.3.1 decision · 17 December 2026

An independent technical review of [the candidate](https://github.com/talha252/atlas/commit/fe0c643be395de4ff7e53d34cf75ff2bb02ac735) and private build 7 passed P06 and P07 within the existing audience. Keep the [documented limits](research/MEDIA.md) on the small manuscript preview and the US-specific rights statement. No wider distribution of originals was reviewed.

Changing the application version and root lock metadata to 0.3.1 left all 81 public and 86 private runtime files byte-identical. The portable export was also identical. The notebook stays at v1, the collection at 0.1.0 and the facsimile edition at 0.3.0. The signed-out result below is specific to build 7. Repeat it for new deployments.

### Earlier evidence

| Task | State | Reproducible result or gap |
| --- | --- | --- |
| Continuous reading | Ungraded | [Checks](tests/inscription.test.mjs) preserve the four passages, 26 words and 180 word or sign links across all available plates. Each line shows the transcription and translation on entry. The geometry tests check ten widths for word fit, sign magnification and unmapped positions. [Browser checks](tests/reader_browser.py) include 320, 360 and 390 pixel touch layouts. Existing edition, notebook and media unchanged. |
| Browsing by period | Reader navigation | [Tests](tests/library.test.mjs) check all 32 dated readings, installation-specific counts, search links and mixed filters. The timeline uses source dates, with separate access to the book catalogue and text archive. No new assets or notebook changes. |
| Old Turkic close-ups | Ungraded preview | [Readings and geometry](research/FOCUS.md) for 76 positions across 22 groups. Includes all 32 positions on the manuscript and a comparison for 16 signs shared by both sources. |
| Reading home | Passed in Chrome | [A rotating home and 20 collection entries](https://github.com/talha252/atlas/pull/13), including five new readings. [Checks at 360 and 1366 px](https://github.com/talha252/atlas/actions/runs/50055154514). |
| Books and tablets | Ungraded preview | [Source checks](research/BOOKS.md). 11 PDF volumes, a blackletter heading and three more tablets. Sign comparison and 23 unframed word positions use the existing plate. No notebook changes. |
| Reading expansion | Ungraded preview | [Corpus and alignment record](research/CORPUS.md). Four Kül Tigin passages with 85 framed positions, plus a six-region Sumerian reading. The 224,366 source records are separate from the lesson and notebook counts. |
| T33 · D3 | Trial loaded | [Six-word excerpt and bundle comparison](research/KT-E3.md). With the shared reader fixed, changing one JSON file adds 1,898 compressed JavaScript bytes and no assets. Separate AI source check completed. Human review pending. |
| T01 / T02 / T32 | Baseline verified | Clean export of [0a8d435](https://github.com/talha252/atlas/commit/0a8d435fc62250636bf935fd648528748d54c2ca), tree `f4db345`. Isolated install, 47 tests, build and portable export passed with 37 approved public files. |
| T03 / T05 | Passed | The reviewed public manifest began with `34057c4b`, the owner manifest with `e704c853`. Two 0.3.1 builds matched. Public release manifest SHA-256 `9e120b186a9408956a26f995d01ab551dc7df43be92da2659c560411d009cc2f`. The rebuilt owner manifest began with `f70862d0`. |
| T31 | Passed | 72 frozen IDs. Tests cover reordering, changed answers, retired regions, retained notes and attempts excluded from current scores. |
| T17 / P07 | Passed on build 7 | An isolated Chrome profile loaded the private application bundles. Importing twice added no duplicates. Both conflicting notes survived. An incompatible file was rejected. After an aborted write the journal survived reload and the downloaded rollback matched the original JSON. Both builds 6 and 7 reopened the notes. No live journal changes. [Two-tab and recovery checks](https://github.com/talha252/atlas/actions/runs/50033582458). |
| T16 / P06 | Passed on build 7 | One owner. HTTP 401 for all 95 signed-out requests covering 86 output files, the root, release manifest and seven content paths. Public ZIP, 164 local Git blobs and portable HTML had no matching excluded image fingerprints. The public register accounts for 26 images and 11 notices. |
| Reader recovery | Passed in Chrome | [Main checks](https://github.com/talha252/atlas/actions/runs/50033582458) at 360 and 1366 px. Sign, plate, manual zoom, filters and quiz isolation passed. Returning from *Irk Bitig* to sign 4 of *teŋri* in the private build restored the second plate at 912% zoom across reload. |
| T33 / P02 | Active | [Reader](https://github.com/talha252/atlas/pull/1) covers the Kül Tigin opening sentence. The column preview uses the same logical offsets and image frames. The Chrome check traverses all twelve words in both directions on two plates and blocks both font formats in an isolated profile. A physical Android check and editorial verification remain. |
| T34 | Preview | Two separately saved lessons cover 16 exercises. [References](README.md#rulers-and-people) document the typeset E14 and dictionary comparisons. Awaiting named editorial review. |
| T35 | Preview | [Independent reading](README.md#read-independently) separates direction, transcription, clause meaning and vowel supply. Review both passages, then collect two ungraded first attempts at least 168 hours apart. Record any misses and revisit the corresponding teaching step. |

### T16 · portable image audit

On 17 December, the original portable export and a fresh build both matched all 26 approved image digests. The build checks the final inline dictionary before writing the file. The test suite passed 52 tests, including synthetic cases for changed bytes, missing images, wrong names, duplicate keys, incorrect types, malformed encodings and additional inline images. The check is specific to the generated HTML format. It does not establish usage rights or verify the hosted site.

Run `npm run portable` to verify during export, or `node tools/check-portable.mjs <path-to-export.html>` to inspect an existing public export offline.

### Build and cross-tab checks

The check command rebuilds into a separate temporary directory and compares all 81 output files. A test modifies a synthetic index to ensure the comparison fails. Another test checks unlisted, changed, nested, missing and linked media without using any private asset.

Chrome opens two tabs and stages a restore in one. A note edited in the other tab must invalidate the preview. The original rollback must survive. Reloading and confirming a fresh preview must preserve that edit. The linked main run exercised this case at both widths.

## How to check recovery

Run `npm ci`, install the two Python requirements files under `tools/`, then run `npm run check` and `npm run portable`. Run `python tests/reader_browser.py` with Chrome available as `CHROME_BIN`. The test uses disposable browser profiles. Never submit a personal notebook to CI.

A restore stages the diff before confirmation. If the stored journal changed, reload it and preview the import again. A successful change retains one pre-merge snapshot locally. Download that copy from the notebook and import into a fresh profile to inspect the prior state. Importing into a populated notebook always merges. It never erases newer work.
