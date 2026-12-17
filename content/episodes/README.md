# Essay pages

One folder per published essay, named by its piece id in lowercase (`s1e01`). `build.mjs` builds
`/episodes/<piece id>/` from it with `templates/piece.html`. A folder here goes live on the next deploy,
so add one only after the essay is signed off.

| File | From the handover folder | Notes |
|---|---|---|
| `page.md` | `page.md`, word for word | Fill `PUBLISH_DATE` (8 December 2026) and `PUBLISH_DATE_ISO` (2026-12-08). Add `## REVIEW_STATUS` with the line from `SIGNOFF.md`. `## REVISION_NOTE` only if the handover has it. Other headings (such as `AUDIO_FILE`) are ignored |
| `script.md` | `script.md` (the page form), word for word | `### Comparing notes` and `### Reflection` are the only headings. The spoken closing line between its markers is left off the page |
| `sources.md` | `sources.md`, word for word | `### ` headings, `- ` lists and paragraphs |
| `related-passages.md` | `related-passages.md`, word for word, optional | Shown under Related passages, between the essay and the sources. Same marks as `sources.md`; a first `### Related passages` heading is dropped, and a paragraph that is one bold line becomes a sub-heading. An essay without the file has no such section |
| `## VIDEO`, `## VIDEO_NOTE` in `page.md` | Added at the site, optional (15 Dec 2026) | One YouTube line, `![caption](https://youtu.be/ID "/img/poster.jpg")`, with the poster in `public/img/`; and the disclosure line shown under the player. Shown on the Episodes page card only, not on the essay page. A video without its note stops the build |
| `## SHORT`, `## SHORT_NOTE` in `page.md` | Added at the site, optional (17 Dec 2026) | The same two lines for a short video on the episode's passage. Shown on the Episodes page card above the full episode video. A short without its note stops the build |
| `figures.md` | Added at the site, optional (15 Dec 2026) | Pictures and maps placed before named paragraphs of `script.md`, with captions and credits; listed again under Pictures and maps. The script's words are not touched. Images go in `public/img/<piece id>/`. Format at the head of `s1e01/figures.md` |
| `CORRECTION.md` | Only while a correction exists | `## CORRECTION_NOTICE` and/or `## CORRECTION_STATUS` |

Never copy `SIGNOFF.md`, `README.md` or `record.csv` here: this repository is public, and those are
working files. Episodes are ordered by folder name for the Previous and Next links.
