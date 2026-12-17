# Site

The twoempires.org site. Plain static files, no framework. One small build step
(`build.mjs`, plain Node, no packages) runs on Netlify, not on this machine: it copies
`public/` to `dist/`, builds the homepage from `content/homepage.md`, builds each essay page from
`content/episodes/<piece id>/`, and fills the shared menu and footer from `partials/` into every page. Node is not installed here.
Structure agreed with the author on 5 Dec 2026 (site structure doc in the project).

| Path | What it is |
|---|---|
| `public/` | The hand-built pages. Copied as they are into `dist/`, which Netlify serves |
| `build.mjs` | Netlify build: `public/` plus journal posts into `dist/`. Fails, and keeps the old deploy live, if a post has no title, no date or an empty body |
| `.pages.yml` | Pages CMS config: the Journal editor at app.pagescms.org |
| `content/journal/*.md` | Journal posts, written in Pages CMS. `draft: true` means saved, not published |
| `content/homepage.md` | Homepage words, in Markdown. The author edits this file by hand. The note at its top says what can change |
| `partials/nav.html`, `partials/footer.html` | The top menu and the footer, once for the whole site. Every page carries `<!-- SITE_NAV -->` and `<!-- SITE_FOOTER -->` instead of its own copy; `build.mjs` fills them and marks the current menu link. A menu change is one edit here |
| `content/episodes/<piece id>/` | One essay page: `page.md`, `script.md`, `sources.md` from the signed handover, word for word, plus `CORRECTION.md` if a correction is open. See `content/episodes/README.md`. A folder here is published on the next deploy |
| `templates/episodes.html` | Episodes page layout (11 Dec 2026). `build.mjs` fills it with every episode in `content/episodes/`, grouped by season, newest first, into `dist/episodes/index.html`. Season names are in `SEASONS` in `build.mjs` |
| `templates/home.html` | Homepage layout (head, nav, badge, an "All episodes" link, footer; no episode list since 11 Dec 2026; no wadi sketch since 11 Dec 2026, the reading video took its place). `build.mjs` fills it from `content/homepage.md` into `dist/index.html`. There is no `public/index.html` |
| `public/about/index.html` | About page (final text from `website/about.md` (in the author's local folder)) |
| `public/subscribe/index.html` | Email sign-up (Kit form slot) and podcast links. Wording is a placeholder for the author to approve |
| `public/corrections/index.html` | Corrections page (no entries yet) |
| `public/404.html` | Not found |
| `public/feed.xml` | Podcast feed, hand-built here (decided 5 Dec 2026). Channel only, no items |
| `public/img/`, `public/favicon.ico` | Artwork (5 Dec 2026): `podcast-cover.jpg` (3000×3000, named in `feed.xml`), `share.jpg` (1200×630, the `og:image` on every page), tab icons. Sources and other sizes are in `../artwork/` |
| `templates/piece.html` | Essay page template. `build.mjs` fills it from `content/episodes/<piece id>/`. Not served itself |
| `templates/season.html` | Season page template. Not served |
| `templates/journal-index.html` | Journal index, filled by `build.mjs`. Built only once a post is published. Intro wording is a placeholder for the author |
| `templates/journal-post.html` | Journal post template, filled by `build.mjs` |
| `netlify.toml` | Build command `node build.mjs`, publish folder `dist`, headers |

## Addresses (permanent once published)

| Page | Address |
|---|---|
| Episodes (all episodes; the menu's Episodes link) | `/episodes/` |
| Homepage (the site name links to it; no menu item) | `/` |
| Season episode | `/episodes/<piece id>/`, e.g. `/episodes/s1e01/` |
| Standalone piece (emergency slot) | `/notes/<name>/` |
| Season page | `/ar-rum/` for Season 1 |
| Journal (informal notes, Decision 34) | `/journal/`, posts at `/journal/<name>/` |
| Before the Qur'an (the plan's Start here page, Decision 41) | `/before-the-quran/` |
| Atlas | `/atlas/`, with `/atlas/maps/`, `/atlas/timeline/`, `/atlas/glossary/`, `/atlas/sources/` (Who's who of sources) |
| Guides (season discussion guides) | `/guides/` |

Decision 42 (6 Dec 2026): every planned page is on the site now as a placeholder, even with no content:
Before the Qur'an, the four Atlas pages and the Atlas index, `/ar-rum/` and `/guides/`. Each placeholder
carries `<meta name="robots" content="noindex">`; remove that line when the page's real content is
published. Placeholder wording is the author's to approve. Real content follows the project's review rules.
`/ar-rum/` is a placeholder in `public/`; at the season's launch it is replaced from `templates/season.html`.
Menu on every page: Episodes, Before the Qur'an, Atlas, Words, Journal, About, Subscribe. Footer: Season one,
Guides, Corrections, email. Both live in `partials/`; a new page carries `<!-- SITE_NAV -->` and `<!-- SITE_FOOTER -->`.

## Stage 10 (not before `SIGNOFF.md` exists)

From `essays/<piece id>/handover/` in the author's local folder (the same path as in the project files):

1. Create `content/episodes/<piece id>/` and copy `page.md`, `script.md` (the page form) and `sources.md`
   into it, word for word. Copy `related-passages.md` and `CORRECTION.md` too if they exist. Never copy `SIGNOFF.md`, `README.md`
   or `record.csv`: they are working files and this repository is public.
2. In the copied `page.md`, fill `PUBLISH_DATE` and `PUBLISH_DATE_ISO`, and add a `## REVIEW_STATUS`
   heading with the status line, which is one sentence: "Reviewed by the author, [date]." with the sign-off
   date from `SIGNOFF.md` (since 17 Dec 2026 nothing follows the date). An optional `## CONTEXT` heading
   holds a few sentences shown above the question, on the essay page and on the Episodes page card. Copy the audio to `public/audio/<piece id>.mp3`.
   `build.mjs` builds the page: the script's "Comparing notes" and "Reflection" sections are wrapped,
   the spoken closing line is left out (the template carries the written line), the revision note,
   correction paragraphs and the season pager appear only when they have content. The build fails,
   and the old deploy stays live, if a slot is empty or the status line is not in its fixed form.
3. Add the piece to the episode list on `public/ar-rum/index.html` (until that page is replaced
   from `templates/season.html`). Leave `content/homepage.md` as it is: the text under
   `## Episodes` (the homepage reading, the Arabic and the quote) stays after the first
   episode (decided by the author, 8 Dec 2026).
   The Episodes page (`/episodes/`) needs no hand edit: the build lists the new folder there.
   The homepage has no episode list (11 Dec 2026): it links to `/episodes/`.
4. Add an item between the `ITEMS` markers in `public/feed.xml`.
5. Run `node build.mjs` and the link check: every internal link resolves, no `{{` left in the page.

## Substack (Decision 39, 5 Dec 2026)

The journal and the email list moved to Substack: https://twoempires.substack.com/

- `build.mjs` has `JOURNAL_URL` set. While it is set, no journal pages are built, and the
  `<!-- NAV_JOURNAL -->` marker becomes a Journal link to Substack on every page.
- `netlify.toml` redirects `/journal` and `/journal/*` to the Substack.
- The Subscribe page links to the Substack sign-up. There is no Kit form.
- `.pages.yml`, `content/journal/` and the two journal templates are kept but unused.
  The section below describes the on-site journal as it was, in case of a return.

## Journal (Decision 34)

The author writes posts in Pages CMS (app.pagescms.org, signed in with GitHub). Each save is a
commit to `content/journal/`, and Netlify rebuilds. Nothing to do here by hand.

- Every page in `public/` and the piece and season templates carry `<!-- NAV_JOURNAL -->`
  after the Episodes link. `build.mjs` turns it into the Journal link once one post is
  published, and leaves it as an invisible comment before that. Keep the marker on new pages.
- Post wording is the author's. Claude Code does not edit posts.

## Not done yet

- Kit account not opened: the Subscribe page has an empty form slot.
- Podcast feed: owner email (it will be hello@twoempires.org) and category are not set.
- Audio hosting was decided on 8 Dec 2026 (decision 48): episode audio is served from this site at `/audio/<piece id>.mp3`. The feed entry for an episode is still to be written at stage 10.

## Notes moved from page comments

- The About page text and the homepage lede come from `website/about.md` (in the author's local folder). Do not edit the wording on the pages.
- Homepage wording lives in `content/homepage.md` (5 Dec 2026) and is the author's. Claude Code changes it only when the author asks.
- The Subscribe page wording and the Journal index intro (`templates/journal-index.html`) are placeholders. The author has yet to approve them.
