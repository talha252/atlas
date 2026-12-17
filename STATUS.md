# Yazı Atlası · release register

**17 December 2026 · v0.3.1 active · v0.3.0 accepted baseline**

[Release order](ROADMAP.md) · [Validation runs](https://github.com/talha252/atlas/actions) · [Open changes](https://github.com/talha252/atlas/pulls)

Keep one active change. Fix a failed check on main first. Work through the ready queue in order. Record evidence with each implementation change. A preview, a scheduled run or a green PR alone cannot close a release.

## Ready queue for v0.3.1

1. **Candidate review.** Repeat the signed-out resource checks and isolated restore for the exact build selected for release. The results below apply to the sixth private build only.
2. **Source review.** Check the [media register](research/MEDIA.md), especially the limited manuscript preview and the scope of NoC-US. Retain the current exclusions.
3. **Release decision.** Keep v0.3.1 open until the candidate evidence has been reviewed.

## Evidence

| Task | State | Reproducible result or gap |
| --- | --- | --- |
| T01 / T02 / T32 | Baseline verified | Clean export of [0a8d435](https://github.com/talha252/atlas/commit/0a8d435fc62250636bf935fd648528748d54c2ca), tree `f4db345`. Isolated install, 47 tests, build and portable export passed with 37 approved public files. |
| T03 / T05 | In review | Two local builds produced identical `dist/release.json` with SHA-256 `04bb3522e922815335f633b920290a0ce0e9717aee6dcbdf826d8df820d95755`. The manifest includes dependencies, content, output files, compatibility and schema versions. Confirm usage rights separately. |
| T31 | In review | The notebook stays at format v1. 72 reading and region IDs are frozen. Test coverage includes question reorder, changed answers, withdrawn regions and preserved notes. Unmatched attempts are retained outside current scores. |
| T17 / P07 | Build 6 rehearsed | In an isolated Chrome profile using the private application bundles, imported a synthetic notebook twice, preserved conflicting notes and rejected an incompatible file. After an aborted transaction the original data survived reload and the downloadable rollback matched the earlier JSON. Reopened the journal in build 5 and then 6. No live journal changes. [Public recovery CI](https://github.com/talha252/atlas/actions/runs/50026902381). |
| T16 / P06 | Build 6 checked | The hosted access list had one owner. All 43 signed-out requests returned HTTP 401, covering the root, index, release manifest, 3 scripts, 30 images and 7 content paths. The public file register accounts for 26 images and 11 notices. The public build now also rejects the restricted filenames if mistakenly added to its inventory. |
| Reader recovery | In review | Reopen the same sign, plate and manual crop after switching documents. Practice stays separate. The local suite passed 58 tests and two builds matched across 81 output files. The portable export matched all 26 image hashes. Run the browser check at 360 and 1366 px. |
| T33 / P02 | Preview | [Reader](https://github.com/talha252/atlas/pull/1) covers the Kül Tigin opening sentence. A physical Android check and editorial verification remain. |
| T34 | Preview | [Nine exercises](https://github.com/talha252/atlas/pull/2) lead to Irk Bitig. Reserve and independently review unseen examples. |
| T35 | Preview | [Independent reading](https://github.com/talha252/atlas/pull/3) has two ungraded passages. A real seven-day retest is outstanding. |

## T16 · portable image audit

On 17 December, the original portable export and a fresh build both matched all 26 approved image digests. The build checks the final inline dictionary before writing the file. The test suite passed 52 tests, including synthetic cases for changed bytes, missing images, wrong names, duplicate keys, incorrect types, malformed encodings and additional inline images. The check is specific to the generated HTML format. It does not establish usage rights or verify the hosted site.

Run `npm run portable` to verify during export, or `node tools/check-portable.mjs <path-to-export.html>` to inspect an existing public export offline.

## Build and cross-tab checks

The check command rebuilds into a separate temporary directory and compares all 81 output files. A test modifies a synthetic index to ensure the comparison fails. Another test checks unlisted, changed, nested, missing and linked media without using any private asset.

Chrome opens two tabs and stages a restore in one. A note edited in the other tab must invalidate the preview. The original rollback must survive. Reloading and confirming a fresh preview must preserve that edit. Review the run for this change before recording acceptance.

## How to check recovery

Run `npm ci`, install the two Python requirements files under `tools/`, then run `npm run check` and `npm run portable`. Run `python tests/reader_browser.py` with Chrome available as `CHROME_BIN`. The test uses disposable browser profiles. Never submit a personal notebook to CI.

A restore stages the diff before confirmation. If the stored journal changed, reload it and preview the import again. A successful change retains one pre-merge snapshot locally. Download that copy from the notebook and import into a fresh profile to inspect the prior state. Importing into a populated notebook always merges. It never erases newer work.
