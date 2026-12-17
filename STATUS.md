# Yazı Atlası · release register

**17 December 2026 · v0.3.1 active · v0.3.0 accepted baseline**

[Release order](ROADMAP.md) · [Validation runs](https://github.com/talha252/atlas/actions) · [Open changes](https://github.com/talha252/atlas/pulls)

Keep one active change. Fix a failed check on main first. Work through the ready queue in order. Record evidence with each implementation change. A preview, a scheduled run or a green PR alone cannot close a release.

## Ready queue for v0.3.1

1. **T16 · check candidate access and usage rights.** Repeat the signed-out index, content, release manifest, script, thumbnail and image checks on the exact hosted candidate. Confirm the public file inventory against the documented source rights.
2. **T17 · verify the private candidate.** Repeat the synthetic restore in a clean owner-only profile. Confirm an interrupted write leaves the previous data and the downloadable backup intact. Verify old and revised notebooks on a compatible build. Keep personal data out of tests.
3. **Release review.** Attach the private candidate’s own access, rollback and source-use evidence. Keep v0.3.1 open until reviewed. Do not start another version or publish a deployment automatically.

## Evidence

| Task | State | Reproducible result or gap |
| --- | --- | --- |
| T01 / T02 / T32 | Baseline verified | Clean export of [0a8d435](https://github.com/talha252/atlas/commit/0a8d435fc62250636bf935fd648528748d54c2ca), tree `f4db345`. Isolated install, 47 tests, build and portable export passed with 37 approved public files. |
| T03 / T05 | In review | Two local builds produced identical `dist/release.json` with SHA-256 `04bb3522e922815335f633b920290a0ce0e9717aee6dcbdf826d8df820d95755`. The manifest includes dependencies, content, output files, compatibility and schema versions. Confirm usage rights separately. |
| T31 | In review | The notebook stays at format v1. 72 reading and region IDs are frozen. Test coverage includes question reorder, changed answers, withdrawn regions and preserved notes. Unmatched attempts are retained outside current scores. |
| T17 / P07 | In review | 54 local tests passed. The Chrome job checks clean import, repeat import, conflicting notes, invalid file, interrupted writes, failed readback and a downloadable prior copy at 360 and 1366 px. [Recovery CI](https://github.com/talha252/atlas/actions/runs/50026902381) and [merged baseline CI](https://github.com/talha252/atlas/actions/runs/50027156442) passed. The private candidate still needs review. |
| T16 / P06 | In review | The previous owner-only deployment denied 41 of 41 signed-out requests with HTTP 401, including the index, scripts, 30 image URLs and six content paths. Repeat against the candidate. The proposed ZIP, build and local source history passed exclusion checks. All 26 embedded portable images matched approved digests. |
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
