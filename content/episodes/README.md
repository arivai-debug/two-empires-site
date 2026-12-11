# Essay pages

One folder per published essay, named by its piece id in lowercase (`s1e01`). `build.mjs` builds
`/episodes/<piece id>/` from it with `templates/piece.html`. A folder here goes live on the next deploy,
so add one only after the essay is signed off.

| File | From the handover folder | Notes |
|---|---|---|
| `page.md` | `page.md`, word for word | Fill `PUBLISH_DATE` (8 December 2026) and `PUBLISH_DATE_ISO` (2026-12-08). Add `## REVIEW_STATUS` with the line from `SIGNOFF.md`. `## REVISION_NOTE` only if the handover has it. Other headings (such as `AUDIO_FILE`) are ignored |
| `script.md` | `script.md` (the page form), word for word | `### Comparing notes` and `### Reflection` are the only headings. The spoken closing line between its markers is left off the page |
| `sources.md` | `sources.md`, word for word | `### ` headings, `- ` lists and paragraphs |
| `CORRECTION.md` | Only while a correction exists | `## CORRECTION_NOTICE` and/or `## CORRECTION_STATUS` |

Never copy `SIGNOFF.md`, `README.md` or `record.csv` here: this repository is public, and those are
working files. Episodes are ordered by folder name for the Previous and Next links.
