/* Ren Run: a tiny endless jumper starring Ren's mascot.
   Usage: <canvas class="ren-run" data-avatar="avatar.jpg"></canvas><script src="game.js"></script> */
(function () {
  var W = 800, H = 220, GROUND = H - 34;
  var OVER_LINES = [
    'That was lag. Definitely lag.',
    'I\'m not losing, I\'m building suspense.',
    'Okay, one more round.',
    'This is the part where I make a comeback.',
    'Blame the subscribe button.',
    'Clipped. Sending to the edit.'
  ];

  function setup(canvas) {
    var ctx = canvas.getContext('2d'), A = window.RenArcade;
    var img = new Image(), imgReady = false;
    var tries = 0, avatarSrc = canvas.getAttribute('data-avatar') || 'avatar.jpg';
    img.onload = function () { imgReady = true; draw(); };
    img.onerror = function () {
      // fall back to the mascot already on the page, or retry once
      var onPage = document.querySelector('.about-logo');
      if (onPage && img.src !== onPage.src) img.src = onPage.src;
      else if (tries++ < 2) setTimeout(function () { img.src = avatarSrc + '?r=' + tries; }, 800);
    };
    img.src = avatarSrc;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Ren Run mini game. Press space, up arrow, click or tap to jump.');

    var best = 0;
    try { best = +localStorage.getItem('renRunBest') || 0; } catch (e) {}

    var state, last = 0, running = false, raf = 0, visible = true;

    function reset() {
      state = {
        mode: 'ready', // ready | play | over
        t: 0, speed: 380, dist: 0,
        y: GROUND, vy: 0, rot: 0, squash: 0, onGround: true,
        obs: [], nextGap: 1.2, flash: 0, flashText: '',
        overLine: '', groundOff: 0, coins: [], coinGap: 2.5, earned: 0, trail: [], pops: []
      };
    }

    function resize() {
      var dpr = window.devicePixelRatio || 1;
      var cssW = canvas.clientWidth || 800;
      W = Math.max(520, Math.min(800, Math.round(cssW))); // narrow screens zoom in instead of shrinking
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssW * (H / W) * dpr);
      canvas.style.height = (cssW * (H / W)) + 'px';
      draw();
    }

    function jump() {
      if (state.mode === 'ready') { state.mode = 'play'; start(); }
      else if (state.mode === 'over') { if (state.t > 0.5) { reset(); state.mode = 'play'; start(); } return; }
      if (state.onGround) { state.vy = -760; state.onGround = false; }
    }
    function release() { if (state.mode === 'play' && state.vy < -320) state.vy = -320; }

    function spawn() {
      var r = Math.random(), score = state.dist / 10;
      if (score > 350 && r < 0.22) {
        // flying fish
        state.obs.push({ kind: 'fish', x: W + 20, w: 44, h: 22, y: GROUND - 34 - Math.random() * 18, wob: Math.random() * 6 });
      } else if (r < 0.62) {
        var big = Math.random() < 0.35;
        state.obs.push({ kind: 'sub', x: W + 20, w: big ? 116 : 84, h: 30, y: GROUND - 30, big: big });
      } else {
        state.obs.push({ kind: 'lag', x: W + 20, w: 28, h: 46, y: GROUND - 46 });
      }
      var minGap = Math.max(0.55, 1.05 - (state.speed - 380) / 1400);
      state.nextGap = minGap + Math.random() * 0.8;
    }

    function earn(n, x, y) {
      state.earned += n; if (A) A.addCoins(n);
      if (x != null) state.pops.push({ text: '+' + n, x: x, y: y, t: 0 });
    }

    function hit(o) {
      var px = 70, pr = 19, py = state.y - 22;
      var cx = Math.max(o.x + 4, Math.min(px, o.x + o.w - 4));
      var cy = Math.max(o.y + 4, Math.min(py, o.y + o.h - 2));
      var dx = px - cx, dy = py - cy;
      return dx * dx + dy * dy < pr * pr;
    }

    function update(dt) {
      var s = state;
      s.t += dt;
      if (s.flash > 0) s.flash -= dt;
      if (s.mode !== 'play') { if (s.mode === 'ready') { s.rot = Math.sin(s.t * 3) * 0.15; } return; }

      s.speed = Math.min(950, s.speed + 14 * dt);
      var before = Math.floor(s.dist / 10000);
      s.dist += s.speed * dt;
      if (Math.floor(s.dist / 10000) > before) { s.flash = 1.2; s.flashText = Math.floor(s.dist / 10000) + 'K views!'; }
      s.groundOff = (s.groundOff + s.speed * dt) % 40;

      s.vy += 2300 * dt; s.y += s.vy * dt;
      if (s.y >= GROUND) {
        if (!s.onGround) s.squash = 1;
        s.y = GROUND; s.vy = 0; s.onGround = true;
      }
      s.rot = s.onGround ? 0 : s.rot + dt * 9;
      if (s.squash > 0) s.squash = Math.max(0, s.squash - dt * 6);

      s.nextGap -= dt;
      if (s.nextGap <= 0) spawn();
      if (A) {
        s.coinGap -= dt;
        if (s.coinGap <= 0) { s.coins.push({ x: W + 20, y: GROUND - 60 - Math.random() * 70, t: Math.random() * 6 }); s.coinGap = 1.8 + Math.random() * 2.6; }
        for (var c = s.coins.length - 1; c >= 0; c--) {
          var cn = s.coins[c]; cn.x -= s.speed * dt; cn.t += dt;
          var ddx = cn.x - 70, ddy = cn.y - (s.y - 22);
          if (ddx * ddx + ddy * ddy < 30 * 30) { earn(1, cn.x, cn.y); s.coins.splice(c, 1); continue; }
          if (cn.x < -20) s.coins.splice(c, 1);
        }
        s.trail.forEach(function (p) { p.age += dt; p.x -= s.speed * dt; });
        s.trail.push({ x: 70, y: s.y - 22, age: 0 });
        s.trail = s.trail.filter(function (p) { return p.age < 0.9; });
      }
      s.pops.forEach(function (p) { p.t += dt; p.y -= 30 * dt; });
      s.pops = s.pops.filter(function (p) { return p.t < 1; });
      for (var i = s.obs.length - 1; i >= 0; i--) {
        var o = s.obs[i];
        o.x -= (o.kind === 'fish' ? s.speed * 1.15 : s.speed) * dt;
        if (o.kind === 'fish') o.wob += dt * 8;
        if (o.x + o.w < -20) { s.obs.splice(i, 1); continue; }
        if (hit(o)) { gameOver(); return; }
      }
    }

    function gameOver() {
      var s = state, sc = Math.floor(s.dist / 10);
      s.mode = 'over'; s.t = 0;
      s.overLine = OVER_LINES[Math.floor(Math.random() * OVER_LINES.length)];
      if (A) { var bonus = Math.floor(sc / 250); if (bonus) earn(bonus); }
      if (sc > best) { best = sc; s.newBest = true; try { localStorage.setItem('renRunBest', best); } catch (e) {} }
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

    function draw() {
      if (!state) return;
      var s = state, k = canvas.width / W;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // stage + ground
      var st = A ? A.stage() : null;
      if (st && st.fill) {
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        st.fill.forEach(function (c, i) { bg.addColorStop(i / Math.max(1, st.fill.length - 1), c); });
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = st ? st.ground : 'rgba(168,85,247,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, GROUND + 1); ctx.lineTo(W, GROUND + 1); ctx.stroke();
      ctx.fillStyle = st ? st.dash : 'rgba(56,189,248,.35)';
      for (var gx = -s.groundOff; gx < W; gx += 40) ctx.fillRect(gx, GROUND + 9, 14, 2);

      // obstacles
      s.obs.forEach(function (o) {
        if (o.kind === 'sub') {
          ctx.fillStyle = '#ef2b2b'; roundRect(o.x, o.y, o.w, o.h, 6); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '900 ' + (o.big ? 13 : 11) + 'px Segoe UI, Arial, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(o.big ? 'SUBSCRIBE 🔔' : 'SUBSCRIBE', o.x + o.w / 2, o.y + o.h / 2 + 1);
        } else if (o.kind === 'lag') {
          ctx.fillStyle = '#7c3aed'; roundRect(o.x, o.y, o.w, o.h, 5); ctx.fill();
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
          ctx.save(); ctx.translate(o.x + o.w / 2, o.y + o.h / 2); ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = '#e9d5ff'; ctx.font = '900 12px Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('LAG', 0, 1); ctx.restore();
        } else {
          var fy = o.y + Math.sin(o.wob) * 4;
          ctx.fillStyle = '#22c55e';
          ctx.beginPath(); ctx.ellipse(o.x + 18, fy + 11, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(o.x + 33, fy + 11); ctx.lineTo(o.x + 44, fy + 2); ctx.lineTo(o.x + 44, fy + 20); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x + 8, fy + 8, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(o.x + 7, fy + 8, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      });

      // coins + trail
      if (A) {
        s.coins.forEach(function (c) { A.drawCoin(ctx, c.x, c.y + Math.sin(c.t * 3) * 3, 9, c.t); });
        if (s.mode === 'play') A.drawTrail(ctx, s.trail);
      }

      // player shadow
      var air = Math.min(1, (GROUND - s.y) / 120);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.35 - air * 0.2) + ')';
      ctx.beginPath(); ctx.ellipse(70, GROUND + 3, 20 - air * 8, 4, 0, 0, Math.PI * 2); ctx.fill();

      // player
      var sq = s.squash, sx = 1 + sq * 0.18, sy = 1 - sq * 0.18;
      ctx.save();
      ctx.translate(70, s.y - 22 * sy); ctx.rotate(s.rot); ctx.scale(sx, sy);
      if (A) A.drawPlayer(ctx, 22, s.t);
      else {
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.closePath();
        ctx.save(); ctx.clip();
        if (imgReady) ctx.drawImage(img, -26, -22, 52, 52); else { ctx.fillStyle = '#a855f7'; ctx.fillRect(-22, -22, 44, 44); }
        ctx.restore();
        ctx.lineWidth = 3; ctx.strokeStyle = '#a855f7'; ctx.stroke();
      }
      ctx.restore();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 15px Segoe UI, Arial, sans-serif';
      s.pops.forEach(function (p) { ctx.globalAlpha = Math.max(0, 1 - p.t); ctx.fillStyle = '#facc15'; ctx.fillText(p.text, p.x, p.y); });
      ctx.globalAlpha = 1;

      // HUD
      ctx.textBaseline = 'top'; ctx.textAlign = 'right'; ctx.font = '700 15px Consolas, monospace';
      ctx.fillStyle = '#b3a9d6'; ctx.fillText('BEST ' + fmt(best), W - 16, 14);
      ctx.fillStyle = '#f5f0ff'; ctx.fillText(fmt(Math.floor(s.dist / 10)) + ' views', W - 16, 34);
      if (A) { var ct = fmt(A.coins()); A.drawCoin(ctx, W - 28 - ctx.measureText(ct).width, 61, 7, 0); ctx.fillStyle = '#facc15'; ctx.fillText(ct, W - 16, 54); }

      if (s.flash > 0) {
        ctx.globalAlpha = Math.min(1, s.flash * 2);
        ctx.textAlign = 'center'; ctx.font = '900 26px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#38bdf8';
        ctx.fillText(s.flashText, W / 2, 30); ctx.globalAlpha = 1;
      }

      ctx.textAlign = 'center';
      if (s.mode === 'ready') {
        ctx.font = '900 24px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#f5f0ff';
        ctx.fillText('REN RUN', W / 2, 54);
        ctx.font = '600 15px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#b3a9d6';
        ctx.fillText('Press space or tap to jump', W / 2, 88);
      } else if (s.mode === 'over') {
        ctx.font = '900 24px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#f5f0ff';
        ctx.fillText(s.newBest ? 'NEW BEST!' : 'GAME OVER', W / 2, 46);
        ctx.font = 'italic 600 16px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#e9d5ff';
        ctx.fillText('"' + s.overLine + '"', W / 2, 80);
        ctx.font = '600 14px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#b3a9d6';
        ctx.fillText((A && s.earned ? '+' + fmt(s.earned) + ' coins. ' : '') + 'Space or tap to try again', W / 2, 108);
      }
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      update(dt); draw();
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (!running && visible) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    canvas.addEventListener('keydown', function (e) {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); if (!e.repeat) jump(); }
    });
    canvas.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') release(); });
    canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); canvas.focus({ preventScroll: true }); jump(); });
    canvas.addEventListener('pointerup', release);

    document.addEventListener('visibilitychange', function () {
      visible = !document.hidden;
      if (!visible) stop(); else if (state.mode !== 'ready') start();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting && !document.hidden;
        if (!visible) stop(); else if (state.mode === 'play') start();
      }).observe(canvas);
    }

    reset();
    window.addEventListener('resize', resize);
    if (A) A.onChange(function () { if (!running) draw(); });
    resize();
    start();
  }

  [].forEach.call(document.querySelectorAll('canvas.ren-run'), setup);
})();
