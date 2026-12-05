/* Graffiti wall background for Ren's site.
   A dark concrete wall with Ren & Co style spray paint, tags and doodles,
   a slow parallax scroll, and a spray-paint trail that follows the mouse. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && (matchMedia('(pointer: fine)').matches || matchMedia('(any-pointer: fine)').matches);
  var CYAN = '45,226,230', PURPLE = '139,92,246', PINK = '236,72,153', WHITE = '240,235,255', RED = '239,68,68', BLUE = '59,130,246', INK = '8,6,12';

  var grain = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
  var style = document.createElement('style');
  style.textContent =
    '.gw-layer{position:fixed;inset:0;pointer-events:none;z-index:-1}' +
    '.gw-grain{background-image:' + grain + ';opacity:.16;mix-blend-mode:overlay}';
  document.head.appendChild(style);

  var ref = document.body.firstChild;
  var wrap = document.createElement('div'); wrap.className = 'gw-layer'; wrap.setAttribute('aria-hidden', 'true');
  var cv = document.createElement('canvas'); wrap.appendChild(cv);
  var grainEl = document.createElement('div'); grainEl.className = 'gw-layer gw-grain'; grainEl.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(wrap, ref); document.body.insertBefore(grainEl, ref);
  var ctx = cv.getContext('2d');

  var Wd = 0, Ht = 0, dpr = 1, TILE = 1400, tile = null, paint = [], raf = 0, last = performance.now();

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); }

  function sprayCloud(c, x, y, rad, col, n, maxA) {
    for (var i = 0; i < n; i++) {
      c.fillStyle = 'rgba(' + col + ',' + rnd(0.02, maxA).toFixed(3) + ')';
      c.beginPath(); c.arc(x + gauss() * rad * 0.5, y + gauss() * rad * 0.35, rnd(0.5, 1.8), 0, 6.283); c.fill();
    }
  }
  function drips(c, x, y, w, col, k) {
    for (var i = 0; i < k; i++) {
      var dx = x + rnd(-w / 2, w / 2), len = rnd(25, 120), lw = rnd(2.5, 5);
      c.strokeStyle = 'rgba(' + col + ',.22)'; c.lineWidth = lw; c.lineCap = 'round';
      c.beginPath(); c.moveTo(dx, y); c.lineTo(dx, y + len); c.stroke();
      c.fillStyle = 'rgba(' + col + ',.26)'; c.beginPath(); c.arc(dx, y + len, lw * 0.9, 0, 6.283); c.fill();
    }
  }
  function sparkle(c, x, y, r, col, a) {
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(' + col + ',' + a + ')';
    c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill(); c.restore();
  }
  function crown(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.rotate(rnd(-0.3, 0.3)); c.strokeStyle = 'rgba(' + col + ',.28)'; c.lineWidth = 3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-s, s * 0.5); c.lineTo(-s, -s * 0.3); c.lineTo(-s * 0.5, s * 0.1); c.lineTo(0, -s * 0.6); c.lineTo(s * 0.5, s * 0.1); c.lineTo(s, -s * 0.3); c.lineTo(s, s * 0.5); c.closePath(); c.stroke(); c.restore();
  }
  function arrow(c, x, y, len, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = 'rgba(' + col + ',.25)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -len * 0.25, len * 0.7, len * 0.2, len, 0); c.stroke();
    c.beginPath(); c.moveTo(len - 14, -10); c.lineTo(len, 0); c.lineTo(len - 14, 10); c.stroke(); c.restore();
  }
  function tag(c, text, x, y, size, rot, fill, line) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.font = '900 ' + size + 'px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(' + line + ',.16)'; c.fillText(text, 5, 6);
    c.fillStyle = 'rgba(' + fill + ',.10)'; c.fillText(text, 0, 0);
    c.strokeStyle = 'rgba(' + line + ',.24)'; c.lineWidth = 3; c.strokeText(text, 0, 0);
    c.restore();
    drips(c, x, y + size * 0.42, size * text.length * 0.45, fill, 3);
  }
  /* --- sketchbook / street pieces (original, inspired by marker sketchbooks and stencils) --- */
  // Bubble "throw-up" letters: fat rounded outline, white fill, offset red block shadow
  function throwUp(c, text, x, y, size, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.font = '900 ' + size + 'px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = 'rgba(' + RED + ',.16)'; c.lineWidth = size * 0.34; c.strokeText(text, size * 0.09, size * 0.1);
    c.fillStyle = 'rgba(' + RED + ',.16)'; c.fillText(text, size * 0.09, size * 0.1);
    c.strokeStyle = 'rgba(' + INK + ',.5)'; c.lineWidth = size * 0.3; c.strokeText(text, 0, 0);
    c.strokeStyle = 'rgba(' + WHITE + ',.09)'; c.lineWidth = size * 0.22; c.strokeText(text, 0, 0);
    c.fillStyle = 'rgba(' + WHITE + ',.09)'; c.fillText(text, 0, 0);
    c.strokeStyle = 'rgba(' + BLUE + ',.28)'; c.lineWidth = 3; c.strokeText(text, -2, -2);   // blue marker re-trace
    c.restore();
  }
  // Sharp "wildstyle" R: angular letter with marker shading and a thin red highlight line
  function sharpR(c, x, y, s, rot) {
    var p = [[0,0],[0.62,0],[0.86,0.18],[0.78,0.44],[0.56,0.52],[0.92,1],[0.62,1],[0.36,0.6],[0.28,0.6],[0.28,1],[0,1]];
    var hole = [[0.28,0.2],[0.54,0.2],[0.6,0.3],[0.52,0.4],[0.28,0.4]];
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * 0.8, s);
    function path(pts) { c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
    c.beginPath(); path(p); path(hole.slice().reverse());
    c.fillStyle = 'rgba(160,160,175,.10)'; c.fill('evenodd');
    c.lineJoin = 'miter'; c.lineWidth = 6 / s; c.strokeStyle = 'rgba(' + WHITE + ',.30)'; c.stroke();
    // shading strokes along the left edges
    c.strokeStyle = 'rgba(' + WHITE + ',.10)'; c.lineWidth = 14 / s;
    c.beginPath(); c.moveTo(0.06, 0.08); c.lineTo(0.06, 0.94); c.stroke();
    c.strokeStyle = 'rgba(' + RED + ',.55)'; c.lineWidth = 1.6 / s;
    c.beginPath(); c.moveTo(0.3, 0.45); c.lineTo(0.7, 0.47); c.stroke();
    c.restore();
  }
  // Red marker block with a black city skyline on top (sketchbook doodle)
  function skyline(c, x, y, w, h) {
    c.fillStyle = 'rgba(' + RED + ',.20)'; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(' + INK + ',.75)';
    var bx = x + 6, base = y + h * 0.7;
    while (bx < x + w - 10) {
      var bw = rnd(14, 34), bh = rnd(h * 0.25, h * 0.75);
      c.fillRect(bx, base - bh, bw, bh + h * 0.3 - 6);
      if (Math.random() < 0.3) c.fillRect(bx + bw / 2 - 1.5, base - bh - 14, 3, 14);   // antenna
      bx += bw + rnd(2, 6);
    }
    c.strokeStyle = 'rgba(' + INK + ',.6)'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
  }
  // Handwritten marker note
  function scribble(c, text, x, y, size, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.font = size + 'px "Segoe Print", "Comic Sans MS", "Bradley Hand", cursive'; c.textAlign = 'center';
    c.fillStyle = 'rgba(' + col + ',.40)'; c.fillText(text, 0, 0);
    c.strokeStyle = 'rgba(' + col + ',.35)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-c.measureText(text).width / 2, size * 0.35); c.quadraticCurveTo(0, size * 0.55, c.measureText(text).width / 2, size * 0.3); c.stroke();
    c.restore();
  }
  // Blue marker "eye" diamonds, like quick sketchbook doodles
  function eyes(c, x, y, s) {
    c.strokeStyle = 'rgba(' + BLUE + ',.45)'; c.lineWidth = 2.5; c.lineJoin = 'round';
    [[-1, 1], [1, -1]].forEach(function (d) {
      c.beginPath(); c.moveTo(x + d[0] * s * 0.9, y); c.lineTo(x + d[0] * s * 0.3, y - s * 0.5); c.lineTo(x + d[0] * s * 0.1 + d[0] * s * 0.3, y + s * 0.4); c.closePath(); c.stroke();
    });
  }
  // Stencil-style spray web in a corner, with paint drips
  function webStencil(c, x, y, r) {
    c.strokeStyle = 'rgba(' + RED + ',.30)'; c.lineWidth = 3; c.lineCap = 'round';
    var n = 6;
    for (var i = 0; i <= n; i++) { var a = -Math.PI / 2 + (i / n) * (Math.PI / 2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + Math.PI / 2) * r, y - Math.sin(a + Math.PI / 2) * r * -1); c.stroke(); }
    for (var k = 1; k <= 4; k++) {
      var rr = r * k / 4.3; c.beginPath();
      for (var j = 0; j <= n; j++) {
        var aa = (j / n) * (Math.PI / 2), px = x + Math.sin(aa) * rr, py = y - Math.cos(aa) * rr * -1;
        if (j === 0) c.moveTo(px, py); else { var pa = ((j - 0.5) / n) * (Math.PI / 2); c.quadraticCurveTo(x + Math.sin(pa) * rr * 0.82, y + Math.cos(pa) * rr * 0.82, px, py); }
      }
      c.stroke();
    }
    drips(c, x + r * 0.5, y + r * 0.95, r * 0.6, RED, 3);
  }

  // The classic schoolyard "Cool S", drawn the way everyone learned it: six lines, then connect
  function coolS(c, x, y, u, rot, col, a) {
    var seg = [
      [0,1, 0,2.5],[1,1, 1,2.5],[2,1, 2,2.5],
      [0,3.5, 0,5],[1,3.5, 1,5],[2,3.5, 2,5],
      [0,1, 1,0],[1,0, 2,1],[0,5, 1,6],[1,6, 2,5],
      [0,2.5, 1,3.5],[1,2.5, 2,3.5],
      [2,2.5, 1.5,3],[0,3.5, 0.5,3]
    ];
    c.save(); c.translate(x, y); c.rotate(rot); c.lineCap = 'round'; c.lineJoin = 'round';
    function draw(off, w, colr, alpha) {
      c.strokeStyle = 'rgba(' + colr + ',' + alpha + ')'; c.lineWidth = w; c.beginPath();
      seg.forEach(function (p) { c.moveTo(p[0] * u + off, p[1] * u + off); c.lineTo(p[2] * u + off, p[3] * u + off); });
      c.stroke();
    }
    draw(4, u * 0.16, INK, 0.6);
    draw(0, u * 0.12, col, a);
    draw(-1.5, 1.5, WHITE, a * 0.6);
    c.restore();
  }
  function makeTile() {    tile = document.createElement('canvas'); tile.width = tile.height = TILE;
    var c = tile.getContext('2d');
    [[180, 160, 300, CYAN], [760, 300, 260, PURPLE], [320, 700, 280, PURPLE], [820, 820, 220, CYAN], [560, 520, 200, PINK]].forEach(function (b) {
      sprayCloud(c, b[0], b[1], b[2], b[3], 2600, 0.12);
    });
    tag(c, 'REN', 260, 200, 130, -0.12, CYAN, PURPLE);
    tag(c, '&CO', 720, 650, 90, 0.08, WHITE, CYAN);
    drips(c, 760, 360, 180, PURPLE, 4);
    [[620, 120, 16], [110, 480, 12], [900, 470, 18], [450, 880, 14], [60, 900, 10], [500, 330, 9]].forEach(function (p, i) {
      sparkle(c, p[0], p[1], p[2], i % 2 ? CYAN : WHITE, 0.45);
    });
    crown(c, 880, 130, 26, CYAN); crown(c, 150, 780, 22, PINK);
    arrow(c, 430, 560, 130, -0.4, WHITE); arrow(c, 60, 300, 90, 0.5, PURPLE);
    c.strokeStyle = 'rgba(' + PINK + ',.25)'; c.lineWidth = 3; c.lineCap = 'round';
    [[940, 620], [380, 470]].forEach(function (p) { c.beginPath(); c.moveTo(p[0] - 9, p[1] - 9); c.lineTo(p[0] + 9, p[1] + 9); c.moveTo(p[0] + 9, p[1] - 9); c.lineTo(p[0] - 9, p[1] + 9); c.stroke(); });
    // sketchbook / street pieces in the extra space of the bigger tile
    throwUp(c, 'REN', 1200, 330, 110, -0.06);
    sharpR(c, 1120, 640, 230, 0.12);
    skyline(c, 220, 1080, 300, 150);
    scribble(c, 'one more round', 780, 1110, 34, -0.07, BLUE);
    scribble(c, 'probably losing', 1180, 1250, 30, 0.05, RED);
    eyes(c, 1010, 1010, 26); eyes(c, 620, 1320, 20); eyes(c, 1320, 1080, 22);
    webStencil(c, 0, 1200, 190);
    sprayCloud(c, 1200, 950, 260, RED, 1400, 0.08);
    sprayCloud(c, 600, 1250, 300, BLUE, 1600, 0.08);
    sparkle(c, 1330, 470, 15, WHITE, 0.45); sparkle(c, 960, 1180, 12, CYAN, 0.45);
    coolS(c, 1318, 820, 26, 0.12, WHITE, 0.35);
    coolS(c, 36, 600, 13, -0.15, BLUE, 0.55);
  }
  function size() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    Wd = window.innerWidth; Ht = window.innerHeight;
    cv.width = Wd * dpr; cv.height = Ht * dpr; cv.style.width = Wd + 'px'; cv.style.height = Ht + 'px';
  }

  function draw(dt) {
    if (!tile) makeTile();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, Wd, Ht);
    var oy = -((window.scrollY * 0.5) % TILE);   // the wall scrolls at half speed, so it feels further back
    for (var y = oy; y < Ht; y += TILE) for (var x = 0; x < Wd; x += TILE) ctx.drawImage(tile, x, y);
    for (var i = paint.length - 1; i >= 0; i--) {
      var p = paint[i]; p.life -= dt;
      if (p.life <= 0) { paint.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(' + p.c + ',' + (p.a * Math.min(1, p.life / 1.2)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
  }

  // Redraw only when something changes: scrolling, resizing, or fresh spray paint fading out
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    draw(dt);
    raf = paint.length ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', function () { size(); kick(); });

  // The spray only follows your own mouse, so it stays on even with "reduce motion"
  if (finePointer) {
    var sprayCol = 0, lastSpray = 0;
    document.addEventListener('mousemove', function (e) {
      var now = performance.now(); if (now - lastSpray < 16) return; lastSpray = now;
      sprayCol = (sprayCol + 0.004) % 1;
      var col = sprayCol < 0.5 ? CYAN : PURPLE;
      for (var i = 0; i < 10; i++) paint.push({ x: e.clientX + gauss() * 9, y: e.clientY + gauss() * 9, r: rnd(0.6, 1.8), a: rnd(0.15, 0.45), c: col, life: rnd(1.6, 2.6) });
      if (paint.length > 900) paint.splice(0, paint.length - 900);
      kick();
    }, { passive: true });
  }

  size(); kick();
})();
