// Netlify build for twoempires.org (Decisions 34 and 39).
// Decision 39 (5 Dec 2026): the journal lives on Substack. While JOURNAL_URL is set, no journal
// pages are built here and the nav's Journal link goes to Substack. Set it to '' to build the
// on-site journal from content/journal/ again.
// Copies public/ to dist/, builds the homepage from content/homepage.md and templates/home.html,
// and adds the journal pages from content/journal/*.md
// (written in Pages CMS). Plain Node, no packages. Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'dist');
const POSTS = path.join(ROOT, 'content', 'journal');
const TPL = path.join(ROOT, 'templates');
const JOURNAL_URL = 'https://twoempires.substack.com/';
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function fail(msg) { console.error('BUILD FAILED: ' + msg); process.exit(1); }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Minimal front matter: one "key: value" per line, as Pages CMS writes it.
function parse(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) fail(`${path.basename(file)} has no front matter`);
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    else if (/^".*"$/.test(v)) v = JSON.parse(v);
    data[kv[1]] = v;
  }
  return { data, body: m[2].trim() };
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

// Preview for the journal index: the start of the post's own text, cut at a word.
// Nothing is rewritten. Short posts show in full.
function excerpt(html, maxWords = 45) {
  const text = html
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
  const words = text.split(' ');
  return words.length <= maxWords ? text : words.slice(0, maxWords).join(' ').replace(/[,;:\s]+$/, '') + '…';
}

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : (p.endsWith('.html') ? [p] : []);
  });
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(PUB, OUT);

// Homepage: the words come from content/homepage.md, the layout from templates/home.html.
// Markdown kept small on purpose: "# " title, "## " headings, paragraphs, [links](url), *italic*, **bold**.
// A heading in [square brackets] is a label for the author and is not shown.
function inline(t) {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, url) => `<a href="${url.replace(/"/g, '&quot;')}">${txt}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
function plain(t) {
  return t.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\*/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// YouTube: a line written ![caption](https://www.youtube.com/watch?v=ID "/img/poster.jpg") becomes the
// caption plus a poster that links to the video. A click swaps the poster for the player from
// youtube-nocookie.com, so nothing loads from YouTube until a visitor presses play. YT_SCRIPT goes once
// on each page that has a player.
function ytEmbed(line, where) {
  const yt = line.trim().match(/^!\[([^\]]*)\]\(https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:\s+"([^"]+)")?\)$/);
  if (!yt) return null;
  const [, cap, id, poster] = yt;
  if (poster && !fs.existsSync(path.join(ROOT, 'public', poster))) fail(`${where}: poster not found: public${poster}`);
  const img = poster ? `<img src="${poster.replace(/"/g, '&quot;')}" alt="" width="1280" height="720">` : '';
  return `<p class="listen">${inline(cap)}</p>\n<div class="yt"><a class="yt-play" href="https://www.youtube.com/watch?v=${id}" data-id="${id}" aria-label="Play the video: ${plain(cap)}">${img}<span class="yt-button" aria-hidden="true"></span></a></div>`;
}
const YT_SCRIPT = `\n<script>document.querySelectorAll('.yt-play').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+a.dataset.id+'?autoplay=1&rel=0';f.title=a.getAttribute('aria-label').replace(/^Play the video: /,'');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';a.parentNode.replaceChild(f,a);}));</script>`;
// Paragraphs, plus quotes: a block whose lines all start with ">" becomes a <blockquote>, one <p> per
// line; a last line that starts with "— " becomes the attribution (<footer>).
function blocks(s, cls) {
  const chunks = s.lines.join('\n').split(/\n\s*\n/).map(c => c.split('\n').map(l => l.trim()).filter(Boolean)).filter(c => c.length);
  // A block whose first line starts with Arabic letters (or a verse number such as "(2)" followed by Arabic)
  // is shown as Arabic (right to left, Arabic font), its lines joined into one paragraph;
  // a last line that starts with "— " becomes its source line.
  const AR = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return chunks.map(c => {
    // Audio: a line written ![caption](/audio/file.mp3) becomes a player with the caption above it.
    const au = c.length === 1 && c[0].match(/^!\[([^\]]*)\]\(([^)\s]+\.mp3)\)$/i);
    if (au) return `<p class="listen">${inline(au[1])}</p>\n<audio controls preload="metadata" src="${au[2].replace(/"/g, '&quot;')}">Your browser cannot play this audio. <a href="${au[2].replace(/"/g, '&quot;')}">Download the MP3</a>.</audio>`;
    // YouTube: see ytEmbed below.
    const yt = c.length === 1 && ytEmbed(c[0], 'homepage.md');
    if (yt) return yt + YT_SCRIPT;
    if (AR.test(c[0].replace(/^\(\d+\)\s*/, ''))) {
      const src = c.length > 1 && c.at(-1).startsWith('—') ? c.pop() : null;
      return `<p class="arabic" lang="ar" dir="rtl">${c.map(inline).join(' ')}</p>` + (src ? `\n<p class="attribution">${inline(src)}</p>` : '');
    }
    if (!c.every(l => l.startsWith('>'))) return `<p class="${cls}">${inline(c.join(' '))}</p>`;
    const ls = c.map(l => l.replace(/^>\s?/, ''));
    const attr = ls.length > 1 && ls.at(-1).startsWith('—') ? ls.pop() : null;
    return '<blockquote>' + ls.map(l => `<p>${inline(l)}</p>`).join('') + (attr ? `<footer>${inline(attr)}</footer>` : '') + '</blockquote>';
  });
}
function buildHome() {
  const src = path.join(ROOT, 'content', 'homepage.md');
  const raw = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const sections = [];
  for (const line of raw.split('\n')) {
    const h = line.match(/^(#{1,2})\s+(.*?)\s*$/);
    if (h) { sections.push({ level: h[1].length, heading: h[2], lines: [] }); continue; }
    if (!sections.length) { if (line.trim()) fail('homepage.md: text before the "# " title line'); continue; }
    sections.at(-1).lines.push(line);
  }
  // "## How it works" is optional (removed from the homepage on 5 Dec 2026). The other four stay required.
  const names = '"# title", ["## How it works",] "## Episodes", "## Follow the series", "## [Under the sign-up box]", "## [Last line]"';
  if (sections.length === 5 && sections[1].heading !== 'How it works') sections.splice(1, 0, { level: 2, heading: '[How it works]', lines: [] });
  if (sections.length !== 6 || sections[0].level !== 1 || sections.slice(1).some(s => s.level !== 2))
    fail(`homepage.md must have one "# " title and these "## " headings, in this order: ${names}. Found ${sections.length - (sections[1]?.heading === '[How it works]' ? 1 : 0)} heading(s).`);
  const paras = s => s.lines.join('\n').split(/\n\s*\n/).map(p => p.split('\n').map(l => l.trim()).join(' ').trim()).filter(Boolean);
  const hidden = h => /^\[.*\]$/.test(h);
  const shown = h => h.replace(/^\[(.*)\]$/, '$1');
  const [top, how, eps, follow, under, last] = sections;
  const lede = paras(top);
  if (!top.heading || !lede.length) fail('homepage.md: the "# " title needs a heading and an introduction paragraph under it');
  const h2 = (s, attr = '') => hidden(s.heading) ? [] : [`<h2${attr}>${inline(s.heading)}</h2>`];
  const slots = {
    DESCRIPTION: plain(lede[0]),
    // A title in [square brackets] stays on the page for search engines and screen readers, but is not shown.
    H1: hidden(top.heading) ? `<h1 class="visually-hidden">${inline(shown(top.heading))}</h1>` : `<h1>${inline(top.heading)}</h1>`,
    LEDE: [`<p class="lede">${inline(lede[0])}</p>`, ...lede.slice(1).map(p => `<p>${inline(p)}</p>`)].join('\n'),
    HOW_IT_WORKS: [...h2(how), ...paras(how).map(p => `<p>${inline(p)}</p>`)].join('\n'),
    EPISODES_HEADING: h2(eps).join(''),
    EPISODES_NOTE: blocks(eps, 'empty').map(b => b + '\n').join(''),
    // The sign-up section is left out when it has no text (11 Dec 2026).
    FOLLOW: paras(follow).length ? ['<section class="signup"' + (hidden(follow.heading) ? '>' : ' aria-labelledby="signup">'), ...h2(follow, ' id="signup"'), ...paras(follow).map(p => `<p>${inline(p)}</p>`), '</section>'].join('\n') : '',
    UNDER_SIGNUP: paras(under).map(p => `<p>${inline(p)}</p>\n`).join(''),
    LAST_LINE: paras(last).map(p => `<p class="links">${inline(p)}</p>`).join('\n'),
  };
  let html = fs.readFileSync(path.join(TPL, 'home.html'), 'utf8');
  for (const [k, v] of Object.entries(slots)) html = html.replaceAll(`{{${k}}}`, () => v);
  if (html.includes('{{')) fail('homepage: unfilled {{ slot in templates/home.html');
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  console.log('built: homepage from content/homepage.md');
}
buildHome();

const files = JOURNAL_URL ? [] : fs.existsSync(POSTS) ? fs.readdirSync(POSTS).filter(f => f.endsWith('.md') && f.toLowerCase() !== 'readme.md') : [];
const posts = [];
for (const f of files) {
  const { data, body } = parse(path.join(POSTS, f));
  if (String(data.draft).toLowerCase() === 'true') { console.log(`draft, skipped: ${f}`); continue; }
  const slug = f.replace(/\.md$/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) fail(`${f}: file name must be lowercase letters, numbers and hyphens`);
  if (!data.title) fail(`${f}: no title`);
  const d = (data.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!d) fail(`${f}: date must look like 2026-12-05`);
  if (!body) fail(`${f}: empty post`);
  posts.push({ slug, title: data.title, iso: `${d[1]}-${d[2]}-${d[3]}`, date: `${+d[3]} ${MONTHS[+d[2] - 1]} ${d[1]}`, body });
}
posts.sort((a, b) => b.iso.localeCompare(a.iso) || a.title.localeCompare(b.title));

if (posts.length) {
  const postTpl = fs.readFileSync(path.join(TPL, 'journal-post.html'), 'utf8');
  for (const p of posts) {
    const html = postTpl
      .replaceAll('{{TITLE}}', esc(p.title))
      .replaceAll('{{PUBLISH_DATE_ISO}}', p.iso)
      .replaceAll('{{PUBLISH_DATE}}', p.date)
      .replace('{{BODY_HTML}}', () => p.body);
    if (html.includes('{{')) fail(`${p.slug}: unfilled {{ slot`);
    fs.mkdirSync(path.join(OUT, 'journal', p.slug), { recursive: true });
    fs.writeFileSync(path.join(OUT, 'journal', p.slug, 'index.html'), html);
  }
  const list = posts.map(p => `<li class="journal-card">
<p class="meta"><time datetime="${p.iso}">${p.date}</time></p>
<h2><a href="/journal/${p.slug}/">${esc(p.title)}</a></h2>
<p class="excerpt">${esc(excerpt(p.body))}</p>
<p class="more"><a href="/journal/${p.slug}/" aria-label="Read ${esc(p.title)}">Read more</a></p>
</li>`).join('\n');
  const idx = fs.readFileSync(path.join(TPL, 'journal-index.html'), 'utf8')
    .replace(/(<!-- POSTS:START[\s\S]*?-->)[\s\S]*?(<!-- POSTS:END -->)/, (_, a, b) => `${a}\n${list}\n${b}`);
  fs.writeFileSync(path.join(OUT, 'journal', 'index.html'), idx);
}
// Essay pages (scaling setup, 9 Dec 2026): each folder content/episodes/<id>/ holds the signed
// handover files page.md, script.md and sources.md, copied word for word. The page is built from
// templates/piece.html into /episodes/<id>/. See content/episodes/README.md.
function slotsOf(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const out = {};
  let key = null;
  for (const line of raw.split('\n')) {
    const h = line.match(/^##\s+([A-Z_]+)\s*$/);
    if (h) { key = h[1]; out[key] = []; continue; }
    if (/^#\s/.test(line)) { key = null; continue; }
    if (key) out[key].push(line);
  }
  for (const k of Object.keys(out)) out[k] = out[k].join('\n').trim();
  return out;
}
function paragraphs(text) {
  return text.split(/\n\s*\n/).map(p => p.split('\n').map(l => l.trim()).join(' ').trim()).filter(Boolean);
}
// figures.md (optional, 15 Dec 2026): pictures and maps for the essay page, added at the site. Each
// "## " heading is the first words of the script.md paragraph the figure goes before; "## NOTES" is
// the closing note of the Pictures and maps list. See the head of content/episodes/s1e01/figures.md.
function figuresOf(file, id) {
  const where = `content/episodes/${id}/figures.md`;
  const figs = []; let fig = null, img = null, notes = null;
  for (const raw of fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const h = line.match(/^##\s+(.*)$/);
    if (h) {
      img = null;
      if (h[1] === 'NOTES') { fig = null; notes = []; continue; }
      notes = null; fig = { before: h[1], images: [] }; figs.push(fig); continue;
    }
    if (notes && line) { notes.push(line); continue; }
    if (!fig || !line) continue;
    const kv = line.match(/^(layout|caption|image|alt|label|credit):\s*(.*)$/);
    if (!kv) fail(`${where}: under "${fig.before}", a line must start with layout:, caption:, image:, alt:, label: or credit:`);
    const [, k, v] = kv;
    if (k === 'image') {
      if (!fs.existsSync(path.join(PUB, v))) fail(`${where}: image not found: public${v}`);
      img = { src: v }; fig.images.push(img);
    } else if (k === 'layout' || k === 'caption') fig[k] = v;
    else if (!img) fail(`${where}: "${k}:" must follow an image: line`);
    else img[k] = v;
  }
  for (const f of figs) {
    if (!f.images.length) fail(`${where}: "${f.before}" has no image`);
    if (!['right', 'pair', 'wide'].includes(f.layout || '')) fail(`${where}: "${f.before}" needs layout: right, pair or wide`);
    for (const i of f.images) if (!i.alt) fail(`${where}: ${i.src} has no alt:`);
  }
  return { figs, notes: notes ? notes.join(' ') : '' };
}
function figureHtml(f) {
  const item = i => {
    const svg = i.src.endsWith('.svg');
    const img = `<a href="${esc(i.src)}"><img src="${esc(i.src)}" alt="${esc(i.alt)}" loading="lazy"${svg ? ' class="map"' : ''}></a>`;
    const text = [i.label && inline(i.label), i.credit && `<span class="credit">${inline(i.credit)}</span>`].filter(Boolean).join(' ');
    return f.images.length > 1 ? `<figure>${img}${text ? `<figcaption>${text}</figcaption>` : ''}</figure>` : { img, text };
  };
  if (f.images.length > 1)
    return `<figure class="fig fig-${f.layout}"><div class="fig-row">${f.images.map(item).join('')}</div>` +
      (f.caption ? `<figcaption>${inline(f.caption)}</figcaption>` : '') + '</figure>';
  const { img, text } = item(f.images[0]);
  const cap = [f.caption && inline(f.caption), text].filter(Boolean).join(' ');
  return `<figure class="fig fig-${f.layout}">${img}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
}
function picturesHtml(fg) {
  const items = fg.figs.flatMap(f => f.images).filter(i => i.credit)
    .map(i => `<li>${inline(i.label || i.alt)} ${inline(i.credit)}</li>`);
  return (items.length ? `<ul>\n${items.join('\n')}\n</ul>\n` : '') + (fg.notes ? `<p>${inline(fg.notes)}</p>` : '');
}
// script.md: paragraphs; "### Comparing notes" opens the aside, closed at <!-- comparing-notes:end -->;
// "### Reflection" opens the reflection section, closed at the end. The spoken closing line
// (between <!-- closing-line:start --> and <!-- closing-line:end -->) is left out: the template
// carries the written line.
function scriptHtml(md, id, figs = []) {
  const placed = new Set();
  const src = md.replace(/\r\n/g, '\n').replace(/<!-- closing-line:start -->[\s\S]*?<!-- closing-line:end -->/, '');
  const out = [];
  let open = null;
  const close = () => { if (open) out.push(open === 'aside' ? '</aside>' : '</section>'); open = null; };
  for (const chunk of src.split(/\n\s*\n/).map(c => c.trim()).filter(Boolean)) {
    if (chunk === '<!-- comparing-notes:end -->') { if (open === 'aside') close(); continue; }
    if (/^<!--[\s\S]*-->$/.test(chunk)) continue;
    const h = chunk.match(/^###\s+(.*)$/);
    if (h) {
      close();
      if (/^comparing notes$/i.test(h[1])) { out.push('<aside class="comparing" aria-label="Comparing notes">'); open = 'aside'; }
      else if (/^reflection$/i.test(h[1])) { out.push('<section class="reflection">'); open = 'section'; }
      else fail(`episodes/${id}/script.md: unknown heading "${h[1]}" (only "Comparing notes" and "Reflection")`);
      out.push(`<h3>${inline(h[1])}</h3>`);
      continue;
    }
    if (/^#/.test(chunk)) fail(`episodes/${id}/script.md: only "### " headings are allowed`);
    for (const f of figs) if (chunk.startsWith(f.before)) { out.push(figureHtml(f)); placed.add(f); }
    out.push(`<p>${inline(chunk.split('\n').map(l => l.trim()).join(' '))}</p>`);
  }
  close();
  for (const f of figs) if (!placed.has(f)) fail(`content/episodes/${id}/figures.md: no paragraph of script.md starts with "${f.before}"`);
  return out.join('\n');
}
// sources.md: "### " headings, "- " lists, paragraphs.
function sourcesHtml(md) {
  const out = [];
  for (const chunk of md.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(c => c.trim()).filter(Boolean)) {
    const h = chunk.match(/^###\s+(.*)$/);
    if (h) { out.push(`<h3>${inline(h[1])}</h3>`); continue; }
    const lines = chunk.split('\n');
    if (lines.every(l => l.startsWith('- '))) {
      out.push('<ul>', ...lines.map(l => `<li>${inline(l.slice(2).trim())}</li>`), '</ul>');
    } else out.push(`<p>${inline(lines.map(l => l.trim()).join(' '))}</p>`);
  }
  return out.join('\n');
}
// related-passages.md (optional): other verses that bear on the passage, each with its label. Same
// marks as sources.md. A first "### Related passages" heading is dropped (the template has the
// heading), and a paragraph that is one **bold** line becomes a sub-heading.
function relatedHtml(md) {
  const body = md.replace(/\r\n/g, '\n').replace(/^\s*###\s+Related passages\s*\n/i, '');
  return sourcesHtml(body).replace(/^<p><strong>([^<]+)<\/strong><\/p>$/gm, '<h3>$1</h3>');
}
function buildEpisodes() {
  const dir = path.join(ROOT, 'content', 'episodes');
  if (!fs.existsSync(dir)) return buildEpisodeList([]);
  const ids = fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort();
  const eps = ids.map(id => {
    if (!/^[a-z0-9-]+$/.test(id)) fail(`content/episodes/${id}: folder name must be lowercase letters, numbers and hyphens`);
    if (fs.existsSync(path.join(PUB, 'episodes', id))) fail(`episode ${id} is both in content/episodes/ and in public/episodes/; keep one`);
    const at = f => path.join(dir, id, f);
    for (const f of ['page.md', 'script.md', 'sources.md']) if (!fs.existsSync(at(f))) fail(`content/episodes/${id}: ${f} is missing`);
    return { id, slots: slotsOf(at('page.md')), at };
  });
  const tpl = fs.readFileSync(path.join(TPL, 'piece.html'), 'utf8');
  eps.forEach((ep, i) => {
    const s = ep.slots, id = ep.id;
    const need = ['TITLE', 'SEASON_EPISODE', 'VERSES', 'CENTRAL_QUESTION', 'PASSAGE_ARABIC', 'ARABIC_SOURCE_LINK',
      'PASSAGE_TRANSLATION', 'TRANSLATION_LINK', 'THEMES_NOTE', 'AUDIO_URL', 'PUBLISH_DATE', 'PUBLISH_DATE_ISO', 'REVIEW_STATUS'];
    for (const k of need) if (!s[k] || /^\(to be filled/i.test(s[k])) fail(`content/episodes/${id}/page.md: ${k} is empty`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.PUBLISH_DATE_ISO)) fail(`content/episodes/${id}/page.md: PUBLISH_DATE_ISO must look like 2026-12-08`);
    // Status line (17 Dec 2026): one sentence, "Reviewed by the author, [date]." Nothing follows the date.
    if (!/^Reviewed by the author, \d{1,2} [A-Z][a-z]+ \d{4}\.$/.test(s.REVIEW_STATUS))
      fail(`content/episodes/${id}/page.md: REVIEW_STATUS must read "Reviewed by the author, [date]." and nothing more`);
    const fg = fs.existsSync(ep.at('figures.md')) ? figuresOf(ep.at('figures.md'), id) : { figs: [], notes: '' };
    const lines = t => t.split('\n').map(l => inline(l.trim())).filter(Boolean).join('<br>\n');
    const vals = {
      TITLE: esc(s.TITLE), CENTRAL_QUESTION: inline(s.CENTRAL_QUESTION), SEASON_EPISODE: inline(s.SEASON_EPISODE),
      VERSES: inline(s.VERSES), PUBLISH_DATE: esc(s.PUBLISH_DATE), PUBLISH_DATE_ISO: s.PUBLISH_DATE_ISO,
      AUDIO_URL: esc(s.AUDIO_URL), PASSAGE_ARABIC: lines(s.PASSAGE_ARABIC), ARABIC_SOURCE_LINK: inline(s.ARABIC_SOURCE_LINK),
      PASSAGE_TRANSLATION: lines(s.PASSAGE_TRANSLATION), TRANSLATION_LINK: inline(s.TRANSLATION_LINK),
      THEMES_NOTE: inline(s.THEMES_NOTE), REVIEW_STATUS: inline(s.REVIEW_STATUS),
      // Optional (17 Dec 2026): "## CONTEXT" in page.md, a few sentences shown above the question here and on the Episodes page card.
      CONTEXT_HTML: s.CONTEXT ? `<p class="context"><span class="label">The context</span> ${inline(s.CONTEXT)}</p>` : '',
      SCRIPT_HTML: scriptHtml(fs.readFileSync(ep.at('script.md'), 'utf8'), id, fg.figs),
      SOURCES_HTML: sourcesHtml(fs.readFileSync(ep.at('sources.md'), 'utf8')),
    };
    let html = tpl.replace(/<head>/, '<head>').replace('{{TITLE}} · Between', `${vals.TITLE} · Between`)
      .replace('content="{{CENTRAL_QUESTION}}"', `content="${esc(s.CENTRAL_QUESTION)}"`);
    // Optional section (15 Dec 2026): the Pictures and maps list from figures.md, dropped when there is none.
    // The video in page.md shows on the Episodes page card only, not on the essay page (15 Dec 2026).
    if (fg.figs.length) vals.PICTURES_HTML = picturesHtml(fg);
    else html = html.replace(/\n<section class="pictures"[\s\S]*?<\/section>\n/, '\n');
    // Optional section: Related passages from related-passages.md, dropped when the essay has none.
    if (fs.existsSync(ep.at('related-passages.md'))) vals.RELATED_HTML = relatedHtml(fs.readFileSync(ep.at('related-passages.md'), 'utf8'));
    else html = html.replace(/\n<section class="related"[\s\S]*?<\/section>\n/, '\n');
    // Optional paragraphs: kept only when their slot has text.
    const cor = fs.existsSync(ep.at('CORRECTION.md')) ? slotsOf(ep.at('CORRECTION.md')) : {};
    const optional = { CORRECTION_NOTICE: cor.CORRECTION_NOTICE, REVISION_NOTE: s.REVISION_NOTE, CORRECTION_STATUS: cor.CORRECTION_STATUS };
    for (const [k, v] of Object.entries(optional)) {
      if (v) vals[k] = inline(v);
      else html = html.replace(new RegExp(`\\n?<p class="[^"]*"[^>]*>\\{\\{${k}\\}\\}</p>`), '');
    }
    // Pager: the season's other episodes in this folder, by id. A side with no page is dropped.
    const prev = eps[i - 1], next = eps[i + 1];
    if (!prev && !next) html = html.replace(/\n<nav class="pager"[\s\S]*?<\/nav>\n/, '\n');
    else {
      if (prev) Object.assign(vals, { PREV_URL: `/episodes/${prev.id}/`, PREV_TITLE: esc(prev.slots.TITLE) });
      else html = html.replace(/\n<a class="prev"[^\n]*/, '');
      if (next) Object.assign(vals, { NEXT_URL: `/episodes/${next.id}/`, NEXT_TITLE: esc(next.slots.TITLE) });
      else html = html.replace(/\n<a class="next"[^\n]*/, '');
    }
    // The template's working notes are not served.
    html = html.replace(/\n?<!--(?! SITE_NAV| SITE_FOOTER| NAV_JOURNAL)[\s\S]*?-->/g, '');
    html = html.replace(/<main id="main">\n+/, '<main id="main">\n').replace(/\n{3,}/g, '\n\n');
    for (const [k, v] of Object.entries(vals)) html = html.replaceAll(`{{${k}}}`, () => v);
    if (html.includes('{{')) fail(`episode ${id}: unfilled {{ slot`);
    fs.mkdirSync(path.join(OUT, 'episodes', id), { recursive: true });
    fs.writeFileSync(path.join(OUT, 'episodes', id, 'index.html'), html);
    console.log(`built: episode ${id} from content/episodes/${id}/`);
  });
  buildEpisodeList(eps);
}
// Episodes page (11 Dec 2026): /episodes/ lists every episode in content/episodes/, grouped by season,
// newest first, from templates/episodes.html. The homepage is a separate page. Add a season here
// before its first episode goes in content/episodes/.
const SEASONS = { 1: { name: 'Season one: ar-Rum', url: '/ar-rum/' } };
function buildEpisodeList(eps) {
  const bySeason = new Map();
  for (const ep of eps) {
    const s = ep.slots, m = s.SEASON_EPISODE.match(/^Season (\d+), Episode (\d+)$/);
    if (!m) fail(`content/episodes/${ep.id}/page.md: SEASON_EPISODE must look like "Season 1, Episode 1"`);
    if (!SEASONS[m[1]]) fail(`season ${m[1]} has no name yet: add it to SEASONS in build.mjs`);
    if (!bySeason.has(+m[1])) bySeason.set(+m[1], []);
    bySeason.get(+m[1]).push({ ...ep, n: +m[2] });
  }
  // Optional video: "## VIDEO" in page.md holds one YouTube line (as on the homepage), and "## VIDEO_NOTE"
  // the disclosure line shown under the player. A video without its note stops the build.
  // Optional short: "## SHORT" and "## SHORT_NOTE", the same two lines for a short video on the episode's
  // passage. It is shown on the card above the full episode video.
  let anyVideo = false;
  const short = ep => {
    if (!ep.slots.SHORT) return '';
    const v = ytEmbed(ep.slots.SHORT, `content/episodes/${ep.id}/page.md SHORT`);
    if (!v) fail(`content/episodes/${ep.id}/page.md: SHORT must be one line like ![caption](https://youtu.be/ID "/img/poster.jpg")`);
    if (!ep.slots.SHORT_NOTE) fail(`content/episodes/${ep.id}/page.md: SHORT needs a SHORT_NOTE (the synthetic voice and presenter line)`);
    anyVideo = true;
    return `\n${v}\n<p class="video-note">${inline(ep.slots.SHORT_NOTE)}</p>`;
  };
  const video = ep => {
    if (!ep.slots.VIDEO) return short(ep);
    const v = ytEmbed(ep.slots.VIDEO, `content/episodes/${ep.id}/page.md VIDEO`);
    if (!v) fail(`content/episodes/${ep.id}/page.md: VIDEO must be one line like ![caption](https://youtu.be/ID "/img/poster.jpg")`);
    if (!ep.slots.VIDEO_NOTE) fail(`content/episodes/${ep.id}/page.md: VIDEO needs a VIDEO_NOTE (the synthetic voice and presenter line)`);
    anyVideo = true;
    return `${short(ep)}\n${v}\n<p class="video-note">${inline(ep.slots.VIDEO_NOTE)}</p>`;
  };
  const html = [...bySeason.keys()].sort((a, b) => b - a).map(n => {
    const season = SEASONS[n];
    const cards = bySeason.get(n).sort((a, b) => b.n - a.n).map(ep => {
      const s = ep.slots, url = `/episodes/${ep.id}/`;
      return `<li class="episode-card">
<p class="meta">${inline(s.SEASON_EPISODE)} · ${inline(s.VERSES)} · <time datetime="${s.PUBLISH_DATE_ISO}">${esc(s.PUBLISH_DATE)}</time></p>
<h3><a href="${url}">${esc(s.TITLE)}</a></h3>
${s.CONTEXT ? `<p class="context"><span class="label">The context</span> ${inline(s.CONTEXT)}</p>\n` : ''}<p class="question"><span class="label">The question</span> ${inline(s.CENTRAL_QUESTION)}</p>${video(ep)}
<p class="status">${inline(s.REVIEW_STATUS)}</p>
<p class="more"><a href="${url}" aria-label="Read ${esc(s.TITLE)}">Read the essay</a></p>
</li>`;
    }).join('\n');
    return `<section aria-labelledby="season-${n}">
<h2 class="season-title" id="season-${n}"><a href="${season.url}">${esc(season.name)}</a></h2>
<ul class="episode-list">
${cards}
</ul>
</section>`;
  }).join('\n');
  fs.mkdirSync(path.join(OUT, 'episodes'), { recursive: true });
  let page = fs.readFileSync(path.join(TPL, 'episodes.html'), 'utf8');
  page = page.replace(/<!-- EPISODES_LIST[\s\S]*?-->/, () => html || '<p class="empty">The first episode is coming soon.</p>');
  if (anyVideo) page = page.replace('</main>', () => YT_SCRIPT.trim() + '\n</main>');
  fs.writeFileSync(path.join(OUT, 'episodes', 'index.html'), page);
  console.log(`built: episodes page with ${eps.length} episode(s)`);
}
buildEpisodes();

// Shared menu and footer (scaling setup, 9 Dec 2026): every page carries <!-- SITE_NAV --> and
// <!-- SITE_FOOTER -->, filled here from partials/nav.html and partials/footer.html, so a menu
// change is one edit. The menu link whose address is the longest start of the page's address is
// marked as the current page. The homepage has no menu link of its own (the site name links to it).
const NAV = fs.readFileSync(path.join(ROOT, 'partials', 'nav.html'), 'utf8').trim();
const FOOTER = fs.readFileSync(path.join(ROOT, 'partials', 'footer.html'), 'utf8').trim();
const navLinks = [...NAV.matchAll(/<a href="([^"]+)">/g)].map(m => m[1]);
for (const f of htmlFiles(OUT)) {
  let s = fs.readFileSync(f, 'utf8');
  if (!s.includes('<!-- SITE_NAV -->') && !s.includes('<!-- SITE_FOOTER -->')) continue;
  const rel = path.relative(OUT, f).split(path.sep).join('/');
  const url = '/' + rel.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  const cur = navLinks.filter(h => h === url || (h !== '/' && url.startsWith(h))).sort((a, b) => b.length - a.length)[0];
  const nav = cur ? NAV.replace(`<a href="${cur}">`, `<a href="${cur}" aria-current="page">`) : NAV;
  s = s.replace('<!-- SITE_NAV -->', () => nav).replace('<!-- SITE_FOOTER -->', () => FOOTER);
  fs.writeFileSync(f, s);
}
console.log('built: shared menu and footer from partials/');

// Journal link in the nav: Substack if set, else the on-site journal once a post exists.
const navHref = JOURNAL_URL || (posts.length ? '/journal/' : '');
if (navHref) {
  for (const f of htmlFiles(OUT)) {
    const s = fs.readFileSync(f, 'utf8');
    if (s.includes('<!-- NAV_JOURNAL -->')) fs.writeFileSync(f, s.replace('<!-- NAV_JOURNAL -->', `<a href="${navHref}">Journal</a>`));
  }
}
console.log(JOURNAL_URL ? `built: journal links go to ${JOURNAL_URL}` : `built: ${posts.length} journal post(s) published`);
