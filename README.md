# Site

The twoempires.org site. Plain static files. No build tool, no framework.
Node and Python are not installed on this machine, so none is used.
Structure agreed with Andika on 5 Dec 2026 (site structure doc in the project).

| Path | What it is |
|---|---|
| `public/` | What Netlify serves |
| `public/index.html` | Home: lede, stance line, latest piece, sign-up link, episode list |
| `public/about/index.html` | About page (final text from `handover/site/about.md`) |
| `public/subscribe/index.html` | Email sign-up (Kit form slot) and podcast links. Wording is a placeholder for Andika to approve |
| `public/corrections/index.html` | Corrections page (no entries yet) |
| `public/404.html` | Not found |
| `public/feed.xml` | Podcast feed, hand-built here (decided 5 Dec 2026). Channel only, no items |
| `templates/piece.html` | Piece page template for stage 10. Not served |
| `templates/season.html` | Season page template. Not served |
| `netlify.toml` | Publish folder `public`, headers |

## Addresses (permanent once published)

| Page | Address |
|---|---|
| Season episode | `/episodes/<piece id>/`, e.g. `/episodes/s1e01/` |
| Standalone piece (emergency slot) | `/notes/<name>/` |
| Season page | `/ar-rum/` for Season 1 |
| Start here, Atlas, guides | `/start/`, `/atlas/...`, `/guides/` - each built only once it has checked content from the project. No empty pages |

## Stage 10 (not before `SIGNOFF.md` exists)

From `handover/<piece>/`:

1. Copy `templates/piece.html` to `public/episodes/<piece id>/index.html`
   (or `public/notes/<name>/index.html`).
2. Fill the slots, word for word:

| Slot | From |
|---|---|
| `TITLE`, `SEASON_EPISODE`, `VERSES`, `CENTRAL_QUESTION` | `page.md` |
| `PASSAGE_ARABIC`, `ARABIC_SOURCE_LINK` | `page.md` |
| `PASSAGE_TRANSLATION`, `TRANSLATION_LINK` | `page.md` (link must be a page naming Khattab as translator) |
| `THEMES_NOTE` | `page.md` |
| `AUDIO_URL`, `PUBLISH_DATE`, `PUBLISH_DATE_ISO` | `page.md` (filled by Andika at stage 10) |
| `SCRIPT_HTML` | `script.md`, converted to HTML. Wrap its "Comparing notes" section in `<aside class="comparing">` and its "Reflection" section in `<section class="reflection">` |
| `SOURCES_HTML` | `record.csv`, the source column, as a list with links |
| `REVIEW_STATUS` | `SIGNOFF.md`, the review status line |
| `CORRECTION_NOTICE`, `CORRECTION_STATUS` | `CORRECTION.md`, only if it exists. Otherwise delete those two paragraphs |
| `PREV_*`, `NEXT_*` | The season's other published pages. Delete a side with no page |

3. Add the piece to the `LATEST` and `EPISODES` markers in `public/index.html`
   (and the season page once it exists).
4. Add an item between the `ITEMS` markers in `public/feed.xml`.
5. Run the link check: every internal link resolves, no `{{` left in the page.

## Not done yet

- Netlify site not created. Not deployed.
- Kit account not opened: the Subscribe page has an empty form slot.
- Podcast feed has no cover art, owner email or category. Needs Andika.
- Where the audio files are hosted is not decided.
