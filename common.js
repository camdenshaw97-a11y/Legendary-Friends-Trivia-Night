/* Shared by the TV page and the phone page. */
(function () {
  'use strict';
  var F = window.Game = {};
  var H = window.Heroes, W = window.Worlds;

  // Change these to rename the game everywhere.
  F.TITLE = 'LEGENDARY FRIENDS';
  F.SUB = 'QUEST FOR TRIVIA';
  // Shown small on the start screens. Goes up with every change; CHANGELOG.md says what each one was.
  F.VERSION = '1.9';

  F.$ = function (sel, root) { return (root || document).querySelector(sel); };
  F.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  F.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };
  F.clock = function (ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60);
    s = s % 60; m = m % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  };
  F.num = function (n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

  F.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  };

  /* ---- live connection with automatic reconnect ---- */
  F.connect = function (opts) {
    var ws = null, timer = null, tries = 0, stopped = false;
    var myBuild = document.documentElement.getAttribute('data-build');
    function freshCheck() {
      if (!myBuild || !window.fetch) return;
      fetch('/version', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
        if (!/^[0-9a-f]{12}$/.test(v) || v === myBuild) return;
        var last = Number(F.store.get('lf.reloadAt', 0));
        if (Date.now() - last < 30000) return;
        F.store.set('lf.reloadAt', Date.now());
        try { sessionStorage.setItem('lf.auto', '1'); } catch (e) { /* private mode */ }
        location.reload();
      }).catch(function () { /* offline: try again next time */ });
    }
    function open() {
      timer = null;
      if (stopped) return;
      try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch (e) { return retry(); }
      var mine = ws;
      mine.onopen = function () {
        tries = 0; freshCheck();
        if (opts.onStatus) opts.onStatus(true);
        var h = opts.hello && opts.hello();
        if (h) mine.send(JSON.stringify(h));
      };
      mine.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (err) { return; } opts.onMessage(m); };
      mine.onclose = function () { if (ws !== mine) return; if (opts.onStatus) opts.onStatus(false); retry(); };
      mine.onerror = function () { try { mine.close(); } catch (e) { /* ignore */ } };
    }
    function retry() { if (stopped || timer) return; timer = setTimeout(open, Math.min(4000, 300 + 500 * tries++)); }
    var api = {
      send: function (m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; },
      stop: function () { stopped = true; if (timer) clearTimeout(timer); try { ws.close(); } catch (e) { /* ignore */ } }
    };
    open();
    setInterval(function () { api.send({ t: 'ping' }); }, 20000);
    setInterval(function () { try { fetch('/health').catch(function () {}); freshCheck(); } catch (e) { /* ignore */ } }, 4 * 60 * 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !stopped && (!ws || ws.readyState > 1)) { if (timer) { clearTimeout(timer); timer = null; } tries = 0; open(); }
    });
    return api;
  };

  F.stayAwake = function () {
    var lock = null;
    function ask() {
      if (!navigator.wakeLock || document.hidden) return;
      try { navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {}); } catch (e) { /* not allowed here */ }
    }
    ask();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ask(); });
    document.addEventListener('click', function () { if (!lock) ask(); }, { passive: true });
  };

  F.fit = function (el, min) {
    el.style.fontSize = '';
    var size = parseFloat(getComputedStyle(el).fontSize), floor = min || size * 0.45, guard = 0;
    while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && size > floor && guard++ < 60) {
      size -= Math.max(1, size * 0.05);
      el.style.fontSize = size + 'px';
    }
  };

  var calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  F.motionOK = function () { return !(calm && calm.matches); };
  F.anim = function (el, frames, opts) {
    if (!el || !el.animate || !F.motionOK()) return null;
    try { return el.animate(frames, opts); } catch (e) { return null; }
  };
  F.bump = function (el, scale) {
    return F.anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(' + (scale || 1.2) + ')', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
  };
  F.shake = function (el) {
    return F.anim(el, [0, -6, 12, -18, 18, -14, 12, -8, 4, 0].map(function (x) { return { transform: 'translateX(' + x + 'px)' }; }), { duration: 480, easing: 'ease-out' });
  };

  /* ---- redraw a block of HTML without throwing away what is already on screen ---- */
  function keyOf(n) { return n.nodeType === 1 ? (n.getAttribute('data-key') || n.id || null) : null; }
  function morphKids(from, to) {
    var want = {}, cur = from.firstChild, next = to.firstChild, n, k, hit, c, clear;
    function id(x) { var kk = keyOf(x); return kk ? x.nodeName + '|' + kk : null; }
    function drop(x) { if (x === cur) cur = cur.nextSibling; from.removeChild(x); }
    for (n = to.firstChild; n; n = n.nextSibling) if (id(n)) want[id(n)] = 1;
    while (next) {
      n = next; next = next.nextSibling;
      while (cur && id(cur) && !want[id(cur)]) drop(cur);
      k = id(n); hit = null;
      for (c = cur; c; c = c.nextSibling) if (k ? id(c) === k : (!id(c) && c.nodeName === n.nodeName)) { hit = c; break; }
      if (hit && hit !== cur) {
        clear = true;
        for (c = cur; c !== hit; c = c.nextSibling) if (id(c) && want[id(c)]) { clear = false; break; }
        if (clear) while (cur !== hit) drop(cur);
      }
      if (hit) { if (hit === cur) cur = cur.nextSibling; else from.insertBefore(hit, cur); morphNode(hit, n); }
      else from.insertBefore(n, cur);
    }
    while (cur) drop(cur);
  }
  function morphNode(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    var i, at, name;
    for (i = a.attributes.length - 1; i >= 0; i--) { name = a.attributes[i].name; if (!b.hasAttribute(name) && name.indexOf('data-fx-') !== 0) a.removeAttribute(name); }
    for (i = 0; i < b.attributes.length; i++) { at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    if (a.nodeName === 'INPUT' || a.nodeName === 'TEXTAREA' || a.nodeName === 'SELECT') {
      if (document.activeElement !== a) { var v = b.getAttribute('value') || ''; if (a.value !== v) a.value = v; }
      return;
    }
    if (a.hasAttribute('data-live') || a.hasAttribute('data-static')) return;
    morphKids(a, b);
  }
  F.morph = function (root, html) { var t = document.createElement('template'); t.innerHTML = html; morphKids(root, t.content); };

  F.pressFx = function () {
    var held = null, t0 = 0;
    function release() { var b = held; held = null; if (b) setTimeout(function () { b.removeAttribute('data-fx-press'); }, Math.max(0, 110 - (performance.now() - t0))); }
    document.addEventListener('pointerdown', function (e) {
      var b = e.target.closest ? e.target.closest('button, a.tvbtn, a.link, .tap') : null;
      if (!b || b.disabled) return;
      if (held && held !== b) held.removeAttribute('data-fx-press');
      held = b; t0 = performance.now();
      b.setAttribute('data-fx-press', '');
    }, { passive: true });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) { addEventListener(ev, release, { passive: true }); });
    document.addEventListener('touchstart', function () {}, { passive: true });
  };

  /* ---- dialogs styled like the game ---- */
  F.dialog = function (o) {
    return new Promise(function (resolve) {
      var back = document.createElement('div');
      back.className = 'dlg-back';
      var h = '<div class="dlg" role="dialog">' + (o.title ? '<h2>' + F.esc(o.title) + '</h2>' : '') + (o.text ? '<p>' + F.esc(o.text) + '</p>' : '') + (o.html || '');
      if (o.input) h += '<input class="dlg-in" maxlength="' + (o.input.maxlength || 40) + '" placeholder="' + F.esc(o.input.placeholder || '') + '" value="' + F.esc(o.input.value || '') + '">';
      h += '<div class="dlg-row">' + (o.buttons || [{ label: 'OK', kind: 'pri', value: true }]).map(function (b, i) { return '<button class="dlg-btn ' + (b.kind || '') + '" data-i="' + i + '">' + F.esc(b.label) + '</button>'; }).join('') + '</div></div>';
      back.innerHTML = h;
      document.body.appendChild(back);
      var inp = back.querySelector('.dlg-in');
      function done(v) { back.classList.add('out'); setTimeout(function () { back.remove(); }, 180); resolve(v); }
      back.addEventListener('click', function (e) {
        var b = e.target.closest('.dlg-btn');
        if (b) { var bt = (o.buttons || [{ value: true }])[Number(b.getAttribute('data-i'))]; done(inp ? { value: bt.value, text: inp.value } : bt.value); }
        else if (e.target === back && !o.input) done(o.cancel === undefined ? false : o.cancel);
      });
      if (inp) { setTimeout(function () { inp.focus(); inp.select(); }, 60); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var pri = (o.buttons || []).findIndex(function (b) { return b.kind === 'pri'; }); done({ value: pri >= 0 ? o.buttons[pri].value : true, text: inp.value }); } }); }
      addEventListener('keydown', function esc(e) { if (e.key === 'Escape' && back.parentNode) { done(o.cancel === undefined ? false : o.cancel); removeEventListener('keydown', esc); } });
    });
  };
  F.confirm = function (title, text, okLabel, danger) {
    return F.dialog({ title: title, text: text, buttons: [{ label: okLabel || 'OK', kind: danger ? 'red' : 'pri', value: true }, { label: 'Cancel', kind: 'ghost', value: false }] });
  };

  /* ---- sound effects, synthesized so there are no audio files to load ---- */
  F.sfx = (function () {
    var ctx = null, muted = false, master = null;
    function ac() {
      if (!ctx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (C) { ctx = new C(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination); }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(o) {
      var c = ac(); if (!c || muted) return;
      var t = c.currentTime + (o.t || 0), d = o.d || 0.3;
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.g || 0.3, t + (o.a || 0.012));
      if (o.hold) g.gain.setValueAtTime(o.g || 0.3, t + d - 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + d + 0.05);
    }
    function noise(t, d, g, freq, q) {
      var c = ac(); if (!c || muted) return;
      var n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), data = buf.getChannelData(0);
      for (var i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 2500; f.Q.value = q || 1.2;
      gn.gain.value = g;
      src.connect(f); f.connect(gn); gn.connect(master);
      src.start(c.currentTime + (t || 0));
    }
    function bell(f, t, g) { tone({ f: f, t: t, d: 1.0, g: g }); tone({ f: f * 2, t: t, d: 0.6, g: g * 0.35 }); tone({ f: f * 3.01, t: t, d: 0.3, g: g * 0.15 }); }
    return {
      unlock: ac, ctx: ac,
      mute: function (v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.03); },
      isMuted: function () { return muted; },
      tick: function () { tone({ f: 1000, type: 'square', d: 0.04, g: 0.08 }); },
      join: function () { tone({ f: 660, d: 0.09, g: 0.14 }); tone({ f: 990, t: 0.08, d: 0.2, g: 0.14 }); },
      ping: function () { tone({ f: 1760, type: 'sine', d: 0.1, g: 0.14 }); tone({ f: 2349, type: 'sine', t: 0.1, d: 0.25, g: 0.12 }); },
      tap: function () { tone({ f: 880, type: 'triangle', d: 0.06, g: 0.1 }); },
      // A question lands: a two-note call.
      ask: function () { tone({ f: 523, type: 'triangle', d: 0.12, g: 0.14 }); tone({ f: 784, type: 'triangle', t: 0.12, d: 0.35, g: 0.14 }); },
      // Heroes hit the monster: a crunch and a bright ring.
      hit: function (big) { noise(0, 0.12, 0.7, 500, 0.7); tone({ f: 110, f2: 55, type: 'sawtooth', d: 0.2, g: 0.2 }); if (big) { tone({ f: 1046, type: 'sine', t: 0.1, d: 0.5, g: 0.1 }); noise(0.1, 0.3, 0.5, 2500, 0.8); } },
      // The monster hits back: low and nasty.
      strike: function () { noise(0, 0.35, 0.9, 180, 0.6); tone({ f: 70, f2: 35, type: 'sawtooth', d: 0.6, g: 0.3, hold: true }); tone({ f: 1400, f2: 300, type: 'square', d: 0.2, g: 0.06 }); },
      hurt: function () { tone({ f: 330, f2: 180, type: 'square', d: 0.18, g: 0.09 }); noise(0, 0.08, 0.4, 900); },
      coin: function () { tone({ f: 1568, type: 'square', d: 0.07, g: 0.08 }); tone({ f: 2093, type: 'square', t: 0.07, d: 0.22, g: 0.08 }); },
      coins: function () { for (var i = 0; i < 5; i++) { tone({ f: 1568 + i * 110, type: 'square', t: i * 0.06, d: 0.08, g: 0.06 }); } },
      drink: function () { tone({ f: 300, f2: 900, type: 'sine', d: 0.3, g: 0.12 }); noise(0.25, 0.08, 0.3, 3000); },
      dice: function () { for (var i = 0; i < 7; i++) noise(i * 0.08, 0.04, 0.5, 900 + i * 300); tone({ f: 520, type: 'square', t: 0.6, d: 0.08, g: 0.08 }); },
      word: function () { tone({ f: 740, type: 'square', d: 0.05, g: 0.07 }); },
      found: function () { tone({ f: 988, type: 'triangle', d: 0.08, g: 0.1 }); tone({ f: 1319, type: 'triangle', t: 0.08, d: 0.2, g: 0.1 }); },
      right: function () { [659, 784, 1047].forEach(function (f, i) { tone({ f: f, type: 'triangle', t: i * 0.08, d: i === 2 ? 0.5 : 0.12, g: 0.16 }); }); },
      wrong: function () { tone({ f: 196, type: 'sawtooth', d: 0.35, g: 0.14, hold: true }); tone({ f: 185, type: 'sawtooth', d: 0.35, g: 0.12, hold: true }); },
      down: function () { [330, 294, 262, 196].forEach(function (f, i) { tone({ f: f, type: 'triangle', t: i * 0.14, d: i === 3 ? 0.8 : 0.16, g: 0.14 }); }); },
      revive: function () { [392, 523, 659, 784].forEach(function (f, i) { tone({ f: f, type: 'triangle', t: i * 0.09, d: i === 3 ? 0.7 : 0.14, g: 0.16 }); }); bell(1568, 0.36, 0.08); },
      // A monster steps up: a growl and a drum.
      enter: function (boss) { noise(0, 0.5, 0.6, 150, 0.5); tone({ f: 60, f2: 45, type: 'sawtooth', d: 0.9, g: 0.25, hold: true }); if (boss) { for (var i = 0; i < 4; i++) noise(0.3 + i * 0.22, 0.08, 0.8, 120, 0.6); tone({ f: 98, type: 'sawtooth', t: 1.2, d: 1.2, g: 0.2 }); } },
      // A monster falls: a crash, then a fanfare.
      victory: function (boss) {
        noise(0, 0.5, 0.9, 300, 0.5); tone({ f: 90, f2: 30, type: 'sawtooth', d: 0.7, g: 0.25 });
        [523, 659, 784, 1047].forEach(function (f, i) { tone({ f: f, type: 'triangle', t: 0.5 + i * 0.1, d: i === 3 ? 1.2 : 0.16, g: 0.22 }); });
        if (boss) { [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ f: f, type: 'sawtooth', t: 1.4 + i * 0.09, d: i === 5 ? 1.6 : 0.14, g: 0.08 }); }); bell(2093, 1.9, 0.12); }
      },
      legend: function () {
        [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach(function (f, i) { tone({ f: f, type: 'triangle', t: i * 0.14, d: i === 7 ? 2.0 : 0.2, g: 0.2 }); });
        [262, 330, 392, 523].forEach(function (f) { tone({ f: f, type: 'sawtooth', t: 1.1, d: 2.2, g: 0.05 }); });
        bell(2093, 1.2, 0.12); bell(2637, 1.5, 0.08);
      },
      defeat: function () { [392, 370, 349, 311, 294, 262].forEach(function (f, i) { tone({ f: f, type: 'sawtooth', t: i * 0.3, d: i === 5 ? 1.6 : 0.32, g: 0.12 }); }); tone({ f: 65, type: 'sine', t: 1.2, d: 2.0, g: 0.3 }); },
      shop: function () { [659, 880, 1109].forEach(function (f, i) { tone({ f: f, type: 'sine', t: i * 0.1, d: 0.3, g: 0.1 }); }); },
      path: function () { noise(0, 0.1, 0.4, 700); noise(0.18, 0.1, 0.4, 600); noise(0.36, 0.1, 0.4, 800); },
      intro: function () {
        [[262, 0], [330, 0.3], [392, 0.6], [523, 0.9], [392, 1.3], [523, 1.6]].forEach(function (n) { tone({ f: n[0], type: 'triangle', t: n[1], d: n[1] === 1.6 ? 1.8 : 0.3, g: 0.15 }); });
        [131, 165, 196].forEach(function (f) { tone({ f: f, type: 'sawtooth', t: 1.6, d: 2.0, g: 0.05 }); });
      },
      buzz: function () { tone({ f: 110, type: 'square', d: 0.25, g: 0.12, hold: true }); }
    };
  })();

  /* ---- pictures ---- */
  F.emo = function (e) { return '<span class="emo">' + F.esc(e || '❓') + '</span>'; };
  // A hero as a colored medallion.
  F.heroArt = function (heroId, cls) {
    var h = H.heroById(heroId) || H.HEROES[0];
    return '<span class="med' + (cls ? ' ' + cls : '') + '" style="--c1:' + h.c1 + ';--c2:' + h.c2 + '">' + F.emo(h.pic) + '</span>';
  };
  F.stars = function (n) { var s = ''; for (var i = 0; i < 3; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="stars" aria-label="' + n + ' of 3">' + s + '</span>'; };
  F.bar = function (v, max, cls) {
    var pct = max ? Math.max(0, Math.min(100, 100 * v / max)) : 0;
    return '<div class="bar ' + (cls || '') + (pct <= 25 ? ' low' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i><b>' + F.num(v) + '</b></div>';
  };
  F.coins = function (n) { return '<span class="coins"><span class="emo">🪙</span>' + F.num(n) + '</span>'; };
  F.itemChip = function (id, extra) { var it = H.item(id); return it ? '<span class="chip-item">' + F.emo(it.emoji) + F.esc(it.name) + (extra || '') + '</span>' : ''; };
  F.typeBadge = function (t, finisher) { var ty = H.TYPES[t]; return '<span class="tbadge' + (finisher ? ' fin' : '') + '">' + F.emo(finisher ? '🔥' : ty.emoji) + (finisher ? 'FINISHER · ' : '') + F.esc(ty.name.toUpperCase()) + '</span>'; };

  // The game's mark: a gold hexagon with a carved question mark.
  var logoN = 0;
  // Each copy gets its own gradient ids: a gradient defined inside a hidden element doesn't paint.
  F.logo = function () {
    var k = ++logoN;
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lfg' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6c774"/><stop offset="1" stop-color="#a87c2a"/></linearGradient><radialGradient id="lfs' + k + '" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#3a3440"/><stop offset="1" stop-color="#0d0b10"/></radialGradient></defs><polygon points="50,0 93,25 93,75 50,100 7,75 7,25" fill="url(#lfg' + k + ')"/><polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="url(#lfs' + k + ')"/><text x="50" y="68" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="800" font-size="52" fill="#d4a84b">?</text></svg>';
  };
  F.LOGO = F.logo();

  // The world's colors onto a page.
  F.applyLook = function (el, look) {
    if (!look) return;
    var st = el.style;
    st.setProperty('--bg1', look.bg[0]); st.setProperty('--bg2', look.bg[1]); st.setProperty('--bg3', look.bg[2]);
    st.setProperty('--accent', look.accent); st.setProperty('--accent2', look.accent2); st.setProperty('--panel', look.panel);
  };
  F.scene = function (look) { return look && W ? W.scene(look.scene, look.accent) : ''; };
})();

/* ---- Game Night: back to the hub ----
   The same block is at the end of common.js in every game on Game Night, so the way back looks
   and works the same everywhere. On a phone the house button sits in the game's own top bar
   when there is one (GN.dock), otherwise in a corner. On the TV it is a small "Game Night" tab at
   the top that fades out until someone moves the mouse. If this page is in a room, it asks first.
   The only line that differs between games is GN below. */
(function () {
  'use strict';
  var HUB = 'https://friendgamenight.onrender.com/';
  var GN = { phone: 'top-left', tv: 'top-center', dock: '#status .in', before: '', cls: '' };
  // phone/tv: top-left, top-center, top-right, bottom-left… for the loose button.
  // dock: selectors (comma = try in order) for a bar on the phone page to sit in; before: put it
  // in front of this child (else first); cls: the game's own small round button class.
  if (window.__gnHome) return;
  window.__gnHome = true;

  // Know whether this page is in a room: any live connection means leaving needs a yes.
  var socks = [];
  var Native = window.WebSocket;
  if (Native) {
    var Wrapped = function (url, protocols) {
      var s = protocols === undefined ? new Native(url) : new Native(url, protocols);
      socks.push(s);
      return s;
    };
    Wrapped.prototype = Native.prototype;
    ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { Wrapped[k] = Native[k]; });
    window.WebSocket = Wrapped;
  }
  function inRoom() {
    socks = socks.filter(function (s) { return s.readyState === 0 || s.readyState === 1; });
    return socks.length > 0;
  }

  function start() {
    if (!document.body || document.getElementById('gn-home')) return;
    var tv = /^\/tv(\.html)?\/?$/.test(location.pathname);
    var pos = (tv ? GN.tv : GN.phone) || 'top-left';
    var v = pos.split('-');
    var side = v[1] === 'center' ? 'left:50%;margin-left:-58px' : v[1] + ':calc(10px + env(safe-area-inset-' + v[1] + ',0px))';

    var css = document.createElement('style');
    css.textContent =
      '#gn-home{position:fixed;' + v[0] + ':calc(10px + env(safe-area-inset-' + v[0] + ',0px));' + side + ';' +
      'z-index:45;display:flex;align-items:center;gap:7px;height:36px;min-width:36px;padding:0 9px;box-sizing:border-box;margin:0;' +
      'border:1px solid rgba(255,255,255,.28);border-radius:999px;background:rgba(7,11,36,.62);color:#fff;cursor:pointer;' +
      'font:700 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.01em;-webkit-tap-highlight-color:transparent;' +
      'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.3);opacity:.8;transition:opacity .35s,transform .15s}' +
      '#gn-home:hover,#gn-home:focus-visible{opacity:1}#gn-home:active{transform:scale(.94)}' +
      '#gn-home:focus-visible{outline:2px solid #F7C948;outline-offset:2px}' +
      '#gn-home svg{width:18px;height:18px;flex:none;display:block}' +
      '#gn-home span{display:none;white-space:nowrap}' +
      '#gn-home.gn-tv{height:40px;padding:0 14px 0 11px;font-size:15px}#gn-home.gn-tv span{display:inline}' +
      '#gn-home.gn-tv.gn-rest{opacity:0;pointer-events:none}#gn-home.gn-off{display:none}' +
      '#gn-dock{flex:none;cursor:pointer;-webkit-tap-highlight-color:transparent;padding:0;vertical-align:middle}' +
      '#gn-dock.gn-plain{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;margin:0 8px 0 0;border-radius:50%;' +
      'border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:inherit}' +
      '#gn-dock svg{width:1.15em;height:1.15em;display:block;margin:auto}#gn-dock.gn-plain svg{width:17px;height:17px}' +
      '#gn-dock:focus-visible{outline:2px solid #F7C948;outline-offset:2px}' +
      '#gn-sheet{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;' +
      'background:rgba(4,6,20,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);animation:gnIn .18s ease-out;' +
      'font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
      '#gn-sheet .gn-box{width:100%;max-width:340px;background:#0E1542;color:#fff;border:2px solid #2B3784;border-radius:18px;padding:22px 20px 18px;' +
      'text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.55)}' +
      '#gn-sheet h2{margin:0 0 8px;font-size:20px;font-weight:800;color:#fff;letter-spacing:0;text-transform:none}' +
      '#gn-sheet p{margin:0 0 18px;font-size:15px;color:#C9CFF2}' +
      '#gn-sheet button{display:block;width:100%;margin:0 0 10px;padding:13px 16px;border-radius:12px;font-family:inherit;font-size:16px;font-weight:800;line-height:1.2;cursor:pointer;' +
      'letter-spacing:0;text-transform:none;-webkit-tap-highlight-color:transparent}' +
      '#gn-sheet .gn-go{background:#F7C948;color:#070B24;border:0;box-shadow:0 3px 0 #B8901E}' +
      '#gn-sheet .gn-stay{background:transparent;color:#fff;border:1px solid #2B3784;margin:0}' +
      '#gn-sheet button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '@keyframes gnIn{from{opacity:0}to{opacity:1}}' +
      '@media print{#gn-home,#gn-sheet{display:none}}';
    document.head.appendChild(css);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'gn-home';
    if (tv) btn.className = 'gn-tv';
    btn.setAttribute('aria-label', 'Back to Game Night');
    btn.title = 'Back to Game Night to switch games';
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 11.2 12 4l9 7.2"/><path d="M5.5 9.6V20h4.8v-5.6h3.4V20h4.8V9.6"/></svg><span>Game Night</span>';
    document.body.appendChild(btn);

    // On the TV the button rests out of sight and comes back when the mouse moves.
    if (tv) {
      var rest = null;
      var wake = function () {
        btn.classList.remove('gn-rest');
        clearTimeout(rest);
        rest = setTimeout(function () { if (document.activeElement !== btn) btn.classList.add('gn-rest'); }, 4000);
      };
      ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach(function (e) { window.addEventListener(e, wake, { passive: true }); });
      btn.addEventListener('blur', wake);
      wake();
      clearTimeout(rest);
      rest = setTimeout(function () { btn.classList.add('gn-rest'); }, 8000);
    }

    // Phone: sit in the game's own top bar while one is on screen. Games redraw their bars, so
    // keep putting it back; the loose corner button shows only when there is no bar to sit in.
    var HOUSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 11.2 12 4l9 7.2"/><path d="M5.5 9.6V20h4.8v-5.6h3.4V20h4.8V9.6"/></svg>';
    if (!tv && GN.dock) {
      var dock = document.createElement('button');
      dock.type = 'button';
      dock.id = 'gn-dock';
      dock.className = GN.cls || 'gn-plain';
      dock.setAttribute('aria-label', 'Back to Game Night');
      dock.title = 'Back to Game Night to switch games';
      dock.innerHTML = HOUSE;
      dock.addEventListener('click', press);
      var seen = function (el) { return !!(el && el.offsetParent !== null); };
      var place = function () {
        var sels = GN.dock.split(','), host = null, i, list, j;
        for (i = 0; i < sels.length && !host; i++) {
          list = document.querySelectorAll(sels[i]);
          for (j = 0; j < list.length; j++) if (seen(list[j])) { host = list[j]; break; }
        }
        if (host) {
          var ref = GN.before ? host.querySelector(':scope > ' + GN.before) : host.firstChild;
          if (dock.parentNode !== host || (ref && dock.nextSibling !== ref && ref !== dock)) host.insertBefore(dock, ref || null);
        } else if (dock.parentNode) dock.parentNode.removeChild(dock);
        var on = seen(dock);
        if (btn.classList.contains('gn-off') !== on) btn.classList.toggle('gn-off', on);
      };
      new MutationObserver(place).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
      place();
    }

    function go() {
      try { window.location.replace(HUB); } catch (e) { window.location.href = HUB; }
    }

    function ask() {
      if (document.getElementById('gn-sheet')) return;
      var back = document.activeElement;
      var wrap = document.createElement('div');
      wrap.id = 'gn-sheet';
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-labelledby', 'gn-head');
      wrap.innerHTML = '<div class="gn-box"><h2 id="gn-head">Switch games?</h2><p>' +
        (tv ? 'This screen goes back to Game Night. Anyone still playing loses the big screen for this game.'
            : 'This phone leaves the game and goes back to Game Night. Everyone else keeps playing.') +
        '</p><button type="button" class="gn-go">Back to Game Night</button><button type="button" class="gn-stay">Stay in this game</button></div>';
      function close() {
        document.removeEventListener('keydown', key, true);
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        if (back && back.focus) try { back.focus(); } catch (e) { /* gone */ }
      }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
        else if (e.key === 'Tab') {
          var b = wrap.querySelectorAll('button'), first = b[0], last = b[b.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
        e.stopPropagation();
      }
      wrap.querySelector('.gn-go').onclick = go;
      wrap.querySelector('.gn-stay').onclick = close;
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      ['pointerdown', 'touchstart', 'mousedown', 'keyup', 'keypress'].forEach(function (t) {
        wrap.addEventListener(t, function (e) { e.stopPropagation(); });
      });
      document.addEventListener('keydown', key, true);
      document.body.appendChild(wrap);
      wrap.querySelector('.gn-stay').focus();
    }

    function press(e) {
      e.preventDefault();
      e.stopPropagation();
      if (inRoom()) ask(); else go();
    }
    btn.addEventListener('click', press);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---- Game Night profiles (same block in every game; master copy in the Game-Night repo, profiles/gnp-block.js) ----
   Lets a phone play as a Game Night profile so the game's result is saved to that person's stats.
   - The hub hands the profile over in the address (#gnp=...); it is kept on this phone.
   - Guest is the default. A switch appears wherever the page has <div class="gnp-slot"></div>
     (the join screen). The choice is remembered on this phone.
   - The page adds GNP.token() to its join messages; '' means guest.
   - An input with data-gnp-name gets the profile's name when the player picks their profile. */
(function () {
  'use strict';
  if (window.GNP) return;
  var HUB = 'https://friendgamenight.onrender.com';
  var KEY = 'gn-profile', USE = 'gn-profile-use';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function read() {
    try {
      var p = JSON.parse(get(KEY) || 'null');
      return p && /^[0-9a-f]{32,64}$/.test(p.token || '') ? { token: p.token, name: String(p.name || '').slice(0, 16), emoji: String(p.emoji || '🙂').slice(0, 8) } : null;
    } catch (e) { return null; }
  }
  // The hub sends #gnp=<base64 of {"token","name","emoji"}> (or #gnp=out to sign out here).
  (function fromHash() {
    var m = /(?:^#|&)gnp=([^&]*)/.exec(location.hash || '');
    if (!m) return;
    if (m[1] === 'out') { put(KEY, null); put(USE, null); }
    else {
      try {
        var b = m[1].replace(/-/g, '+').replace(/_/g, '/');
        var p = JSON.parse(decodeURIComponent(escape(atob(b))));
        if (p && /^[0-9a-f]{32,64}$/.test(p.token || '')) {
          var old = read();
          put(KEY, JSON.stringify({ token: p.token, name: p.name, emoji: p.emoji }));
          if (!old || old.token !== p.token || p.use) put(USE, '1');   // just signed in on the hub: play as yourself
        }
      } catch (e) { /* bad link: ignore */ }
    }
    var rest = (location.hash || '').replace(/^#/, '').split('&').filter(function (s) { return !/^gnp=/.test(s); }).join('&');
    try { history.replaceState(history.state, '', location.pathname + location.search + (rest ? '#' + rest : '')); } catch (e) { /* old browser */ }
  })();

  var GNP = window.GNP = {
    profile: read,
    using: function () { return !!read() && get(USE) === '1'; },
    token: function () { var p = read(); return p && get(USE) === '1' ? p.token : ''; },
    use: function (on) { put(USE, on ? '1' : '0'); paint(); },
    signInLink: function () { return HUB + '/#profile=' + encodeURIComponent(location.origin + location.pathname + location.search); }
  };

  var css = '.gnp{margin:12px auto 4px;max-width:340px;text-align:center;font:inherit;font-size:14px;line-height:1.3}' +
    '.gnp-seg{display:flex;gap:0;border-radius:999px;padding:3px;background:rgba(127,127,127,.18);border:1px solid rgba(127,127,127,.35)}' +
    '.gnp-seg button{flex:1;min-width:0;border:0;border-radius:999px;padding:9px 10px;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.75}' +
    '.gnp-seg button[aria-pressed="true"]{background:rgba(255,255,255,.92);color:#111;opacity:1;box-shadow:0 1px 3px rgba(0,0,0,.25)}' +
    '.gnp-note{margin-top:6px;opacity:.7;font-size:12.5px}.gnp a{color:inherit;opacity:.8;text-decoration:underline;text-underline-offset:2px}';
  function addCss() {
    if (document.getElementById('gnp-css')) return;
    var s = document.createElement('style'); s.id = 'gnp-css'; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function fill(slot) {
    var p = read(), using = GNP.using(), html;
    if (!p) {
      html = '<div class="gnp-note"><a href="' + esc(GNP.signInLink()) + '">Track your stats with a Game Night profile</a></div>';
    } else {
      html = '<div class="gnp-seg" role="group" aria-label="Play as">' +
        '<button type="button" data-gnp="0" aria-pressed="' + !using + '">Guest</button>' +
        '<button type="button" data-gnp="1" aria-pressed="' + using + '">' + esc(p.emoji + ' ' + p.name) + '</button></div>' +
        '<div class="gnp-note">' + (using ? 'This game will be saved to your stats.' : 'Guest games aren\u2019t saved. Pick your profile to save stats.') + '</div>';
    }
    var key = (p ? p.token.slice(0, 6) + using : 'none');
    if (slot.getAttribute('data-gnp-key') === key) return;
    slot.setAttribute('data-gnp-key', key);
    if (slot.classList) slot.classList.add('gnp');
    slot.innerHTML = html;
    var bs = slot.querySelectorAll('button[data-gnp]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function (e) {
      e.preventDefault();
      var on = this.getAttribute('data-gnp') === '1', prof = read();
      GNP.use(on);
      var ins = document.querySelectorAll('input[data-gnp-name]'), input = ins[ins.length - 1];
      if (input && prof) {
        if (on && (!input.value || input.value === input.getAttribute('data-gnp-was'))) { input.value = prof.name.slice(0, input.maxLength > 0 ? input.maxLength : 16); input.setAttribute('data-gnp-was', input.value); try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) { /* old browser */ } }
      }
    };
  }
  function paint() {
    var slots = document.querySelectorAll('.gnp-slot');
    if (!slots.length) return;
    addCss();
    for (var i = 0; i < slots.length; i++) fill(slots[i]);
  }
  GNP.paint = paint;
  function start() {
    paint();
    if (window.MutationObserver) new MutationObserver(function () { paint(); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === USE) { var s = document.querySelectorAll('.gnp-slot'); for (var i = 0; i < s.length; i++) s[i].removeAttribute('data-gnp-key'); paint(); } });
})();
