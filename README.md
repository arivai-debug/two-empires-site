# Site

The twoempires.org site. Plain static files. No build tool, no framework.
Node and Python are not installed on this machine, so
none is used.

| Path | What it is |
|---|---|
| `public/` | What Netlify serves |
| `public/index.html` | Home page and episode list (empty) |
| `public/about/index.html` | About page (final text from `handover/site/about.md`) |
| `public/corrections/index.html` | Corrections page (stub, no entries) |
| `public/feed.xml` | Podcast feed, channel only, no items |
| `templates/piece.html` | Piece page template for Stage 10. Not served |
| `netlify.toml` | Publish folder `public`, headers |

## Stage 10 (not before `SIGNOFF.md` exists)

Fill the `{{...}}` slots in `templates/piece.html` from `handover/<piece>/`,
save as `public/episodes/<piece>/index.html`, add a list item between the
`EPISODES` markers in `index.html`, add an item between the `ITEMS` markers
in `feed.xml`. Copy text as it is. The review status line comes word for
word from `SIGNOFF.md`.

## Not done yet

- Netlify site not created. Not deployed.
- Podcast feed has no cover art, owner email or category. Needs Andika.
- Audio hosting for episode enclosures not decided.
