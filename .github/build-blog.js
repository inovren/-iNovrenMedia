/* Turns the files in posts/ into posts.js, one real page per post (blog/<slug>.html), feed.xml and sitemap.xml.
   GitHub runs this by itself when a post changes (see workflows/blog.yml).
   Real pages are what let Discord, X and Google see each post's title and picture. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SITE = 'https://inovren.github.io/-iNovrenMedia/';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, t) => fs.writeFileSync(path.join(ROOT, f), t);

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(read('blog.js'), ctx, { filename: 'blog.js' });
const live = fs.readdirSync(path.join(ROOT, 'posts')).filter(f => f.endsWith('.md')).sort()
  .map(f => ctx.window.RenBlog.parse(read('posts/' + f), f.slice(0, -3))).filter(p => !p.draft);
const slugs = live.map(p => p.slug);
live.forEach(p => {
  if (!/^[a-z0-9-]+$/.test(p.slug || '')) throw new Error(`posts/${p.slug}.md: the file name can only use lowercase letters, numbers and dashes.`);
  for (const d of [p.date, p.updated]) if (d && (!/^\d{4}-\d\d-\d\d$/.test(d) || isNaN(new Date(d)))) throw new Error(`Post "${p.title}": "${d}" should look like 2026-12-31.`);
  for (const k of ['title', 'date', 'game', 'blurb']) if (!p[k]) throw new Error(`Post "${p.slug}" is missing its ${k}.`);
});
ctx.window.BLOG_POSTS = live;
ctx.window.BLOG_PAGES = slugs;
vm.runInContext(read('blog.js'), ctx, { filename: 'blog.js' });
const { posts, esc, postHtml } = ctx.window.RenBlog;

async function cover(p) {
  if (p.image) return new URL(p.image, SITE).href;
  if (!p.video) return SITE + 'blog-cover.jpg';
  const big = `https://i.ytimg.com/vi/${p.video}/maxresdefault.jpg`;   // not every video has the big one
  const ok = await fetch(big, { method: 'HEAD' }).then(r => r.ok, () => false);
  return ok ? big : `https://i.ytimg.com/vi/${p.video}/hqdefault.jpg`;
}
function swap(html, find, put) {
  if (!find.test(html)) throw new Error('blog.html changed and the builder cannot find ' + find);
  return html.replace(find, () => put);
}

(async () => {
  const template = read('blog.html').replace(/\r\n/g, '\n');
  fs.rmSync(path.join(ROOT, 'blog'), { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, 'blog'));
  for (const p of posts) {
    const url = `${SITE}blog/${p.slug}.html`, img = await cover(p);
    const ld = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.blurb, image: [img],
      datePublished: p.date, dateModified: p.updated || p.date, mainEntityOfPage: url,
      author: { '@type': 'Person', name: 'iNovren', alternateName: 'Ren', url: SITE + '#about' }
    }).replace(/</g, '\\u003c');
    let h = template;
    h = swap(h, /<title>.*?<\/title>/, `<base href="../">\n  <title>${esc(p.title)} | iNovren Media</title>\n  <link rel="canonical" href="${url}">\n  <script type="application/ld+json">${ld}</script>`);
    h = swap(h, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(p.blurb)}">`);
    h = swap(h, /<meta property="og:type"[^>]*>/, '<meta property="og:type" content="article">');
    h = swap(h, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(p.title)}">`);
    h = swap(h, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(p.blurb)}">`);
    h = swap(h, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">`);
    h = swap(h, /<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(img)}">`);
    h = swap(h, /<div class="container" id="blog-app"><\/div>/, `<div class="container" id="blog-app" data-built>${postHtml(p)}</div>`);
    h = swap(h, /\s*<noscript>.*?<\/noscript>/, '');
    write(`blog/${p.slug}.html`, h);
  }
  write('posts.js', `/* Made by .github/build-blog.js from the files in posts/. Don't edit. */\nwindow.BLOG_POSTS = ${JSON.stringify(posts, null, 2)};\n`);
  write('blog/pages.js', `/* Made by .github/build-blog.js. Don't edit. */\nwindow.BLOG_PAGES = ${JSON.stringify(slugs)};\n`);
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>iNovren Media gaming blog</title><link>${SITE}blog.html</link>
<description>Games I'm playing, games I regret, and excuses in writing.</description><language>en-us</language>
<atom:link href="${SITE}feed.xml" rel="self" type="application/rss+xml"/>
${posts.slice(0, 20).map(p => `<item><title>${esc(p.title)}</title><link>${SITE}blog/${p.slug}.html</link><guid>${SITE}blog/${p.slug}.html</guid><pubDate>${new Date(p.date + 'T18:00:00Z').toUTCString()}</pubDate><category>${esc(p.game)}</category><description>${esc(p.blurb)}</description></item>`).join('\n')}
</channel></rss>
`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}</loc></url>
<url><loc>${SITE}blog.html</loc></url>
${posts.map(p => `<url><loc>${SITE}blog/${p.slug}.html</loc><lastmod>${p.updated || p.date}</lastmod></url>`).join('\n')}
</urlset>
`);
  console.log(`Built ${posts.length} posts.`);
})().catch(e => { console.error(e.message); process.exit(1); });
