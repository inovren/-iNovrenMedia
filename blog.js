/* Draws the blog from posts.js (made from the files in posts/).
   #blog-latest (home page) gets the newest 3 cards, #blog-app (blog.html) gets
   the full list, one game (?game=), or one post (?post=slug).
   .github/build-blog.js reuses this file to make a real page per post in blog/. */
(function () {
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var posts = (window.BLOG_POSTS || []).filter(function (p) { return p && !p.draft; }).sort(function (a, b) {
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function niceDate(d) {
    var p = String(d).split('-');
    return p.length === 3 && MONTHS[p[1] - 1] ? MONTHS[p[1] - 1] + ' ' + Number(p[2]) + ', ' + p[0] : esc(d);
  }
  // Posts with a built page link to it. A brand new one works right away through blog.html.
  function link(p) {
    return (window.BLOG_PAGES || []).indexOf(p.slug) > -1 ? 'blog/' + p.slug + '.html' : 'blog.html?post=' + encodeURIComponent(p.slug);
  }

  function card(p, h) {
    var src = p.image || (p.video ? 'https://i.ytimg.com/vi/' + encodeURIComponent(p.video) + '/hqdefault.jpg' : '');
    return '<a class="vid post-card" href="' + link(p) + '" data-cursor="READ">' +
      '<div class="vid-thumb post-cover"><span class="post-word" aria-hidden="true">' + esc(p.game) + '</span>' +
      (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
      '<div class="post-info"><' + h + ' class="post-name">' + esc(p.title) + '</' + h + '>' +
      '<p class="post-blurb">' + esc(p.blurb) + '</p>' +
      '<p class="post-meta">' + esc(p.game) + ' / ' + niceDate(p.date) + '</p></div></a>';
  }

  function inline(s) {
    return esc(s)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, u) { return safe(u) ? '<img src="' + u + '" alt="' + alt + '" loading="lazy">' : m; })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
        if (!safe(u)) return m;
        return '<a href="' + u + '"' + (/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
      })
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  function safe(u) { return /^(https?:|mailto:)/i.test(u) || !/^[^\/?#]*:/.test(u); }

  function bodyHtml(text) {
    var out = [], para = [], list = [];
    function flush() {
      if (para.length) out.push('<p>' + inline(para.join(' ')) + '</p>');
      if (list.length) out.push('<ul>' + list.map(function (l) { return '<li>' + inline(l) + '</li>'; }).join('') + '</ul>');
      para = []; list = [];
    }
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var l = raw.trim();
      if (!l) flush();
      else if (l.indexOf('## ') === 0) { flush(); out.push('<h2>' + inline(l.slice(3)) + '</h2>'); }
      else if (l.indexOf('- ') === 0) { if (para.length) flush(); list.push(l.slice(2)); }
      else { if (list.length) flush(); para.push(l); }
    });
    flush();
    return out.join('');
  }

  function postHtml(post) {
    var media = post.video
      ? '<div class="post-media"><iframe src="https://www.youtube.com/embed/' + encodeURIComponent(post.video) + '" title="' + esc(post.title) + '" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>'
      : post.image ? '<div class="post-media"><img src="' + esc(post.image) + '" alt=""></div>' : '';
    var others = posts.filter(function (p) { return p !== post; });
    // Same game first, then newest
    others = others.filter(function (p) { return p.game === post.game; }).concat(others.filter(function (p) { return p.game !== post.game; })).slice(0, 3);
    return '<article class="post">' +
      '<a class="post-back" href="blog.html" data-cursor="BACK">&larr; All posts</a>' +
      '<h1>' + esc(post.title) + '</h1>' +
      '<div class="post-by"><img src="avatar.jpg" alt="" width="40" height="40"><div><a href="./#about">iNovren</a>' +
      '<p class="post-meta"><a href="blog.html?game=' + encodeURIComponent(post.game) + '">' + esc(post.game) + '</a> / ' + niceDate(post.date) +
      (post.updated ? ' / Updated ' + niceDate(post.updated) : '') + '</p></div></div>' +
      media + '<div class="post-body">' + bodyHtml(post.body) + '</div>' +
      '<aside class="post-follow"><h2>Don\'t lose me</h2><p>No schedule means no reminders. Follow somewhere and you\'ll know when I\'m back.</p><div class="post-links">' +
      '<a class="btn primary" href="https://www.youtube.com/@iNovren?sub_confirmation=1" target="_blank" rel="noopener">Subscribe on YouTube</a>' +
      '<a class="btn secondary" href="https://www.twitch.tv/inovren" target="_blank" rel="noopener">Follow on Twitch</a>' +
      '<a class="btn secondary" href="https://discord.gg/y5MnWJrUVk" target="_blank" rel="noopener" data-cursor="JOIN">Join the Discord</a>' +
      '<button type="button" class="btn secondary" id="copy-link" data-cursor="COPY">Copy link to this post</button></div></aside></article>' +
      (others.length ? '<div class="latest"><div class="latest-head"><h2>More posts</h2></div><div class="latest-grid">' +
        others.map(function (p) { return card(p, 'h3'); }).join('') + '</div></div>' : '');
  }

  function listHtml(game, missing) {
    var games = posts.map(function (p) { return p.game; }).filter(function (g, i, all) { return all.indexOf(g) === i; });
    if (games.indexOf(game) < 0) game = '';
    var shown = game ? posts.filter(function (p) { return p.game === game; }) : posts;
    function chip(g, label) {
      return '<a class="chip" href="blog.html' + (g ? '?game=' + encodeURIComponent(g) : '') + '"' + (g === game ? ' aria-current="true"' : '') + ' data-cursor="FILTER">' + esc(label) + '</a>';
    }
    return '<h1 class="section-title">Gaming blog</h1>' +
      '<p class="section-sub">' + (missing ? 'That post doesn\'t exist. I\'m blaming lag. Here are the real ones.' : 'Games I\'m playing, games I regret, and excuses in writing.') + '</p>' +
      (games.length > 1 ? '<nav class="chips" aria-label="Filter posts by game">' + chip('', 'All') + games.map(function (g) { return chip(g, g); }).join('') + '</nav>' : '') +
      (posts.length ? '<div class="latest-grid">' + shown.map(function (p) { return card(p, 'h2'); }).join('') + '</div>'
        : '<p class="section-sub">Posts aren\'t loading right now. Try again in a bit.</p>');
  }

  // A post file: "name: value" lines between two --- lines, then the post itself
  function parse(text, slug) {
    var m = String(text).replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!m) throw new Error(slug + '.md needs to start with the --- details block.');
    var p = { slug: slug };
    m[1].split('\n').forEach(function (l) { var c = l.indexOf(':'); if (c > 0) p[l.slice(0, c).trim()] = l.slice(c + 1).trim(); });
    p.draft = p.draft === 'true';
    p.body = m[2].trim();
    return p;
  }
  function format(p) {
    return '---\n' + ['title', 'date', 'updated', 'game', 'blurb', 'video', 'image', 'draft'].filter(function (k) { return p[k]; }).map(function (k) {
      return k + ': ' + String(p[k]).replace(/\s+/g, ' ').trim();
    }).join('\n') + '\n---\n\n' + p.body.trim() + '\n';
  }

  window.RenBlog = { posts: posts, esc: esc, postHtml: postHtml, card: card, parse: parse, format: format };
  if (typeof document === 'undefined') return;

  var latest = document.getElementById('blog-latest');
  if (latest && posts.length) latest.innerHTML = posts.slice(0, 3).map(function (p) { return card(p, 'h3'); }).join('');

  var app = document.getElementById('blog-app');
  if (!app) return;
  if (!app.hasAttribute('data-built')) {
    var q = new URLSearchParams(location.search), slug = q.get('post');
    var post = slug && posts.filter(function (p) { return p.slug === slug; })[0];
    if (post && link(post).indexOf('blog/') === 0) { location.replace(link(post)); return; }
    if (post) document.title = post.title + ' | iNovren Media';
    app.innerHTML = post ? postHtml(post) : listHtml(q.get('game') || '', !!slug);
  }
  var copy = document.getElementById('copy-link');
  if (copy) copy.addEventListener('click', function () {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(location.href.split('#')[0]).then(function () {
      copy.textContent = 'Copied!';
      setTimeout(function () { copy.textContent = 'Copy link to this post'; }, 1800);
    });
  });
})();
