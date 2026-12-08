/* Spray-can cursor sparkles for Ren's site.
   The can itself is the .cur-dot in index.html; this adds twinkling pixel
   sparkles and paint drips around it, plus a spray burst on click.
   Off on touch screens and for reduced-motion users, same as the cursor. */
(function () {
  if (!window.matchMedia || !(matchMedia('(pointer: fine)').matches || matchMedia('(any-pointer: fine)').matches)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), W, H;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); addEventListener('resize', resize);

  var COLORS = ['#5ff2ff', '#ffffff', '#ff4fd8', '#c99bff'];
  var parts = [], mx = -99, my = -99, last = 0, on = false, tick = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function spawn(x, y, star, vx, vy) {
    parts.push({ x: x, y: y, vx: vx || 0, vy: vy || 0, star: star, life: 0,
      max: star ? rnd(30, 55) : rnd(35, 65),
      c: COLORS[(Math.random() * COLORS.length) | 0], s: star && Math.random() < 0.3 ? 3 : 2 });
  }

  document.addEventListener('mousemove', function (e) {
    var dx = e.clientX - mx, dy = e.clientY - my;
    mx = e.clientX; my = e.clientY; on = true;
    var now = performance.now();
    if (now - last > 28 && dx * dx + dy * dy > 9) {
      last = now;
      spawn(mx + rnd(-4, 26), my + rnd(-4, 26), Math.random() < 0.5, rnd(-0.3, 0.3), rnd(-0.2, 0.3));
    }
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { on = false; });
  window.addEventListener('blur', function () { on = false; });
  [].forEach.call(document.querySelectorAll('iframe'), function (f) { f.addEventListener('mouseenter', function () { on = false; }); });

  document.addEventListener('mousedown', function () {
    for (var i = 0; i < 16; i++) {
      var a = (-135 + rnd(-28, 28)) * Math.PI / 180, sp = rnd(1.2, 3.4);
      spawn(mx + 2, my + 2, Math.random() > 0.75, Math.cos(a) * sp, Math.sin(a) * sp);
    }
  });

  function star(x, y, s, c) {
    ctx.fillStyle = c; x = Math.round(x); y = Math.round(y);
    ctx.fillRect(x - 1, y - 1, 2, 2);
    for (var i = 1; i <= s; i++) {
      ctx.fillRect(x - 1, y - 1 - i * 2, 2, 2); ctx.fillRect(x - 1, y - 1 + i * 2, 2, 2);
      ctx.fillRect(x - 1 - i * 2, y - 1, 2, 2); ctx.fillRect(x - 1 + i * 2, y - 1, 2, 2);
    }
  }

  (function loop() {
    ctx.clearRect(0, 0, W, H);
    if (on && ++tick % 22 === 0) spawn(mx + rnd(8, 34), my + rnd(0, 32), true);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      if (++p.life > p.max) { parts.splice(i, 1); continue; }
      var t = p.life / p.max;
      if (p.star) { p.vx *= 0.9; p.vy *= 0.9; } else { p.vy += 0.06; p.vx *= 0.95; }
      p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = p.star ? Math.sin(t * Math.PI) : 1 - t;
      if (p.star) star(p.x, p.y, t > 0.3 && t < 0.7 ? p.s : 1, p.c);
      else { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    }
    ctx.globalAlpha = 1;
    if (parts.length > 220) parts.splice(0, parts.length - 220);
    requestAnimationFrame(loop);
  })();
})();
