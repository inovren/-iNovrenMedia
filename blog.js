/* Draws the blog from posts.js.
   #blog-latest (home page) gets the newest 3 cards, #blog-app (blog.html) gets
   the full list, or one post when the link has ?post=slug. */
(function () {
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var posts = (window.BLOG_POSTS || []).filter(Boolean).sort(function (a, b) {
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
  function link(p) { return 'blog.html?post=' + encodeURIComponent(p.slug); }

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

  var latest = document.getElementById('blog-latest');
  if (latest && posts.length) latest.innerHTML = posts.slice(0, 3).map(function (p) { return card(p, 'h3'); }).join('');

  var app = document.getElementById('blog-app');
  if (!app) return;
  var slug = new URLSearchParams(location.search).get('post');
  var post = slug && posts.filter(function (p) { return p.slug === slug; })[0];

  if (post) {
    document.title = post.title + ' | iNovren Media';
    var media = post.video
      ? '<div class="post-media"><iframe src="https://www.youtube.com/embed/' + encodeURIComponent(post.video) + '" title="' + esc(post.title) + '" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>'
      : post.image ? '<div class="post-media"><img src="' + esc(post.image) + '" alt=""></div>' : '';
    var others = posts.filter(function (p) { return p !== post; }).slice(0, 3);
    app.innerHTML = '<article class="post">' +
      '<a class="post-back" href="blog.html" data-cursor="BACK">&larr; All posts</a>' +
      '<h1>' + esc(post.title) + '</h1>' +
      '<p class="post-meta">' + esc(post.game) + ' / ' + niceDate(post.date) + '</p>' +
      media + '<div class="post-body">' + bodyHtml(post.body) + '</div></article>' +
      (others.length ? '<div class="latest"><div class="latest-head"><h2>More posts</h2></div><div class="latest-grid">' +
        others.map(function (p) { return card(p, 'h3'); }).join('') + '</div></div>' : '');
  } else {
    app.innerHTML = '<h1 class="section-title">Gaming blog</h1>' +
      '<p class="section-sub">' + (slug ? 'That post doesn\'t exist. I\'m blaming lag. Here are the real ones.' : 'Games I\'m playing, games I regret, and excuses in writing.') + '</p>' +
      (posts.length ? '<div class="latest-grid">' + posts.map(function (p) { return card(p, 'h2'); }).join('') + '</div>'
        : '<p class="section-sub">Posts aren\'t loading right now. Try again in a bit.</p>');
  }
})();
