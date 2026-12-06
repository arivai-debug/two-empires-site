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
    H1: inline(top.heading),
    LEDE: [`<p class="lede">${inline(lede[0])}</p>`, ...lede.slice(1).map(p => `<p>${inline(p)}</p>`)].join('\n'),
    HOW_IT_WORKS: [...h2(how), ...paras(how).map(p => `<p>${inline(p)}</p>`)].join('\n'),
    EPISODES_HEADING: inline(shown(eps.heading)),
    EPISODES_NOTE: blocks(eps, 'empty').map(b => b + '\n').join(''),
    FOLLOW: [...h2(follow, ' id="signup"'), ...paras(follow).map(p => `<p>${inline(p)}</p>`)].join('\n'),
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
// Journal link in the nav: Substack if set, else the on-site journal once a post exists.
const navHref = JOURNAL_URL || (posts.length ? '/journal/' : '');
if (navHref) {
  for (const f of htmlFiles(OUT)) {
    const s = fs.readFileSync(f, 'utf8');
    if (s.includes('<!-- NAV_JOURNAL -->')) fs.writeFileSync(f, s.replace('<!-- NAV_JOURNAL -->', `<a href="${navHref}">Journal</a>`));
  }
}
console.log(JOURNAL_URL ? `built: journal links go to ${JOURNAL_URL}` : `built: ${posts.length} journal post(s) published`);
