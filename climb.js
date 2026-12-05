/* Ren Climb: drag back, let go, fling Ren up an endless staircase.
   Usage: <canvas class="ren-climb"></canvas><script src="shop.js"></script><script src="climb.js"></script> */
(function () {
  var H = 360, R = 14, G = 1500, MAXV = 980;
  var OVER_LINES = [
    'Gravity is a skill issue.',
    'That pit was not there a second ago.',
    'Okay, one more round.',
    'I meant to do that. For content.',
    'Clipped. Sending to the edit.',
    'The stairs are rigged.'
  ];
  var TAGS = ['REN', 'iNOV', 'GG', 'ONE MORE', 'LAG', 'W', 'CLIP IT', 'REN&CO'];

  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function setup(canvas) {
    var ctx = canvas.getContext('2d'), A = window.RenArcade;
    var W = 800, s, raf = 0, running = false, visible = true, last = 0;
    var best = 0; try { best = +localStorage.getItem('renClimbBest') || 0; } catch (e) {}
    var drag = null, kAim = { ang: 52, pow: 0.6, on: false };

    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Ren Climb mini game. Drag back and let go to fling Ren up the stairs. With a keyboard, use the arrow keys to aim and space to fling.');

    function reset() {
      s = {
        mode: 'ready', t: 0, cols: [], coins: [], pops: [], trail: [],
        x: 60, y: -R, vx: 0, vy: 0, ang: 0, av: 0,
        grounded: true, rest: true, restT: 0, air: 0, spin: 0,
        camX: 60 - W * 0.35, camY: -H * 0.62, steps: 0, earned: 0, nextStep: 1, genX: -400, genTop: 0, idx: 0, overLine: ''
      };
      s.cols.push({ x: -400, w: 560, top: 0, pit: false, step: 0, seed: 1 });
      s.genX = 160; s.idx = 1;
      generate();
    }

    function generate() {
      while (s.genX < s.camX + W * 1.8) {
        var i = s.idx++, prev = s.cols[s.cols.length - 1], diff = Math.min(1, i / 120);
        if (i > 5 && !prev.pit && Math.random() < 0.12 + diff * 0.08) {
          var pw = 70 + Math.random() * (60 + diff * 50);
          s.cols.push({ x: s.genX, w: pw, top: Infinity, pit: true, seed: i });
          if (Math.random() < 0.5) s.coins.push({ x: s.genX + pw / 2, y: prev.top - 70 - Math.random() * 40, got: false });
          s.genX += pw;
          s.genTop -= Math.random() * 26;
          continue;
        }
        var w = 40 + Math.random() * 58, r = Math.random(), rise;
        if (r < 0.7) rise = 14 + Math.random() * (26 + diff * 16);
        else if (r < 0.85) rise = 0;
        else rise = -(10 + Math.random() * 30);
        if (prev.pit) rise = Math.min(rise, 10);
        s.genTop -= rise;
        var c = { x: s.genX, w: w, top: s.genTop, pit: false, step: s.nextStep++, seed: i };
        s.cols.push(c);
        if (Math.random() < 0.34) s.coins.push({ x: s.genX + w / 2, y: s.genTop - 38 - Math.random() * 60, got: false });
        s.genX += w;
      }
      // forget what's far behind
      while (s.cols.length > 4 && s.cols[1].x + s.cols[1].w < s.camX - W) s.cols.shift();
      s.coins = s.coins.filter(function (c) { return c.x > s.camX - W && !(c.got && c.t > 0.6); });
    }

    function resize() {
      var dpr = window.devicePixelRatio || 1, cssW = canvas.clientWidth || 800;
      W = Math.max(520, Math.min(800, Math.round(cssW)));
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssW * (H / W) * dpr);
      canvas.style.height = (cssW * (H / W)) + 'px';
      draw();
    }

    function toWorld(e) {
      var b = canvas.getBoundingClientRect(), k = W / b.width;
      return { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k };
    }

    function aimVec() {
      if (drag) {
        var dx = drag.x0 - drag.x1, dy = drag.y0 - drag.y1, len = Math.sqrt(dx * dx + dy * dy);
        if (len < 10) return null;
        var p = Math.min(1, len / 150);
        return { vx: dx / len * p * MAXV, vy: dy / len * p * MAXV, p: p };
      }
      if (kAim.on) {
        var a = kAim.ang * Math.PI / 180;
        return { vx: Math.cos(a) * kAim.pow * MAXV, vy: -Math.sin(a) * kAim.pow * MAXV, p: kAim.pow };
      }
      return null;
    }

    function fling(v) {
      if (!v) return;
      if (s.mode === 'ready') s.mode = 'play';
      s.vx = v.vx; s.vy = v.vy;
      s.av = (v.vx >= 0 ? 1 : -1) * (5 + v.p * 9);
      s.grounded = false; s.rest = false; s.restT = 0; s.air = 0; s.spin = 0;
      start();
    }

    function pop(text, x, y, col) { s.pops.push({ text: text, x: x, y: y, t: 0, col: col || '#f5f0ff' }); }

    function collide(dt) {
      var touched = false;
      for (var i = 0; i < s.cols.length; i++) {
        var c = s.cols[i];
        if (c.pit || c.x > s.x + R || c.x + c.w < s.x - R) continue;
        var cx = Math.max(c.x, Math.min(s.x, c.x + c.w)), cy = Math.max(c.top, s.y);
        var dx = s.x - cx, dy = s.y - cy, d2 = dx * dx + dy * dy;
        if (s.y > c.top && s.x > c.x && s.x < c.x + c.w) { // sunk inside: pop out the top
          s.y = c.top - R; if (s.vy > 0) s.vy = 0; touched = true; land(c); continue;
        }
        if (d2 >= R * R) continue;
        var d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d;
        s.x += nx * (R - d); s.y += ny * (R - d);
        var vn = s.vx * nx + s.vy * ny;
        if (vn < 0) { s.vx -= 1.28 * vn * nx; s.vy -= 1.28 * vn * ny; }
        if (ny < -0.6) { touched = true; land(c); }
      }
      if (touched) {
        s.vx *= Math.max(0, 1 - 7 * dt);
        s.av = s.vx / R;
      }
      return touched;
    }

    function land(c) {
      if (!s.grounded && s.air > 0.22) {
        var flips = Math.floor(s.spin / (Math.PI * 2));
        if (flips > 0 && s.mode === 'play') {
          earn(flips); pop(flips > 1 ? 'FLIP x' + flips + '!' : 'FLIP!', s.x, s.y - 30, '#38bdf8');
        }
        s.spin = 0;
      }
      s.grounded = true; s.air = 0;
      if (c.step > s.steps && s.mode === 'play') {
        var gained = c.step - s.steps; s.steps = c.step;
        if (gained >= 3) pop('+' + gained + ' STEPS', s.x, s.y - 48, '#ff8a3d');
        if (s.steps % 25 === 0) { earn(5); pop(s.steps + ' STEPS! +5', s.x, s.y - 66, '#facc15'); }
      }
    }

    function earn(n) { s.earned += n; if (A) A.addCoins(n); }

    function update(dt) {
      s.t += dt;
      s.pops.forEach(function (p) { p.t += dt; p.y -= 30 * dt; });
      s.pops = s.pops.filter(function (p) { return p.t < 1.2; });
      s.coins.forEach(function (c) { if (c.got) c.t += dt; });
      s.trail.forEach(function (p) { p.age += dt; });
      s.trail = s.trail.filter(function (p) { return p.age < 1; });
      if (s.mode === 'over') return;

      if (!s.rest) {
        var n = 4, h = dt / n, touched = false;
        for (var k = 0; k < n; k++) {
          s.vy += G * h; s.x += s.vx * h; s.y += s.vy * h;
          if (collide(h)) touched = true;
        }
        if (!touched) { s.grounded = false; s.air += dt; s.spin += Math.abs(s.av) * dt; }
        s.ang += s.av * dt;
        if (!s.grounded) s.trail.push({ x: s.x, y: s.y, age: 0 });
        if (s.grounded && Math.abs(s.vx) < 14 && Math.abs(s.vy) < 40) {
          s.restT += dt; if (s.restT > 0.12) { s.rest = true; s.vx = s.vy = s.av = 0; }
        } else s.restT = 0;
      }

      // coins
      s.coins.forEach(function (c) {
        if (c.got) return;
        var dx = c.x - s.x, dy = c.y - s.y;
        if (dx * dx + dy * dy < (R + 11) * (R + 11)) { c.got = true; c.t = 0; if (s.mode === 'play') earn(1); }
      });

      // camera
      var tx = s.x - W * 0.35, ty = s.y - H * 0.62, f = Math.min(1, dt * 4);
      s.camX += (tx - s.camX) * f; s.camY += (ty - s.camY) * f;
      generate();

      // fell into a pit or off the world
      var floor = Infinity;
      for (var i = 0; i < s.cols.length; i++) { var c = s.cols[i]; if (!c.pit && Math.abs(c.x + c.w / 2 - s.x) < 260) floor = Math.min(floor, c.top); }
      if (floor === Infinity) floor = s.y - 1;
      if (s.y > floor + 320 || s.x < -420) gameOver();
    }

    function gameOver() {
      s.mode = 'over'; s.t = 0; drag = null;
      s.overLine = OVER_LINES[Math.floor(Math.random() * OVER_LINES.length)];
      var bonus = Math.floor(s.steps / 10); if (bonus) earn(bonus);
      s.bonus = bonus;
      if (s.steps > best) { best = s.steps; s.newBest = true; try { localStorage.setItem('renClimbBest', best); } catch (e) {} }
    }

    /* ---------- drawing ---------- */
    function stage() { return A ? A.stage() : { sky: ['#14101d', '#221833'], step: '#0e0b16', edge: '#38bdf8', face: 'rgba(168,85,247,.10)', deco: 'tags' }; }

    function drawBackdrop(st) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      st.sky.forEach(function (c, k) { g.addColorStop(k / Math.max(1, st.sky.length - 1), c); });
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var px = s.camX * 0.25, py = s.camY * 0.12, i, k0;
      if (st.deco === 'tags') {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        k0 = Math.floor(px / 170) - 1;
        for (i = k0; i < k0 + W / 170 + 3; i++) {
          var hx = hash(i), x = i * 170 - px, y = 60 + hash(i + 9) * 170;
          ctx.save(); ctx.translate(x, y); ctx.rotate((hx - 0.5) * 0.4);
          ctx.font = '900 ' + Math.round(22 + hash(i + 3) * 26) + 'px Segoe UI, Arial, sans-serif';
          ctx.fillStyle = ['rgba(56,189,248,.10)', 'rgba(168,85,247,.12)', 'rgba(236,72,153,.10)'][Math.floor(hx * 3)];
          ctx.fillText(TAGS[Math.floor(hash(i + 5) * TAGS.length)], 0, 0); ctx.restore();
        }
      } else if (st.deco === 'palms') {
        var sunY = H * 0.62;
        var sg = ctx.createRadialGradient(W * 0.68, sunY, 6, W * 0.68, sunY, 90); sg.addColorStop(0, 'rgba(255,214,140,.9)'); sg.addColorStop(1, 'rgba(255,138,61,0)');
        ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,200,120,.85)'; ctx.beginPath(); ctx.arc(W * 0.68, sunY, 34, 0, 7); ctx.fill();
        k0 = Math.floor(px / 210) - 1;
        for (i = k0; i < k0 + W / 210 + 3; i++) {
          if (hash(i) < 0.35) continue;
          var bx = i * 210 - px + hash(i + 1) * 80, by = H * 0.92, ph = 70 + hash(i + 2) * 60;
          ctx.strokeStyle = 'rgba(27,15,46,.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 12, by - ph * 0.5, bx + 4, by - ph); ctx.stroke();
          ctx.fillStyle = 'rgba(27,15,46,.8)';
          for (var f = 0; f < 5; f++) { ctx.save(); ctx.translate(bx + 4, by - ph); ctx.rotate(-2.7 + f * 0.75); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18, -12, 36, 4); ctx.quadraticCurveTo(18, -2, 0, 0); ctx.fill(); ctx.restore(); }
        }
      } else if (st.deco === 'city') {
        k0 = Math.floor(px / 60) - 1;
        for (i = k0; i < k0 + W / 60 + 3; i++) {
          var cx = i * 60 - px, bh = 60 + hash(i) * 150, top = H - bh + 40;
          ctx.fillStyle = 'rgba(15,23,42,.9)'; ctx.fillRect(cx, top, 54, H - top + 200);
          for (var wy = top + 10; wy < H; wy += 16) for (var wx = cx + 8; wx < cx + 48; wx += 12) {
            if (hash(i * 31 + wx * 7 + wy) > 0.72) { ctx.fillStyle = hash(wy + i) > 0.5 ? 'rgba(250,204,21,.55)' : 'rgba(34,211,238,.45)'; ctx.fillRect(wx, wy, 5, 7); }
          }
        }
      } else if (st.deco === 'brick') {
        ctx.strokeStyle = 'rgba(252,165,165,.06)'; ctx.lineWidth = 1;
        var ox = -(px % 48), oy = -(py % 24);
        for (var ry = oy; ry < H; ry += 24) {
          ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
          var shift = (Math.round((ry - oy) / 24) % 2) * 24;
          for (var rx = ox + shift; rx < W; rx += 48) { ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry + 24); ctx.stroke(); }
        }
      }
    }

    function drawCols(st) {
      s.cols.forEach(function (c) {
        if (c.pit) return;
        var x = c.x - s.camX, y = c.top - s.camY;
        if (x > W || x + c.w < 0) return;
        ctx.fillStyle = st.step; ctx.fillRect(x, y, c.w + 0.5, H - y + 2);
        ctx.fillStyle = st.face; ctx.fillRect(x, y + 3, 3, H - y);
        if (st.deco === 'brick') {
          ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1;
          for (var by = y + 10; by < H; by += 12) {
            ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + c.w, by); ctx.stroke();
            var sh = (Math.round((by - y) / 12) % 2) * 12;
            for (var bx = x + sh; bx < x + c.w; bx += 24) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 12); ctx.stroke(); }
          }
        } else if (st.deco === 'tags' && hash(c.seed) > 0.55) {
          // paint drips off the edge
          ctx.fillStyle = hash(c.seed + 2) > 0.5 ? 'rgba(56,189,248,.55)' : 'rgba(236,72,153,.55)';
          var dx = x + 6 + hash(c.seed + 4) * (c.w - 12), dl = 6 + hash(c.seed + 6) * 18;
          ctx.fillRect(dx, y, 2.5, dl); ctx.beginPath(); ctx.arc(dx + 1.25, y + dl, 2.2, 0, 7); ctx.fill();
        }
        ctx.fillStyle = st.edge; ctx.fillRect(x, y, c.w + 0.5, 3);
      });
    }

    function drawAim(v) {
      var px = s.x - s.camX, py = s.y - s.camY, vx = v.vx, vy = v.vy, x = px, y = py;
      ctx.fillStyle = 'rgba(245,240,255,.85)';
      for (var i = 1; i <= 16; i++) {
        var t = i * 0.045; x = px + vx * t; y = py + vy * t + 0.5 * G * t * t;
        ctx.globalAlpha = 1 - i / 18; ctx.beginPath(); ctx.arc(x, y, 3 - i * 0.12, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // power meter
      ctx.fillStyle = 'rgba(10,6,20,.7)'; ctx.fillRect(px - 22, py + 22, 44, 6);
      var g = ctx.createLinearGradient(px - 22, 0, px + 22, 0); g.addColorStop(0, '#7c5cff'); g.addColorStop(0.55, '#ec4899'); g.addColorStop(1, '#ff8a3d');
      ctx.fillStyle = g; ctx.fillRect(px - 22, py + 22, 44 * v.p, 6);
    }

    function draw() {
      if (!s) return;
      var k = canvas.width / W, st = stage();
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawBackdrop(st);
      drawCols(st);

      // coins
      s.coins.forEach(function (c) {
        var x = c.x - s.camX, y = c.y - s.camY;
        if (x < -20 || x > W + 20) return;
        if (c.got) { ctx.globalAlpha = Math.max(0, 1 - c.t / 0.5); y -= c.t * 60; }
        if (A) A.drawCoin(ctx, x, y + Math.sin(s.t * 3 + c.x) * 3, 9, s.t + c.x);
        else { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
      });

      // trail + player
      if (A && s.trail.length) {
        ctx.save(); ctx.translate(-s.camX, -s.camY); A.drawTrail(ctx, s.trail); ctx.restore();
      }
      if (s.rest && s.mode !== 'over') { var v = aimVec(); if (v) drawAim(v); }
      ctx.save(); ctx.translate(s.x - s.camX, s.y - s.camY); ctx.rotate(s.ang);
      if (A) A.drawPlayer(ctx, R, s.t); else { ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); }
      ctx.restore();

      // pop-ups
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      s.pops.forEach(function (p) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / 1.2); ctx.font = '900 16px Segoe UI, Arial, sans-serif';
        ctx.fillStyle = p.col; ctx.fillText(p.text, p.x - s.camX, p.y - s.camY);
      });
      ctx.globalAlpha = 1;

      // HUD
      ctx.textBaseline = 'top';
      ctx.font = '900 34px Segoe UI, Arial, sans-serif'; ctx.fillStyle = 'rgba(245,240,255,.92)';
      if (s.mode !== 'ready') ctx.fillText(fmt(s.steps), W / 2, 12);
      ctx.textAlign = 'right'; ctx.font = '700 15px Consolas, monospace';
      ctx.fillStyle = '#b3a9d6'; ctx.fillText('BEST ' + fmt(best), W - 16, 14);
      if (A) { A.drawCoin(ctx, W - 16 - ctx.measureText(fmt(A.coins())).width - 12, 42, 7, 0); ctx.fillStyle = '#facc15'; ctx.fillText(fmt(A.coins()), W - 16, 35); }

      ctx.textAlign = 'center';
      if (s.mode === 'ready') {
        ctx.font = '900 24px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#f5f0ff'; ctx.fillText('REN CLIMB', W / 2, 26);
        ctx.font = '600 15px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#d8d0f0';
        ctx.fillText('Drag back and let go to fling Ren up the stairs', W / 2, 60);
        ctx.fillStyle = '#b3a9d6'; ctx.fillText('Grab coins, land flips, don\'t fall in the gaps', W / 2, 82);
      } else if (s.mode === 'over') {
        ctx.fillStyle = 'rgba(10,6,20,.6)'; ctx.fillRect(0, 0, W, H);
        ctx.font = '900 26px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#f5f0ff';
        ctx.fillText(s.newBest ? 'NEW BEST: ' + fmt(s.steps) + ' STEPS!' : fmt(s.steps) + ' STEPS', W / 2, H * 0.24);
        ctx.font = 'italic 600 16px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#e9d5ff';
        ctx.fillText('"' + s.overLine + '"', W / 2, H * 0.24 + 40);
        ctx.font = '700 15px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#facc15';
        ctx.fillText('+' + fmt(s.earned) + ' coins this run' + (s.bonus ? ' (incl. ' + s.bonus + ' step bonus)' : ''), W / 2, H * 0.24 + 72);
        ctx.font = '600 14px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#b3a9d6';
        ctx.fillText('Tap or press space to try again', W / 2, H * 0.24 + 100);
      }
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      update(dt); draw();
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (!running && visible) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    function restartIfOver() {
      if (s.mode === 'over') { if (s.t > 0.5) { reset(); start(); } return true; }
      return false;
    }

    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault(); canvas.focus({ preventScroll: true }); kAim.on = false;
      if (restartIfOver()) return;
      if (!s.rest) return;
      var p = toWorld(e); drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, id: e.pointerId };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      start();
    });
    canvas.addEventListener('pointermove', function (e) { if (drag && e.pointerId === drag.id) { var p = toWorld(e); drag.x1 = p.x; drag.y1 = p.y; } });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var v = aimVec(); drag = null; if (v && s.rest) fling(v);
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', function () { drag = null; });

    canvas.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === ' ' || k === 'Enter') {
        e.preventDefault(); if (e.repeat) return;
        if (restartIfOver()) return;
        if (!kAim.on) { kAim.on = true; start(); return; }
        if (s.rest) fling(aimVec());
        return;
      }
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault(); kAim.on = true;
        if (k === 'ArrowLeft') kAim.ang = Math.min(85, kAim.ang + 3);
        if (k === 'ArrowRight') kAim.ang = Math.max(5, kAim.ang - 3);
        if (k === 'ArrowUp') kAim.pow = Math.min(1, kAim.pow + 0.05);
        if (k === 'ArrowDown') kAim.pow = Math.max(0.15, kAim.pow - 0.05);
        start();
      }
    });

    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (!visible) stop(); else start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting && !document.hidden; if (!visible) stop(); else start(); }).observe(canvas);
    }
    if (A) A.onChange(function () { if (!running) draw(); });

    reset();
    window.addEventListener('resize', resize);
    resize();
    start();
  }

  [].forEach.call(document.querySelectorAll('canvas.ren-climb'), setup);
})();
