/* Ren Arcade shop: coins, unlocks and cosmetics shared by Ren Run and Ren Climb.
   Everything is saved in this browser only (localStorage). No real money, ever. */
(function () {
  var KEY_COINS = 'renCoins', KEY_OWNED = 'renOwned', KEY_EQUIP = 'renEquip';

  var ITEMS = [
    // Ren skins
    { id: 'ren',      cat: 'ren',   name: 'Classic Ren',  price: 0 },
    { id: 'shades',   cat: 'ren',   name: 'Shades Ren',   price: 120 },
    { id: 'villain',  cat: 'ren',   name: 'Villain Ren',  price: 200 },
    { id: 'glitch',   cat: 'ren',   name: 'Glitch Ren',   price: 280 },
    { id: 'golden',   cat: 'ren',   name: 'Golden Ren',   price: 450 },
    // Site-themed objects
    { id: 'fish',     cat: 'obj',   name: 'The Fish',     price: 100 },
    { id: 'pad',      cat: 'obj',   name: 'Controller',   price: 150 },
    { id: 'can',      cat: 'obj',   name: 'Spray Can',    price: 180 },
    { id: 'palm',     cat: 'obj',   name: 'Palm Tree',    price: 220 },
    { id: 'cools',    cat: 'obj',   name: 'The Cool S',   price: 300 },
    // Trails
    { id: 't-none',   cat: 'trail', name: 'No Trail',     price: 0 },
    { id: 't-spray',  cat: 'trail', name: 'Spray Paint',  price: 120 },
    { id: 't-spark',  cat: 'trail', name: 'Sparkles',     price: 180 },
    { id: 't-sunset', cat: 'trail', name: 'Sunset Streak', price: 260 },
    // Stages
    { id: 's-graffiti', cat: 'stage', name: 'Graffiti Wall', price: 0 },
    { id: 's-sunset',   cat: 'stage', name: 'Sunset Strip',  price: 200 },
    { id: 's-night',    cat: 'stage', name: 'Night City',    price: 260 },
    { id: 's-brick',    cat: 'stage', name: 'Brick Alley',   price: 320 }
  ];
  var CATS = [
    { id: 'ren', label: 'Ren', slot: 'player' },
    { id: 'obj', label: 'Objects', slot: 'player' },
    { id: 'trail', label: 'Trails', slot: 'trail' },
    { id: 'stage', label: 'Stages', slot: 'stage' }
  ];
  var byId = {}; ITEMS.forEach(function (it) { byId[it.id] = it; });

  function load(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var coins = Math.max(0, Math.floor(+load(KEY_COINS, 0) || 0));
  var owned = load(KEY_OWNED, []); if (!Array.isArray(owned)) owned = [];
  var equip = load(KEY_EQUIP, {}) || {};
  ['ren', 't-none', 's-graffiti'].forEach(function (id) { if (owned.indexOf(id) < 0) owned.push(id); });
  if (!byId[equip.player] || owned.indexOf(equip.player) < 0) equip.player = 'ren';
  if (!byId[equip.trail] || owned.indexOf(equip.trail) < 0) equip.trail = 't-none';
  if (!byId[equip.stage] || owned.indexOf(equip.stage) < 0) equip.stage = 's-graffiti';

  var listeners = [];
  function emit() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }

  // The mascot picture used by the Ren skins
  var avatar = new Image(), avatarReady = false;
  avatar.onload = function () { avatarReady = true; emit(); };
  var pageAvatar = document.querySelector('.about-logo');
  avatar.src = (pageAvatar && pageAvatar.getAttribute('src')) || 'avatar.jpg';

  var STAGES = {
    's-graffiti': { sky: ['#14101d', '#221833'], step: '#0e0b16', edge: '#38bdf8', face: 'rgba(168,85,247,.10)', deco: 'tags', ground: 'rgba(168,85,247,.7)', dash: 'rgba(56,189,248,.35)', fill: null },
    's-sunset':   { sky: ['#2b1055', '#c2417f', '#ff8a3d'], step: '#1b0f2e', edge: '#ff8a3d', face: 'rgba(236,72,153,.12)', deco: 'palms', ground: '#ff8a3d', dash: 'rgba(236,72,153,.5)', fill: ['rgba(43,16,85,.55)', 'rgba(194,65,127,.35)', 'rgba(255,138,61,.25)'] },
    's-night':    { sky: ['#050816', '#0f1a3a'], step: '#0b1120', edge: '#22d3ee', face: 'rgba(34,211,238,.08)', deco: 'city', ground: '#22d3ee', dash: 'rgba(250,204,21,.45)', fill: ['rgba(5,8,22,.75)', 'rgba(15,26,58,.6)'] },
    's-brick':    { sky: ['#1a1020', '#2a1420'], step: '#6b1d1d', edge: '#fca5a5', face: 'rgba(0,0,0,.25)', deco: 'brick', ground: '#ef4444', dash: 'rgba(252,165,165,.4)', fill: ['rgba(26,16,32,.7)', 'rgba(42,20,32,.6)'] }
  };

  /* ---------- drawing ---------- */
  function circle(ctx, r) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.closePath(); }

  function drawRen(ctx, r, look, t) {
    ctx.save(); circle(ctx, r); ctx.save(); ctx.clip();
    var ix = -r * 1.18, iy = -r, is = r * 2.36;
    if (avatarReady) {
      if (look === 'villain') ctx.filter = 'hue-rotate(110deg) saturate(1.3)';
      if (look === 'golden') ctx.filter = 'sepia(1) saturate(2.4) brightness(1.08)';
      ctx.drawImage(avatar, ix, iy, is, is);
      ctx.filter = 'none';
      if (look === 'glitch') {
        var j = Math.sin((t || 0) * 23) * r * 0.08;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35;
        ctx.drawImage(avatar, ix + r * 0.12 + j, iy, is, is);
        ctx.fillStyle = 'rgba(56,189,248,.35)'; ctx.fillRect(-r, -r * 0.2 + j * 2, r * 2, r * 0.18);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    } else { ctx.fillStyle = '#a855f7'; ctx.fillRect(-r, -r, r * 2, r * 2); }
    if (look === 'shades') {
      ctx.translate(r * 0.29, r * 0.16); ctx.rotate(0.12);
      ctx.fillStyle = '#0b0b10'; ctx.strokeStyle = '#0b0b10'; ctx.lineWidth = r * 0.07;
      ctx.beginPath(); ctx.ellipse(-r * 0.2, 0, r * 0.2, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.22, 0, r * 0.2, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.02, -r * 0.03); ctx.lineTo(r * 0.04, -r * 0.03); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-r * 0.3, -r * 0.07, r * 0.09, r * 0.04); ctx.fillRect(r * 0.12, -r * 0.07, r * 0.09, r * 0.04);
    }
    ctx.restore();
    var ring = look === 'villain' ? '#22c55e' : look === 'golden' ? '#facc15' : look === 'glitch' ? '#38bdf8' : '#a855f7';
    ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = ring; circle(ctx, r); ctx.stroke();
    ctx.restore();
  }

  function drawObject(ctx, r, id) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (id === 'fish') {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.ellipse(-r * 0.15, 0, r * 0.8, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(r * 1.05, -r * 0.45); ctx.lineTo(r * 1.05, r * 0.45); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.42); ctx.lineTo(r * 0.1, -r * 0.75); ctx.lineTo(r * 0.25, -r * 0.35); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.55, -r * 0.1, r * 0.16, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-r * 0.6, -r * 0.1, r * 0.08, 0, 7); ctx.fill();
    } else if (id === 'pad') {
      ctx.fillStyle = '#7c3aed'; ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = Math.max(1.5, r * 0.08);
      ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.45); ctx.lineTo(r * 0.6, -r * 0.45);
      ctx.quadraticCurveTo(r * 1.05, -r * 0.45, r * 1.02, r * 0.25); ctx.quadraticCurveTo(r * 0.98, r * 0.75, r * 0.6, r * 0.6);
      ctx.lineTo(r * 0.3, r * 0.3); ctx.lineTo(-r * 0.3, r * 0.3); ctx.lineTo(-r * 0.6, r * 0.6);
      ctx.quadraticCurveTo(-r * 0.98, r * 0.75, -r * 1.02, r * 0.25); ctx.quadraticCurveTo(-r * 1.05, -r * 0.45, -r * 0.6, -r * 0.45);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e9d5ff'; ctx.fillRect(-r * 0.62, -r * 0.08, r * 0.36, r * 0.12); ctx.fillRect(-r * 0.5, -r * 0.2, r * 0.12, r * 0.36);
      [['#38bdf8', 0.5, -0.18], ['#ec4899', 0.68, 0], ['#22c55e', 0.5, 0.18], ['#facc15', 0.32, 0]].forEach(function (b) {
        ctx.fillStyle = b[0]; ctx.beginPath(); ctx.arc(r * b[1], r * b[2], r * 0.09, 0, 7); ctx.fill();
      });
    } else if (id === 'can') {
      var g = ctx.createLinearGradient(-r * 0.45, 0, r * 0.45, 0); g.addColorStop(0, '#7c5cff'); g.addColorStop(0.55, '#ec4899'); g.addColorStop(1, '#ff8a3d');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.55); ctx.lineTo(r * 0.42, -r * 0.55); ctx.lineTo(r * 0.42, r * 0.95); ctx.lineTo(-r * 0.42, r * 0.95); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d4d4d8'; ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.42, r * 0.22, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#18181b'; ctx.fillRect(-r * 0.12, -r * 0.98, r * 0.24, r * 0.24);
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(r * 0.42) + 'px Segoe UI, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('R', 0, r * 0.25);
    } else if (id === 'palm') {
      ctx.strokeStyle = '#7c4a1e'; ctx.lineWidth = r * 0.22;
      ctx.beginPath(); ctx.moveTo(-r * 0.1, r * 0.95); ctx.quadraticCurveTo(r * 0.25, r * 0.2, 0, -r * 0.35); ctx.stroke();
      ctx.fillStyle = '#16a34a';
      [-2.6, -1.9, -1.2, -0.55, 0.1].forEach(function (a) {
        ctx.save(); ctx.translate(0, -r * 0.4); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * 0.45, -r * 0.28, r * 0.95, r * 0.08); ctx.quadraticCurveTo(r * 0.45, -r * 0.02, 0, 0); ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(r * 0.08, -r * 0.3, r * 0.1, 0, 7); ctx.fill();
    } else if (id === 'cools') {
      // The Cool S, built from its classic 6-stroke grid
      var u = r * 0.3, seg = [
        [0,1, 0,2.5],[1,1, 1,2.5],[2,1, 2,2.5],[0,3.5, 0,5],[1,3.5, 1,5],[2,3.5, 2,5],
        [0,1, 1,0],[1,0, 2,1],[0,5, 1,6],[1,6, 2,5],[0,2.5, 1,3.5],[1,2.5, 2,3.5],[2,2.5, 1.5,3],[0,3.5, 0.5,3]
      ];
      function strokeS(w, col) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        seg.forEach(function (p) { ctx.moveTo((p[0] - 1) * u, (p[1] - 3) * u); ctx.lineTo((p[2] - 1) * u, (p[3] - 3) * u); });
        ctx.stroke();
      }
      strokeS(Math.max(4, r * 0.3), '#0b0b10');
      strokeS(Math.max(2, r * 0.14), '#f5f0ff');
    }
    ctx.restore();
  }

  function drawPlayer(ctx, r, t, id) {
    id = id || equip.player;
    if (byId[id] && byId[id].cat === 'obj') drawObject(ctx, r, id); else drawRen(ctx, r, id === 'ren' ? 'classic' : id, t);
  }

  // Trails: pts = [{x,y,age}] newest last, ages in seconds
  function drawTrail(ctx, pts, id) {
    id = id || equip.trail;
    if (id === 't-none' || !pts.length) return;
    ctx.save();
    if (id === 't-spray') {
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], a = Math.max(0, 1 - p.age / 0.9);
        if (!p.dots) { p.dots = []; for (var k = 0; k < 5; k++) p.dots.push([(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, 0.8 + Math.random() * 1.8, Math.random() < 0.5]); }
        p.dots.forEach(function (d) { ctx.fillStyle = (d[3] ? 'rgba(56,189,248,' : 'rgba(168,85,247,') + (a * 0.8).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x + d[0], p.y + d[1], d[2], 0, 7); ctx.fill(); });
      }
    } else if (id === 't-spark') {
      for (var j = 0; j < pts.length; j += 2) {
        var q = pts[j], b = Math.max(0, 1 - q.age / 0.8), s = 2 + b * 4;
        if (q.sx == null) { q.sx = (Math.random() - 0.5) * 16; q.sy = (Math.random() - 0.5) * 16; }
        ctx.fillStyle = 'rgba(255,255,255,' + b.toFixed(3) + ')';
        ctx.beginPath(); var x = q.x + q.sx, y = q.y + q.sy;
        ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.3, y - s * 0.3); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.3, y + s * 0.3);
        ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.3, y + s * 0.3); ctx.lineTo(x - s, y); ctx.lineTo(x - s * 0.3, y - s * 0.3); ctx.fill();
      }
    } else if (id === 't-sunset') {
      var cols = ['124,92,255', '236,72,153', '255,138,61'];
      ctx.lineCap = 'round';
      for (var m = 1; m < pts.length; m++) {
        var p0 = pts[m - 1], p1 = pts[m], c = Math.max(0, 1 - p1.age / 0.7);
        ctx.strokeStyle = 'rgba(' + cols[Math.min(2, Math.floor((m / pts.length) * 3))] + ',' + (c * 0.85).toFixed(3) + ')';
        ctx.lineWidth = 2 + c * 9; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCoin(ctx, x, y, r, t) {
    var sx = Math.abs(Math.cos((t || 0) * 3)) * 0.65 + 0.35;
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1);
    var g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); g.addColorStop(0, '#fff4c2'); g.addColorStop(0.5, '#facc15'); g.addColorStop(1, '#d97706');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,53,15,.7)'; ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke();
    if (sx > 0.6) { ctx.fillStyle = '#7c2d12'; ctx.font = '900 ' + Math.round(r * 1.15) + 'px Segoe UI, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('R', 0, r * 0.08); }
    ctx.restore();
  }

  /* ---------- public API ---------- */
  window.RenArcade = {
    items: ITEMS, cats: CATS,
    coins: function () { return coins; },
    addCoins: function (n) { n = Math.floor(n); if (n > 0) { coins += n; save(KEY_COINS, coins); emit(); } },
    owns: function (id) { return owned.indexOf(id) >= 0; },
    equipped: function (slot) { return equip[slot]; },
    stage: function () { return STAGES[equip.stage] || STAGES['s-graffiti']; },
    stages: STAGES,
    buy: function (id) {
      var it = byId[id]; if (!it || owned.indexOf(id) >= 0 || coins < it.price) return false;
      coins -= it.price; owned.push(id); save(KEY_COINS, coins); save(KEY_OWNED, owned);
      this.equip(id); return true;
    },
    equip: function (id) {
      var it = byId[id]; if (!it || owned.indexOf(id) < 0) return;
      var slot = it.cat === 'trail' ? 'trail' : it.cat === 'stage' ? 'stage' : 'player';
      equip[slot] = id; save(KEY_EQUIP, equip); emit();
    },
    onChange: function (f) { listeners.push(f); },
    drawPlayer: drawPlayer, drawTrail: drawTrail, drawCoin: drawCoin
  };

  /* ---------- shop UI ---------- */
  function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function preview(cv, it) {
    var ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, S = 72;
    cv.width = S * dpr; cv.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, S, S);
    if (it.cat === 'ren' || it.cat === 'obj') { ctx.save(); ctx.translate(S / 2, S / 2); drawPlayer(ctx, 24, 0.3, it.id); ctx.restore(); }
    else if (it.cat === 'trail') {
      if (it.id === 't-none') { ctx.strokeStyle = 'rgba(179,169,214,.5)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(12, 52); ctx.quadraticCurveTo(36, 8, 60, 30); ctx.stroke(); }
      else {
        var pts = []; for (var i = 0; i < 26; i++) { var f = i / 25; pts.push({ x: 8 + f * 52, y: 56 - Math.sin(f * 2.6) * 36, age: (1 - f) * 0.6 }); }
        drawTrail(ctx, pts, it.id);
      }
    } else {
      var st = STAGES[it.id], g = ctx.createLinearGradient(0, 0, 0, S);
      st.sky.forEach(function (c, k) { g.addColorStop(k / Math.max(1, st.sky.length - 1), c); });
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = st.step; var y = 58;
      for (var x = 0; x < S; x += 14) { ctx.fillRect(x, y, 14, S - y); ctx.fillStyle = st.edge; ctx.fillRect(x, y, 14, 2); ctx.fillStyle = st.step; y -= 7; }
    }
  }

  function buildShop(root) {
    var cat = 'ren';
    root.innerHTML =
      '<div class="shop-head"><div class="shop-tabs" role="tablist" aria-label="Shop categories"></div>' +
      '<p class="shop-wallet">You have <b class="coin-count">0</b> coins</p></div>' +
      '<div class="shop-grid"></div><p class="shop-status" role="status" aria-live="polite"></p>';
    var tabs = root.querySelector('.shop-tabs'), grid = root.querySelector('.shop-grid'), status = root.querySelector('.shop-status');
    CATS.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = c.label; b.setAttribute('role', 'tab'); b.dataset.cat = c.id;
      b.addEventListener('click', function () { cat = c.id; render(); });
      tabs.appendChild(b);
    });
    function render() {
      [].forEach.call(tabs.children, function (b) { var on = b.dataset.cat === cat; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      grid.innerHTML = '';
      var slot = cat === 'trail' ? 'trail' : cat === 'stage' ? 'stage' : 'player';
      ITEMS.filter(function (it) { return it.cat === cat; }).forEach(function (it) {
        var have = owned.indexOf(it.id) >= 0, on = equip[slot] === it.id;
        var card = document.createElement('div'); card.className = 'shop-card' + (on ? ' on' : '');
        var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); card.appendChild(cv);
        var nm = document.createElement('span'); nm.className = 'shop-name'; nm.textContent = it.name; card.appendChild(nm);
        var b = document.createElement('button'); b.type = 'button';
        if (on) { b.textContent = 'Equipped'; b.disabled = true; }
        else if (have) { b.textContent = 'Equip'; b.className = 'equip'; }
        else { b.innerHTML = '<i class="coin-dot" aria-hidden="true"></i>' + fmt(it.price); b.className = 'buy'; b.setAttribute('aria-label', 'Buy ' + it.name + ' for ' + it.price + ' coins'); if (coins < it.price) b.classList.add('short'); }
        b.addEventListener('click', function () {
          if (have) { RenArcade.equip(it.id); status.textContent = it.name + ' equipped.'; }
          else if (coins >= it.price) { RenArcade.buy(it.id); status.textContent = 'Unlocked ' + it.name + '! It\'s equipped.'; }
          else { status.textContent = 'You need ' + fmt(it.price - coins) + ' more coins. Go play a round.'; }
        });
        card.appendChild(b); grid.appendChild(card);
        preview(cv, it);
      });
    }
    RenArcade.onChange(render);
    render();
  }

  function syncCounts() { [].forEach.call(document.querySelectorAll('.coin-count'), function (el) { el.textContent = fmt(coins); }); }
  RenArcade.onChange(syncCounts);

  function init() {
    [].forEach.call(document.querySelectorAll('.ren-shop'), buildShop);
    syncCounts();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
